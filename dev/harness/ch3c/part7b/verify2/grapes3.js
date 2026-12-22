// verify2 (exit 2), my own: on each grape flat, a ripe and a young cluster are viewed from the same offset (under water
// close, under water 4 m off, and from the top with the camera in the air). The cluster's own pixels are found by drawing
// the held-still frame with it and without it (its instance scaled to 0); their mean colour, luma and CIE76 dE are
// compared. Also: the ink on a ripe cluster close up (share of near-black pixels inside it), and screenshots to look at.
const V5 = require('../../part5/verify1/vlib.js');
const L = require('../lib.js');
const fs = require('fs');
module.exports = async (page, h) => {
  const mobile = process.argv.includes('--mobile');
  if (!mobile) await page.setViewportSize({ width: 1024, height: 576 });
  const sfx = mobile ? '-m' : '';
  await V5.gotoWV(page, h, V5.seedV('grapes', { grapes: 0 }));
  await V5.dive(page, 'snorkel'); await V5.setup(page);
  const pairs = await page.evaluate(() => {
    const g = window.__v.parts.grapes, out = [];
    const cl = g.clusters;
    for (let f = 0; f < 3; f++) {
      const r = cl.map((c, i) => ({ c, i })).filter((o) => o.c.flat === f && o.c.ripe), y = cl.map((c, i) => ({ c, i })).filter((o) => o.c.flat === f && o.c.young && !o.c.ripe);
      if (r.length && y.length) out.push({ f, ripe: r[0].i, young: y[0].i, n: [r.length, y.length] });
    }
    return out;
  });
  console.log('pairs', JSON.stringify(pairs));
  const lab = (c) => { const f = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; const [r, g, b] = c.map(f); let X = (r * 0.4124 + g * 0.3576 + b * 0.1805) / 0.95047, Y = r * 0.2126 + g * 0.7152 + b * 0.0722, Z = (r * 0.0193 + g * 0.1192 + b * 0.9505) / 1.08883; const t = (v) => (v > 0.008856 ? Math.cbrt(v) : 7.787 * v + 16 / 116); X = t(X); Y = t(Y); Z = t(Z); return [116 * Y - 16, 500 * (X - Y), 200 * (Y - Z)]; };
  const luma = (m) => 0.299 * m[0] + 0.587 * m[1] + 0.114 * m[2];
  // one cluster's look from a pose: [horizontal metres off, penguin y relative to the cluster or 'top']
  const view = async (ci, off, py, name) => {
    await page.evaluate(([ci, off, py]) => {
      const d = window.__dive, P = d.P, B = window.__v, g = B.parts.grapes, c = g.clusters[ci], W = d.world, SOL = W.solids.withRocks || W.solids;
      // the side with the most open water
      let best = null, bd = -1;
      for (let k = 0; k < 16; k++) { const a = k / 16 * 6.283, x = c.x + Math.sin(a) * off, z = c.z + Math.cos(a) * off, y = py === 'top' ? -0.3 : c.y + py; const dd = SOL.dist(x, y, z); let clear = true; for (let t = 0.2; t < 1; t += 0.1) if (SOL.dist(c.x + (x - c.x) * t, c.y + 0.4 + (y - c.y - 0.4) * t, c.z + (z - c.z) * t) < 0.2) clear = false; if (clear && dd > bd) { bd = dd; best = [x, y, z]; } }
      if (!best) best = [c.x, py === 'top' ? -0.3 : c.y + py, c.z + off];
      B.on = true; B.mx = 0; B.my = 0;
      for (let i = 0; i < 45; i++) { P.pos.set(...best); P.vel.set(0, 0, 0); P.air = 30; P.yaw = Math.atan2(c.x - best[0], c.z - best[2]) + (py === 'top' ? 0 : 0.45); P.pitch = py === 'top' ? 0 : Math.max(-1, Math.atan2(c.y + 0.4 - best[1], off)) - 0.15; B.tick(); }
      B.on = false;
    }, [ci, off, py]);
    await L.freeze(page);
    const camY = await page.evaluate(() => window.__dive.camera.position.y);
    const A = await L.canvasShot(page);
    await page.evaluate((ci) => { const m = window.__dive.scene.getObjectByName('ch3-grapes'), M = m.constructor; window.__km = new (window.__dive.camera.matrix.constructor)(); m.getMatrixAt(ci, window.__km); const z = window.__km.clone().scale(new (window.__dive.camera.position.constructor)(0.0001, 0.0001, 0.0001)); m.setMatrixAt(ci, z); m.instanceMatrix.needsUpdate = true; }, ci);
    const Bs = await L.canvasShot(page);
    await page.evaluate((ci) => { const m = window.__dive.scene.getObjectByName('ch3-grapes'); m.setMatrixAt(ci, window.__km); m.instanceMatrix.needsUpdate = true; }, ci);
    await L.redraw(page);
    if (name) fs.writeFileSync(`${__dirname}/shots/${name}${sfx}.png`, await page.screenshot());
    await L.thaw(page);
    // mean colour of the cluster's pixels, and the share of near-black (ink) pixels among them
    const r = await page.evaluate(async ([a, b]) => {
      const load = async (b64) => { const r = await fetch('data:image/png;base64,' + b64); const bm = await createImageBitmap(await r.blob()); const c = new OffscreenCanvas(bm.width, bm.height); const g = c.getContext('2d'); g.drawImage(bm, 0, 0); return g.getImageData(0, 0, bm.width, bm.height); };
      const A = await load(a), B = await load(b); let n = 0, ink = 0; const s = [0, 0, 0];
      for (let i = 0; i < A.data.length; i += 4) {
        if (Math.max(Math.abs(A.data[i] - B.data[i]), Math.abs(A.data[i + 1] - B.data[i + 1]), Math.abs(A.data[i + 2] - B.data[i + 2])) <= 16) continue;
        n++; for (let k = 0; k < 3; k++) s[k] += A.data[i + k];
        if (0.299 * A.data[i] + 0.587 * A.data[i + 1] + 0.114 * A.data[i + 2] < 70) ink++;
      }
      return { n, mean: s.map((v) => +(v / Math.max(1, n)).toFixed(1)), ink: +(ink / Math.max(1, n)).toFixed(3) };
    }, [A.toString('base64'), Bs.toString('base64')]);
    return { ...r, camY: +camY.toFixed(2) };
  };
  for (const p of pairs) {
    for (const [pose, off, py] of [['close', 1.8, 0.6], ['mid', 4, 1.2], ['top', 3.5, 'top']]) {
      const shoot = p.f === 0 || pose === 'top';
      const R = await view(p.ripe, off, py, shoot ? `gr-f${p.f}-${pose}-ripe` : null);
      const Y = await view(p.young, off, py, shoot ? `gr-f${p.f}-${pose}-young` : null);
      const dE = Math.hypot(...lab(R.mean).map((v, i) => v - lab(Y.mean)[i]));
      const lr = luma(R.mean), ly = luma(Y.mean);
      const info = { flat: p.f, pose, ripe: R, young: Y, lumaR: +lr.toFixed(1), lumaY: +ly.toFixed(1), dE: +dE.toFixed(1), labR: lab(R.mean).map((v) => +v.toFixed(1)), labY: lab(Y.mean).map((v) => +v.toFixed(1)) };
      console.log(JSON.stringify(info));
      const tag = `flat ${p.f} ${pose}${pose === 'top' ? ` (camera y ${R.camY})` : ''}`;
      if (R.n < 30 || Y.n < 30) { console.log(`INFO ${tag}: a cluster barely in view (${R.n} / ${Y.n} px)`); continue; }
      L.check(`${tag}: ripe reads brighter than young (luma ${lr.toFixed(0)} vs ${ly.toFixed(0)}, gap >= 15)`, lr - ly >= 15, JSON.stringify(info));
      L.check(`${tag}: colours differ clearly (dE ${dE.toFixed(0)} >= 15)`, dE >= 15);
      if (pose === 'close') L.check(`${tag}: the ink doesn't trace the grapes' facets (dark share ${R.ink} <= 0.08)`, R.ink <= 0.08);
      if (pose === 'top') L.check(`${tag}: the camera is in the air`, R.camY > 0.1);
    }
  }
  L.summary(h);
};
