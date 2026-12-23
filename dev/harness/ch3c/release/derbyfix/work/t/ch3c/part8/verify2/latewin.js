// A kid who misses "Go!" (sits D seconds), then rides hard (rings, both lanes, gallops) and rides on past Abe: can they
// still win, and if they win does the ending come (everyone home, Jinx, step 'done')? env DELAYS="8 12 16"
const V = require('./v2lib.js');
module.exports = async (page, h) => {
  const delays = (process.env.DELAYS || '8 12 16').split(' ').map(Number);
  await page.setViewportSize({ width: 844, height: 390 });
  for (const D of delays) {
    await V.L.gotoWV(page, h, V.L.seed8());
    await V.L.dive(page, 'snorkel');
    await V.setup(page);
    await V.rideToLine(page);
    await V.talkStart(page);
    await page.evaluate((D) => { const V = window.__v2; for (let i = 0; i < D * 30; i++) { V.my = 0; V.mx = 0; V.tick(); } }, D);
    const r = await V.race(page, { seed: D, help: false, chains: 10, lanes: true, laneWander: 0.4, gallop: +(process.env.GAL || 1.2), react: 1 });
    const mid = await page.evaluate(() => window.__ch3.parts.derby.log.filter((e) => /tangled|missed|freed|sunny-there|home/.test(e.ev)).map((e) => `${e.ev}:${e.who || e.by || e.why || ''}${e.sunnyAhead !== undefined ? (e.sunnyAhead ? '(sunny ahead)' : '(sunny behind)') : ''}@${e.t}`));
    let end = null;
    if (r.place === 1) {
      await V.readOn(page, 200);
      end = await page.evaluate(() => { const c = window.__ch3, D = c.parts.derby, s = D.state(); return { step: c.ch3.s.step, after: s.after, tangle: s.tangle.phase, riders: s.riders.map((x) => `${x.id}:${x.mode}:${x.place}`).join(' ') }; });
    }
    console.log(JSON.stringify({ delay: D, place: r.place, time: r.time, rings: r.rings, mid, end }));
    if (r.place === 1) V.check(`missed Go by ${D} s, won: the ending comes (step done)`, end.step === 'done', JSON.stringify(end));
  }
  V.summary(h);
};
