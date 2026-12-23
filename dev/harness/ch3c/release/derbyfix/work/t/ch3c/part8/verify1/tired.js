// Ma Hattie never starts a tired stallion: ridden up at 0, 0.1, 0.3, 0.39, 0.3999 -> her line word for word, no race,
// tries unchanged, pressed twice; led on foot tired -> her line; tired after real galloping -> her line; 0.4 -> starts.
const V = require('./vlib.js');
const { check } = V;
const LINE = 'Not on a tired horse, partner. Go rest that stallion a spell.';
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await V.gotoWV(page, h, V.seed8());
  await V.dive(page, 'snorkel');
  await V.setup(page);
  const closeCard = async () => { for (let i = 0; i < 6; i++) { const o = await page.evaluate(() => window.__ch3.parts.story.open); if (!o) break; await V.pressB(page); } };
  for (const e of [0, 0.1, 0.3, 0.39, 0.3999]) {
    for (let k = 0; k < 2; k++) {
      const r = await V.talkHattie(page, e);
      const st = await page.evaluate(() => { for (let i = 0; i < 60; i++) window.__b.tick(); const D = window.__ch3.parts.derby; return { st: D.stateName, race: document.body.classList.contains('ch3-race') }; });
      check(`energy ${e} (press ${k + 1}): her line, no race`, r.open && r.text.includes(LINE) && r.state === 'line' && st.st === 'line' && !st.race && r.tries === 0, JSON.stringify({ r, st }));
      await closeCard();
    }
  }
  // tired, really: gallop it down near the line
  const eg = await page.evaluate(() => { const c = window.__ch3, R = c.parts.ride, d = window.__dive, st = d.input.state, B = window.__b; R.energy = 0.6; let n = 0; B.bot = false; for (let i = 0; i < 2400 && R.energy >= 0.39; i++) { st.a.pressed = (i % 45 === 0); st.a.down = st.a.pressed; d.step(1 / 30); n++; } st.a.pressed = false; st.a.down = false; return { e: R.energy, n }; });
  const rg = await V.talkHattie(page, null);
  check(`galloped down to ${eg.e.toFixed(3)}: her line`, eg.e < 0.4 && rg.text.includes(LINE) && rg.state === 'line', JSON.stringify({ eg, rg }));
  await closeCard();
  // led on foot, tired
  const foot = await page.evaluate(() => { const c = window.__ch3, R = c.parts.ride, D = c.parts.derby, d = window.__dive, P = d.P; R.energy = 0.2; if (R.riding) R.dismount(); for (let i = 0; i < 20; i++) window.__b.tick(); const f = c.parts.cowboys.folk.hattie; for (let i = 0; i < 20; i++) { P.pos.set(f.at.x + 2.5, f.at.y, f.at.z); P.vel.set(0, 0, 0); P.yaw = Math.atan2(f.at.x - P.pos.x, f.at.z - P.pos.z); d.step(1 / 30); } return { word: c.C.act.word, riding: R.riding }; });
  await V.pressB(page);
  const rf = await page.evaluate(() => ({ open: window.__ch3.parts.story.open, text: document.getElementById('story-text').textContent, st: window.__ch3.parts.derby.stateName }));
  check('led on foot, tired: her line, no race', !foot.riding && rf.open && rf.text.includes(LINE) && rf.st === 'line', JSON.stringify({ foot, rf }));
  await closeCard();
  // on foot, rested: no race, a goal card
  await page.evaluate(() => { window.__ch3.parts.ride.energy = 1; });
  await V.pressB(page);
  const rf2 = await page.evaluate(() => ({ open: window.__ch3.parts.story.open, text: document.getElementById('story-text').textContent, st: window.__ch3.parts.derby.stateName }));
  check('on foot, rested: a card, no race', rf2.open && rf2.st === 'line', JSON.stringify(rf2));
  await closeCard();
  const t0 = await page.evaluate(() => window.__ch3.ch3.s.tries);
  check('no try counted while refused', t0 === 0, String(t0));
  const r4 = await V.talkHattie(page, 0.4);
  check('energy 0.4 (not tired by ride.js TIRED): the race starts', r4.state === 'lineup', JSON.stringify(r4));
  V.summary(h);
};
