// one of chapter three's files missing: the page still loads, the dive starts, the rest plays; no page errors
const { L } = require('./lib.js');
module.exports = async (page, h) => {
  for (const f of ['derby', 'talk', 'ch3story', 'cowboys', 'stallions', 'wvlife', 'tame']) { const pat = new RegExp('/js/' + f + '\\.js'); await page.route(pat, (r) => r.fulfill({ status: 404, body: 'no' }));
    const n0 = h.log.filter((l) => /pageerror/.test(l)).length; await L.gotoWV(page, h, L.seedStep('grapes', { talked: ['hello', 'hattie', 'dusty'] })); await L.dive(page, 'snorkel'); await page.waitForTimeout(900); await L.run(page, 3);
    const o = await page.evaluate(() => ({ mode: window.__dive.G.mode, parts: Object.entries(window.__ch3.parts).filter(([, v]) => v).length })); const e = h.log.filter((l) => /pageerror/.test(l)).slice(n0); L.check('without ' + f + '.js', o.mode === 'play' && !e.length, JSON.stringify(o) + e.join(' ').slice(0, 200)); await page.unroute(pat); }
  console.log('done');
};
