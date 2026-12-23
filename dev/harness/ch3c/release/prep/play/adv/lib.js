const { devices } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = process.env.GAME_ROOT, ORIGIN = 'http://game.local', URL0 = ORIGIN + '/index.html';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png' };
const SHOT = '/tmp/claude-0/s/926375762468/scratchpad/ch3c/release/prep/play/shots/' + (process.env.TAG || 'x') + '/adv/shots/';
const errors = [];
async function ctx(browser, w, hgt, touch = true) {
  const opt = touch ? { ...devices['iPhone 13'], viewport: { width: w, height: hgt }, screen: { width: w, height: hgt } } : { viewport: { width: w, height: hgt }, deviceScaleFactor: 1 };
  const context = await browser.newContext(opt);
  await context.addInitScript(() => document.addEventListener('DOMContentLoaded', () => document.body.classList.add('upright-ok')));
  await context.route(ORIGIN + '/**', async (route) => {
    let p = decodeURIComponent(new URL(route.request().url()).pathname); if (p === '/') p = '/index.html';
    const f = path.join(ROOT, p);
    if (!f.startsWith(ROOT) || !fs.existsSync(f)) return route.fulfill({ status: 404, body: 'not found' });
    route.fulfill({ status: 200, contentType: TYPES[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) });
  });
  const page = await context.newPage();
  page.on('pageerror', (e) => { errors.push('pageerror ' + e.message); console.log('PAGEERROR', e.message); });
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') { errors.push('console ' + m.text()); console.log('CONSOLE', m.type(), m.text()); } });
  return { context, page };
}
const ready = (page) => page.waitForFunction(() => window.__dive && window.__dive.story && document.querySelector('.map-card'), null, { timeout: 90000 }).then(() => page.waitForTimeout(400));
async function seed(page, save, map) {
  if (!page.url().startsWith(ORIGIN)) await page.goto(ORIGIN + '/style.css');
  await page.evaluate(([s, m]) => { localStorage.clear(); if (s !== undefined) localStorage.setItem('deep-breath-v1', typeof s === 'string' ? s : JSON.stringify(s)); localStorage.setItem('deep-breath-map', m); }, [save, map]);
  await page.goto(URL0); await ready(page);
}
const reload = async (page) => { await page.goto(URL0); await ready(page); };
const readSave = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('deep-breath-v1')));
const CH1 = { step: 5, done: true, hints: 0 };
let fails = 0, passes = 0;
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (c) passes++; else fails++; return c; };
const summary = (tag) => { console.log(`${tag}: ${passes} pass, ${fails} fail; page errors ${errors.length}`); for (const e of errors.slice(0, 10)) console.log('  ERR', e); };
// fit of an element in the viewport
const fit = (page, sel) => page.evaluate((sel) => { const e = document.querySelector(sel); if (!e || e.offsetParent === null && getComputedStyle(e).position !== 'fixed') return null; const b = e.getBoundingClientRect(); return { x: Math.round(b.left), y: Math.round(b.top), r: Math.round(b.right), b: Math.round(b.bottom), w: Math.round(b.width), h: Math.round(b.height), vw: innerWidth, vh: innerHeight, inView: b.left >= -1 && b.top >= -1 && b.right <= innerWidth + 1 && b.bottom <= innerHeight + 1, sh: e.scrollHeight, ch: e.clientHeight }; }, sel);
module.exports = { ctx, ready, seed, reload, readSave, CH1, ok, summary, fit, SHOT, errors, ORIGIN, URL0 };
