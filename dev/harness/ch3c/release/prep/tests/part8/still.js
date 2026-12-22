// Exit: a player who sits still finishes last. Then the kind card from Ma Hattie (word for word), the short rest card, back
// at the line with a fresh stallion; race again (the decent bot) and win. No card says fail, wrong or lost.
const L = require('./lib.js');
const MOB = process.argv.includes('--mobile');
const { check } = L;
const KIND = 'Not bad for a first ride. Let that stallion catch its breath, then again?';
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });   // (a phone held sideways, as the game is played; --mobile keeps the touch and the phone's pixel ratio)
  await L.gotoWV(page, h, L.seed8());
  await L.dive(page, 'snorkel');
  await L.setup(page);
  await L.toLine(page);
  const r = await L.race(page, { still: true }, 400);
  console.log(JSON.stringify({ place: r.place, raceT: r.raceT, riders: r.riders.map((x) => [x.id, x.place]) }));
  check('sat still: last (6th), every rider home first', r.place === 6 && r.riders.every((x) => x.done), JSON.stringify(r.riders.map((x) => [x.id, x.place])));
  await page.screenshot({ path: __dirname + `/shots/still-kind${MOB ? '-m' : ''}.png`, scale: 'css' });
  const pages = await L.readOn(page, 30);
  console.log(pages.map((p) => p.title + ': ' + p.text).join('\n'));
  check('the kind card, from Ma Hattie, word for word', pages[0] && pages[0].title.includes('Hattie') && pages[0].text.includes(KIND), JSON.stringify(pages[0]));
  check('then the short rest card', pages[1] && /rest/i.test(pages[1].title), JSON.stringify(pages[1]));
  const st = await page.evaluate(() => { const c = window.__ch3; for (let i = 0; i < 30; i++) window.__b.tick(); return { state: c.parts.derby.stateName, energy: c.parts.ride.energy, step: c.ch3.s.step, won: c.ch3.s.derbyWon, cls: document.body.classList.contains('ch3-race'), riders: c.parts.derby.riders.map((r) => r.mode) }; });
  check('back at the line: fresh stallion, still the derby, not won, the race HUD put away, riders waiting', st.state === 'line' && st.energy === 1 && st.step === 'derby' && !st.won && !st.cls && st.riders.every((m) => m === 'wait'), JSON.stringify(st));
  const sv = await L.read(page);
  check('saved: tries 1, no ribbon, no best (a race called for you is not a time)', !sv.ranch.best.coral && sv.ch3.tries === 1 && !sv.ch3.derbyWon && !(sv.relics && sv.relics.ribbon), JSON.stringify({ best: sv.ranch.best, tries: sv.ch3.tries }));
  // again, riding well this time
  await L.toLine(page);
  const r2 = await L.race(page, { seed: 5, help: true }, 300);
  check('raced again (tries 2) and won', r2.place === 1 && (await page.evaluate(() => window.__ch3.ch3.s.tries)) === 2, JSON.stringify({ place: r2.place, time: r2.time }));
  const pages2 = await L.readOn(page, 200);
  const all = [...pages, ...pages2].map((p) => p.title + ' ' + p.text).join(' ');
  check('no card says fail, wrong or lost', !/\b(fail|failed|wrong|lost|lose)\b/i.test(all), all.slice(0, 200));
  const sv2 = await L.read(page);
  check('saved: best place 1 now, the step done', sv2.ranch.best.coral.place === 1 && sv2.ch3.step === 'done', JSON.stringify(sv2.ranch.best));
  L.summary(h);
};
