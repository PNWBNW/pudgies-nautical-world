// "Or leap out and meet it in the sky!": can it be done? A gang goes for fun; the diver, 5 to 10 m off to the side, rising, presses DASH once, at each of many moments.
const L = require('./lib.js');
module.exports = async (page, h) => {
  await L.gotoWV(page, h, L.seed7()); await L.dive(page); await L.setup(page);
  const r = await page.evaluate(() => { const d = window.__dive, P = d.P, b = window.__b, o = { tries: 0, leaps: 0, caught: 0, by: {} }; d.G.paused = false;
    for (const ahead of [4, 7, 10]) for (const side of [4, 6, 8]) for (let press = 0; press < 100; press += 10) {
      d.fish.reset(); d.fish.spawnAt('skipper', -104, 0.7, -100, [0.3, 1.8], 6); const m = d.fish.fish.filter((f) => f.sp.id === 'skipper'), g = m[0].group; P.leap = null; P.dashT = 0; P.cool = 0;
      for (const f of m) { f.state = 'run'; f.t = 0.35 + f.slot * 0.2; f.fun = true; f.goX = 1; f.goZ = 0; } g.scattered = true; g.funT = 9;
      P.pos.set(-104 + ahead, -1.6, -100 - side); P.vel.set(0, 1.5, 0); P.yaw = 0; P.pitch = 0.6; P.air = 20; const n0 = d.G.counts.skipper; let leapt = false; b.bot = true; b.thr = 0.3; o.tries++;
      for (let k = 0; k < 220; k++) { P.yaw = P.leap ? P.yaw : 0; if (!P.leap && !leapt) { P.pitch = 0.6; P.pos.x = -104 + ahead; P.pos.z = -100 - side; P.pos.y = -1.2; P.vel.set(0, 1.5, 0); } const st = d.input.state; if (k === press) { st.a.pressed = st.a.down = true; } if (k === press + 2) { st.a.down = false; st.a.released = true; } b.tick(1 / 60); if (P.leap) leapt = true; if (leapt && !P.leap) break; if (k > press + 20 && !leapt) break; }
      b.bot = false; if (leapt) o.leaps++; const c = d.G.counts.skipper - n0; if (leapt && c > 0) { o.caught++; const q = ahead + '/' + side; o.by[q] = (o.by[q] || 0) + 1; } }
    return o; });
  L.check('one can be met in the air on a leap', r.caught > 0, JSON.stringify(r)); L.summary(h);
};
