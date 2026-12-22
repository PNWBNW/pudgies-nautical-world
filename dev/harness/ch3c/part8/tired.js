// Exit: Ma Hattie never starts a tired stallion. At the line: on foot, her card says what to do (no race); mounted on a
// tired stallion (0.10, 0.30, 0.39), her line word for word and no race (tries unchanged, still at the line); rested
// enough (0.40, 0.70, 1), the 3-2-1. (A new dive rests the stallion, ch3state rest(): the energies are set at the line.)
const L = require('./lib.js');
const MOB = process.argv.includes('--mobile');
const { check } = L;
const TIRED = 'Not on a tired horse, partner. Go rest that stallion a spell.';
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });   // (a phone held sideways, as the game is played; --mobile keeps the touch and the phone's pixel ratio)
  await L.gotoWV(page, h, L.seed8({}, 0.3));
  await L.dive(page, 'snorkel');
  await L.setup(page);
  const e0 = await page.evaluate(() => window.__ch3.parts.ride.energy);
  console.log('energy on load', e0);
  const talk = () => page.evaluate(() => { const c = window.__ch3, B = window.__b; if (c.parts.story.open) { c.parts.story.hide(); B.tick(); } const w = c.C.act.word; B.press('b'); for (let i = 0; i < 4; i++) B.tick(); return { word: w, open: c.parts.story.open, title: document.getElementById('story-title').textContent, text: document.getElementById('story-text').textContent, state: c.parts.derby.stateName, tries: c.ch3.s.tries }; });
  // on foot by Ma Hattie at the line
  await page.evaluate(() => { const c = window.__ch3, D = c.parts.derby, d = window.__dive; const ls = D.lineSpot; for (let i = 0; i < 20; i++) { d.P.pos.set(ls.x - 2.5, -0.5, ls.z + 1.5); d.P.vel.set(0, 0, 0); d.P.yaw = 2.1; window.__b.tick(); } });
  let r = await talk();
  console.log('on foot', JSON.stringify(r));
  check('on foot: TALK, a card, no race', r.word === 'TALK' && r.open && r.state === 'line' && !r.tries, JSON.stringify(r));
  await page.screenshot({ path: __dirname + `/shots/tired-onfoot${MOB ? '-m' : ''}.png`, scale: 'css' });
  for (const e of [0.1, 0.3, 0.39]) {
    await L.toLine(page, e);
    r = await talk();
    check(`energy ${e}: "${TIRED}", no race`, r.open && r.text.includes(TIRED) && r.title.includes('Hattie') && r.state === 'line' && !r.tries, JSON.stringify(r));
    if (e === 0.3) await page.screenshot({ path: __dirname + `/shots/tired-refused${MOB ? '-m' : ''}.png`, scale: 'css' });
    // her card shuts on the next tap (and still no race)
    const r2 = await page.evaluate(() => { const c = window.__ch3, B = window.__b; B.press('b'); for (let i = 0; i < 4; i++) B.tick(); return { open: c.parts.story.open, state: c.parts.derby.stateName }; });
    check(`energy ${e}: the next tap shuts her card, still at the line`, !r2.open && r2.state === 'line', JSON.stringify(r2));
  }
  for (const e of [0.4, 0.7, 1]) {
    await page.evaluate(() => { const c = window.__ch3, D = c.parts.derby; c.parts.story.hide?.(); D.end(); D.begin(); for (let i = 0; i < 3; i++) window.__b.tick(); });
    await L.toLine(page, e);
    const t0 = await page.evaluate(() => window.__ch3.ch3.s.tries || 0);
    r = await talk();
    const r3 = await page.evaluate(() => { for (let i = 0; i < 40; i++) window.__b.tick(); return { state: window.__ch3.parts.derby.stateName, tries: window.__ch3.ch3.s.tries }; });
    check(`energy ${e}: no card, the line-up and the 3-2-1`, !r.open && ['lineup', 'count'].includes(r.state) && r3.state === 'count', JSON.stringify({ r, r3 }));
    await page.evaluate(() => { for (let i = 0; i < 120; i++) window.__b.tick(); });
    const t1 = await page.evaluate(() => window.__ch3.ch3.s.tries);
    check(`energy ${e}: the race started (tries ${t0} -> ${t1})`, t1 === t0 + 1);
  }
  L.summary(h);
};
