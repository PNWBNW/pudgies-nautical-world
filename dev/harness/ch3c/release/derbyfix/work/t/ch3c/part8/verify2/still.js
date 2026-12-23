// A player who sits still finishes last (6th), gets Ma Hattie's kind card word for word, the rest card, is back at the
// line with a rested stallion, and can race again; the second race is won and Jinx's lines follow the branch of THAT race.
// ORDER=sit-help: race 1 sat still the whole way (Sunny frees Abe), race 2 helps -> the helped lines.
// ORDER=help-ride: race 1 helps Abe then sits still (loses), race 2 rides on -> the rode-on lines.
const V = require('./v2lib.js');
const MOB = process.argv.includes('--mobile');
const KIND = '"Not bad for a first ride. Let that stallion catch its breath, then again?"';
module.exports = async (page, h) => {
  const order = process.env.ORDER || 'sit-help', tag = order + (MOB ? '-m' : '');
  await page.setViewportSize({ width: 844, height: 390 });
  await V.L.gotoWV(page, h, V.L.seed8());
  await V.L.dive(page, 'snorkel');
  await V.setup(page);
  if (MOB) await page.evaluate(() => { window.__v2.look = true; });
  await V.rideToLine(page, MOB);
  const s1 = await V.talkStart(page, MOB);
  V.check('race 1 started', s1.states.includes('race'), JSON.stringify(s1));
  let r1;
  if (order === 'sit-help') {
    r1 = await V.race(page, { seed: 5, still: true }, 400);
  } else {
    // help Abe, then let go of the stick for the rest
    await page.evaluate(() => window.__v2.start({ seed: 5, help: true, chains: 6, react: 1 }));
    for (let k = 0; k < 60; k++) { const f = await page.evaluate(() => { const V = window.__v2, D = window.__ch3.parts.derby; for (let i = 0; i < 150; i++) { V.drive(); V.tick(); if (D.state().tangle.by === 'you') return true; } return false; }); if (f) break; }
    r1 = await V.race(page, { seed: 5, still: true }, 400);
  }
  console.log('race1', JSON.stringify({ place: r1.place, time: r1.time, tangle: r1.tangle, riders: r1.riders.map((x) => [x.id, x.place]) }));
  V.check('race 1: last (6th)', r1.place === 6, `place ${r1.place}`);
  const c1 = await page.evaluate(() => ({ open: window.__ch3.parts.story.open, title: document.getElementById('story-title').textContent, text: document.getElementById('story-text').textContent, step: window.__ch3.ch3.s.step, helpedAbe: window.__ch3.ch3.s.helpedAbe }));
  V.check("Ma Hattie's kind card, word for word", c1.open && /Hattie/.test(c1.title) && c1.text.trim() === KIND, JSON.stringify(c1));
  await page.screenshot({ path: __dirname + `/shots/still-${tag}-kind.png` });
  const p1 = await V.readOn(page, 60, MOB);
  for (const p of p1) console.log('CARD', p.title, '|', p.text);
  const all = p1.map((p) => p.title + ' ' + p.text).join(' ');
  V.check('then a short rest card', p1.some((p) => /rest/i.test(p.title)), all);
  V.check('no card says fail, wrong, lost, lose or bad rider', !/\bfail|\bwrong|\blost\b|\blose\b|\bloser/i.test(all), all);
  const b = await page.evaluate(() => { const c = window.__ch3, V = window.__v2; for (let i = 0; i < 30; i++) V.tick(); const D = c.parts.derby, R = c.parts.ride, ls = D.lineSpot; return { st: D.stateName, energy: +R.energy.toFixed(3), riding: R.riding, tries: c.ch3.s.tries, step: c.ch3.s.step, dLine: +Math.hypot(R.h.pos.x - ls.x, R.h.pos.z - ls.z).toFixed(1), word: c.C.act.word, raceCls: document.body.classList.contains('ch3-race'), best: c.ch3.ranch.best }; });
  V.check('back at the line, stallion rested (1), still mounted, step derby, tries 1, race HUD gone', b.st === 'line' && b.energy === 1 && b.riding && b.step === 'derby' && b.tries === 1 && !b.raceCls, JSON.stringify(b));
  V.check('sitting still records no best time', !b.best?.coral || b.best.coral.time > 0, JSON.stringify(b.best));
  await page.screenshot({ path: __dirname + `/shots/still-${tag}-back.png` });
  // race 2: talk to Ma Hattie again (ride to her if needed)
  const a2 = await V.rideToLine(page, MOB).catch((e) => ({ err: String(e) }));
  const s2 = await V.talkStart(page, MOB);
  V.check('race 2 starts from TALK', s2.states.includes('race') && s2.tries === 2, JSON.stringify({ a2, s2 }));
  const help2 = order === 'sit-help';
  const r2 = await V.race(page, { seed: 6, help: help2, chains: 6, react: 1 });
  V.check('race 2 won', r2.place === 1, `place ${r2.place}`);
  V.check('race 2 tangle as chosen', help2 ? r2.tangle.by === 'you' : r2.tangle.by !== 'you', JSON.stringify(r2.tangle));
  const p2 = await V.readOn(page, 120, MOB);
  const jinx = p2.filter((p) => p.title === 'Jinx Tanner').map((p) => p.text).join(' ');
  console.log('JINX', jinx);
  const sv = await page.evaluate(() => JSON.parse(localStorage.getItem('deep-breath-v1')));
  if (help2) V.check('race 2 helped -> Jinx: "You stopped..." (not the Sunny line)', jinx.includes('"You stopped. Middle of the derby, you stopped for Abe."') && jinx.includes('"Huh. Good ride, partner."') && !jinx.includes('Sunny went back'), jinx);
  else V.check('race 2 rode on -> Jinx: the Sunny line (not "You stopped")', jinx.includes('"Sunny went back for Abe. Cost her second place. Didn\'t even blink."') && !jinx.includes('You stopped') && !jinx.includes('Good ride'), jinx);
  V.check('saved helpedAbe from the race won; tries 2; done; ribbon', sv.ch3.helpedAbe === help2 && sv.ch3.tries === 2 && sv.ch3.step === 'done' && sv.relics.ribbon, JSON.stringify(sv.ch3));
  const folk = await page.evaluate(() => window.__v2.folkLow.slice(0, 5));
  V.check('riders and Ma Hattie at the surface throughout', folk.length === 0, JSON.stringify(folk));
  V.summary(h);
};
