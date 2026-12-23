// Old saves: a completed-chapter-2 save (and a chapter-1-only save, and an empty one) load in ch3-build exactly as in the live
// game (deep-dive): same title map, same bytes in storage after the title and after a short snorkel dive + save.
const { devices } = require('playwright');
const fs = require('fs'), path = require('path');
const V = require('./vlib.js');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png' };
async function run(browser, ROOT, save, map) {
  const context = await browser.newContext({ ...devices['iPhone 13'], viewport: { width: 844, height: 390 } });
  await context.route(V.ORIGIN + '/**', async (route) => {
    let p = decodeURIComponent(new URL(route.request().url()).pathname); if (p === '/') p = '/index.html';
    const f = path.join(ROOT, p);
    if (!f.startsWith(ROOT) || !fs.existsSync(f)) return route.fulfill({ status: 404, body: 'nf' });
    route.fulfill({ status: 200, contentType: TYPES[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) });
  });
  const page = await context.newPage(); const errs = [], reqs = [];
  page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  page.on('request', (r) => reqs.push(new URL(r.url()).pathname));
  await page.addInitScript(() => { Math.random = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })(); });
  if (save) await V.seed(page, save, map); else { await page.goto(V.ORIGIN + '/style.css'); await page.evaluate(() => localStorage.clear()); }
  await page.goto(V.ORIGIN + '/index.html');
  await page.waitForFunction(() => window.__dive && document.querySelector('.map-card'), null, { timeout: 90000 }); await page.waitForTimeout(1000);
  const title = await page.evaluate(() => ({ map: window.__dive.mapId, ls: JSON.stringify(Object.keys(localStorage).sort().map((k) => [k, localStorage.getItem(k)])) }));
  await page.tap('#start'); await page.waitForTimeout(800);
  await page.evaluate(() => { const d = window.__dive; for (let i = 0; i < 120; i++) d.step(1 / 60); d.save(); });
  const after = await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('deep-breath-v1')); return { mode: window.__dive.G.mode, s }; });
  await context.close();
  return { title, after, errs, ch3code: reqs.filter((p) => /stills|blubberbay/.test(p)) };
}
module.exports = async (page0, h) => {
  const { ok } = V;
  const saves = { ch2done: [V.ch2DoneSave(), 'rime'], ch1only: [{ score: 10, shells: 1, outfit: 'snorkel', story: { step: 5, done: true, hints: 0 }, counts: {}, records: {}, firstDepth: {}, seen: {} }, 'reef'], empty: [null, null] };
  for (const [name, [save, map]] of Object.entries(saves)) {
    const a = await run(h.browser, '/home/user/deep-dive', save, map), b = await run(h.browser, '/home/user/ch3-build', save, map);
    ok(a.title.map === b.title.map, `${name}: same title map (${b.title.map})`);
    ok(a.title.ls === b.title.ls, `${name}: storage after title load byte-identical to the live game`);
    const strip = (s) => { const c = JSON.parse(JSON.stringify(s)); delete c.time; delete c.lastPlayed; return c; };
    const ja = JSON.stringify(strip(a.after.s)), jb = JSON.stringify(strip(b.after.s));
    ok(ja === jb, `${name}: save after a dive + save identical to the live game`, ja === jb ? '' : `\n live ${ja.slice(0, 400)}\n ch3  ${jb.slice(0, 400)}`);
    if (name === 'ch2done') ok(JSON.stringify(b.after.s.ch2) === JSON.stringify(save.ch2) && JSON.stringify(b.after.s.relics) === JSON.stringify(save.relics) && b.after.s.outfit === 'snorkel', 'ch2done: ch2 and relics byte-identical, snorkel kept');
    ok(b.after.mode === 'play', `${name}: dive runs (mode ${b.after.mode})`);
    ok(b.errs.length === 0 && a.errs.length === 0, `${name}: no errors`, JSON.stringify(b.errs));
    ok(b.ch3code.length === 0, `${name}: no chapter-3 code fetched`);
  }
  V.finish('OLDSAVE');
};
