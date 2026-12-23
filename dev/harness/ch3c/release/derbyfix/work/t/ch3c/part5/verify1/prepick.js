// A child picks grapes before Dusty's talk (picking works at any step), then hears Dusty: the step is 'grapes' with
// 3 already carried. Does the story move on to the catch (the goal "Drop grapes by tall seaweed and hide.")?
const L = require('./vlib.js');
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await L.gotoWV(page, h, L.seedV('arrive', { talked: ['hello', 'hattie'] }));
  await L.dive(page, 'snorkel');
  await L.setup(page);
  const r = await page.evaluate(() => {
    const d = window.__dive, P = d.P, B = window.__v, g = B.parts.grapes, ch3 = window.__ch3.ch3;
    for (const c of g.clusters.filter((c) => c.ripe).slice(0, 3)) for (let i = 0; i < 6; i++) { P.pos.set(c.x, c.y + 0.3, c.z); P.vel.set(0, 0, 0); B.tick(); }
    const atArrive = { step: ch3.s.step, n: g.count };
    ch3.setStep('grapes');   // (what Dusty's card does)
    B.idle(2);
    const q = document.getElementById('quest'); const goal = window.__ch3.parts.story?.goalText?.() || null;
    return { atArrive, step: ch3.s.step, n: g.count, goal };
  });
  console.log(JSON.stringify(r));
  await page.click('#quest').catch(() => {});
  await page.waitForTimeout(400);
  const card = await L.card(page);
  console.log(JSON.stringify(card));
  L.check('picked 3 at arrive, then the step is grapes', r.atArrive.n === 3);
  L.check("with 3 carried at 'grapes', the story moves on to 'catch'", r.step === 'catch', JSON.stringify(r) + ' ? card: ' + JSON.stringify(card));
  L.summary(h);
};
