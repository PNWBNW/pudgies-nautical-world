// the look audit's helpers: three sizes, clean pictures, contact sheets are made by sheet.py
const fs = require('fs'), path = require('path');
const S = '/tmp/claude-0/s/926375762468/scratchpad';
const L = require(S + '/ch3c/part10/lib.js'), H = require(S + '/harness.js');
const SHOTS = __dirname + '/shots/';
const SIZES = { land: { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }, desk: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 }, up: { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }, best: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 } };
// the harness's page, at one of the sizes
async function at(h, size) {
  const c = await h.browser.newContext(SIZES[size]); const page = await c.newPage();
  page.on('pageerror', (e) => console.log('PAGEERROR', e.message)); page.on('console', (m) => { if (m.type() === 'error') console.log('CONSOLE', m.text()); });
  await page.addInitScript(() => document.addEventListener('DOMContentLoaded', () => document.body.classList.add('upright-ok')));
  const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg' };
  await c.route(H.ORIGIN + '/**', (r) => { let p = decodeURIComponent(new URL(r.request().url()).pathname); if (p === '/') p = '/index.html'; const f = path.join(H.ROOT, p); if (!fs.existsSync(f)) return r.fulfill({ status: 404, body: '' }); r.fulfill({ status: 200, contentType: T[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) }); });
  return page;
}
const frames = (page, n = 3) => page.evaluate((n) => new Promise((r) => { const f = () => (n-- > 0 ? requestAnimationFrame(f) : r()); f(); }), n);
const shot = async (page, name) => { await frames(page, 2); await page.screenshot({ path: SHOTS + name + '.png' }); console.log('shot', name); };
const ui = (page, on) => page.evaluate((on) => { document.getElementById('hud').style.visibility = on ? '' : 'hidden'; document.getElementById('toasts').style.visibility = on ? '' : 'hidden'; for (const q of ['ch3-marks', 'story']) { const e = document.getElementById(q); if (e) e.style.visibility = on ? '' : 'hidden'; } }, on);
module.exports = { ...L, L, SHOTS, at, shot, frames, ui, SIZES };
