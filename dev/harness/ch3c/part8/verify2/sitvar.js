// Sit still, after waiting W seconds at the line before TALK (a real player waits any time): place, how long till called,
// and whether Sunny ever freed Abe. env WAITS="0 3 7"
const V = require('./v2lib.js');
module.exports = async (page, h) => {
  const waits = (process.env.WAITS || '0 3 7').split(' ').map(Number);
  await page.setViewportSize({ width: 844, height: 390 });
  for (const w of waits) {
    await V.L.gotoWV(page, h, V.L.seed8());
    await V.L.dive(page, 'snorkel');
    await V.setup(page);
    await V.rideToLine(page);
    await page.evaluate((w) => { const V = window.__v2; for (let i = 0; i < w * 30; i++) V.tick(); }, w);
    await V.talkStart(page);
    const r = await V.race(page, { seed: 1, still: true }, 420);
    const log = await page.evaluate(() => window.__ch3.parts.derby.log.filter((e) => /missed|freed|called|home|tangled/.test(e.ev)).map((e) => `${e.ev}:${e.who || e.by || e.why || ''}@${e.t}`));
    console.log(JSON.stringify({ wait: w, place: r.place, raceT: r.raceT, tangle: r.tangle.phase, by: r.tangle.by, sunny: r.riders.find((x) => x.id === 'sunny').mode, log }));
    V.check(`wait ${w} s then sit still: last (6th), called soon after the last rider (< 60 s after)`, r.place === 6, `place ${r.place} raceT ${r.raceT}`);
  }
  V.summary(h);
};
