// where each snail is: kind of place, depth under the surface, height over the floor, fallback or worked out; sizes
const L = require('./lib.js');
module.exports = async (page, h) => {
  const { check } = L;
  await page.setViewportSize({ width: 844, height: 390 });
  await L.gotoWV(page, h, L.seedV('grapes'));
  await L.dive(page, 'snorkel');
  const r = await page.evaluate(() => {
    const d = window.__dive, W = d.world, S = window.__ch3.parts.snails, Lm = W.landmarks;
    const hints = Lm.snailSpots;
    const out = S.spots.map((s, i) => {
      const surf = W.surfaceAt(new s.up.constructor(s.x, 0, s.z));
      const fl = -W.floorDepth(s.x, s.z);
      const sd = W.solidDist ? W.solidDist(new s.up.constructor(s.x, s.y, s.z)) : null;
      const pool = (Lm.pools || []).map((p, k) => ({ k, d: Math.hypot(p.x - s.x, p.z - s.z) - p.r })).sort((a, b) => a.d - b.d)[0];
      const flat = (Lm.flats || []).map((f) => ({ id: f.id, d: Math.hypot(f.x - s.x, f.z - s.z) - f.r })).sort((a, b) => a.d - b.d)[0];
      return { id: s.id, x: +s.x.toFixed(1), y: +s.y.toFixed(2), z: +s.z.toFixed(1), hint: hints[i], up: [+s.up.x.toFixed(2), +s.up.y.toFixed(2), +s.up.z.toFixed(2)], surf, floorY: +fl.toFixed(2), overFloor: +(s.y - fl).toFixed(2), solidDist: sd && +sd.toFixed(3), pool, flat, size: s.size, barn: s.barn,
        isHint: Math.abs(s.x - hints[i].x) < 0.01 && Math.abs(s.z - hints[i].z) < 0.01 };
    });
    return { out, wb: S.wbabies.length, slugs: S.slugSpots.length, corrals: (Lm.corrals || []).length, tank: S.TANK, spawn: Lm.spawn, key: Lm.saddleKey, barn: Lm.wetBarn && { pocket: Lm.wetBarn.pocket, door: Lm.wetBarn.door, y: Lm.wetBarn.y } };
  });
  for (const o of r.out) console.log(JSON.stringify(o));
  console.log(JSON.stringify({ wb: r.wb, slugs: r.slugs, corrals: r.corrals, tank: r.tank, spawn: r.spawn, key: r.key, barn: r.barn }));
  check('8 snails', r.out.length === 8);
  check('none placed at the bare hint (all worked out on the rock)', r.out.every((o) => !o.isHint), r.out.filter((o) => o.isHint).map((o) => o.id).join());
  check('all within 6 m of the top', r.out.every((o) => o.y > -6), r.out.map((o) => o.y).join());
  check('old wanderer 6 babies, 12 slugs', r.wb === 6 && r.slugs === 12, `${r.wb} ${r.slugs}`);
  L.summary(h);
};
