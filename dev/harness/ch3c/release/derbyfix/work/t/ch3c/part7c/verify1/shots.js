// Screenshots of the folk in the water (DPR 1, 844x390), two frames 0.25 s apart, and the same pair again with the
// folk frozen (their update skipped): the pixels in the box round each person must change clearly more when they move
// than when frozen (so the motion is theirs, not the water's or the camera's). Shots in verify1/shots/.
// node harness.js ch3c/part7c/verify1/shots.js      (STEP=arrive|mend)
const L = require('../../part7/lib.js');
const fs = require('fs');
const SH = __dirname + '/shots/';
fs.mkdirSync(SH, { recursive: true });
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  const step = process.env.STEP || 'arrive';
  await L.gotoWV(page, h, step === 'mend' ? L.seed7() : L.seedStep('grapes', { talked: ['hello', 'hattie', 'dusty'] }));
  await L.dive(page, 'snorkel');
  await page.waitForFunction(() => window.__ch3 && window.__ch3.parts && window.__ch3.parts.cowboys, null, { timeout: 60000 });
  await L.setup(page);
  await page.evaluate(() => { const cb = window.__ch3.parts.cowboys; const u0 = cb.update; window.__freeze = false; cb.update = function (...a) { if (!window.__freeze) return u0.apply(this, a); }; for (let i = 0; i < 90; i++) window.__b.tick(); });
  // diff of two PNGs in a box (mean abs RGB difference per pixel)
  const diff = (a, b, box) => page.evaluate(async ([a, b, box]) => {
    const load = async (s) => { const r = await fetch('data:image/png;base64,' + s); const bm = await createImageBitmap(await r.blob()); const c = new OffscreenCanvas(bm.width, bm.height); const x = c.getContext('2d'); x.drawImage(bm, 0, 0); return x.getImageData(0, 0, bm.width, bm.height); };
    const A = await load(a), B = await load(b); let s = 0, n = 0;
    for (let y = Math.max(0, box[1]); y < Math.min(A.height, box[3]); y++) for (let x = Math.max(0, box[0]); x < Math.min(A.width, box[2]); x++) { const i = (y * A.width + x) * 4; s += Math.abs(A.data[i] - B.data[i]) + Math.abs(A.data[i + 1] - B.data[i + 1]) + Math.abs(A.data[i + 2] - B.data[i + 2]); n++; }
    return n ? s / n : 0;
  }, [a.toString('base64'), b.toString('base64'), box]);
  const res = {};
  const view = async (name, id, dist, y, side, pitch = -0.05, frames = 60) => {
    const box = await page.evaluate(([id, dist, y, side, pitch, n]) => {
      const d = window.__dive, P = d.P, f = window.__ch3.parts.cowboys.folk[id];
      const tx = f.pos.x, tz = f.pos.z;
      const x = tx + Math.sin(side) * dist, z = tz + Math.cos(side) * dist;
      window.__freeze = false;
      for (let i = 0; i < n; i++) { const fx = f.pos.x, fz = f.pos.z; P.pos.set(fx + Math.sin(side) * dist, y, fz + Math.cos(side) * dist); P.vel.set(0, 0, 0); P.yaw = Math.atan2(-Math.sin(side), -Math.cos(side)); P.pitch = pitch; d.step(1 / 30); }
      if (window.__ch3.parts.story.open) window.__ch3.parts.story.hide();
      d.penguin.body.visible = false;
      // the person's box on the screen
      const cam = d.camera; cam.updateMatrixWorld(); f.mesh.updateMatrixWorld(true);
      const g = f.mesh.geometry; g.computeBoundingBox(); const bb = g.boundingBox.clone().applyMatrix4(f.mesh.matrixWorld);
      const W = innerWidth, H = innerHeight; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; const V = P.pos.constructor, v = new V();
      for (let k = 0; k < 8; k++) { v.set(k & 1 ? bb.max.x : bb.min.x, k & 2 ? bb.max.y : bb.min.y, k & 4 ? bb.max.z : bb.min.z).project(cam); const sx = (v.x * 0.5 + 0.5) * W, sy = (-v.y * 0.5 + 0.5) * H; x0 = Math.min(x0, sx); x1 = Math.max(x1, sx); y0 = Math.min(y0, sy); y1 = Math.max(y1, sy); }
      return { box: [Math.round(x0), Math.round(y0), Math.round(x1), Math.round(y1)], pose: f.pose, u: f.u, y: +f.mesh.position.y.toFixed(2), vis: f.mesh.visible };
    }, [id, dist, y, side, pitch, frames]);
    await page.waitForTimeout(120);
    const a = await page.screenshot({ path: SH + name + '.png' });
    await L.run(page, 0.25);
    const b = await page.screenshot({ path: SH + name + '-b.png' });
    await page.evaluate(() => { window.__freeze = true; });
    await L.run(page, 0.1);
    const c = await page.screenshot();
    await L.run(page, 0.25);
    const e = await page.screenshot();
    await page.evaluate(() => { window.__freeze = false; window.__dive.penguin.body.visible = true; });
    const moving = await diff(a, b, box.box), frozen = await diff(c, e, box.box);
    res[name] = { ...box, moving: +moving.toFixed(2), frozen: +frozen.toFixed(2) };
    console.log(name, JSON.stringify(res[name]));
  };
  if (step === 'mend') {
    await view('m-hattie', 'hattie', 3.2, -0.35, 0.4);
    await view('m-barnaby-below', 'barnaby', 3.5, -3.0, 2.0, 0.0);
    await view('m-jinx-below', 'jinx', 3.5, -3.0, 1.0, 0.0);
    await view('m-dusty-below', 'dusty', 3.5, -3.0, 2.6, 0.0);
    await view('m-abe-parked', 'abe', 4, -0.35, 0.8);
  } else {
    await view('hattie', 'hattie', 3, -0.35, Math.PI - 0.4);
    await view('hollis', 'hollis', 3, -0.35, Math.PI + 0.3);
    await view('pip-up', 'pip', 3.0, -0.35, Math.PI + 0.2, -0.05, 120);
    await view('tumble-below', 'tumble', 3.2, -1.6, Math.PI * 0.5, 0.0);
    await view('dusty-below', 'dusty', 5.0, -4.6, -1.7, 0.1);
    await view('sunny-riding', 'sunny', 5, -0.6, 1.2, 0.0);
  }
  console.log('RES', JSON.stringify(res));
  for (const [k, r] of Object.entries(res)) L.check(`${k}: in view, motion between frames is theirs (moving ${r.moving} vs frozen ${r.frozen})`, r.vis && r.box[2] > r.box[0] && r.moving > Math.max(0.5, r.frozen * 1.5), JSON.stringify(r));
  L.summary(h);
};
