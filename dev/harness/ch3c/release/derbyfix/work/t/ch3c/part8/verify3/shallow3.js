// Deterministic repro: in the race, put your stallion inside the course's ropes (the buoys are 7 m either side of the
// middle) at s 520 on the outer side, heading straight along the course, full stick, no steering, 4 s of game time.
// How far does it get? Compared with the same at lat -4, 0 and +5. (ride.js: "too shallow is a shore: it stops".)
const V = require('./v3lib.js');
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await V.L.gotoWV(page, h, V.L.seed8()); await V.L.dive(page, 'snorkel'); await V.setup(page);
  await V.atLine(page, 1); await V.tapB(page);
  await page.evaluate(() => { const V = window.__v3; V.on = true; V.my = 0; V.mx = 0; for (let i = 0; i < 130; i++) V.tick(); });
  const rows = [];
  for (const lat of [0, -4, -5, -5.5, -6, -6.5, 5]) {
    const r = await page.evaluate(async (lat) => {
      const W = await import('./js/world.js');
      const c = window.__ch3, D = c.parts.derby, R = c.parts.ride, V = window.__v3;
      const p = D.posAt(520, lat), q = D.sample(520);
      // the nearest buoy: is this inside the ropes?
      let bd = 1e9; for (const b of window.__dive.world.landmarks.derby.buoys) bd = Math.min(bd, Math.hypot(b.x - p.x, b.z - p.z));
      R.warp(p.x, p.z, Math.atan2(q.tx, q.tz)); D.me.s = 520; D.me.prog = 520;
      V.on = true; V.my = 1; V.mx = 0;
      const x0 = R.h.pos.x, z0 = R.h.pos.z; let minV = 99;
      for (let i = 0; i < 120; i++) { V.tick(); if (i > 30) minV = Math.min(minV, R.speed); }
      const moved = Math.hypot(R.h.pos.x - x0, R.h.pos.z - z0);
      return { lat, moved: +moved.toFixed(1), speedEnd: +R.speed.toFixed(2), minV: +minV.toFixed(2), prog: +(D.me.prog - 520).toFixed(1), floorAhead: +W.floorY(p.x + q.tx * 12, p.z + q.tz * 12).toFixed(2), nearestBuoy: +bd.toFixed(1), state: D.stateName };
    }, lat);
    rows.push(r); console.log(JSON.stringify(r));
    if (lat === -6) await page.screenshot({ path: __dirname + '/shots/shallow-stuck-lat-6.png' });
  }
  const free = rows.find((r) => r.lat === 0);
  for (const r of rows) V.check(`inside the ropes at lat ${r.lat}: full stick carries you on (>= 70% of the middle's distance)`, r.moved >= 0.7 * free.moved, JSON.stringify(r));
  V.summary(h);
};
