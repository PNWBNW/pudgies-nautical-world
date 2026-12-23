// Serves a folder at https://fan.example/pnw/ (as GitHub Pages does); logs every request, per map; exact-case file match
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path'), zlib = require('zlib');
const R = '/tmp/claude-0/s/926375762468/scratchpad/', L = require(R + 'ch3c/part10/lib.js');
const ROOT = process.env.GAME_ROOT, O = 'https://fan.example', BASE = '/pnw/';
const T = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.woff2': 'font/woff2' };
const files = []; (function w(d) { for (const e of fs.readdirSync(d, { withFileTypes: true })) e.isDirectory() ? w(d + '/' + e.name) : files.push(path.relative(ROOT, d + '/' + e.name)); })(ROOT);
const set = new Set(files), gz = {}; for (const f of files) gz[f] = /webp|woff2/.test(f) ? fs.statSync(ROOT + '/' + f).size : zlib.gzipSync(fs.readFileSync(ROOT + '/' + f)).length;
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const used = new Set();
  for (const [name, save, map] of [['reef, first visit', null, null], ['rime', L.ch2Done(), 'rime'], ['waterville, opening to play', L.ch2Done(), 'waterville'], ['waterville, later', L.seedDone(), 'waterville']]) {
    const c = await b.newContext({ viewport: { width: 844, height: 390 } }), page = await c.newPage(); const got = [], bad = [], ext = [], errs = [];
    page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
    await c.route('**/*', (r) => { const u = new URL(r.request().url()); if (u.protocol === 'blob:' || u.protocol === 'data:') return r.continue(); if (u.origin !== O) { ext.push(u.href); return r.abort(); } if (!u.pathname.startsWith(BASE)) { bad.push(u.pathname); return r.fulfill({ status: 404, body: '' }); } const f = decodeURIComponent(u.pathname.slice(BASE.length)) || 'index.html'; if (!set.has(f)) { bad.push(f); return r.fulfill({ status: 404, body: '' }); } got.push(f + (u.search ? '' : '')); used.add(f); r.fulfill({ status: 200, contentType: T[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(ROOT + '/' + f) }); });
    await page.addInitScript(([s, m]) => { try { if (s && !localStorage.getItem('deep-breath-v1')) { localStorage.setItem('deep-breath-v1', s); if (m) localStorage.setItem('deep-breath-map', m); } } catch (_) {} }, [save && JSON.stringify(save), map]);
    await page.goto(O + BASE); await page.waitForFunction(() => window.__dive, null, { timeout: 60000 }); const n1 = got.length, t = await page.evaluate(() => Math.round(performance.now()));
    await page.waitForTimeout(6000); const k = (l) => { const u = [...new Set(l)]; return `${u.length} files, ${(u.reduce((a, f) => a + fs.statSync(ROOT + '/' + f).size, 0) / 1e6).toFixed(2)} MB (${(u.reduce((a, f) => a + gz[f], 0) / 1e6).toFixed(2)} MB compressed)`; };
    const font = await page.evaluate(() => [...document.fonts].map((f) => f.family + ' ' + f.status).join());
    console.log(name.padEnd(28), await page.evaluate(() => window.__dive.mapId), '| to start:', k(got.slice(0, n1)), '| behind the title:', k(got.slice(n1)), '| twice:', got.length - new Set(got).size, '| ready ms', t, '| font', font);
    await page.click('#start'); await page.waitForTimeout(3000); const st = await page.evaluate(() => ({ mode: window.__dive.G.mode, stills: !!window.__dive.stills()?.playing }));
    if (st.stills) { await page.waitForTimeout(500); for (let i = 0; i < 140 && await page.evaluate(() => window.__dive.stills()?.playing); i++) { await page.evaluate(() => window.__dive.stills().tap()); await page.waitForTimeout(280); } st.after = await page.evaluate(() => ({ mode: window.__dive.G.mode, step: window.__ch3.ch3.s })); }
    console.log('   ', JSON.stringify(st).slice(0, 200), '404:', JSON.stringify(bad), 'other sites:', JSON.stringify(ext), 'errors:', JSON.stringify(errs));
    await page.evaluate(() => document.getElementById('menu').click()); await page.waitForTimeout(1500); await c.close();
  }
  console.log('never asked for:', JSON.stringify(files.filter((f) => !used.has(f))));
  await b.close();
})();
