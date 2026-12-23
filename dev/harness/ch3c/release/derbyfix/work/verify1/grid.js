// every 2 m of the loop x every offset rope to rope: put there at cruise, heading along the course, full stick 0.4 s; worst of the ride's
// speed and the ground covered. Then the same in both lanes. And: how far is the course's floor, and the nearest solid.
const V = require('./q.js');
module.exports = async (page, h) => {
  await V.setup(page, h);
  console.log(await page.evaluate(() => { const D = window.__ch3.parts.derby; Object.assign(D.TUNE, { RING_R: 0, JELLY_R: 0, WALL_R: 0, CAP: 1e9, TIMEOUT: 1e9 }); return window.__q.go(); }));
  const lats = (process.env.LATS || '-7,-6.5,-6,-5,-4,-2,0,2,4,5,6,6.5,7').split(',').map(Number), STEP = +(process.env.STEP || 2);
  const all = [];
  for (const lat of lats) {
    const r = await page.evaluate(async ([lat, STEP]) => {
      const W = await import('./js/world.js'), Q = window.__q, D = window.__ch3.parts.derby, R = window.__ch3.parts.ride, out = []; let minF = 9, atF = 0;
      Q.on = true; Q.my = 1; Q.mx = 0;
      for (let s = 0; s < D.LEN; s += STEP) {
        const p = D.posAt(s, lat), t = D.sample(s), y = Math.atan2(t.tx, t.tz); const px = p.x, pz = p.z;
        const dep = -W.floorY(px, pz); if (dep < minF) { minF = dep; atF = s; }
        R.warp(px, pz, y); D.me.s = s; D.me.prog = s; D.me.offT = D.me.wrongT = D.me.brushT = D.me.stallT = D.me.wobT = 0; R.mods.kick = 9 / 1; R.mods.mul = 1;
        // (kick to a cruise, then hold)
        Q.tick(1); let mv = 99; const x0 = R.h.pos.x, z0 = R.h.pos.z; let path = 0, lx = x0, lz = z0;
        for (let i = 0; i < 12; i++) { const T = D.posAt(D.me.s + 5, lat); Q.mx = Math.max(-1, Math.min(1, -Q.ang(Math.atan2(T.x - R.h.pos.x, T.z - R.h.pos.z), R.yaw) * 4)); Q.tick(1); mv = Math.min(mv, R.speed); path += Math.hypot(R.h.pos.x - lx, R.h.pos.z - lz); lx = R.h.pos.x; lz = R.h.pos.z; }
        out.push([s, +(Math.min(mv, path / 0.4) / R.TUNE.CRUISE).toFixed(2)]);
      }
      return { out, minF: +minF.toFixed(2), atF, LEN: D.LEN };
    }, [lat, STEP]);
    const low = r.out.filter((a) => a[1] < 0.8), m = Math.min(...r.out.map((a) => a[1])); all.push(m);
    console.log(`lat ${lat}: n ${r.out.length} min ${m} at s ${r.out.find((a) => a[1] === m)[0]}; under 95%: ${JSON.stringify(r.out.filter((a) => a[1] < 0.95))}; shallowest ${r.minF} m at s ${r.atF}`);
    V.check(`lat ${lat} >= 80% everywhere`, !low.length, low.slice(0, 20)); V.check(`lat ${lat} >= 2 m deep`, r.minF >= 2, String(r.minF));
  }
  const ln = await page.evaluate(async () => { const W = await import('./js/world.js'), Q = window.__q, D = window.__ch3.parts.derby, R = window.__ch3.parts.ride, o = []; for (const l of D.LANES) for (const w of [-1.6, -0.8, 0, 0.8, 1.6]) { let m = 9, at = 0, mf = 9; for (let u = 0; u < l.ch - 4; u += 2) { const x = l.ax + l.ux * u + l.uz * w, z = l.az + l.uz * u - l.ux * w; mf = Math.min(mf, -W.floorY(x, z)); R.warp(x, z, Math.atan2(l.ux, l.uz)); D.me.s = l.s0 + u * l.ratio; D.me.prog = D.me.s; D.me.brushT = D.me.wobT = D.me.stallT = 0; R.mods.mul = 1; R.mods.kick = 9; Q.mx = 0; Q.tick(1); let p = 0, lx = R.h.pos.x, lz = R.h.pos.z, mv = 9; for (let i = 0; i < 12; i++) { Q.tick(1); mv = Math.min(mv, R.speed); p += Math.hypot(R.h.pos.x - lx, R.h.pos.z - lz); lx = R.h.pos.x; lz = R.h.pos.z; } const v = Math.min(mv, p / 0.4) / 9; if (v < m) { m = v; at = u; } } o.push([l.id, w, +m.toFixed(2), at, +mf.toFixed(2)]); } return o; });
  console.log('lanes [id, w, min share, at, shallowest]', JSON.stringify(ln)); V.check('lanes >= 80%', ln.every((a) => a[2] >= 0.8));
  V.summary(h);
};
