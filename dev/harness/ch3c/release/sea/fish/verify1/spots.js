// One continuous snorkel tour (no reset, no populate): arrive at each of my 12 spots at 6.5 m/s from the last one, then turn 36 deg/s for 5 s.
const L = require('./lib.js');
const S = [['arrival reef', -96, -126], ['reef S of pier', -68, -96], ['corral 1 rim', -48, -83], ['Wet Barn S', -47, -40], ['pier W', -30, -63], ['corral 3', 34, -82], ['Saddle Key N', 1, 22], ['corral 2', 26, 30], ['derby lagoon E', 70, 60], ['grape flat C', 114, 32], ['derby lagoon N', -18, 108], ['grape flat A', -80, 108], ['weed A', -106, 90], ['grape flat B', -112, 18], ['weed B', -118, -28]];
module.exports = async (page, h) => {
  await page.setViewportSize(L.mob ? { width: 664, height: 390 } : { width: 844, height: 390 });
  await L.gotoWV(page, h, L.seed7()); await L.dive(page); await L.setup(page);
  await page.evaluate(() => { window.__T = { x: -98, z: -130 }; }); const rows = [];
  for (let lap = 0; lap < 2; lap++) for (const [i, [name, x, z]] of S.entries()) {
    const r = await page.evaluate(([x, z]) => {
      const d = window.__dive, P = d.P, T = window.__T, dt = 1 / 30, w = d.world, SR = w.solids.withRocks || w.solids, V = P.pos.constructor, a = new V(), c = new V(); d.G.paused = false;
      const y = -1.4, len = Math.hypot(x - T.x, z - T.z), yaw0 = Math.atan2(x - T.x, z - T.z);
      const hold = (px, pz, yaw) => { P.pos.set(px, y, pz); P.vel.set(0, 0, 0); P.yaw = yaw; P.pitch = 0; P.air = 20; d.step(dt); };
      for (let s = 0; s < len; s += 6.5 * dt) hold(T.x + (x - T.x) * s / len, T.z + (z - T.z) * s / len, yaw0);
      T.x = x; T.z = z; const cam = d.camera, k = innerHeight / (2 * Math.tan(cam.fov * Math.PI / 360));
      const see = (px, py, pz, size) => { c.set(px, py, pz); const D = c.distanceTo(cam.position); if (D > 28 || size / D * k < 5) return false; a.copy(c).project(cam); return Math.abs(a.x) < 0.95 && Math.abs(a.y) < 0.95 && a.z < 1 && SR.clearTo(cam.position, c, 0.05) >= 1; };
      const o = { t3: null, max: 0, big: 0 };
      for (let t = 0; t < 5; t += dt) { hold(x, z, yaw0 + t * 0.63); cam.updateMatrixWorld(); let n = 0; for (const f of d.fish.fish) if (!f.dead && f.grow > 0.5 && !(f.camo > 0.5) && f.sp.quirk !== 'bury' && see(f.pos.x, f.pos.y, f.pos.z, f.sp.size)) n++; o.big = Math.max(o.big, n); d.fish.shoals && d.fish.shoals.each((px, py, pz, s, seen) => { if (seen && see(px, py, pz, s)) n++; }); if (o.t3 === null && n >= 3) o.t3 = +t.toFixed(1); o.max = Math.max(o.max, n); }
      d.G.paused = true; o.out = d.fish.fish.length; return o;
    }, [x, z]);
    rows.push(r); console.log(String(lap), name.padEnd(16), 't3', r.t3, 'max', r.max, 'catchable', r.big, 'out', r.out);
    if (lap === 0 && [0, 3, 6, 8, 10].includes(i)) { await page.addStyleTag({ content: '#pause{opacity:0!important}' }); await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r))))); await page.screenshot({ path: `${L.SHOTS}/spot-${L.TAG}-${i}.png` }); }
  }
  console.log('within 5 s:', rows.filter((r) => r.t3 !== null).length, 'of', rows.length, 'avg max', (rows.reduce((a, r) => a + r.max, 0) / rows.length).toFixed(1), 'avg catchable', (rows.reduce((a, r) => a + r.big, 0) / rows.length).toFixed(1));
  if (L.SEA) L.check('3 fish in 5 s everywhere', rows.every((r) => r.t3 !== null)); L.summary(h);
};
