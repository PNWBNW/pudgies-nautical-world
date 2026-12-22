const L = require('../part8/lib.js');
module.exports = async (page, h) => {
  await L.gotoWV(page, h, L.seed6('graze', { talked: ['hello', 'hattie', 'dusty'], seenOpening: true }));
  await L.dive(page, 'snorkel');
  const o = await page.evaluate(() => {
    const w = window.__dive.world, Lm = w.landmarks, r = (v) => +(+v).toFixed(2);
    const T = w.reef?.T || {};
    const out = { barn: Lm.wetBarn, reefKeys: Object.keys(T).map((k) => [k, T[k].n, !!T[k].pos, T[k].pos ? T[k].pos.length : 0]), corrals: Lm.corrals };
    out.barnMasses = w.solids.masses.filter((m) => m.sphere && Math.hypot(m.sphere.center.x + 47, m.sphere.center.z + 50) < 12).map((m) => [m.name, r(m.sphere.center.x), r(m.sphere.center.y), r(m.sphere.center.z), r(m.sphere.radius)]);
    // scan a vertical line inside the barn for solid tops
    const V = window.__dive.P.pos.constructor; const tops = [];
    for (let x = -52.5; x <= -41.5; x += 0.5) for (let z = -54.5; z <= -45.5; z += 0.5) { for (let y = -1; y > -6; y -= 0.05) { if (w.solidDist(new V(x, y, z)) < 0) { if (y > -5.6) tops.push([x, z, r(y)]); break; } } }
    out.tops = tops;
    if (T.staghorn) { const t = T.staghorn; out.sample = Array.from(t.posA.slice(0, 12)).map(r); }
    return out;
  });
  console.log(JSON.stringify(o.barn)); console.log(JSON.stringify(o.reefKeys)); console.log(JSON.stringify(o.corrals)); console.log(JSON.stringify(o.barnMasses)); console.log(JSON.stringify(o.sample));
  console.log(o.tops.map((t) => t.join(',')).join(' '));
};
