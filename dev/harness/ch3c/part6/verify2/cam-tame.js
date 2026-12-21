// verify2: how the camera moves from the moment the jump lands through the first bursts (is it fixed while it bucks?)
const L = require('./vlib.js');
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await L.boot(page, h, L.seed6('catch', { trust: 0 }));
  const r = await L.ev(page, () => {
    const d = window.__dive, P = d.P, B = window.__b, c = window.__ch3, p = c.parts, C = c.C, tame = p.tame, cam = d.camera;
    const w = p.stallion.wild[1], wd = C.L.weeds[0];
    w.pos.set(wd.x + 4, Math.max(-3, wd.floor + 1.4), wd.z);
    for (let i = 0; i < 30; i++) { P.pos.set(w.pos.x - 3, w.pos.y + 0.5, w.pos.z); P.vel.set(0, 0, 0); P.yaw = 1.2; B.tick(); }
    c.ch3.setStep('tame'); tame.start(w, {});
    const out = []; const dir = new B.V();
    for (let i = 0; i < 30 * 12; i++) {
      B.tick();
      cam.getWorldDirection(dir);
      if (i % 3 === 0) out.push([+(i / 30).toFixed(1), tame.state, tame.buck || '', +(Math.atan2(dir.x, dir.z) * 57.3).toFixed(1), +(Math.asin(dir.y) * 57.3).toFixed(1), cam.position.toArray().map((v) => +v.toFixed(2)).join(','), +cam.fov.toFixed(1)]);
    }
    return out;
  });
  for (const row of r) console.log(row.join(' '));
  L.summary(h);
};
