const L = require('../lib.js');
module.exports = async (page, h) => {
  await L.gotoWV(page, h, L.seed7());
  await L.dive(page, 'snorkel'); await L.setup(page);
  const r = await page.evaluate(() => {
    const d = window.__dive, W = d.world, SOL = W.solids.withRocks || W.solids, m = window.__ch3.parts.mend, f1 = m.route[1], f0 = m.route[0];
    const out = [];
    const a = { x: -54, z: -55 };
    for (let t = 0; t <= 6; t += 0.5) { const dx = f1.x - a.x, dz = f1.z - a.z, l = Math.hypot(dx, dz); const x = a.x + dx / l * t, z = a.z + dz / l * t; out.push([t, +x.toFixed(1), +z.toFixed(1), +SOL.dist(x, -0.35, z).toFixed(2), +SOL.dist(x, -0.8, z).toFixed(2), +(-W.floorDepth(x, z)).toFixed(2), W.surfaceAt({ x, y: -0.35, z })]); }
    // and the straight line from above the door to f1: the closest approach to solids
    const s = { x: -56.5, z: -50 }; let minD = 9, at = null;
    for (let t = 0; t <= Math.hypot(f1.x - s.x, f1.z - s.z); t += 0.25) { const l = Math.hypot(f1.x - s.x, f1.z - s.z), x = s.x + (f1.x - s.x) / l * t, z = s.z + (f1.z - s.z) / l * t; const dd = SOL.dist(x, -0.35, z); if (dd < minD) { minD = dd; at = [+x.toFixed(1), +z.toFixed(1)]; } }
    return { f0, f1, out, line: { minD: +minD.toFixed(2), at } };
  });
  console.log(JSON.stringify(r));
};
