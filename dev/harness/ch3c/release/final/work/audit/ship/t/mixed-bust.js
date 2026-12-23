// A returning player's browser: some files from the OLD game (still cached), the rest from the new one
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const R = '/tmp/claude-0/s/926375762468/scratchpad/', L = require(R + 'ch3c/part10/lib.js');
const NEW = R + 'ch3c/release/final/work/audit/ship/bust', OLD = '/home/user/deep-dive', O = 'https://fan.example', SH = R + 'ch3c/release/final/work/audit/ship/shots/bust-';
const T = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.woff2': 'font/woff2' };
const oldJs = fs.readdirSync(OLD + '/js').map((f) => 'js/' + f), RIME = ['js/rime.js', 'js/chapter2.js', 'js/ch2story.js', 'js/pups.js', 'js/clam.js', 'js/ch2state.js'];
const changed = [...oldJs, 'style.css'].filter((f) => fs.existsSync(NEW + '/' + f) && !fs.readFileSync(NEW + '/' + f).equals(fs.readFileSync(OLD + '/' + f)));
const cases = [['new index.html, every old file cached', 'reef', (f) => f !== 'index.html'], ['old index.html, new files', 'reef', (f) => f === 'index.html'], ['old index.html + old style, new js', 'reef', (f) => f === 'index.html' || f === 'style.css'],
  ['new index.html, old files, on the Rime Coast', 'rime', (f) => f !== 'index.html'], ['all new but the Rime-only files', 'rime', (f) => RIME.includes(f)]];
if (process.env.EACH) { cases.length = 0; for (const f of changed) cases.push(['only ' + f + ' old', RIME.includes(f) ? 'rime' : 'reef', (g) => g === f]); }
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); let k = 0;
  for (const [name, map, old] of cases) {
    const c = await b.newContext({ viewport: { width: 844, height: 390 } }), page = await c.newPage(), errs = [];
    page.on('pageerror', (e) => errs.push(e.message.slice(0, 160)));
    await c.route('**/*', (r) => { const u = new URL(r.request().url()); if (u.origin !== O) return r.abort(); const f = u.pathname.slice(1) || 'index.html', p = (!u.search && old(f) && fs.existsSync(OLD + '/' + f) ? OLD : NEW) + '/' + f; if (!fs.existsSync(p)) return r.fulfill({ status: 404, body: '' }); r.fulfill({ contentType: T[path.extname(f)] || 'text/plain', body: fs.readFileSync(p) }); });
    if (map === 'rime') await page.addInitScript((s) => { if (!localStorage.getItem('deep-breath-v1')) { localStorage.setItem('deep-breath-v1', s); localStorage.setItem('deep-breath-map', 'rime'); } }, JSON.stringify(L.ch2Done({ ch2: null, completed: { ch1: true } })));
    await page.goto(O + '/'); const up = await page.waitForFunction(() => window.__dive, null, { timeout: 12000 }).then(() => true, () => false);
    let st = 'DEAD: "Dive in" does nothing'; if (!process.env.EACH) await page.screenshot({ path: SH + (k++) + '.png' });
    if (up) { await page.waitForTimeout(800); await page.click('#start', { timeout: 3000 }).catch((e) => errs.push('start not tappable')); await page.waitForTimeout(1200); st = await page.evaluate(() => { const d = window.__dive; for (let i = 0; i < 90; i++) d.step(1 / 30); document.getElementById('menu').click(); return d.G.mode + ' ' + d.mapId; }).catch((e) => 'ERR ' + e.message.slice(0, 120)); await page.waitForTimeout(700); }
    console.log((up && !errs.length ? 'ok   ' : 'BREAK') + ' ' + name.padEnd(46), st, errs.length ? JSON.stringify([...new Set(errs)].slice(0, 2)) : ''); await c.close();
  }
  await b.close();
})();
