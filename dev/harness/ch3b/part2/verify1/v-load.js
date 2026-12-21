// What each map fetches (chapter three's code only on Waterville) and how long each takes to be ready.
const V = require('./vlib.js');
module.exports = async (page, h) => {
  const reqs = []; page.on('request', (r) => reqs.push(new URL(r.url()).pathname));
  for (const m of ['reef', 'rime', 'waterville']) {
    await V.seed(page, h, V.REAL, m);
    reqs.length = 0;
    const t0 = Date.now();
    await page.goto(h.url); await V.ready(page);
    const ms = Date.now() - t0;
    const js = reqs.filter((p) => p.startsWith('/js/')).map((p) => p.slice(4));
    console.log(m, 'ready in', ms, 'ms;', js.length, 'modules');
    const ch3 = js.filter((f) => /chapter3|stills|blubberbay/.test(f));
    if (m === 'waterville') V.check('Waterville loads chapter3.js', ch3.includes('chapter3.js'), ch3.join());
    else V.check(`the ${m} never fetches chapter three's code`, ch3.length === 0, ch3.join());
    await page.click('#start'); await page.waitForTimeout(800);
  }
  V.summary(h, 'v-load');
};
