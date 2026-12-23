// verify1 probe: how hard are the harder derbies? For each tier and two players (gallop: the DASH button pressed on
// straights whenever a pip is left; plain: full stick and rings, no gallop), the race time, your place, and each
// rider's finish time (ticks of 1/30 s), so the riders' real pace can be compared with yours.
const L = require('../lib.js');
module.exports = async (page, h) => {
  const { check } = L;
  const out = [];
  const tiers = (process.env.TIERS || 'reef,crown').split(',');
  const kinds = (process.env.KINDS || 'gallop,plain').split(',');
  for (const tier of tiers) for (const kind of kinds) {
    await L.gotoWV(page, h, L.seedDone()); await L.dive(page, 'snorkel'); await L.setup(page); await page.waitForTimeout(400);
    await page.evaluate(L.rbInPage);
    await page.evaluate((t) => window.__ch3.parts.derby.choose(t), tier);
    await L.toLine(page, 1);
    await page.evaluate((k) => window.__rb.start({ seed: 3, help: false, rings: 0.9, gallop: k === 'gallop' }), kind);
    await page.evaluate(() => window.__ch3.parts.derby.lineUp());
    const fin = {}; let T = 0, sp = [];
    for (; T < 420; T += 1) {
      const s = await page.evaluate(() => { const D = window.__ch3.parts.derby, R = window.__ch3.parts.ride, rb = window.__rb, B = window.__b, st0 = window.__dive.input.state; let at = null; for (let i = 0; i < 30; i++) { const was = D.me.done; rb.drive(); B.tick(); st0.b.pressed = st0.b.down = st0.a.pressed = st0.a.down = false; if (!was && D.me.done) at = D.state().riders.map((r) => [r.id, +r.prog.toFixed(0), r.done]); } const st = D.state(); return { st: st.state, raceT: st.raceT, me: st.done, at, rid: st.riders.map((r) => [r.id, r.done, r.prog]), sp: R.speed }; });
      if (s.at) fin.atMyFinish = s.at;
      if (s.st === 'race') sp.push(s.sp);
      for (const [id, dn] of s.rid) if (dn && !fin[id]) fin[id] = s.raceT;
      if (s.me && !fin.you) fin.you = s.raceT;
      if (fin.atMyFinish) break;
    }
    const st = await page.evaluate(() => { const D = window.__ch3.parts.derby; window.__rb.stop(); const s = D.state(); return { place: s.place, time: s.time, LEN: s.LEN, laps: s.laps, rid: s.riders.map((r) => [r.id, +r.prog.toFixed(0), r.done]) }; });
    const avg = sp.reduce((a, b) => a + b, 0) / Math.max(1, sp.length);
    const row = { tier, kind, place: st.place, time: +st.time.toFixed(1), myAvg: +(st.laps * st.LEN / st.time).toFixed(2), rideSpeed: +avg.toFixed(2), fin, rid: st.rid };
    console.log('ROW', JSON.stringify(row));
    out.push(row);
  }
  check('(probe) ran', out.length > 0);
  L.summary(h);
};
