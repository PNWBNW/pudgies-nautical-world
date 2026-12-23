// verify2: the tiers table (CHAPTER3.md "Derby tiers") against the code: laps, the riders' pace range, the rubber band,
// the extras (the Reef Cup's second lane, the Crown's night and more jellies); the story's own derby unchanged.
const L = require('../lib.js');
module.exports = async (page, h) => {
  const { check } = L;
  await L.gotoWV(page, h, L.seedDone()); await L.dive(page, 'snorkel'); await L.setup(page);
  const r = await page.evaluate(() => {
    const D = window.__ch3.parts.derby, B = window.__b, out = {};
    for (const t of ['coral', 'reef', 'crown']) {
      D.setTier(t); for (let i = 0; i < 5; i++) B.tick();
      const T = D.TIERS[t];
      const paces = D.riders.map((r) => +r.pace.toFixed(3));
      const jOn = D.JELLIES.filter((j) => !j.extra || T.night).length;
      out[t] = { laps: T.laps, pace: T.pace, paces, band: T.band, lanes: T.lanes, north2: !!T.north2, night: !!T.night, jellies: jOn, of: D.JELLIES.length, ref: T.ref || null };
    }
    return out;
  });
  console.log(JSON.stringify(r));
  const inR = (t) => r[t].paces.every((p) => p >= r[t].pace[0] - 1e-9 && p <= r[t].pace[1] + 1e-9) && Math.min(...r[t].paces) === r[t].pace[0] && Math.max(...r[t].paces) === r[t].pace[1];
  check('Coral Derby: 2 laps, 86-92%, strong band, no extras', r.coral.laps === 2 && r.coral.pace.join() === '0.86,0.92' && inR('coral') && r.coral.band === 1 && !r.coral.north2 && !r.coral.night);
  check('Reef Cup: 3 laps, 94-99%, gentle band, the second course through the north kelp', r.reef.laps === 3 && r.reef.pace.join() === '0.94,0.99' && inR('reef') && r.reef.band > 0 && r.reef.band < 1 && r.reef.north2 && !r.reef.night);
  check('Tidal Crown: 3 laps, 98-103%, no band, night and more jellies', r.crown.laps === 3 && r.crown.pace.join() === '0.98,1.03' && inR('crown') && r.crown.band === 0 && r.crown.night && r.crown.jellies > r.reef.jellies, `${r.crown.jellies} jellies vs ${r.reef.jellies}`);
  check('higher tiers: more riders take the kelp lanes ("smarter lines")', r.reef.lanes.length > r.coral.lanes.length && r.crown.lanes.length > r.reef.lanes.length);
  L.summary(h);
};
