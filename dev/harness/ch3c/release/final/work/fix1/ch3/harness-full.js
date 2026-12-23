// Headless test harness: loads the game from disk through request interception
// (no web server), so ES modules work. Usage:
//   node harness.js <scenario.js> [--mobile]
// A scenario exports async (page, helpers) => {}.
const { chromium, devices } = require('playwright');
const fs = require('fs');
const path = require('path');

const ROOT = process.env.GAME_ROOT || '/home/user/deep-dive';
const ORIGIN = 'http://game.local';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg' };

async function open({ mobile = false, width = 1280, height = 720 } = {}) {
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1243/real/chrome-linux64/chrome',  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const context = await browser.newContext(mobile
    ? { ...devices['iPhone 13'] }
    : { viewport: { width, height }, deviceScaleFactor: 1 });
  const page = await context.newPage();
  // older portrait scenarios: wave the 'turn your phone sideways' prompt away (set ROTATE_PROMPT=1 to test the prompt itself)
  if (!process.env.ROTATE_PROMPT) await page.addInitScript(() => document.addEventListener('DOMContentLoaded', () => document.body.classList.add('upright-ok')));
  const log = [];
  page.on('console', m => { const t = m.text(); log.push(`[${m.type()}] ${t}`); if (m.type() === 'error' || m.type() === 'warning') console.log('CONSOLE', m.type(), t); });
  page.on('pageerror', e => { log.push('[pageerror] ' + e.message); console.log('PAGEERROR', e.message, e.stack || ''); });
  await context.route(ORIGIN + '/**', async route => {
    const u = new URL(route.request().url());
    let p = decodeURIComponent(u.pathname);
    if (p === '/') p = '/index.html';
    const file = path.join(ROOT, p);
    if (!file.startsWith(ROOT) || !fs.existsSync(file)) return route.fulfill({ status: 404, body: 'not found' });
    route.fulfill({ status: 200, contentType: TYPES[path.extname(file)] || 'application/octet-stream', body: fs.readFileSync(file) });
  });
  return { browser, context, page, log, url: ORIGIN + '/index.html' };
}

module.exports = { open, ORIGIN, ROOT };

if (require.main === module) {
  (async () => {
    const scenario = require(path.resolve(process.argv[2]));
    const mobile = process.argv.includes('--mobile');
    const h = await open({ mobile });
    try { await scenario(h.page, h); } catch (e) { console.log('SCENARIO FAILED', e.stack || e); process.exitCode = 1; }
    await h.browser.close();
  })();
}
