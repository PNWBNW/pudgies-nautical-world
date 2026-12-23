// fix1 probe: for candidate line spots, which of 16 sides (where you are, seen from her) put something that stands in
// or breaks the water right behind her within 30 m: the arch posts, the Wet Barn (its roof is at her feet's depth), the
// pier's pilings. Prints per spot: depth, and for each bad side the first thing hit and how far behind her.
const L = require('../lib.js');
module.exports = async (page, h) => {
  await L.gotoWV(page, h, L.seedDone()); await L.dive(page, 'snorkel'); await L.setup(page); await page.waitForTimeout(300);
  const out = await page.evaluate(() => {
    const D = window.__ch3.parts.derby, w = window.__dive.world, LEN = D.LEN;
    const posts = [{ x: -51.76, z: -34.43, r: 0.4, n: 'post' }, { x: -60.24, z: -45.57, r: 0.4, n: 'post2' }];
    const inRect = (x, z, x0, x1, z0, z1) => x > x0 && x < x1 && z > z0 && z < z1;
    const res = [];
    for (const back of [-10, -8, -6, -4, -2, 0, 2, 4, 6, 8, 10, 12]) for (const lat of [6, 8, 10, 12, 14, 16]) {
      const p = D.posAt(LEN - back, lat), dep = w.floorDepth(p.x, p.z);
      if (dep < 3) continue;
      const bad = [];
      for (let i = 0; i < 16; i++) {
        const a = i / 16 * Math.PI * 2, vx = Math.sin(a), vz = Math.cos(a);   // you are at her + v * d; behind her is -v
        let hit = null;
        for (let t = 0.5; t < 30 && !hit; t += 0.25) {
          const x = p.x - vx * t, z = p.z - vz * t;
          for (const q of posts) if (Math.hypot(x - q.x, z - q.z) < q.r + 0.3) hit = q.n + '@' + t;
          if (!hit && inRect(x, z, -53, -41, -55, -45)) hit = 'barn@' + t;
          if (!hit && inRect(x, z, -58.3, -21, -51.6, -48.4)) hit = 'pier@' + t;
        }
        if (hit) bad.push(['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'][i] + ':' + hit);
      }
      const grid = Math.min(...D.gridAt.map((g) => Math.hypot(g.x - p.x, g.z - p.z)));
      res.push({ back, lat, x: +p.x.toFixed(1), z: +p.z.toFixed(1), depth: +dep.toFixed(2), grid: +grid.toFixed(1), nbad: bad.length, bad: bad.join(' ') });
    }
    return res;
  });
  for (const r of out) console.log('S', JSON.stringify(r));
  L.check('(probe) ran', out.length > 0);
  L.summary(h);
};
