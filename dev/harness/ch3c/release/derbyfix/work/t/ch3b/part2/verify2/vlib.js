// verify2 helpers (my own; independent of the builder's lib.js and verify1's vlib.js)
const fs = require('fs');
const REAL = JSON.parse(fs.readFileSync(__dirname + '/../verify1/realsave-live.json', 'utf8'));   // written by the LIVE game after ch2/full.js
// a richer pre-chapter-3 save: the real one, plus fish caught, points, reef shells, Rime shells (as the live game writes them)
function richSave() {
  const s = JSON.parse(REAL.save);
  s.score = 1234; s.shells = 17; s.bait = 2;
  s.counts.pipkin = 3; s.records.pipkin = 140; s.firstDepth.pipkin = 2; s.seen.pipkin = true;
  s.counts.eel = 1; s.records.eel = 5200; s.firstDepth.eel = 31; s.seen.eel = false;
  s.shellIds = [0, 4, 9, 12];
  s.rimeShellIds = [2, 3];
  return JSON.stringify(s);
}
let fails = 0, passes = 0;
function check(name, ok, info = '') { console.log((ok ? 'PASS ' : 'FAIL ') + name + (info ? '  :: ' + info : '')); if (ok) passes++; else fails++; return ok; }
const errors = (h) => h.log.filter((l) => /pageerror|\[error\]/.test(l));
function summary(h, label = '') {
  const e = errors(h); check('no console errors / page errors', e.length === 0, e.slice(0, 4).join(' | '));
  console.log(`RESULT ${label} ${fails ? 'FAIL' : 'PASS'} pass=${passes} fail=${fails}`); if (fails) process.exitCode = 1;
}
async function seed(page, h, save, map) {
  const origin = new URL(h.url).origin;
  if (!page.url().startsWith(origin)) await page.goto(origin + '/style.css');
  await page.evaluate(([save, map]) => { localStorage.clear(); if (save != null) localStorage.setItem('deep-breath-v1', save); if (map) localStorage.setItem('deep-breath-map', map); }, [save, map]);
}
async function load(page, h, save, map) {
  await seed(page, h, save, map);
  await page.goto(h.url);
  await page.waitForFunction(() => window.__dive, null, { timeout: 120000 });
  await page.waitForTimeout(400);
}
const raw = (page) => page.evaluate(() => localStorage.getItem('deep-breath-v1'));
const mapKey = (page) => page.evaluate(() => localStorage.getItem('deep-breath-map'));
async function dive(page, outfit = 'snorkel') {
  await page.click('#start'); await page.waitForTimeout(700);
  if (outfit) await page.evaluate((o) => window.__dive.setOutfit(o), outfit);
}
async function place(page, x, y, z, yaw = 0, pitch = 0, n = 30) {
  await page.evaluate(([x, y, z, yaw, pitch, n]) => { const d = window.__dive, P = d.P; for (let i = 0; i < n; i++) { P.pos.set(x, y, z); P.vel.set(0, 0, 0); P.yaw = yaw; P.pitch = pitch; d.step(1 / 30); } }, [x, y, z, yaw, pitch, n]);
}
// draw-call / triangle counter (install before the page loads)
async function installCounter(page) {
  await page.addInitScript(() => {
    window.__tri = 0; window.__calls = 0;
    const P = WebGL2RenderingContext.prototype;
    const t = (mode, n, inst) => { window.__calls++; if (mode === 4) window.__tri += (n / 3) * inst; };
    const de = P.drawElements; P.drawElements = function (m, n, ...a) { t(m, n, 1); return de.call(this, m, n, ...a); };
    const da = P.drawArrays; P.drawArrays = function (m, f, n) { t(m, n, 1); return da.call(this, m, f, n); };
    const dei = P.drawElementsInstanced; P.drawElementsInstanced = function (m, n, ty, o, i) { t(m, n, i); return dei.call(this, m, n, ty, o, i); };
    const dai = P.drawArraysInstanced; P.drawArraysInstanced = function (m, f, n, i) { t(m, n, i); return dai.call(this, m, f, n, i); };
  });
}
const perFrame = (page) => page.evaluate(() => new Promise((res) => { requestAnimationFrame(() => { window.__tri = 0; window.__calls = 0; requestAnimationFrame(() => res({ tri: Math.round(window.__tri), calls: window.__calls })); }); }));
module.exports = { REAL, richSave, check, summary, errors, seed, load, raw, mapKey, dive, place, installCounter, perFrame, get fails() { return fails; } };
