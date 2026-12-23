// part 9 test helpers, on top of part 8's (seed6, seed8, STAL, setup, gotoWV, dive, put, run, card, check, summary, read, ...)
const L8 = require('../part8/lib.js');
const TALKED9 = ['hello', 'hattie', 'dusty', 'tip-snail'];
// a save at `step` (default 'graze'), `extra` into ch3, `ranch` into the ranch (a stallion resting)
const seed9 = (extra = {}, ranch = {}, step = 'graze') => {
  const s = L8.seed6(step, { talked: TALKED9.slice(), seenOpening: true, traded: true, ...extra }, { ...L8.STAL('Pickle', 'coral', 1), ...ranch });
  if (extra.__paid) { s.ch3paid = extra.__paid; delete s.ch3.__paid; }
  return s;
};
const sst = (page) => page.evaluate(() => { const c = window.__ch3, S = c.parts.snails; return { ...S.state(), shells: window.__dive.G.shells, step: c.ch3.s.step, talked: [...c.ch3.s.talked] }; });
// in the page: the game-time wait (the frames are the game's own, from requestAnimationFrame)
const gwait = async (page, sec) => { const t0 = await page.evaluate(() => window.__dive.G.time); await page.waitForFunction((t) => window.__dive.G.time >= t, t0 + sec, { polling: 30, timeout: 180000 }); };
// read a card on to its end with BUBBLE (the bot's press), returning the page titles and texts seen
const readCard = (page, max = 20) => page.evaluate((max) => {
  const B = window.__b, st = window.__ch3.parts.story, seen = [];
  for (let k = 0; k < max && st.open; k++) {
    seen.push({ title: document.getElementById('story-title').textContent, text: document.getElementById('story-text').textContent, pick: !!document.getElementById('ch3-baby-pick') });
    if (document.getElementById('ch3-baby-pick')) break;
    B.press('b'); for (let i = 0; i < 6; i++) B.tick();
  }
  return seen;
}, max);
module.exports = { ...L8, TALKED9, seed9, sst, gwait, readCard };
