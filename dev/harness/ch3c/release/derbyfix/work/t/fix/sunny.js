// Ride on past Abe: where is Sunny running the moment she is sent back for him? (the strip's own order), and where does she finish.
// Also the race's margins, so any change here can be shown not to make it harder. SEEDS, FROM, BOT=decent|sloppy, HELP=0|1
const V = require('../ch3c/part8/verify3/v3lib.js');
module.exports = async (page, h) => {
  const N = +(process.env.N || 10), FROM = +(process.env.FROM || 1), help = process.env.HELP === '1';
  const bot = process.env.BOT === 'sloppy' ? { ringP: 0.55 } : { ringP: 0.75, wide: 1.5, lag: 2, gain: 3, jellies: false };
  await page.setViewportSize({ width: 844, height: 390 });
  let second = 0; const rows = [];
  for (let seed = FROM; seed < FROM + N; seed++) {
    await V.L.gotoWV(page, h, V.L.seed8()); await V.L.dive(page, 'snorkel'); await V.setup(page);
    await V.atLine(page, 1); await V.tapB(page);
    await page.evaluate((o) => { const V = window.__v3; V.start(o); V.sun = null; const D = window.__ch3.parts.derby, t0 = V.tick; V.tick = (dt) => { t0(dt); if (!V.sun && D.log.some((e) => e.ev === (o.help ? 'help' : 'missed'))) { const s = D.state(); V.sun = { t: s.raceT, order: s.order, prog: Object.fromEntries([['you', s.prog], ...s.riders.map((r) => [r.id, r.prog])].map(([k, v]) => [k, Math.round(v)])), why: D.log.find((e) => e.ev === 'missed')?.why }; } }; }, { seed, help, react: help ? 2.5 : 0, ...bot });
    let s; for (let T = 0; T < 330; T += 5) { s = await page.evaluate(() => { window.__v3.ticks(150); return window.__ch3.parts.derby.me.done; }); if (s) break; }
    const r = await page.evaluate(() => { const D = window.__ch3.parts.derby, s = D.state(); const o = { place: s.place, time: s.time, rings: s.rings, sun: window.__v3.sun, next: Math.max(...s.riders.map((r) => r.prog)) }; window.__v3.stop(); for (let i = 0; i < 90 * 30 && D.riders.some((r) => !r.done); i++) window.__dive.step(1 / 30); o.fin = D.riders.slice().sort((a, b) => (a.place || 9) - (b.place || 9)).map((r) => r.id + (r.place || '-')).join(' '); return o; });
    const at = r.sun ? r.sun.order.indexOf('sunny') + 1 : 0; if (at === 2) second++;
    console.log(`seed ${seed} place ${r.place} t ${r.time} rings ${r.rings} margin ${(1200.6 - r.next).toFixed(0)} m; Sunny at the turn: ${at} ${JSON.stringify(r.sun)}; home: ${r.fin}`); rows.push([r.place, 1200.6 - r.next]);
    V.check(`seed ${seed}: 1st`, r.place === 1);
  }
  console.log('Sunny 2nd at the turn in', second, 'of', N, 'margins', rows.map((r) => r[1].toFixed(0)).join(' ')); if (!help) V.check('Sunny second on most seeds', second > N * 0.7, `${second}/${N}`);
  V.summary(h);
};
