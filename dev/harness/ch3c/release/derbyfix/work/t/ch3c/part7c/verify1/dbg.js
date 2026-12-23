const L = require('../../part7/lib.js');
const scan = require('./scan.js');
module.exports = async (page, h) => {
  await L.gotoWV(page, h, L.seedStep('arrive', { talked: [] }));
  await L.dive(page, 'snorkel');
  await page.waitForFunction(() => window.__ch3 && window.__ch3.parts && window.__ch3.parts.cowboys, null, { timeout: 60000 });
  await L.setup(page);
  await page.evaluate(scan.install);
  console.log(await page.evaluate(() => { const S = window.__vs, B = window.__b; S.scan(); let t0 = performance.now(); for (let i = 0; i < 10; i++) S.scan(); const a = (performance.now() - t0) / 10; t0 = performance.now(); for (let i = 0; i < 30; i++) B.tick(); const b = (performance.now() - t0) / 30;
    const cb = window.__ch3.parts.cowboys; const nv = cb.list.filter(f=>f.on).map(f => f.mesh.geometry.attributes.position.count + f.near.geometry.attributes.position.count);
    const w = window.__dive.world, V = B.V, v = new V(1,-2,3); t0 = performance.now(); for (let i = 0; i < 10000; i++) w.isSolid(v); const c = (performance.now() - t0) / 10000; t0 = performance.now(); for (let i = 0; i < 10000; i++) w.floorDepth(i * 0.01, 3); const e = (performance.now() - t0) / 10000;
    return { scanMs: a, tickMs: b, nv, isSolidMs: c, floorMs: e }; }));
};
