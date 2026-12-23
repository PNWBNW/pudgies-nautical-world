const L = require('../../part7/lib.js');
module.exports = async (page, h) => {
  await L.gotoWV(page, h, L.seedStep('grapes', { talked: ['hello', 'hattie', 'dusty'] }));
  await L.dive(page, 'snorkel');
  await page.waitForFunction(() => window.__ch3 && window.__ch3.parts && window.__ch3.parts.cowboys, null, { timeout: 60000 });
  console.log(JSON.stringify(await page.evaluate(() => { const w = window.__dive.world, so = w.solids, out = [];
    for (const [x, y, z] of [[-7.8, -0.51, 41.78], [-7.8, -0.45, 41.63], [-7.8, -0.3, 41.7], [-7.8, -0.1, 41.7]]) { const hit = {}; const dd = so ? so.dist(x, y, z, hit) : null; out.push({ x, y, z, dist: dd, mass: hit.mass ? (hit.mass.name || hit.mass.kind || 'mass') : null, boulder: !!hit.boulder, floor: -w.floorDepth(x, z) }); }
    const K = window.__ch3.C.L.saddleKey; out.push({ key: K });
    return out; })));
};
