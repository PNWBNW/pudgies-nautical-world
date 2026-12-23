// part 3 test helpers: seed a save on the game's origin, load a map, drive the opening cutscene.
const CH1 = { step: 5, done: true, hints: 0 };
const KEY = 'deep-breath-v1';
async function seed(page, h, save, map) {
  const origin = new URL(h.url).origin;
  if (!page.url().startsWith(origin)) await page.goto(origin + '/style.css');
  await page.evaluate(([save, map]) => {
    localStorage.clear();
    if (save) localStorage.setItem('deep-breath-v1', typeof save === 'string' ? save : JSON.stringify(save));
    if (map) localStorage.setItem('deep-breath-map', map);
  }, [save, map]);
}
const RELICS2 = { compass: true, tooth: true, horn: true, lens: true, key: true };
// a save with chapter two finished (the key taken), as the game writes it
const ch2Done = (extra = {}) => ({ score: 500, shells: 9, story: { ...CH1 }, shellIds: [1, 2], rimeShellIds: [3],
  ch2: { step: 'done', clues: [], met: true, held: [], placed: [], wrong: 0, key: true, done: true }, relics: { ...RELICS2 }, completed: { ch1: true, ch2: true }, ...extra });
const ready = (page) => page.waitForFunction(() => window.__dive && window.__dive.G, null, { timeout: 90000 });
async function goto(page, h, save, map) { await seed(page, h, save, map); await page.goto(h.url); await ready(page); await page.waitForTimeout(300); }
async function setMap(page, map) { await page.evaluate((m) => localStorage.setItem('deep-breath-map', m), map); await page.reload(); await ready(page); await page.waitForTimeout(300); }
const read = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('deep-breath-v1') || 'null'));
const raw = (page) => page.evaluate(() => localStorage.getItem('deep-breath-v1'));
async function startDive(page, outfit) {   // Dive in, past no cutscene (callers that want one use diveIn)
  await page.evaluate(() => window.__dive.startDive());
  await page.waitForTimeout(300);
  if (outfit) await page.evaluate((o) => window.__dive.setOutfit(o), outfit);
}
// the cutscene: wait for the player, tap it along (each tap >= 260 ms apart; a tap while words pop finishes the panel)
async function waitStills(page, timeout = 30000) {
  await page.waitForFunction(() => { const s = window.__dive.stills(); return s && s.playing && s.index >= 0; }, null, { timeout });
}
const stillsIndex = (page) => page.evaluate(() => { const s = window.__dive.stills(); return s && s.playing ? s.index : -1; });
async function tapTo(page, until, maxTaps = 200) {   // tap until index >= until (or the scene ends if until is Infinity)
  for (let i = 0; i < maxTaps; i++) {
    const st = await page.evaluate(() => { const s = window.__dive.stills(); return { playing: !!(s && s.playing), i: s ? s.index : -1 }; });
    if (!st.playing || st.i >= until) return st;
    await page.evaluate(() => window.__dive.stills().tap());
    await page.waitForTimeout(290);
  }
  return null;
}
const errors = (h) => h.log.filter((l) => /pageerror|\[error\]/.test(l));
let fails = 0, passes = 0;
function check(name, ok, info = '') { console.log((ok ? 'PASS ' : 'FAIL ') + name + (info ? '  ' + info : '')); if (!ok) fails++; else passes++; return ok; }
function summary(h) { const e = errors(h); check('no page errors', e.length === 0, e.slice(0, 3).join(' | ')); console.log(`RESULT ${fails ? 'FAIL' : 'PASS'} (${passes} passed, ${fails} failed)`); if (fails) process.exitCode = 1; }
const hatShown = (page) => page.evaluate(() => window.__dive.penguin.hat.visible);
module.exports = { seed, ch2Done, RELICS2, goto, setMap, read, raw, ready, startDive, waitStills, stillsIndex, tapTo, errors, check, summary, hatShown, CH1, KEY };
