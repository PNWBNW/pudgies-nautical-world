// From 12 story spots a slow turn on the snorkel (60 degrees a second, 5 s): when are 3 fish in view at once, and how many at most?
// Three goes at each spot. Runs on the base too (GAME_ROOT=.../release/base), for the numbers to compare.
const L = require('./lib.js');
module.exports = async (page, h) => {
  const mob = process.argv.includes('--mobile'); if (!mob) await page.setViewportSize({ width: 844, height: 390 }); else await page.setViewportSize({ width: 664, height: 390 });
  await L.gotoWV(page, h, L.seed7()); await L.dive(page); await L.setup(page); await L.eyes(page);
  const rows = [];
  for (const [name, x, y, z, fx, fz] of L.SPOTS) {
    const r = await page.evaluate(([x, y, z, fx, fz]) => {
      const d = window.__dive, P = d.P, out = [], dt = 1 / 30;
      const hold = (px, py, pz, yaw) => { P.pos.set(px, py, pz); P.vel.set(0, 0, 0); P.yaw = yaw; P.pitch = 0; P.air = P.airMax || 30; P.surfaced = false; d.step(dt); P.pos.set(px, py, pz); };
      for (let go = 0; go < 3; go++) {
        d.fish.reset(); const len = Math.hypot(x - fx, z - fz), yaw = Math.atan2(x - fx, z - fz);
        d.P.pos.set(fx, y, fz); d.fish.populate(fx, y, fz, yaw);
        for (let s = 0; s < 3; s += dt) hold(fx, y, fz, yaw);
        for (let s = 0; s < len; s += 6.5 * dt) hold(fx + (x - fx) * s / len, y, fz + (z - fz) * s / len, yaw);
        let first = null, most = 0, big = 0; const met = new Set(), kinds = new Set();
        for (let t = 0; t < 5; t += dt) {
          hold(x, y, z, yaw + t * Math.PI / 3); d.camera.updateMatrixWorld();
          const s = window.__seen(), n = s.fish.length + s.amb;
          for (const f of s.fish) { met.add(f); kinds.add(f.sp.id); }
          if (first === null && n >= 3) first = +t.toFixed(1);
          most = Math.max(most, n); big = Math.max(big, s.fish.length);
        }
        out.push({ first, most, big, met: met.size, kinds: kinds.size });
      }
      return out;
    }, [x, y, z, fx, fz]);
    rows.push([name, r]);
    console.log(name.padEnd(18), 'first 3 at', r.map((q) => q.first === null ? '-' : q.first + 's').join(' '), '| most at once', r.map((q) => q.most).join(' '), '| catchable at once', r.map((q) => q.big).join(' '), '| catchable met', r.map((q) => q.met).join(' '), '| kinds', r.map((q) => q.kinds).join(' '));
  }
  const all = rows.flatMap(([, r]) => r), avg = (k) => (all.reduce((n, q) => n + q[k], 0) / all.length).toFixed(1);
  console.log('AVERAGE most at once', avg('most'), 'catchable at once', avg('big'), 'catchable met', avg('met'), 'kinds', avg('kinds'), '; goes with 3 in view inside 5 s:', all.filter((q) => q.first !== null).length, 'of', all.length);
  if (L.SEA) L.check('three fish in view within 5 s, every spot, every go', all.every((q) => q.first !== null), '');
  L.summary && L.summary();
};
