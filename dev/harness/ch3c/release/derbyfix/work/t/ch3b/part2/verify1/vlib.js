// verify1 helpers (my own): seed a save on the game's origin, open the game, checks, summary
const fs = require('fs');
const REAL = JSON.parse(JSON.parse(fs.readFileSync(__dirname + '/realsave-live.json', 'utf8')).save);   // chapter two finished on the live game
const SHOTS = __dirname + '/shots/';
fs.mkdirSync(SHOTS, { recursive: true });
async function seed(page, h, save, map) {
  const origin = new URL(h.url).origin;
  if (!page.url().startsWith(origin)) await page.goto(origin + '/style.css');
  await page.evaluate(([save, map]) => {
    localStorage.clear();
    if (save !== null && save !== undefined) localStorage.setItem('deep-breath-v1', typeof save === 'string' ? save : JSON.stringify(save));
    if (map) localStorage.setItem('deep-breath-map', map);
  }, [save, map]);
}
const ready = (page) => page.waitForFunction(() => window.__dive && document.querySelector('.map-card'), null, { timeout: 90000 });
async function open(page, h, save, map) { await seed(page, h, save, map); await page.goto(h.url); await ready(page); await page.waitForTimeout(500); }
async function dive(page, outfit = 'snorkel') {
  await page.evaluate((o) => { window.__dive.setOutfit?.(o); }, outfit);
  await page.click('#start'); await page.waitForTimeout(700);
  await page.evaluate((o) => { if (window.__dive.P.outfit !== o) window.__dive.setOutfit(o); document.getElementById('story')?.classList.add('hidden'); }, outfit);
}
const errors = (h) => h.log.filter((l) => /pageerror|\[error\]/.test(l));
let fails = 0, passes = 0;
function check(name, ok, info = '') { console.log((ok ? 'PASS ' : 'FAIL ') + name + (info ? '  ' + info : '')); if (ok) passes++; else { fails++; process.exitCode = 1; } return ok; }
function summary(h, tag = '') { const e = errors(h); check('no page/console errors', e.length === 0, e.slice(0, 4).join(' | ')); console.log(`RESULT ${tag} ${fails ? 'FAIL' : 'PASS'} (${passes} pass, ${fails} fail)`); }
const clone = (o) => JSON.parse(JSON.stringify(o));
module.exports = { REAL, SHOTS, seed, ready, open, dive, errors, check, summary, clone };
