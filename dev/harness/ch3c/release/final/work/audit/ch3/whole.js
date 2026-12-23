// The whole chapter with a player's hands: a fresh chapter-2-done save, the snorkel, one page, to the ending card and on.
const A = require('./lib.js');
module.exports = async (page, h) => {
  const { leg } = A; const check = (n, ok, i) => { A.check(n, ok, i); if (!ok && /->|won/.test(n)) throw new Error('stopped at: ' + n); };
  await A.boot(page, h, A.fresh());
  const op = await A.opening(page); check('the opening, 16 panels tapped', op.n === 16, String(op.n)); require('fs').writeFileSync(__dirname + '/opening-texts.json', JSON.stringify(op.texts, null, 1));
  let r = await leg(page, 'arrive'); check('arrive -> grapes', r.hello === 'Ma Hattie Marlow' && r.word === 'TALK' && r.dusty === 'Dusty Reed' && r.step === 'grapes', r);
  r = await leg(page, 'grapes'); check('grapes -> catch', r.count >= 3 && r.step === 'catch', r);
  let tries = 0; do { r = await leg(page, 'catchIt'); tries++; if (r.busy) break; if (r.pile === 0) await leg(page, 'grapes'); } while (tries < 4);
  check('catch -> tame', r.step === 'tame' && r.busy, { ...r, tries });
  r = await leg(page, 'tame'); check('tamed, three names', r.state === 'naming' && r.names.length === 3, r);
  await A.shot(page, 'names'); await A.tapSel(page, '#ch3-name-pick button:nth-child(2)'); await page.waitForTimeout(500);
  check('named -> rideback', (await page.evaluate(() => R.st())).step === 'rideback', await page.evaluate(() => R.st().stal));
  r = await leg(page, 'rideback'); check('rideback -> care, in the stall', r.step === 'care' && r.mode === 'stall', r);
  r = await leg(page, 'care'); check('care -> mend', r.words.join() === 'FEED,BRUSH,BEDDING' && r.step === 'mend', r);
  r = await leg(page, 'mend'); check('mend -> derby', r.mended.join() === '1,2,3,4,5' && r.words.every((w) => w === 'PLANT') && r.step === 'derby', r);
  r = await leg(page, 'toLine'); check('hopped on; at the line, TALK', r.word === 'TALK', r);
  await page.evaluate(() => { R.press('b'); R.wait(0.3); }); await A.shot(page, 'line-talk');
  await page.evaluate(() => { let n = 0; while (__ch3.parts.story.open && __ch3.parts.derby.stateName === 'line' && n < 8) { R.keep(); R.press('b'); R.wait(0.3); n++; } });
  let race, end; for (let k = 0; k < 4; k++) { race = await leg(page, 'race', { seed: 2 + k, shots: k === 0 }); console.log('race', JSON.stringify(race)); end = await leg(page, 'afterRace'); if (end.up) break; await page.evaluate(() => { R.wait(0.5); R.press('b'); R.wait(0.4); let n = 0; while (__ch3.parts.story.open && n < 8) { R.press('b'); R.wait(0.3); n++; } }); }
  check('the Coral Derby won, the ending card', end.up && end.step === 'done', { race, end });
  await page.waitForTimeout(600); await A.shot(page, 'ending');
  const e = await page.evaluate(() => ({ t: document.getElementById('ch3-ending')?.innerText, f: document.activeElement?.textContent }));
  console.log('ENDING', JSON.stringify(e));
  if (A.MOB) await A.tapSel(page, '#ch3-ending .go'); else await page.keyboard.press('Enter');
  await page.waitForTimeout(500); check('the ending card closes', !(await page.evaluate(() => __ch3.parts.end.open))); await A.shot(page, 'after-ending');
  const sv = await A.L.read(page); require('fs').writeFileSync(`${__dirname}/save-done-${A.TAG}.json`, JSON.stringify(sv)); check('saved done', sv.ch3.done && sv.completed.ch3 && sv.relics.ribbon, { ch3: sv.ch3, ranch: sv.ranch });
  const G = await A.V.report(page); check('hands only: no teleport or game API by the test', G.tp.length === 0 && G.api.length === 0, { tp: G.tp.slice(0, 3), api: G.api.slice(0, 3) });
  check('snorkel, no air warning, never floated up', Object.keys(G.outfits).join() === 'snorkel' && G.lowAir === 0 && G.floatUp === 0, { lowAir: G.lowAir, floatUp: G.floatUp, minAir: +G.minAir.toFixed(1), deepest: +G.minY.toFixed(1), at: G.minYStep });
  check('every ranch penguin off the floor', G.folkBad.length === 0, { n: G.folkN, bad: G.folkBad.slice(0, 4) }); check('one stallion', G.yoursMax <= 1, String(G.yoursMax));
  console.log('SUM', JSON.stringify(await page.evaluate(() => R.sum())));
  await A.summary(page, h, 'whole');
};
