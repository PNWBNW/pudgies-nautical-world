const L = require('../../part7/lib.js');
const scan = require('./scan.js');
module.exports = async (page, h) => {
  await L.gotoWV(page, h, L.seedStep('arrive', { talked: [] }));
  await L.dive(page, 'snorkel');
  await page.waitForFunction(() => window.__ch3 && window.__ch3.parts && window.__ch3.parts.cowboys, null, { timeout: 60000 });
  await L.setup(page);
  await page.evaluate(scan.install);
  console.log(JSON.stringify(await page.evaluate(() => { const S = window.__vs, B = window.__b, w = window.__dive.world; const iso = w.isSolid, fd = w.floorDepth; let ns = 0, nf = 0;
    S.scan(); let t0 = performance.now(); for (let i = 0; i < 5; i++) S.scan(); const a = (performance.now() - t0) / 5;
    w.isSolid = () => { ns++; return false; }; t0 = performance.now(); for (let i = 0; i < 5; i++) S.scan(); const b = (performance.now() - t0) / 5;
    w.floorDepth = (x, z) => { nf++; return 5; }; t0 = performance.now(); for (let i = 0; i < 5; i++) S.scan(); const c = (performance.now() - t0) / 5;
    w.isSolid = iso; w.floorDepth = fd;
    return { full: a, noSolid: b, noSolidNoFloor: c, ns: ns / 10, nf: nf / 5 }; })));
};
