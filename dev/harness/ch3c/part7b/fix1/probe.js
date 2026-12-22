// fix1: where the floats are, and what holds a surfaced swimmer at the barn's corners
const L = require('../lib.js');
module.exports = async (page, h) => {
  await L.gotoWV(page, h, L.seed7());
  await L.dive(page, 'snorkel'); await L.setup(page);
  const r = await page.evaluate(() => {
    const d = window.__dive, W = d.world, SOL = W.solids.withRocks || W.solids, m = window.__ch3.parts.mend, C = window.__ch3.C;
    const cr = C.L.corrals.find((k) => k.id === 3), wb = C.L.wetBarn, M = C.L.marlow;
    const hit = {};
    const at = (x, y, z) => { const dd = SOL.dist(x, y, z, hit); return [+dd.toFixed(2), hit.mass ? hit.mass.name : hit.boulder ? 'boulder' : null]; };
    const pts = { sw: at(-54, -0.35, -55), ne: at(-41, -0.35, -44), ne2: at(-40.5,-0.35,-44.5) };
    // ascii map of solids at the surface round the barn (y -0.35), '#' < 0.55 (a swimmer can't be there), '+' < 1.2
    const rows = [];
    for (let z = -36; z >= -72; z -= 1) { let s = ''; for (let x = -66; x <= -26; x += 1) { const dd = SOL.dist(x, -0.35, z); const f = m.route.findIndex((f) => Math.abs(f.x - x) < 0.5 && Math.abs(f.z - z) < 0.5); s += f >= 0 ? String(f) : dd < 0.55 ? '#' : dd < 1.2 ? '+' : (-W.floorDepth(x, z) > -1.4 ? ':' : '.'); } rows.push(String(z).padStart(4) + ' ' + s); }
    return { route: m.route.map((f) => [+f.x.toFixed(1), +f.z.toFixed(1)]), cr: [cr.x, cr.z, cr.r], wb, M, pts, rows };
  });
  console.log(JSON.stringify({ route: r.route, cr: r.cr, wb: r.wb, M: r.M, pts: r.pts }));
  console.log('x from -66 to -26'); console.log(r.rows.join('\n'));
};
