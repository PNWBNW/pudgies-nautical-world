const L = require('../../part7/lib.js');
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await L.gotoWV(page, h, L.seedStep('arrive', { talked: [] }));
  await L.dive(page, 'snorkel');
  await page.waitForFunction(() => window.__ch3 && window.__ch3.parts && window.__ch3.parts.cowboys, null, { timeout: 60000 });
  await L.setup(page);
  console.log(JSON.stringify(await page.evaluate(() => { const w = window.__dive.world, V = window.__b.V, v = new V(1, -1, 2); const T = (f) => { const t0 = performance.now(); for (let i = 0; i < 20000; i++) { v.set(-33 + (i % 100) * 0.01, -1 + (i % 7) * 0.1, -52 + (i % 13) * 0.01); f(); } return +((performance.now() - t0) / 20000 * 1000).toFixed(2) + 'us'; };
    return { floor: T(() => w.floorDepth(v.x, v.z)), solid: T(() => w.isSolid(v)), sdist: T(() => w.solidDist(v)), surf: T(() => w.surfaceAt(v)) }; })));
};
