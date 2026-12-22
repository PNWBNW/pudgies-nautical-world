// Sit still from Go: last (6th); the kind card word for word; the short rest; back at the line, stallion fresh; then
// Ma Hattie starts again (tries 2). Also: energy after the loss before the rest, no best time recorded for a called race.
const V = require('./vlib.js');
const { check } = V;
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await V.gotoWV(page, h, V.seed8());
  await V.dive(page, 'snorkel');
  await V.setup(page);
  const tk = await V.talkHattie(page, 1);
  check('started by TALK', tk.state === 'lineup');
  await page.evaluate(V.vbInPage);
  await page.evaluate(() => window.__vb.start({ still: true }));
  let T = 0, s;
  while (T < 400) { s = await page.evaluate(() => { window.__vb.ticks(300); const D = window.__ch3.parts.derby; return { st: D.stateName, done: D.me.done, place: D.me.place, open: window.__ch3.parts.story.open }; }); T += 10; if (s.done) break; }
  const r = await page.evaluate(() => window.__ch3.parts.derby.state());
  check('sat still: 6th of 6', r.place === 6, JSON.stringify({ place: r.place, raceT: r.raceT, order: r.order }));
  check('everyone else is home before you', r.riders.every((x) => x.done));
  const card1 = await page.evaluate(() => ({ title: document.getElementById('story-title').textContent, text: document.getElementById('story-text').textContent, open: window.__ch3.parts.story.open }));
  check('Ma Hattie\'s kind card, word for word', card1.open && card1.text.includes('Not bad for a first ride. Let that stallion catch its breath, then again?') && /Hattie/.test(card1.title), JSON.stringify(card1));
  await page.screenshot({ path: __dirname + '/shots/still-kind' + (V.MOB ? '-m' : '') + '.png', scale: 'css' });
  const e1 = await page.evaluate(() => window.__ch3.parts.ride.energy);
  const pages = await V.readCards(page, 60);
  console.log(JSON.stringify(pages));
  check('a short rest card follows', pages.some((p) => /rest/i.test(p.title)));
  await page.evaluate(() => { for (let i = 0; i < 60; i++) window.__b.tick(); });
  const back = await page.evaluate(() => { const c = window.__ch3, D = c.parts.derby, R = c.parts.ride; return { st: D.stateName, e: R.energy, riding: R.riding, tries: c.ch3.s.tries, best: c.ch3.ranch.best, race: document.body.classList.contains('ch3-race') }; });
  check('back at the line, stallion fresh, race HUD gone', back.st === 'line' && back.e === 1 && !back.race, JSON.stringify({ ...back, energyBeforeRest: e1 }));
  check('a called race records no best time', !back.best || !back.best.coral, JSON.stringify(back.best));
  const all = pages.map((p) => p.title + p.text).join(' ') + card1.text;
  check('no card says fail / wrong / lost', !/\b(fail|wrong|lost|lose)\b/i.test(all));
  // race again: the riders back on the grid, and the start works
  const tk2 = await V.talkHattie(page, null);
  check('race again: Ma Hattie starts it (tries 2)', tk2.state === 'lineup', JSON.stringify(tk2));
  await page.evaluate(() => window.__vb.start({ still: true }));
  await page.evaluate(() => window.__vb.ticks(200));
  const t2 = await page.evaluate(() => window.__ch3.ch3.s.tries);
  check('tries counted', t2 === 2, String(t2));
  V.summary(h);
};
