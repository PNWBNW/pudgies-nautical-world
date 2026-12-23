// fix1: how close are the harder derbies for each kind of player? Like verify1/margin.js, plus two players:
// mash (DASH pressed whenever a pip is left, anywhere: the most a gallop can give) and half (a burst every 8 s).
// REF_REEF / REF_CROWN override TIERS[t].ref in the page (for tuning only; unset = the build's own).
const L = require('../lib.js');
module.exports = async (page, h) => {
  const { check } = L;
  const out = [];
  const tiers = (process.env.TIERS || 'reef,crown').split(',');
  const kinds = (process.env.KINDS || 'mash,gallop,half,plain').split(',');
  for (const tier of tiers) for (const kind of kinds) {
    await L.gotoWV(page, h, L.seedDone()); await L.dive(page, 'snorkel'); await L.setup(page); await page.waitForTimeout(400);
    await page.evaluate(L.rbInPage);
    await page.evaluate(([rr, rc]) => { const T = window.__ch3.parts.derby.TIERS; if (rr) T.reef.ref = +rr; if (rc) T.crown.ref = +rc; }, [process.env.REF_REEF || '', process.env.REF_CROWN || '']);
    const ref = await page.evaluate((t) => { window.__ch3.parts.derby.choose(t); return window.__ch3.parts.derby.TIERS[t].ref; }, tier);
    await L.toLine(page, 1);
    await page.evaluate((k) => window.__rb.start({ seed: 3, help: false, rings: 0.9, gallop: k === 'gallop' }), kind);
    await page.evaluate(() => window.__ch3.parts.derby.lineUp());
    const fin = {}; let T = 0; const sp = [];
    for (; T < 480; T += 1) {
      const s = await page.evaluate((kind) => { const D = window.__ch3.parts.derby, R = window.__ch3.parts.ride, rb = window.__rb, B = window.__b, st0 = window.__dive.input.state; let at = null; window.__hk = window.__hk || 0; for (let i = 0; i < 30; i++) { const was = D.me.done; rb.drive(); if (kind === 'mash' && R.pips > 0 && D.stateName === 'race') st0.a.pressed = st0.a.down = true; if (kind === 'half' && D.stateName === 'race' && (window.__hk -= 1 / 30) <= 0 && R.pips > 0) { st0.a.pressed = st0.a.down = true; window.__hk = 8; } B.tick(); st0.b.pressed = st0.b.down = st0.a.pressed = st0.a.down = false; if (!was && D.me.done) at = D.state().riders.map((r) => [r.id, +r.prog.toFixed(0), r.done]); } const st = D.state(); return { st: st.state, raceT: st.raceT, me: st.done, at, rid: st.riders.map((r) => [r.id, r.done, r.prog]), sp: R.speed }; }, kind);
      if (s.at) fin.atMyFinish = s.at;
      if (s.st === 'race') sp.push(s.sp);
      for (const [id, dn] of s.rid) if (dn && !fin[id]) fin[id] = s.raceT;
      if (s.me && !fin.you) fin.you = s.raceT;
      if (fin.atMyFinish) break;
    }
    const st = await page.evaluate(() => { const D = window.__ch3.parts.derby; window.__rb.stop(); window.__hk = 0; const s = D.state(); return { place: s.place, time: s.time, LEN: s.LEN, laps: s.laps }; });
    const RACE = st.laps * st.LEN, best = Math.max(...(fin.atMyFinish || []).filter((r) => !['jinx', 'abe'].includes(r[0])).map((r) => r[1]));
    // the best rider's gap when you finish, in seconds at your average
    const myAvg = RACE / st.time, gapS = (RACE - best) / myAvg;
    const row = { tier, kind, ref, place: st.place, time: +st.time.toFixed(1), myAvg: +myAvg.toFixed(2), bestRider: best, gapS: +gapS.toFixed(1), at: fin.atMyFinish };
    console.log('ROW', JSON.stringify(row));
    out.push(row);
  }
  check('(probe) ran', out.length > 0);
  L.summary(h);
};
