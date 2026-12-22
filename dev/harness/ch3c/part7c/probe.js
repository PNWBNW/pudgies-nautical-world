const L = require('../part7/lib.js');
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await L.gotoWV(page, h, L.seed7());
  await L.dive(page, 'snorkel');
  const o = await page.evaluate(() => {
    const w = window.__dive.world, c = window.__ch3, Lm = c.C.L, f = (x, z) => -w.floorDepth(x, z);
    const grid = (cx, cz, r, s) => { const rows = []; for (let z = cz - r; z <= cz + r; z += s) { const row = []; for (let x = cx - r; x <= cx + r; x += s) row.push(f(x, z).toFixed(1)); rows.push(z + ': ' + row.join(' ')); } return rows; };
    const sol = (x, y, z) => w.isSolid ? w.isSolid(new (window.__dive.P.pos.constructor)(x, y, z)) : null;
    return { pier: Lm.pier, key: Lm.saddleKey, barn: Lm.wetBarn, cr3: Lm.corrals[2],
      gPier: grid(-33, -52, 6, 1.5), gKey: grid(0, 30, 8, 2), gCr3: grid(42, -92, 12, 3),
      spots: c.parts.cowboys.SPOTS, solidHat: [sol(-33, -0.5, -52.8), sol(-33, -0.5, -50)],
      k: c.parts.cowboys.folk.hattie.top };
  });
  console.log(JSON.stringify(o, null, 1));
};
