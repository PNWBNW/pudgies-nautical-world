// fix1 probe: candidate spots for Ma Hattie at the line. For each (metres before the line, lat): where, the depth,
// how far to the arch's north post, the barn/pier, the nearest grid slot, and the shallowest floor within 15 m round her
// (anything that breaks the surface 3 to 15 m behind her, seen from 1-2 m deep, sits under her feet).
const L = require('../lib.js');
module.exports = async (page, h) => {
  await L.gotoWV(page, h, L.seedDone()); await L.dive(page, 'snorkel'); await L.setup(page); await page.waitForTimeout(300);
  const rows = await page.evaluate(() => {
    const D = window.__ch3.parts.derby, w = window.__dive.world, LEN = D.LEN;
    const post = { x: -51.76, z: -34.43 }, out = [];
    const rectD = (x, z, x0, x1, z0, z1) => Math.hypot(Math.max(x0 - x, 0, x - x1), Math.max(z0 - z, 0, z - z1));
    for (const back of [3, 5, 7, 9, 11, 13, 15]) for (const lat of [9.3, 10.5, 12, 13.5, 15]) {
      const p = D.posAt(LEN - back, lat), dep = w.floorDepth(p.x, p.z);
      let shallow = 99; for (let a = 0; a < 24; a++) for (const r of [5, 10, 15]) shallow = Math.min(shallow, w.floorDepth(p.x + Math.sin(a / 24 * 6.283) * r, p.z + Math.cos(a / 24 * 6.283) * r));
      const grid = Math.min(...D.gridAt.map((g) => Math.hypot(g.x - p.x, g.z - p.z)));
      out.push({ back, lat, x: +p.x.toFixed(1), z: +p.z.toFixed(1), depth: +dep.toFixed(2), post: +Math.hypot(p.x - post.x, p.z - post.z).toFixed(1), barnPier: +Math.min(rectD(p.x, p.z, -53, -41, -55, -45), rectD(p.x, p.z, -58, -21, -51.5, -48.5)).toFixed(1), grid: +grid.toFixed(1), shallow15: +shallow.toFixed(2) });
    }
    return { LEN, line: D.lineSpot, rows: out };
  });
  console.log('LINE', JSON.stringify(rows.line));
  for (const r of rows.rows) console.log('SPOT', JSON.stringify(r));
  L.check('(probe) ran', rows.rows.length > 0);
  L.summary(h);
};
