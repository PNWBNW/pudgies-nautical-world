// one whole first derby the real way: swim to the stallion, Hop on, ride to Ma Hattie, TALK, race (thumbs only), cards
// env: HELP (1), CH (chains aimed, 5), LANES (0), SEED (1), REACT (1)
const V = require('./v2lib.js');
const MOB = process.argv.includes('--mobile');
module.exports = async (page, h) => {
  const help = process.env.HELP !== '0';
  await page.setViewportSize({ width: 844, height: 390 });
  await V.L.gotoWV(page, h, V.L.seed8());
  await V.L.dive(page, 'snorkel');
  await V.setup(page);
  if (MOB) await page.evaluate(() => { window.__v2.look = true; });
  const t0 = Date.now();
  const a = await V.rideToLine(page, MOB);
  console.log('to line', JSON.stringify(a));
  V.check('rode to the line, BUBBLE reads TALK at Ma Hattie', a.mounted && a.word === 'TALK', JSON.stringify(a));
  const s = await V.talkStart(page, MOB);
  console.log('start', JSON.stringify(s));
  V.check('TALK on a fresh stallion: line-up, 3-2-1, race', s.states.includes('lineup') && s.states.includes('count') && s.states[s.states.length - 1] === 'race' && s.tries === 1, JSON.stringify(s));
  await page.screenshot({ path: __dirname + `/shots/one-go${MOB ? '-m' : ''}.png` });
  const r = await V.race(page, { seed: +(process.env.SEED || 1), help, chains: +(process.env.CH || 5), lanes: process.env.LANES === '1', laneWander: +(process.env.WANDER || 0.8), react: +(process.env.REACT || 1) });
  const sec = r.riders.filter((x) => x.done).map((x) => x.id + ':' + x.place).join(' ');
  console.log('race', JSON.stringify({ place: r.place, time: r.time, rings: r.rings, brushes: r.brushes, bumps: r.bumps, items: r.items, helped: r.helped, tangle: r.tangle, riders: r.riders.map((x) => [x.id, x.prog, x.place]) }), 'wall-secs', ((Date.now() - t0) / 1000).toFixed(0));
  console.log('dlog', JSON.stringify(r.dlog.filter((e) => !/ring/.test(e.ev)).slice(-40)));
  V.check('first', r.place === 1, `place ${r.place} rings ${r.rings} brushes ${r.brushes} bumps ${r.bumps} items ${r.items}`);
  const pages = await V.readOn(page, 120, MOB);
  for (const p of pages) console.log('CARD', p.title, '|', p.text);
  const sv = await page.evaluate(() => JSON.parse(localStorage.getItem('deep-breath-v1')));
  console.log('save', JSON.stringify({ ch3: sv.ch3, relics: sv.relics, best: sv.ranch?.best }));
  const folk = await page.evaluate(() => window.__v2.folkLow.slice(0, 10));
  V.check('no rider penguin or Ma Hattie under the surface (y < -0.9) during the derby', folk.length === 0, JSON.stringify(folk));
  const air = await page.evaluate(() => ({ warn: window.__v2.warn, minAir: window.__v2.minAir }));
  V.check('snorkel: no air warning', !air.warn, JSON.stringify(air));
  await page.screenshot({ path: __dirname + `/shots/one-end${MOB ? '-m' : ''}.png` });
  V.summary(h);
};
