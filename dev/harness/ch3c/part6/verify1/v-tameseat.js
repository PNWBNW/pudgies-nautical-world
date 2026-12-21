// The rider while taming, close up from the side and behind: at a tell with no lean, mid-strike leaning the right way
// (each buck), and at the needle's edge. Does the penguin sit in the seat, upright, not lying over or inside the stallion?
// node harness.js ch3c/part6/verify1/v-tameseat.js [--mobile]
const L = require('./vlib.js');
module.exports = async (page, h) => {
  const mobile = process.argv.includes('--mobile'), sfx = mobile ? '-m' : '';
  await page.setViewportSize({ width: 844, height: 390 });
  const dir = __dirname + '/shots/';
  const snap = async (n, camFn) => {
    await page.evaluate((camFn) => { const d = window.__dive; const r0 = d.renderer.render.bind(d.renderer); window.__r0 = r0; let cam = d.camera; if (camFn) { cam = d.camera.clone(); (new Function('cam', 'd', 'c', camFn))(cam, d, window.__ch3); cam.updateMatrixWorld(); } r0(d.scene, cam); d.renderer.render = () => {}; }, camFn || null);
    await page.screenshot({ path: dir + n + sfx + '.png', scale: 'css' });
    await page.evaluate(() => { window.__dive.renderer.render = window.__r0; });
  };
  await L.gotoWV(page, h, L.seed6('catch', { trust: 0, talked: ['hello', 'hattie', 'dusty', 'tip-tame'] }));
  await L.dive(page, 'snorkel'); await L.setup(page);
  await page.evaluate(() => { const c = window.__ch3, p = c.parts, d = window.__dive, P = d.P, w = p.stallion.wild[3], wd = c.C.L.weeds[0]; w.pos.set(wd.x + 5, Math.max(-3, wd.floor + 1.4), wd.z); for (let i = 0; i < 30; i++) { P.pos.set(w.pos.x - 2.5, w.pos.y + 0.6, w.pos.z); P.yaw = w.yaw; P.vel.set(0, 0, 0); d.step(1 / 30); } P.pos.set(w.pos.x, w.pos.y + 1.2, w.pos.z); c.ch3.setStep('tame'); p.tame.start(w, {}); });
  const side = `const h = c.parts.tame.h; const a = h.yaw + Math.PI / 2; cam.position.set(h.pos.x + Math.sin(a) * 5, h.pos.y + 1.0, h.pos.z + Math.cos(a) * 5); cam.lookAt(h.pos.x, h.pos.y + 0.8, h.pos.z);`;
  const back = `const h = c.parts.tame.h; const a = h.yaw + Math.PI; cam.position.set(h.pos.x + Math.sin(a) * 4.5, h.pos.y + 1.4, h.pos.z + Math.cos(a) * 4.5); cam.lookAt(h.pos.x, h.pos.y + 0.9, h.pos.z);`;
  const info = [];
  const seen = new Set();
  for (let k = 0; k < 30 && seen.size < 4; k++) {
    const b = await page.evaluate(() => { const d = window.__dive, t = window.__ch3.parts.tame; let n = 0; while (!(t.state === 'tell' && t.phaseT >= 0.3) && n++ < 400) { d.step(1 / 30); if (!t.busy) return null; } return t.buck; });
    if (!b) break;
    const first = !seen.has(b);
    if (first && seen.size === 0) { await snap('tseat-tell-side', side); await snap('tseat-tell-back', back); }
    const st = await page.evaluate((first) => { const d = window.__dive, t = window.__ch3.parts.tame, st = d.input.state, poll0 = d.input.poll; const LEAN = { left: [1, 0], right: [-1, 0], breach: [0, 1], dive: [0, -1] }; const [x, y] = LEAN[t.buck]; d.input.poll = (dt) => { poll0(dt); st.lookX = x; st.lookY = y; }; let n = 0; while (!(t.state === 'strike' && t.phaseT > 0.3) && n++ < 60) d.step(1 / 30); const pg = d.penguin.root; const e = pg.rotation; const up = pg.up.clone().applyQuaternion(pg.quaternion); const out = { buck: t.buck, upY: +new pg.position.constructor(0, 0, 1).applyQuaternion(pg.quaternion).y.toFixed(2), pose: t.pose?.() }; window.__poll0 = poll0; return out; }, first);
    info.push(st);
    if (first) { seen.add(b); await snap('tseat-strike-' + b + '-side', side); await snap('tseat-strike-' + b + '-back', back); }
    await page.evaluate(() => { const d = window.__dive, t = window.__ch3.parts.tame; let n = 0; while (t.state === 'strike' && n++ < 60) d.step(1 / 30); d.input.poll = window.__poll0; });
  }
  console.log(JSON.stringify(info));
  L.summary(h);
};
