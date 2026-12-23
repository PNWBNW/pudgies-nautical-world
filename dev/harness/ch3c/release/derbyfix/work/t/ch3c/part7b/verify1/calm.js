// verify1: prefers-reduced-motion on mending day: the floats stand still and the beacon doesn't pulse; without it they bob
const L = require('../lib.js');
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  const probe = async (reduce) => {
    await page.emulateMedia({ reducedMotion: reduce ? 'reduce' : 'no-preference' });
    await L.gotoWV(page, h, L.seed7());
    await L.dive(page, 'snorkel'); await L.setup(page);
    return page.evaluate(() => {
      const d = window.__dive, P = d.P, B = window.__b, m = window.__ch3.parts.mend.meshes, x = m.route ? null : null;
      const route = window.__ch3.parts.mend.route, f = route[2];
      const snap = () => { const a = m.floats.instanceMatrix.array.slice(0, 16 * 3); return { a, op: m.beacon.material.opacity }; };
      B.bot = true; B.thr = 0;
      for (let i = 0; i < 240; i++) { P.pos.set(f.x - 20, -0.4, f.z); P.vel.set(0, 0, 0); P.air = 30; B.tick(); }
      const s1 = snap(); const ops = [];
      for (let i = 0; i < 60; i++) { P.pos.set(f.x - 20, -0.4, f.z); P.vel.set(0, 0, 0); P.air = 30; B.tick(); ops.push(m.beacon.material.opacity); }
      const s2 = snap(); B.bot = false;
      let dm = 0; for (let i = 0; i < s1.a.length; i++) dm = Math.max(dm, Math.abs(s1.a[i] - s2.a[i]));
      return { calm: window.__ch3.C.calm(), moved: +dm.toFixed(4), opRange: +(Math.max(...ops) - Math.min(...ops)).toFixed(4) };
    });
  };
  const r1 = await probe(true), r0 = await probe(false);
  console.log(JSON.stringify({ r1, r0 }));
  L.check(`reduced motion: the floats don't bob (${r1.moved}) and the beacon doesn't pulse (${r1.opRange})`, r1.calm && r1.moved < 1e-6 && r1.opRange < 1e-6);
  L.check(`without it they do (${r0.moved}, ${r0.opRange})`, !r0.calm && r0.moved > 0.005 && r0.opRange > 0.01);
  L.summary(h);
};
