// EXIT: a stallion at full stick keeps at least 80% of its cruise at every 2 m of the loop, at every offset from rope to rope, on both laps,
// and in both kelp lanes. One whole race (2 laps) per offset, ridden with the stick at full and steered to hold the offset; rings, jellies
// and bubble walls are switched off (they are meant to change your speed), the sandbars are not (at a run you leap them). The lowest of
// the ride's own speed and the ground really covered (per 0.2 s) is kept for each 2 m of s on each lap.
// env: LATS="-7,-6.5,..." (default -7..7 by 1), LANES=1 (instead: the two lanes, w -1.5..1.5)
const V = require('../ch3c/part8/verify3/v3lib.js');
module.exports = async (page, h) => {
  const lats = process.env.LATS ? process.env.LATS.split(',').map(Number) : process.env.LANES ? [-1.5, -0.75, 0, 0.75, 1.5] : Array.from({ length: 15 }, (_, i) => i - 7);
  const lanes = !!process.env.LANES;
  await page.setViewportSize({ width: 844, height: 390 });
  await V.L.gotoWV(page, h, V.L.seed8()); await V.L.dive(page, 'snorkel'); await V.setup(page);
  for (const lat of lats) {
    await page.evaluate(() => { const c = window.__ch3, D = c.parts.derby; c.parts.story.hide?.(); c.ch3.patch({ derbyWon: false, done: false, helpedAbe: null }); c.ch3.setStep('derby'); D.end(); D.begin(); Object.assign(D.TUNE, { RING_R: 0, JELLY_R: 0, WALL_R: 0 }); for (let i = 0; i < 3; i++) window.__v3.tick(); });
    await V.atLine(page, 1); await V.tapB(page);
    const r = await page.evaluate(async ([lat, lanes]) => {
      const V = window.__v3, c = window.__ch3, D = c.parts.derby, R = c.parts.ride, ang = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
      V.on = true; V.my = 1; const bins = new Map(), hist = []; let n = 0, held = 0, arrow = 0, maxOff = 0;
      for (let i = 0; i < 90 && D.stateName !== 'race'; i++) V.tick(); V.on = true; for (let i = 0; i < 120 && D.stateName !== 'race'; i++) V.tick();
      while (!D.me.done && n++ < 330 * 30) {
        const s = D.me.s, h = R.h; let T = null, inL = null;
        if (lanes) for (const ln of D.LANES) if (s > ln.s0 - 14 && s < ln.s1 - 1) { let u = (h.pos.x - ln.ax) * ln.ux + (h.pos.z - ln.az) * ln.uz; const a = Math.max(u + 7, 7); if (a < ln.ch) { T = { x: ln.ax + ln.ux * a + ln.uz * lat, z: ln.az + ln.uz * a - ln.ux * lat }; if (u > ln.ch * ln.f0 && u < ln.ch * ln.f1) inL = [ln.id, u, (h.pos.x - ln.ax) * ln.uz - (h.pos.z - ln.az) * ln.ux]; } }
        if (!T) T = D.posAt(s + 6, lanes ? 0 : lat);
        V.mx = Math.max(-1, Math.min(1, -ang(Math.atan2(T.x - h.pos.x, T.z - h.pos.z), R.yaw) * 4));
        V.tick();
        if (D.stateName !== 'race') continue;
        hist.push([h.pos.x, h.pos.z]); if (hist.length > 7) hist.shift();
        const gnd = hist.length === 7 ? Math.hypot(hist[6][0] - hist[0][0], hist[6][1] - hist[0][1]) / 0.2 : 9, v = Math.min(R.speed, gnd);
        if (!document.getElementById('ch3-back').classList.contains('hidden')) arrow++;
        if (D.me.prog > 25 || D.state().raceT > 4) { const k = (Math.floor(D.me.prog / D.LEN) + 1) + ':' + (inL ? inL[0] + Math.floor(inL[1] / 2) * 2 : Math.floor(D.me.s / 2) * 2); if (!bins.has(k) || bins.get(k)[0] > v) bins.set(k, [v, inL ? inL[2] : D.me.lat]); if (!lanes || inL) { held = Math.max(held, Math.abs((inL ? inL[2] : D.me.lat) - lat)); } }
      }
      V.on = false; const cr = R.TUNE.CRUISE, all = [...bins.entries()].map(([k, [v, l]]) => [k, +(v / cr).toFixed(2), +l.toFixed(1)]).sort((a, b) => a[1] - b[1]);
      return { lat, bins: all.length, min: all[0], low: all.filter((a) => a[1] < 0.8).slice(0, 30), low90: all.filter((a) => a[1] < 0.9).length, held: +held.toFixed(1), arrow, time: D.me.time, place: D.me.place, brushes: D.me.brushes };
    }, [lat, lanes]);
    console.log(JSON.stringify(r));
    V.check(`${lanes ? 'lanes, w' : 'lat'} ${lat}: >= 80% of cruise at every 2 m, both laps`, r.low.length === 0 && r.bins > 500 && r.brushes === 0, JSON.stringify(r.min));
    V.check(`${lat}: no false way-back arrow`, r.arrow === 0, String(r.arrow));
  }
  V.summary(h);
};
