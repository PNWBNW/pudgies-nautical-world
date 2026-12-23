// Verifier 2: screenshots of the folk in the water (DPR 1, 844x390), two frames 0.3 s of game time apart, and the
// pixel change inside each person's own screen box between them (decoded in the page). CALM=1: reduced motion
// (prefers-reduced-motion emulated before load): the same views must show no change in the person's box.
// node harness.js ch3c/part7c/verify2/shots2.js     (STEP=arrive|mend; CALM=1)
const L = require('../../part7/lib.js');
const SH = __dirname + '/shots/';
const CALM = process.env.CALM === '1';
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  if (CALM) await page.emulateMedia({ reducedMotion: 'reduce' });
  const step = process.env.STEP || 'arrive';
  const tag = (CALM ? 'calm-' : '') + step + '-';
  await L.gotoWV(page, h, step === 'mend' ? L.seed7({ mended: 2 }) : L.seedStep(step, { talked: step === 'arrive' ? [] : ['hello', 'hattie', 'dusty'] }));
  await L.dive(page, 'snorkel');
  await page.waitForFunction(() => window.__ch3 && window.__ch3.parts && window.__ch3.parts.cowboys, null, { timeout: 60000 });
  await L.setup(page);
  const calm = await page.evaluate(() => window.__ch3.C.calm());
  console.log('calm()', calm);
  // the person's screen box now (CSS px)
  const boxOf = (id) => page.evaluate((id) => {
    const d = window.__dive, f = window.__ch3.parts.cowboys.folk[id], V = window.__b.V;
    f.mesh.updateMatrixWorld(true);
    const bb = f.mesh.geometry.boundingBox, W = innerWidth, H = innerHeight;
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (let i = 0; i < 8; i++) { const p = new V(i & 1 ? bb.max.x : bb.min.x, i & 2 ? bb.max.y : bb.min.y, i & 4 ? bb.max.z : bb.min.z).applyMatrix4(f.mesh.matrixWorld).project(d.camera); const x = (p.x * 0.5 + 0.5) * W, y = (-p.y * 0.5 + 0.5) * H; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    return { x: Math.max(0, Math.floor(x0)), y: Math.max(0, Math.floor(y0)), w: Math.min(W, Math.ceil(x1)) - Math.max(0, Math.floor(x0)), h: Math.min(H, Math.ceil(y1)) - Math.max(0, Math.floor(y0)), vis: f.mesh.visible, pose: f.pose, u: f.u, my: +f.mesh.position.y.toFixed(2) };
  }, id);
  const diff = (a, b, box) => page.evaluate(async ([a, b, box]) => {
    const load = (s) => new Promise((res) => { const im = new Image(); im.onload = () => res(im); im.src = 'data:image/png;base64,' + s; });
    const [A, Bm] = await Promise.all([load(a), load(b)]);
    const c = document.createElement('canvas'); c.width = A.width; c.height = A.height; const x = c.getContext('2d');
    x.drawImage(A, 0, 0); const da = x.getImageData(box.x, box.y, Math.max(1, box.w), Math.max(1, box.h)).data;
    x.drawImage(Bm, 0, 0); const db = x.getImageData(box.x, box.y, Math.max(1, box.w), Math.max(1, box.h)).data;
    let ch = 0, sum = 0; const n = da.length / 4;
    for (let i = 0; i < da.length; i += 4) { const e = Math.abs(da[i] - db[i]) + Math.abs(da[i + 1] - db[i + 1]) + Math.abs(da[i + 2] - db[i + 2]); sum += e; if (e > 24) ch++; }
    return { changed: +(ch / n).toFixed(4), mean: +(sum / n / 3).toFixed(2), px: n };
  }, [a.toString('base64'), b.toString('base64'), box]);
  const res = {};
  // put the diver at (x, y, z) looking at the person (pitch), let it settle; hide the diver unless `me`
  const shoot = async (name, id, { dist = 3, y = -0.35, side = 0, pitch = -0.05, frames = 60, me = false, at = 'spot', pre = null } = {}) => {
    const w = await page.evaluate(([id, at]) => { const f = window.__ch3.parts.cowboys.folk[id]; const p = at === 'mesh' ? f.mesh.position : at === 'home' ? f.home : f.spot; return { x: p.x, z: p.z }; }, [id, at]);
    const x = w.x + Math.sin(side) * dist, z = w.z + Math.cos(side) * dist;
    await page.evaluate(([x, y, z, yaw, pitch, n, me, pre]) => { const d = window.__dive, P = d.P; if (pre) eval(pre); for (let i = 0; i < n; i++) { P.pos.set(x, y, z); P.vel.set(0, 0, 0); P.yaw = yaw; P.pitch = pitch; P.air = P.airMax; d.step(1 / 30); } if (window.__ch3.parts.story.open) window.__ch3.parts.story.hide(); d.penguin.body.visible = me; }, [x, y, z, Math.atan2(w.x - x, w.z - z), pitch, frames, me, pre]);
    await page.waitForTimeout(120);
    const box = await boxOf(id);
    const a = await page.screenshot({ path: SH + tag + name + '.png' });
    await page.evaluate(() => { const d = window.__dive, P = d.P, p = P.pos.clone(), yw = P.yaw, pt = P.pitch; for (let i = 0; i < 9; i++) { P.pos.copy(p); P.vel.set(0, 0, 0); P.yaw = yw; P.pitch = pt; d.step(1 / 30); } d.penguin.body.visible = !!window.__me; });
    await page.evaluate((me) => { window.__dive.penguin.body.visible = me; }, me);
    await page.waitForTimeout(60);
    const b = await page.screenshot({ path: SH + tag + name + '-b.png' });
    const box2 = await boxOf(id);
    const u = { x: Math.min(box.x, box2.x), y: Math.min(box.y, box2.y) }; u.w = Math.max(box.x + box.w, box2.x + box2.w) - u.x; u.h = Math.max(box.y + box.h, box2.y + box2.h) - u.y;
    const dd = box.w > 4 && box.h > 4 ? await diff(a, b, u) : null;
    res[name] = { id, box, pose: box.pose, u: box.u, my: box.my, pose2: box2.pose, diff: dd };
    console.log('SHOT', name, JSON.stringify(res[name]));
  };
  if (step === 'mend') {
    await shoot('m-hattie', 'hattie', { dist: 4, side: 0.5 });
    await shoot('m-workers-below', 'barnaby', { dist: 6, y: -2.6, side: 1.2, pitch: -0.1, at: 'home' });
    await shoot('m-jinx-below', 'jinx', { dist: 5, y: -2.6, side: 0.8, pitch: -0.05, at: 'home' });
    await shoot('m-dusty-up', 'dusty', { dist: 3.5, y: -0.35, side: 2.2, frames: 120 });
    await shoot('m-kids', 'pip', { dist: 5, y: -1.8, side: 2.6, at: 'home' });
  } else {
    await shoot('hattie-me', 'hattie', { dist: 2.6, side: Math.PI + 0.9, me: true, pitch: -0.1 });
    await shoot('hattie', 'hattie', { dist: 2.6, side: Math.PI - 0.3 });
    await shoot('hollis', 'hollis', { dist: 2.8, side: Math.PI + 0.4 });
    await shoot('kids-below', 'tumble', { dist: 5, y: -1.75, side: Math.PI * 0.5, at: 'home', frames: 20, pre: "window.__ch3.parts.cowboys.folk.tumble.u=0;window.__ch3.parts.cowboys.folk.pip.u=0" });
    await shoot('kids-up', 'pip', { dist: 3.2, side: Math.PI + 0.2, frames: 150 });
    await shoot('dusty-below', 'dusty', { dist: 4.5, y: -4.6, side: -1.4, pitch: 0.1, at: 'home', frames: 20 });
    await shoot('dusty-up', 'dusty', { dist: 2.4, y: -2.8, side: -1.7, frames: 150 });
  }
  console.log('RES', JSON.stringify(res));
  const moving = Object.values(res).filter((r) => r.diff);
  if (CALM) L.check(`${step}: reduced motion: no change inside any (treading/floating) person's box between frames`, moving.length >= 4 && moving.every((r) => r.diff.changed < 0.002), JSON.stringify(Object.fromEntries(Object.entries(res).map(([k, r]) => [k, r.diff]))));
  else L.check(`${step}: every shot shows the person moving between frames (> 1% of their box changed)`, moving.length >= 4 && moving.every((r) => r.diff.changed > 0.01), JSON.stringify(Object.fromEntries(Object.entries(res).map(([k, r]) => [k, [r.pose, r.diff]]))));
  L.check(`${step}: poses in the shots: tread/twave/swim only`, Object.values(res).every((r) => ['tread', 'twave', 'swim'].includes(r.pose)), JSON.stringify(Object.fromEntries(Object.entries(res).map(([k, r]) => [k, r.pose]))));
  L.summary(h);
};
