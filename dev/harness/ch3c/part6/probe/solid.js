const L = require('../lib.js');
module.exports = async (page, h) => {
  await L.gotoWV(page, h, L.seed6('catch'));
  await L.dive(page, 'snorkel');
  const r = await page.evaluate(async () => {
    const d = window.__dive, SOL = d.world.solids.withRocks || d.world.solids; const out = [];
    for (let s = 0; s <= 16; s += 1) { const x = -71.4 + s * 0.6, z = -60.7 + s * 0.8; out.push([x.toFixed(1), z.toFixed(1), SOL.dist(x, -1.5, z).toFixed(2), SOL.dist(x, -0.6, z).toFixed(2)]); }
    const names = (SOL.masses || d.world.solids.masses || []).filter((m) => m.sphere && m.sphere.center.distanceTo(new m.sphere.center.constructor(-70, -1.5, -59)) < m.sphere.radius + 2).map((m) => m.name);
    return { out, names, keys: Object.keys(SOL) };
  });
  console.log(JSON.stringify(r));
};
