// Exit: the decent bot (full stick, half the rings or more, no kelp, no items, a fresh stallion) wins the first derby,
// ten seeds, helping Abe (HELP=1) or riding on (HELP=0); each race from the line on a fresh first-derby state.
// env: HELP, N (10), FROM (1), GALLOP
const L = require('../lib.js');
const MOB = process.argv.includes('--mobile');
const { check } = L;
module.exports = async (page, h) => {
  const help = process.env.HELP !== '0', N = +(process.env.N || 10), FROM = +(process.env.FROM || 1);
  await page.setViewportSize({ width: 844, height: 390 });   // (a phone held sideways, as the game is played; --mobile keeps the touch and the phone's pixel ratio)
  await L.gotoWV(page, h, L.seed8());
  await L.dive(page, 'snorkel');
  await L.setup(page);
  const rows = [];
  for (let seed = FROM; seed < FROM + N; seed++) {
    await page.evaluate(() => {   // a first derby again: not won, the step at the line, the stallion fresh
      const c = window.__ch3, D = c.parts.derby, R = c.parts.ride, st = c.parts.story;
      st.hide?.(); c.ch3.patch({ derbyWon: false, done: false, helpedAbe: null, tries: 0 }); c.ch3.setStep('derby');
      D.end(); D.begin(); for (let i = 0; i < 3; i++) window.__b.tick();
    });
    await L.toLine(page, 1);
    const ringP = process.env.WEAK ? 0.6 : 0.55 + ((seed * 37) % 10) / 33;
    const r = await L.race(page, { seed, help, rings: ringP, gallop: process.env.GALLOP === '1', avoid: !!process.env.WEAK, ...(process.env.WEAK ? { react: 2.5 } : {}) }, 320);
    const row = { seed, place: r.place, time: r.time, rings: r.rings, brushes: r.brushes, bumps: r.bumps, helped: r.helped, tangle: r.tangle.by, second: r.riders.slice().sort((a, b) => b.prog - a.prog)[0] };
    rows.push(row); console.log('TANGLE', JSON.stringify(r.tangle), JSON.stringify(await page.evaluate(() => { const D = window.__ch3.parts.derby; return { st: D.state().tangle, abe: D.riders.find((x) => x.id === 'abe'), sunny: D.riders.find((x) => x.id === 'sunny'), log: D.log.filter((e) => /tang|help|miss|free|sunny/.test(e.ev)) }; }), (k, v) => (k === 'h' ? undefined : v)));
    console.log(JSON.stringify(row));
    const decent = r.rings >= 15 && r.brushes <= 3 && r.items === undefined;
    check(`seed ${seed} (${help ? 'help' : 'ride on'}): first (rings ${r.rings}/30, brushes ${r.brushes})`, r.place === 1 && (process.env.WEAK || r.rings >= 15) && r.brushes <= 3 && (help ? r.tangle.by === 'you' : r.tangle.by !== 'you'), JSON.stringify(row));
  }
  const margin = rows.map((r) => r.second ? +(1200 - r.second.prog).toFixed(0) : null);
  console.log('margins (m behind at your finish):', margin.join(' '));
  L.summary(h);
};
