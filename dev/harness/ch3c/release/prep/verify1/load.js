// how chapter three's files are asked for with 100 ms a trip: together or one by one; time till the title answers
const { L } = require('./lib.js');
module.exports = async (page, h) => {
  const at = {}; let t0; page.on('request', (r) => { const m = /\/js\/(\w+)\.js/.exec(r.url()); if (m && t0) at[m[1]] = Date.now() - t0; });
  await L.seed(page, h, L.seedStep('grapes'), 'waterville');
  await page.route('**/*', async (r) => { await new Promise((q) => setTimeout(q, 100)); await r.fallback(); });
  t0 = Date.now(); await page.goto(h.url); await L.ready(page);
  const P = ['ch3story', 'talk', 'cowboys', 'grapes', 'stallions', 'sneak', 'tame', 'ride', 'care', 'mend', 'derby', 'wvlife'].map((k) => [k, at[k]]); console.log(JSON.stringify(P)); const v = P.map((p) => p[1]).filter(Boolean);
  console.log('spread', Math.max(...v) - Math.min(...v), 'ready', Date.now() - t0); console.log('order', await page.evaluate(() => Object.keys(window.__ch3.parts).join()));
  L.summary(h);
};
