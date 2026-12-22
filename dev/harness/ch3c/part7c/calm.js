// Part 7c: prefers-reduced-motion keeps the folk still: those treading water float without a bob or a stroke, the
// swimmers below hang still, and still come up to talk (the rise is how you reach them, not a flourish).
// node harness.js ch3c/part7c/calm.js [--mobile]
const L = require('../part7/lib.js');
module.exports = async (page, h) => {
  const mobile = process.argv.includes('--mobile');
  if (!mobile) await page.setViewportSize({ width: 844, height: 390 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const step of ['arrive', 'mend']) {
    const save = step === 'mend' ? L.seed7() : L.seedStep('arrive', { talked: ['hello', 'hattie', 'dusty'] });
    if (step === 'arrive') await L.gotoWV(page, h, save); else { await page.evaluate((s) => localStorage.setItem('deep-breath-v1', JSON.stringify(s)), save); await page.reload(); await L.ready(page); await page.waitForTimeout(300); }
    await L.dive(page, 'snorkel');
    await L.setup(page);
    const o = await page.evaluate(() => {
      const d = window.__dive, P = d.P, B = window.__b, c3 = window.__ch3, cb = c3.parts.cowboys, V = B.V;
      const o = { calm: c3.C.calm() };
      // far from everyone, at the top, still
      P.pos.set(-98, -0.4, -130); P.vel.set(0, 0, 0); for (let i = 0; i < 30 * 4; i++) B.tick();
      const snap = () => Object.fromEntries(cb.list.filter((f) => f.on && !f.rider).map((f) => [f.id, [...f.mesh.position.toArray(), f.mesh.rotation.x, f.mesh.rotation.z, ...(f.infl || [0, 0])]]));
      const a = snap(); for (let i = 0; i < 30 * 2; i++) B.tick(); const b = snap();
      o.still = Object.fromEntries(Object.keys(a).map((k) => [k, Math.max(...a[k].map((x, i) => Math.abs(x - b[k][i])))]));
      // and a swimmer still comes up when you are at the top close by (then floats still there)
      const id = c3.ch3.s.step === 'mend' ? 'barnaby' : 'pip', f = cb.folk[id];
      P.pos.set(f.spot.x - 3, -0.4, f.spot.z - 2); P.vel.set(0, 0, 0); for (let i = 0; i < 30 * 4; i++) B.tick();
      o.up = { id, u: f.u, pose: f.pose, word: c3.C.act.word };
      const c = [...f.mesh.position.toArray(), ...f.infl]; for (let i = 0; i < 30; i++) B.tick(); const e = [...f.mesh.position.toArray(), ...f.infl];
      o.upStill = Math.max(...c.map((x, i) => Math.abs(x - e[i])));
      return o;
    });
    console.log(step, JSON.stringify(o));
    L.check(`${step}: reduced motion is on`, o.calm, '');
    L.check(`${step}: every one of the folk out of the saddle is perfectly still (no bob, no strokes)`, Object.values(o.still).length >= 5 && Object.values(o.still).every((x) => x < 1e-6), JSON.stringify(o.still));
    L.check(`${step}: a swimmer still comes up to talk, and floats still at the top`, o.up.u === 1 && o.up.pose === 'tread' && o.up.word === 'TALK' && o.upStill < 1e-6, JSON.stringify(o));
  }
  L.summary(h);
};
