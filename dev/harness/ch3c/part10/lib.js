// part 10 test helpers, on top of part 9's (seed6, seed8, seed9, STAL, setup, gotoWV, dive, put, run, card, check, summary, read, race, readOn ...)
const L9 = require('../part9/lib.js');
const TALKED10 = [...L9.TALKED8, 'jinx', 'tip-line'];
// a save with the chapter done (the ribbon won), stallion with `energy`, `extra` into ch3, `ranch` into the ranch
const seedDone = (extra = {}, ranch = {}, energy = 1) => {
  const s = L9.seed8({ derbyWon: true, done: true, helpedAbe: true, tries: 1, talked: [...TALKED10, 'ending'], ...extra }, energy, 'done');
  s.ranch = { ...s.ranch, best: { coral: { place: 1, time: 141.2 } }, ...ranch };
  s.relics = { ...s.relics, ribbon: true };
  s.completed = { ...s.completed, ch3: true };
  return s;
};
// one harder derby: picked on the board (as a tap does), ridden to the line, Ma Hattie's check, then the race bot
async function raceTier(page, tier, o = {}, maxT = 420, energy = null) {
  await page.evaluate(L9.rbInPage);
  const picked = await page.evaluate((t) => window.__ch3.parts.derby.choose(t), tier);
  await L9.toLine(page, energy);
  await page.evaluate((o) => window.__rb.start(o), o);
  const lined = await page.evaluate(() => window.__ch3.parts.derby.lineUp());
  let T = 0, s = null;
  while (T < maxT) {
    s = await page.evaluate(() => { window.__rb.ticks(150); const D = window.__ch3.parts.derby; return { st: D.stateName, done: D.me.done }; });
    T += 5;
    if (s.done) break;
  }
  const out = await page.evaluate(() => { const D = window.__ch3.parts.derby; window.__rb.stop(); return D.state(); });
  out.picked = picked; out.lined = lined; out.T = T;
  return out;
}
module.exports = { ...L9, TALKED10, seedDone, raceTier };
