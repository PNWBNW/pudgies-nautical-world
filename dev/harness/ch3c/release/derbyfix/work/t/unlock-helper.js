// Test helper (not part of the game): open a map through the save, as a player who finished chapter one would.
// The game has no ?map= bypass any more: the Rime Coast opens only when 'deep-breath-v1' says chapter one is done.
//   const { gotoMap, seedSave } = require('/tmp/claude-0/s/926375762468/scratchpad/ch3c/release/derbyfix/work/t/unlock-helper.js');
//   await gotoMap(page, h, 'rime');            // seeds chapter one done + 'deep-breath-map'='rime', then loads the game
//   await gotoMap(page, h, 'reef');            // chapter one done too, map 'reef'
//   await gotoMap(page, h, 'rime', { done: false });   // only the map choice (locked: the game opens the reef)
// Seeding happens on a blank page of the same origin (the game is not loaded twice). Anything already in the save
// is kept; only its story is set to chapter one finished, in the shape the game writes ({ step: 5, done: true, hints: 0 }).
const CH1_DONE = { step: 5, done: true, hints: 0 };
async function seedSave(page, h, { map = null, done = true } = {}) {
  const origin = new URL(h.url).origin;
  if (!page.url().startsWith(origin)) await page.goto(origin + '/style.css');   // a plain file on the game's origin (not the game): localStorage is the game's
  await page.evaluate(([map, done, ch1]) => {
    let s = null; try { s = JSON.parse(localStorage.getItem('deep-breath-v1') || 'null'); } catch (_) { s = null; }
    if (!s || typeof s !== 'object') s = {};
    if (done) s.story = { ...ch1 };
    localStorage.setItem('deep-breath-v1', JSON.stringify(s));
    if (map) localStorage.setItem('deep-breath-map', map);
  }, [map, done, CH1_DONE]);
}
async function gotoMap(page, h, map = 'rime', opts = {}) {
  await seedSave(page, h, { map, ...opts });
  return page.goto(h.url);
}
// for old scenarios that took a query string (Q=?map=rime / MAPQ=...): '?map=X' -> that map; '' or anything else -> as saved
const mapFromQuery = (q) => { const m = /[?&]map=(reef|rime)/.exec(q || ''); return m ? m[1] : null; };
async function gotoQuery(page, h, q) { const m = mapFromQuery(q); if (m) return gotoMap(page, h, m); return page.goto(h.url); }
module.exports = { seedSave, gotoMap, gotoQuery, mapFromQuery, CH1_DONE };
