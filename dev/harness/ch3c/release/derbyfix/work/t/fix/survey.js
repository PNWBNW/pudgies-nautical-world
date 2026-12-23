// The whole loop and both lanes, sampled: the floor's depth and what solid rock/wood a ridden stallion would bump, at every
// 2 m along and every 0.5 m across, rope to rope (the ropes are straight from buoy to buoy: a chord, so inside a bend a
// little nearer than 7 m).
const V = require('../ch3c/part8/verify3/v3lib.js');
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await V.L.gotoWV(page, h, V.L.seed8()); await V.L.dive(page, 'snorkel'); await V.setup(page);
  const r = await page.evaluate(async () => {
    const W = await import('./js/world.js'), T3 = await import('./vendor/three.module.min.js');
    const w = window.__dive.world, D = window.__ch3.parts.derby, SOL = w.solids.withRocks || w.solids, B = w.landmarks.derby.buoys;
    const v = new T3.Vector3(), n = new T3.Vector3(), out = { shallow: [], solid: [], min: 99, lanes: [], LEN: D.LEN };
    const bump = (x, z, yaw) => { let m = 0; v.set(x, -0.4, z); SOL.push(v, 1.0, n); m = Math.hypot(v.x - x, v.z - z); const nx = x + Math.sin(yaw) * 1.7, nz = z + Math.cos(yaw) * 1.7; v.set(nx, -0.4, nz); SOL.push(v, 0.7, n); return +Math.max(m, Math.hypot(v.x - nx, v.z - nz)).toFixed(2); };
    for (let s = 0; s < D.LEN; s += 2) { const q = D.sample(s), yaw = Math.atan2(q.tx, q.tz); let row = [], sol = [];
      for (let lat = -7; lat <= 7; lat += 0.5) { const p = D.posAt(s, lat), d = -W.floorY(p.x, p.z); out.min = Math.min(out.min, d); if (d < 2) row.push([lat, +d.toFixed(2)]); const b = bump(p.x, p.z, yaw); if (b > 0.005) sol.push([lat, b]); }
      if (row.length) { const p = D.posAt(s, row[0][0]); out.shallow.push([s, +p.x.toFixed(0), +p.z.toFixed(0), JSON.stringify(row)]); } if (sol.length) { const p = D.posAt(s, sol[0][0]); out.solid.push([s, +p.x.toFixed(1), +p.z.toFixed(1), JSON.stringify(sol)]); } }
    for (const ln of D.LANES) for (let a = 0; a <= ln.ch; a += 2) { let row = [], sol = []; for (let k = -3; k <= 3; k += 0.5) { const x = ln.ax + ln.ux * a + ln.uz * k, z = ln.az + ln.uz * a - ln.ux * k, d = -W.floorY(x, z); if (d < 2) row.push([k, +d.toFixed(2)]); const b = bump(x, z, Math.atan2(ln.ux, ln.uz)); if (b > 0.005) sol.push([k, b]); } if (row.length || sol.length) out.lanes.push([ln.id, a, JSON.stringify(row), JSON.stringify(sol)]); }
    out.buoyLat = B.map((b) => { let best = 1e9, bs = 0; for (let s = 0; s < D.LEN; s += 1) { const q = D.sample(s); const d = Math.hypot(q.x - b.x, q.z - b.z); if (d < best) { best = d; bs = s; } } return +best.toFixed(2); });
    return out;
  });
  console.log('LEN', r.LEN, 'min depth', r.min); console.log('SHALLOW'); r.shallow.forEach((x) => console.log(x.join(' ')));
  console.log('SOLID'); r.solid.forEach((x) => console.log(x.join(' '))); console.log('LANES'); r.lanes.forEach((x) => console.log(x.join(' ')));
  console.log('buoy lat', Math.min(...r.buoyLat), Math.max(...r.buoyLat));
  V.summary(h);
};
