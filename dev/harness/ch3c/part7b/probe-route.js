const L = require('./lib.js');
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await L.gotoWV(page, h, L.seed7());
  await L.dive(page, 'snorkel');
  const r = await page.evaluate(() => {
    const c = window.__ch3, C = c.C, W = C.world, SOL = W.solids.withRocks || W.solids, wb = C.L.wetBarn, cr = C.L.corrals.find((k) => k.id === 3);
    const fy = (x, z) => -window.__dive.world.floorDepth?.(x, z);
    const out = { door: wb.door, marlow: C.L.marlow, rows: [] };
    const grid = [];
    for (let z = -44; z >= -100; z -= 4) { let row = ''; for (let x = -66; x <= 50; x += 3) { const d = SOL.dist(x, -0.4, z); row += d < 0.6 ? '#' : d < 2 ? '+' : '.'; } grid.push(z + ' ' + row); }
    out.grid = grid;
    return out;
  });
  console.log(JSON.stringify({ door: r.door, marlow: r.marlow }));
  console.log('x from -66 step 3');
  console.log(r.grid.join('\n'));
};
