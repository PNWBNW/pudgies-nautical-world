// one race: env HELP, SEED, RINGS, BRUSHES, REACT. Fresh page, real TALK to start, real HELP press.
const V = require('./vlib.js');
module.exports = async (page, h) => {
  const help = process.env.HELP !== '0';
  await page.setViewportSize({ width: 844, height: 390 });
  await V.gotoWV(page, h, V.seed8());
  await V.dive(page, 'snorkel');
  await V.setup(page);
  const t0 = Date.now();
  const tk = await V.talkHattie(page, 1);
  console.log('talk', JSON.stringify(tk));
  const r = await V.raceIt(page, { seed: +(process.env.SEED || 1), rings: +(process.env.RINGS || 0.5), brushes: +(process.env.BRUSHES || 0) }, help, +(process.env.REACT || 0.8));
  const second = r.riders.filter((x) => !x.done).sort((a, b) => b.prog - a.prog)[0];
  console.log('RACE', JSON.stringify({ place: r.place, time: r.time, rings: r.rings, brushes: r.brushes, bumps: r.bumps, helped: r.helped, tangle: r.tangle, helpSeen: r.helpSeen, helpPressed: r.helpPressed, second: second && [second.id, second.prog], wall: Date.now() - t0 }));
  V.check('first', r.place === 1);
  V.summary(h);
};
