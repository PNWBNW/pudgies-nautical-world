// one race with the decent bot (env HELP=1|0, SEED=n, GALLOP=1)
const L = require('./lib.js');
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await L.gotoWV(page, h, L.seed8());
  await L.dive(page, 'snorkel');
  await L.setup(page);
  await L.toLine(page);
  const o = { seed: +(process.env.SEED || 1), help: process.env.HELP !== '0', gallop: process.env.GALLOP === '1', still: process.env.STILL === '1' };
  await page.evaluate(() => { const D = window.__ch3.parts.derby, e0 = D.end; D.end = function () { window.__endStack = new Error().stack; return e0.apply(this, arguments); }; });
  const r = await L.race(page, o, 300);
  await page.evaluate(() => { for (let i = 0; i < 30 * 70; i++) window.__b.tick(); });
  console.log('END STACK', await page.evaluate(() => window.__endStack || 'none'), await page.evaluate(() => window.__ch3.parts.derby.stateName));
  console.log(JSON.stringify({ place: r.place, time: r.time, rings: r.rings, brushes: r.brushes, bumps: r.bumps, helped: r.helped, tangle: r.tangle, riders: r.riders.map(x => [x.id, x.place, x.prog, x.mode]), raceT: r.raceT }));
  const log = await page.evaluate(() => window.__ch3.parts.derby.log.filter(e => !['ring'].includes(e.ev)).map(e => JSON.stringify(e)).join('\n'));
  console.log(log);
  await page.screenshot({ path: __dirname + '/shots/race1-end.png' });
  L.summary(h);
};
