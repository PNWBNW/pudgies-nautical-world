// one seed of race3's bot with a per-second trace (where the time goes): raceT, prog, speed, distance off the course, lat
const V = require('./v3lib.js');
module.exports = async (page, h) => {
  const seed = +(process.env.SEED || 3);
  await page.setViewportSize({ width: 844, height: 390 });
  await V.L.gotoWV(page, h, V.L.seed8()); await V.L.dive(page, 'snorkel'); await V.setup(page);
  await V.atLine(page, 1); await V.tapB(page);
  await page.evaluate((o) => window.__v3.start(o), { seed, help: process.env.HELP !== '0', react: +(process.env.REACT || 5), ringP: +(process.env.RINGP || 0.25), wide: +(process.env.WIDE || 5), lag: +(process.env.LAG || 10) });
  const rows = [];
  for (let T = 0; T < 200; T++) {
    const r = await page.evaluate(() => { window.__v3.ticks(30); const D = window.__ch3.parts.derby, R = window.__ch3.parts.ride, m = D.me; return { t: +D.state().raceT.toFixed(0), prog: +m.prog.toFixed(0), v: +R.speed.toFixed(1), d: +m.d.toFixed(1), lat: +m.lat.toFixed(1), off: +m.offT.toFixed(1), x: +R.h.pos.x.toFixed(0), z: +R.h.pos.z.toFixed(0), done: m.done }; });
    rows.push(r); if (r.done) break;
  }
  for (const r of rows) console.log(JSON.stringify(r));
};
