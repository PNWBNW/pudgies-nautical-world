// COPY of ch3b/part2 with lib.startDive calling __dive.startDive() (Dive in now plays the opening first on Waterville)
// part 2 test helpers: seed a save on the game's origin, then load the game.
const CH1 = { step: 5, done: true, hints: 0 };
async function seed(page, h, save, map) {
  const origin = new URL(h.url).origin;
  if (!page.url().startsWith(origin)) await page.goto(origin + '/style.css');
  await page.evaluate(([save, map]) => {
    localStorage.clear();
    if (save) localStorage.setItem('deep-breath-v1', typeof save === 'string' ? save : JSON.stringify(save));
    if (map) localStorage.setItem('deep-breath-map', map);
  }, [save, map]);
}
const ch2Done = (extra = {}) => ({ score: 500, story: { ...CH1 }, ch2: { done: true, step: 'done' }, relics: ['a', 'b'], completed: { ch1: true, ch2: true }, ...extra });
async function gotoWV(page, h, save = ch2Done()) {
  await seed(page, h, save, 'waterville');
  await page.goto(h.url);
  await page.waitForFunction(() => window.__dive, null, { timeout: 90000 });
}
async function startDive(page, outfit = 'snorkel') {
  await page.evaluate(() => window.__dive.startDive());   // (part 3: past the Blubber Bay opening, which part 3's own tests cover)
  await page.waitForTimeout(600);
  await page.evaluate((o) => window.__dive.setOutfit(o), outfit);
}
// put the diver somewhere, still, and let the world settle
async function place(page, x, y, z, yaw = 0, pitch = 0, frames = 40) {
  await page.evaluate(([x, y, z, yaw, pitch, n]) => { const d = window.__dive, P = d.P; d.input.state.enabled = false; for (let i = 0; i < n; i++) { P.pos.set(x, y, z); P.vel.set(0, 0, 0); P.yaw = yaw; P.pitch = pitch; P.air = Math.max(P.air, 1); d.step(1 / 30); } }, [x, y, z, yaw, pitch, frames]);
}
const errors = (h) => h.log.filter((l) => /pageerror|\[error\]/.test(l));
let fails = 0;
function check(name, ok, info = '') { console.log((ok ? 'PASS ' : 'FAIL ') + name + (info ? '  ' + info : '')); if (!ok) fails++; return ok; }
function summary(h) { const e = errors(h); check('no page errors', e.length === 0, e.slice(0, 3).join(' | ')); console.log(`RESULT ${fails ? 'FAIL' : 'PASS'} (${fails} failed)`); if (fails) process.exitCode = 1; }
module.exports = { seed, ch2Done, gotoWV, startDive, place, errors, check, summary, CH1 };
