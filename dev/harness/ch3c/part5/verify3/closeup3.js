// verify3/closeup3.js — close-ups through a free camera (after the game's step, the ink pass re-rendered from here):
// the grazing visitor calm / half / near-full alarm, front-three-quarter; a herd stallion idling (4 frames); a ripe and
// a young cluster; the bait pile. 1280x720, HUD hidden.
const L = require('./v3.js');
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  const S = L.SHOTS + '/';
  await L.gotoWV(page, h, L.seed('catch', { grapes: 6 }));
  await L.dive(page, 'snorkel');
  await L.setup(page);
  await page.evaluate(() => document.getElementById('hud')?.classList.add('hidden'));
  await page.evaluate(() => {
    const d = window.__dive, P = d.P, Q = window.__q, g = window.__ch3.parts.grapes, sn = window.__ch3.parts.sneak;
    const lip = g.lips[1][4];
    for (let k = 0; k < 4; k++) { P.pos.set(lip.x - lip.dx * 0.5, -0.4, lip.z - lip.dz * 0.5); P.vel.set(0, 0, 0); d.step(1 / 30); }
    g.drop(P); g.drop(P); g.drop(P); g.drop(P);
    for (let k = 0; k < 4; k++) { P.pos.set(lip.x - lip.dx * 9, -0.35, lip.z - lip.dz * 9); d.step(1 / 30); }
    if (!sn.visit) sn.arriveNow(0.05);
    Q.run(16, () => sn.visit && sn.visit.state === 'graze'); Q.run(1);
    window.__cam = (target, off, steps = 1, fix) => {   // park the penguin hidden 9 m back, step, then re-render from target+off
      const V = P.pos.constructor;
      for (let k = 0; k < steps; k++) { P.pos.set(lip.x - lip.dx * 9, -0.35, lip.z - lip.dz * 9); P.vel.set(0, 0, 0); P.air = 30; if (fix) fix(); d.step(1 / 30); }
      const t = typeof target === 'function' ? target() : target;
      d.camera.position.set(t.x + off[0], t.y + off[1], t.z + off[2]); d.camera.lookAt(t.x, t.y, t.z); d.camera.updateMatrixWorld();
      d.ink.render(); window.__png = d.renderer.domElement.toDataURL('image/png');
    };
  });
  const shot = async (n) => { const b64 = await page.evaluate(() => window.__png.split(',')[1]); require('fs').writeFileSync(S + n + '.png', Buffer.from(b64, 'base64')); };
  for (const [n, al] of [['z-calm', 0], ['z-half', 0.5], ['z-high', 0.95]]) {
    await page.evaluate((al) => {
      const sn = window.__ch3.parts.sneak, h = sn.visit.h, V = h.pos.constructor;
      const yaw = h.yaw + 0.8, R = 3.6;
      window.__cam(() => new V(h.pos.x, h.pos.y + 0.5, h.pos.z), [Math.sin(yaw) * R, 0.9, Math.cos(yaw) * R], 40, () => { sn.visit.alarm = al; });
    }, al);
    await shot(n);
  }
  // herd stallion idling: 4 frames 0.3 s apart, side-on
  const coats = await page.evaluate(() => window.__ch3.parts.stallion.wild.map((x) => x.coat + ':' + x.state + ':' + (x.owner || '')));
  console.log('herd', JSON.stringify(coats));
  for (let i = 0; i < 4; i++) {
    await page.evaluate((i) => {
      const st = window.__ch3.parts.stallion, sn = window.__ch3.parts.sneak, d = window.__dive, P = d.P;
      const h = st.wild.find((x) => !x.owner && x.home === 2) || st.wild.find((x) => !x.owner);
      const V = h.pos.constructor;
      // stand near it so it is animated (it is hidden past FAR from the camera)
      for (let k = 0; k < 9; k++) { P.pos.set(h.pos.x + 12, -0.35, h.pos.z); P.vel.set(0, 0, 0); P.air = 30; d.step(1 / 30); }
      const yaw = h.yaw + Math.PI / 2, R = 4.2;
      d.camera.position.set(h.pos.x + Math.sin(yaw) * R, h.pos.y + 0.6, h.pos.z + Math.cos(yaw) * R); d.camera.lookAt(h.pos.x, h.pos.y + 0.4, h.pos.z); d.camera.updateMatrixWorld(); d.ink.render(); window.__png = d.renderer.domElement.toDataURL('image/png');
    }, i);
    await shot('z-herd-' + i);
  }
  // clusters: a ripe and a young one on flat 0
  await page.evaluate(() => {
    const d = window.__dive, P = d.P, g = window.__ch3.parts.grapes, V = P.pos.constructor;
    const y = g.clusters.find((c) => c.young && c.flat === 0);
    const r = g.clusters.filter((c) => c.ripe && c.flat === 0).sort((a, b) => Math.hypot(a.x - y.x, a.z - y.z) - Math.hypot(b.x - y.x, b.z - y.z))[0];
    for (let k = 0; k < 9; k++) { P.pos.set(y.x + 6, -0.35, y.z); P.vel.set(0, 0, 0); P.air = 30; d.step(1 / 30); }
    window.__cl = { y, r, d: Math.hypot(r.x - y.x, r.z - y.z) };
    const t = new V(y.x, y.y + 0.4, y.z);
    d.camera.position.set(y.x + 1.6, y.y + 1.2, y.z + 1.6); d.camera.lookAt(t); d.camera.updateMatrixWorld(); d.ink.render(); window.__png = d.renderer.domElement.toDataURL('image/png');
  });
  await shot('z-young');
  await page.evaluate(() => {
    const d = window.__dive, { r } = window.__cl, V = d.P.pos.constructor, t = new V(r.x, r.y + 0.4, r.z);
    d.camera.position.set(r.x + 1.6, r.y + 1.2, r.z + 1.6); d.camera.lookAt(t); d.camera.updateMatrixWorld(); d.ink.render(); window.__png = d.renderer.domElement.toDataURL('image/png');
  });
  await shot('z-ripe');
  L.summary(h);
};
