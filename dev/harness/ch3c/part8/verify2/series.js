// the exit criterion: the decent player wins the first derby, N seeds, each from a fresh page load and the real way in.
// env: HELP (1/0), N (10), FROM (1), MODE: min (exactly half the ring chains aimed, the others dodged, jellies sought,
//      slow HELP 2-4 s), lanes (as min, and both kelp lanes taken with a wander -> brushes), sloppy (big wander, 5 chains, no dodge)
const V = require('./v2lib.js');
const MOB = process.argv.includes('--mobile');
module.exports = async (page, h) => {
  const help = process.env.HELP !== '0', N = +(process.env.N || 10), FROM = +(process.env.FROM || 1), MODE = process.env.MODE || 'min';
  await page.setViewportSize({ width: 844, height: 390 });
  const rows = [];
  for (let seed = FROM; seed < FROM + N; seed++) {
    await V.L.gotoWV(page, h, V.L.seed8());
    await V.L.dive(page, 'snorkel');
    await V.setup(page);
    if (MOB) await page.evaluate(() => { window.__v2.look = true; });
    const a = await V.rideToLine(page, MOB);
    const s = await V.talkStart(page, MOB);
    const o = { seed, help, chains: +(process.env.CH || 5), dodge: MODE !== 'sloppy', jellies: MODE !== 'sloppy', lanes: MODE === 'lanes', laneWander: +(process.env.WANDER || 1.3), react: 2 + ((seed * 7) % 5) / 2, noise: MODE === 'sloppy' ? 1.6 : 0.5 };
    const r = await V.race(page, o);
    const second = r.riders.slice().sort((x, y) => y.prog - x.prog)[0];
    const row = { seed, e0: +a.energy.toFixed(3), started: s.states.join('>'), place: r.place, time: r.time, rings: r.rings, brushes: r.brushes, bumps: r.bumps, items: r.items, tangle: r.tangle.by, helped: r.helped, second: second.id + '@' + second.prog };
    rows.push(row); console.log(JSON.stringify(row));
    const decent = r.rings >= 15 && r.brushes <= 3 && r.items === 0;
    V.check(`seed ${seed} ${MODE} ${help ? 'help' : 'ride-on'}: decent run (rings>=15, brushes<=3, no items)`, decent, JSON.stringify(row));
    V.check(`seed ${seed} ${MODE} ${help ? 'help' : 'ride-on'}: wins`, r.place === 1, JSON.stringify(row));
    V.check(`seed ${seed}: the tangle went the way chosen`, help ? r.tangle.by === 'you' && r.helped : r.tangle.by !== 'you' && !r.helped, `${r.tangle.by} ${r.tangle.phase}`);
  }
  console.log('margins m:', rows.map((r) => (1200 - +r.second.split('@')[1]).toFixed(0)).join(' '), ' rings:', rows.map((r) => r.rings).join(' '), ' brushes:', rows.map((r) => r.brushes).join(' '), ' bumps:', rows.map((r) => r.bumps).join(' '));
  V.summary(h);
};
