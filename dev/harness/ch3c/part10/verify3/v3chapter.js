// verify3: the whole chapter on the snorkel, --mobile, from a fresh chapter-2-complete save to the ending card. The play
// itself is the builder's thumbs-only bot (ch3c/part10/chapter.js); my own guard (v3lib.js, installed before the page
// loads) judges it independently: no write from test code that moves the diver or the stallion more than 1.4 m, no
// shortcut API called from test code, no air warning as the game shows it (lowAir beeps, #air.low, floating up), the
// snorkel throughout, never deeper than 6 m, at most one stallion, every ranch penguin off the floor, then the ending
// card's words compared with docs/CHAPTER3.md and the save.
const V = require('./v3lib.js');
const fs = require('fs');
module.exports = async (page, h) => {
  await V.guard(page);
  await require('../chapter.js')(page, h);
  const G = await V.report(page);
  const { check } = V;
  check('guard installed and running', G && G.installed && G.frames > 100, G && `${G.frames} frames`);
  console.log('V3 gameJumps', JSON.stringify(G.gameJumps));
  console.log('V3 api-from-test', JSON.stringify(G.api.slice(0, 20)));
  check('no teleport by test code (diver or stallion moved > 1.4 m by a write outside /js/)', G.tp.length === 0, JSON.stringify(G.tp.slice(0, 5)));
  check('no shortcut game API called by test code (warp, place, mount, choose, lineUp, patch, setStep ...)', G.api.length === 0, `${G.api.length}: ` + [...new Set(G.api.map((a) => a.fn))].join(','));
  check('no air warning: no lowAir beep, #air never .low, never floated up', G.lowAir === 0 && G.airLowSeen === 0 && G.floatUp === 0, `lowAir ${G.lowAir}, airLow ${G.airLowSeen}, floatUp ${G.floatUp}, minAir ${G.minAir.toFixed(1)}`);
  check('snorkel the whole way', Object.keys(G.outfits).join() === 'snorkel', JSON.stringify(G.outfits));
  check('never deeper than 6 m', G.minY > -6.05, `deepest ${(-G.minY).toFixed(2)} m at ${G.minYStep}`);
  check('at most one stallion of yours at any frame', G.yoursMax <= 1, String(G.yoursMax));
  check('every ranch penguin swims, treads or rides, feet off the floor (sampled each second)', G.folkBad.length === 0 && G.folkN > 50, `${G.folkN} samples; ` + JSON.stringify(G.folkBad.slice(0, 6)));
  check('every step visited', ['arrive', 'grapes', 'catch', 'tame', 'rideback', 'care', 'mend', 'derby', 'done'].every((s) => G.steps[s] > 0), JSON.stringify(G.steps));
  // the ending card against the doc
  const doc = fs.readFileSync('/home/user/pudgies-nautical-world/docs/CHAPTER3.md', 'utf8');
  const m = doc.match(/Chapter 3's ending card[^\n]*\n\n> ([^\n]+)/);
  const want = m && m[1].trim();
  const card = await page.evaluate(() => { const e = document.getElementById('ch3-ending'); return e ? { vis: !e.classList.contains('hidden'), lede: e.querySelector('.lede').textContent, h: e.querySelector('h2').textContent, btn: e.querySelector('.go').textContent, focus: document.activeElement === e.querySelector('.go') } : null; });
  check('the ending card is up, its words the doc\'s word for word', card && card.vis && want && card.lede === want, card ? card.lede.slice(0, 60) : 'none');
  check('ending card: "Chapter three complete", Keep exploring focused', card && /Chapter three complete/.test(card.h) && card.btn === 'Keep exploring' && card.focus, JSON.stringify(card && { h: card.h, b: card.btn, f: card.focus }));
  const sv = await V.read(page);
  check('the save: step done, done, completed.ch3, ribbon, one stallion', sv.ch3?.step === 'done' && sv.ch3.done === true && sv.completed?.ch3 === true && sv.relics?.ribbon === true && sv.ranch?.stallion?.name, JSON.stringify({ step: sv.ch3?.step, c: sv.completed, st: sv.ranch?.stallion }));
  await page.screenshot({ path: __dirname + '/shots/chapter-ending.png' });
  V.summary(h);
};
