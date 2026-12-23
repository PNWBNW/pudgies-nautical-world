// ride on past Abe and win (decent), then keep reading: does everyone get home, does Jinx come, does the step become
// 'done'? (Sunny has to free Abe and both finish first.) env SEEDS="1 2 3", MODE min|lanes, WAIT (s at the line before TALK)
const V = require('./v2lib.js');
const MOB = process.argv.includes('--mobile');
module.exports = async (page, h) => {
  const seeds = (process.env.SEEDS || '1 2 3').split(' ').map(Number), MODE = process.env.MODE || 'min';
  await page.setViewportSize({ width: 844, height: 390 });
  for (const seed of seeds) {
    await V.L.gotoWV(page, h, V.L.seed8());
    await V.L.dive(page, 'snorkel');
    await V.setup(page);
    if (MOB) await page.evaluate(() => { window.__v2.look = true; });
    await V.rideToLine(page, MOB);
    await page.evaluate((w) => { const V = window.__v2; for (let i = 0; i < w * 30; i++) V.tick(); }, process.env.NOWAIT ? 0 : (seed * 3) % 11);
    await V.talkStart(page, MOB);
    const r = await V.race(page, { seed, help: false, chains: MODE === 'lanes' ? 10 : 5, dodge: true, jellies: MODE !== 'lanes', react: 2 + ((seed * 7) % 5) / 2, noise: 0.5, lanes: MODE === 'lanes', laneWander: 0.6, react: 1 });
    const pages = await V.readOn(page, 240, MOB);
    const end = await page.evaluate(() => { const c = window.__ch3, D = c.parts.derby, s = D.state(); return { step: c.ch3.s.step, st: s.state, after: s.after, tangle: s.tangle, riders: s.riders.map((x) => `${x.id}:${x.mode}:${x.place}`).join(' '), log: D.log.filter((e) => /missed|freed|sunny-there|jinx|done|tangled/.test(e.ev)).map((e) => `${e.ev}:${e.by || e.why || ''}@${e.t}`) }; });
    console.log(JSON.stringify({ seed, place: r.place, raceT: r.raceT, ...end, jinxCards: pages.filter((p) => p.title === 'Jinx Tanner').length }));
    V.check(`seed ${seed}: won, then everyone home, Jinx speaks, the step done`, r.place === 1 && end.step === 'done' && pages.some((p) => p.title === 'Jinx Tanner'), `step ${end.step} after ${end.after} ${end.riders}`);
  }
  V.summary(h);
};
