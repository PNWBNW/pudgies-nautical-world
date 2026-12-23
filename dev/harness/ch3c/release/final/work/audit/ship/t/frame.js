// As the artifact host does it: the game in a frame from its own origin, a strict content policy, storage on or blocked,
// the font there or missing. MODE storage: ok | sandbox (opaque origin: every use throws) ; FONT=0
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const ROOT = process.env.GAME_ROOT, SHOT = process.env.SHOT, O = 'https://files.example', A = 'https://host.example';
const T = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.woff2': 'font/woff2' };
const CSP = `default-src 'none'; script-src 'unsafe-inline' ${O} https://cdnjs.cloudflare.com; style-src 'unsafe-inline' ${O} https://fonts.googleapis.com; font-src ${O} data: https://fonts.gstatic.com; img-src ${O} data: blob:; media-src ${O} data: blob:; connect-src ${O} data: blob:; worker-src blob: ${O}; frame-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'`;
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  for (const [storage, font] of [['ok', 1], ['blocked', 1], ['blocked', 0]]) {
    const c = await b.newContext({ viewport: { width: 844, height: 390 } }), page = await c.newPage(), log = [], ext = [];
    page.on('pageerror', (e) => log.push('pageerror ' + e.message)); page.on('console', (m) => { if (m.type() === 'error' || /policy|refused/i.test(m.text())) log.push(m.text().slice(0, 220)); });
    await c.route('**/*', (r) => { const u = new URL(r.request().url()); if (u.origin === A) return r.fulfill({ contentType: 'text/html', body: `<body style="margin:0;background:#222"><iframe id=f src="${O}/v1/index.html" sandbox="allow-scripts allow-pointer-lock${storage === 'ok' ? ' allow-same-origin' : ''}" style="border:0;width:100vw;height:100vh"></iframe>` });
      if (u.origin !== O) { ext.push(u.href.slice(0, 80)); return r.abort(); } const f = u.pathname.replace('/v1/', ''), p = ROOT + '/' + f; if (!fs.existsSync(p) || (!font && /woff2/.test(f))) return r.fulfill({ status: 404, body: '', headers: { 'access-control-allow-origin': '*' } });
      r.fulfill({ contentType: T[path.extname(f)] || 'text/plain', body: fs.readFileSync(p), headers: { 'content-security-policy': CSP, 'access-control-allow-origin': '*' } }); });
    await page.goto(A); const fr = () => page.frames().find((f) => f.url().startsWith(O)); await page.waitForTimeout(1500); await fr().waitForFunction(() => window.__dive, null, { timeout: 60000 }); await page.waitForTimeout(3500);
    const info = await fr().evaluate(() => { let s = 'ok'; try { localStorage.setItem('q', 1); localStorage.removeItem('q'); } catch (e) { s = e.name; } const n = document.getElementById('nosave'); return { s, notice: n ? !n.hidden : 'none', font: [...document.fonts].map((f) => f.status).join(), over: document.querySelector('#title .panel').scrollHeight - document.querySelector('#title .panel').clientHeight, go: document.getElementById('start').getBoundingClientRect().bottom | 0 }; });
    if (SHOT) await page.screenshot({ path: `${SHOT}-${storage}-${font}.png` });
    await fr().locator('#start').click(); await page.waitForTimeout(2500);
    const play = await fr().evaluate(async () => { const d = window.__dive; for (let i = 0; i < 300; i++) d.step(1 / 30); d.save(); await new Promise((r) => setTimeout(r, 500)); document.getElementById('menu').click(); await new Promise((r) => setTimeout(r, 1500)); return { mode: d.G.mode, t: d.G.time | 0, cards: document.querySelectorAll('.jcard').length, pics: [...document.querySelectorAll('#jgrid img')].filter((i) => i.complete && i.naturalWidth).length }; });
    if (SHOT) await page.screenshot({ path: `${SHOT}-${storage}-${font}-j.png` });
    console.log(ROOT.split('/').slice(-2).join('/'), 'storage', storage, 'font', font, JSON.stringify(info), JSON.stringify(play), 'errors', JSON.stringify([...new Set(log)]), 'other sites', JSON.stringify(ext)); await fr().evaluate(() => document.getElementById('jhome').click()); await page.waitForTimeout(4000); console.log('   main menu ->', await fr().evaluate(() => window.__dive ? window.__dive.G.mode + ' ' + window.__dive.mapId : 'not ready'));
    await c.close();
  }
  await b.close();
})();
