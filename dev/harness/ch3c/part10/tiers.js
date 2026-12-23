// the harder derbies: each tier raced by bots of three strengths, several seeds: place, time, the gaps to the riders
// node harness.js ch3c/part10/tiers.js   (TIERS=reef,crown SEEDS=3 KINDS=decent,strong,sit)
const L = require('./lib.js');
const KIND = { decent: { help: true, rings: 0.75 }, weak: { help: true, rings: 0.45 }, strong: { help: true, rings: 0.95, gallop: true }, ride: { help: false, rings: 0.75 }, sit: { still: true, help: false } };
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  const res = [];
  for (const t of (process.env.TIERS || 'reef,crown').split(',')) for (const kind of (process.env.KINDS || 'decent,strong,sit').split(',')) for (let seed = 1; seed <= +(process.env.SEEDS || 3); seed++) {
    await L.gotoWV(page, h, L.seedDone());
    await L.dive(page, 'snorkel');
    await L.setup(page);
    await L.run(page, 0.5);
    const r = await L.raceTier(page, t, { seed, ...KIND[kind] }, 480);
    const fin = await page.evaluate(() => window.__ch3.parts.derby.log.filter((e) => e.ev === 'home').map((e) => `${e.who}:${e.time}`).join(' '));
    const ev = await page.evaluate(() => window.__ch3.parts.derby.log.filter((e) => /tangled|jinx-turns|missed|freed|help\b|sunny-there/.test(e.ev)).map((e) => e.ev + (e.by ? ':' + e.by : '') + (e.why ? ':' + e.why : '')).join(','));
    res.push({ t, kind, seed, place: r.place, time: r.time, rings: r.rings, fin, ev });
    console.log(JSON.stringify(res[res.length - 1]));
  }
  for (const k of new Set(res.map((r) => r.t + '/' + r.kind))) { const rs = res.filter((r) => r.t + '/' + r.kind === k); console.log(k, 'places', rs.map((r) => r.place).join(','), 'times', rs.map((r) => r.time).join(',')); }
  L.check('every race finished (a place for you each time)', res.every((r) => r.place >= 1));
  L.check('sitting still comes 6th in each harder derby', res.filter((r) => r.kind === 'sit').every((r) => r.place === 6));
  L.check('in each harder derby Jinx turns back for Abe first', res.filter((r) => r.kind !== 'sit').every((r) => /jinx-turns/.test(r.ev)) && res.filter((r) => r.kind === 'sit').every((r) => /jinx-turns/.test(r.ev)));
  L.summary(h);
};
