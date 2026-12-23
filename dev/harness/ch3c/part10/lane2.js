const L = require('../part8/lib.js');
module.exports = async (page, h) => {
  await L.gotoWV(page, h, L.seed8({ derbyWon: true, done: true, helpedAbe: true }, 1, 'done'));
  await L.dive(page, 'snorkel');
  const o = await page.evaluate(() => {
    const d = window.__dive, w = d.world, D = window.__ch3.parts.derby;
    const ln = D.LANES[0], out = [];
    const wOf = (x, z) => { const rx = x - ln.ax, rz = z - ln.az; return { u: (rx * ln.ux + rz * ln.uz) / ln.ch, w: rx * ln.uz - rz * ln.ux }; };
    for (let s0 = 78; s0 <= 120; s0 += 6) for (let s1 = 180; s1 <= 222; s1 += 6) {
      const a = D.posAt(s0, 0), b = D.posAt(s1, 0), dx = b.x - a.x, dz = b.z - a.z, ch = Math.hypot(dx, dz);
      let minW = 1e9, maxW = -1e9, minCourse = 1e9, inForest = 0, n = 0, minFloor = 1e9, maxAbsW = 0;
      for (let u = 0.15; u <= 0.85; u += 0.05) {
        const x = a.x + dx * u, z = a.z + dz * u, q = wOf(x, z), pj = D.project(x, z, s0 + (s1 - s0) * u);
        minW = Math.min(minW, q.w); maxW = Math.max(maxW, q.w); minCourse = Math.min(minCourse, pj.d); n++;
        if (Math.abs(q.w) > 2.4 && Math.abs(q.w) < 11.5) inForest++;
        minFloor = Math.min(minFloor, w.floorDepth(x, z));
      }
      out.push([s0, s1, +ch.toFixed(1), +((s1 - s0) - ch).toFixed(1), +minW.toFixed(1), +maxW.toFixed(1), +minCourse.toFixed(1), inForest + '/' + n, +minFloor.toFixed(2)]);
    }
    return { lane0: { s0: ln.s0, s1: ln.s1, ch: ln.ch, save: ln.s1 - ln.s0 - ln.ch, f0: ln.f0, f1: ln.f1 }, out };
  });
  console.log(JSON.stringify(o.lane0));
  for (const r of o.out) console.log(r.join('\t'));
};
