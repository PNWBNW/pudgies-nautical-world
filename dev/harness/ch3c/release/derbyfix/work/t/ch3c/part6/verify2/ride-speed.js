// verify2: is riding measurably faster than swimming, played honestly both ways? Over the same straight open-water
// line (found in the page: deep enough to ride at the top, inside the map, no rock), timed to 150 m and 300 m:
//   swim: stick only; tap-dash spam; charge-dash spam (hold 0.6 s, let go) -- both outfits
//   ride: stick only; gallop whenever a pip is back; tired (energy 0.3) stick and gallop; worn out (0.1)
// Also: a cared-for stallion (0.3 -> three jobs) rides at full speed again (checked in care-energy.js).
// node harness.js ch3c/part6/verify2/ride-speed.js [--mobile]
const L = require('./vlib.js');
function findLine() {
  const d = window.__dive, W = d.world, c = window.__ch3;
  const { floorY } = window.__vfy2 || {};
  const fl = (x, z) => W.floorAt ? W.floorAt(x, z) : null;
  return null;
}
function trial([mode, outfit, energy, dist, line]) {
  const d = window.__dive, P = d.P, B = window.__b, c = window.__ch3, p = c.parts, R = p.ride, T = window.__T, st = d.input.state;
  const [x0, z0, yaw] = line;
  const ride = mode.startsWith('ride');
  T.on = true; T.lx = T.ly = T.mx = T.my = 0;
  if (R.mounted) R.dismount('test');
  for (let i = 0; i < 10; i++) B.tick();
  d.setOutfit && outfit && P.outfit !== outfit && d.setOutfit(outfit);
  for (let i = 0; i < 20; i++) { P.pos.set(x0, ride ? -0.6 : -0.6, z0); P.vel.set(0, 0, 0); P.yaw = yaw; P.pitch = 0; P.air = 30; B.tick(); }
  if (ride) {
    R.place('near'); R.h.pos.set(x0 + 1.5, -0.4, z0); R.h.yaw = yaw;
    for (let i = 0; i < 5; i++) { P.pos.set(x0, -0.6, z0); P.yaw = yaw; B.tick(); }
    R.mount(); for (let i = 0; i < 30; i++) B.tick();
    R.energy = energy;
  }
  const sx = ride ? R.h.pos.x : P.pos.x, sz = ride ? R.h.pos.z : P.pos.z;
  const pos = () => (ride ? R.h.pos : P.pos);
  let t = 0, t150 = null, t300 = null, held = 0, maxSp = 0, gallops = 0, minY = 0;
  T.my = 1;
  const e0 = ride ? R.energy : null;
  while (t < 80) {
    // keep heading straight (a thumb correcting drift)
    const hy = ride ? R.yaw : P.yaw, df = Math.atan2(Math.sin(yaw - hy), Math.cos(yaw - hy));
    T.lx = Math.max(-1, Math.min(1, -df * 3));
    if (mode === 'swim-tap') { if (!P.dashing && P.cool <= 0 && !P.charging) { st.a.pressed = true; st.a.down = true; held = 1; } else if (held) { st.a.down = false; st.a.released = true; held = 0; } }
    if (mode === 'swim-charge') { if (!P.dashing && P.cool <= 0 && !P.charging && !st.a.down) { st.a.pressed = true; st.a.down = true; held = 0; } else if (st.a.down) { held += 1 / 30; if (held >= 0.6) { st.a.down = false; st.a.released = true; } } }
    if (mode === 'ride-gallop' && !R.gallop && R.pips > 0) { st.a.pressed = true; gallops++; }
    B.tick(); t += 1 / 30;
    const q = pos(), dd = Math.hypot(q.x - sx, q.z - sz);
    maxSp = Math.max(maxSp, ride ? R.speed : Math.hypot(P.vel.x, P.vel.z)); minY = Math.min(minY, q.y);
    if (t150 === null && dd >= 150) t150 = +t.toFixed(2);
    if (dd >= dist) { t300 = +t.toFixed(2); break; }
    if (ride && !R.mounted) break;
  }
  st.a.down = false;
  T.on = false; T.my = 0; T.lx = 0;
  const out = { mode, outfit, energy, t150, t300, maxSp: +maxSp.toFixed(1), gallops, minY: +minY.toFixed(2), eUsed: ride ? +(e0 - R.energy).toFixed(3) : null, warn: B.warn, mounted: ride ? R.mounted : null, scale: d.penguin.root.scale.x };
  if (ride && R.mounted) R.dismount('test');
  return out;
}
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await L.boot(page, h, L.seed6('mend', {}, L.STAL('Pickle', 'coral', 1)));
  // a straight open line: deep (floor below -3 m), inside the map with room, no rock near it, 320 m long
  const line = await L.ev(page, async () => {
    const W = window.__dive.world;
    const { floorY } = await import('./js/world.js');
    const ok = (x, z) => floorY(x, z) < -3 && (!W.edge || W.edge(x, z, new window.__b.V()) > 8);
    const solid = W.solids?.withRocks || W.solids;
    const v = new window.__b.V();
    const clear = (x, z) => { if (!solid?.push) return true; v.set(x, -0.6, z); return !solid.push(v, 2.2, new window.__b.V()); };
    let best = null;
    for (let gx = -160; gx <= 160; gx += 20) for (let gz = -160; gz <= 160; gz += 20) for (let a = 0; a < 16; a++) {
      const yaw = a * Math.PI / 8, sx = Math.sin(yaw), cz = Math.cos(yaw);
      let L = 0; for (; L <= 320; L += 2) { const x = gx + sx * L, z = gz + cz * L; if (!ok(x, z) || !clear(x, z)) break; }
      if (!best || L > best[3]) best = [gx, gz, yaw, L];
    }
    return best;
  });
  console.log('line', JSON.stringify(line));
  const dist = Math.min(300, line[3] - 15);
  const modes = [['swim-stick', 'snorkel', 1], ['swim-tap', 'snorkel', 1], ['swim-charge', 'snorkel', 1], ['swim-charge', 'scuba', 1], ['ride-stick', 'snorkel', 1], ['ride-gallop', 'snorkel', 1], ['ride-stick', 'snorkel', 0.3], ['ride-gallop', 'snorkel', 0.3], ['ride-stick', 'snorkel', 0.1], ['ride-gallop', 'snorkel', 0.1]];
  const res = {};
  for (const [m, o, e] of modes) {
    const r = await L.ev(page, trial, [m, o, e, dist, line]);
    res[m + '/' + o + '/' + e] = r;
    console.log(JSON.stringify(r));
  }
  const g = (k) => res[k];
  const bestSwim = Math.min(...['swim-stick/snorkel/1', 'swim-tap/snorkel/1', 'swim-charge/snorkel/1', 'swim-charge/scuba/1'].map((k) => g(k).t300 || 999));
  L.check(`riding with the stick alone beats swimming with the stick by > 25% over ${dist} m`, g('ride-stick/snorkel/1').t300 && g('ride-stick/snorkel/1').t300 < g('swim-stick/snorkel/1').t300 * 0.8, `${g('ride-stick/snorkel/1').t300} s vs ${g('swim-stick/snorkel/1').t300} s`);
  L.check(`riding with gallops beats the best dash-spam swimming over ${dist} m`, g('ride-gallop/snorkel/1').t300 < bestSwim, `${g('ride-gallop/snorkel/1').t300} s vs best swim ${bestSwim} s`);
  L.check('riding with the stick alone beats the best dash-spam swimming (a kid who never gallops still feels faster)', g('ride-stick/snorkel/1').t300 < bestSwim, `${g('ride-stick/snorkel/1').t300} vs ${bestSwim}`);
  L.check('cruise tops at 9 m/s fresh, gallop 14 to 16', Math.abs(g('ride-stick/snorkel/1').maxSp - 9) < 0.2 && g('ride-gallop/snorkel/1').maxSp >= 13.9 && g('ride-gallop/snorkel/1').maxSp <= 16.1, `${g('ride-stick/snorkel/1').maxSp} / ${g('ride-gallop/snorkel/1').maxSp}`);
  L.check('tired (0.3) tops out at 90%: visibly slower', Math.abs(g('ride-stick/snorkel/0.3').maxSp - 8.1) < 0.2 && g('ride-stick/snorkel/0.3').t300 > g('ride-stick/snorkel/1').t300 * 1.08, `${g('ride-stick/snorkel/0.3').maxSp} m/s, ${g('ride-stick/snorkel/0.3').t300} s vs ${g('ride-stick/snorkel/1').t300} s`);
  L.check('worn out (0.1): it hops you off (a walk, no gallop)', g('ride-stick/snorkel/0.1').mounted === false && g('ride-gallop/snorkel/0.1').gallops <= 1, JSON.stringify([g('ride-stick/snorkel/0.1'), g('ride-gallop/snorkel/0.1')]));
  L.check('riding at the top on the snorkel: no air warning', Object.values(res).filter((r) => r.mode.startsWith('ride')).every((r) => !r.warn));
  L.check('the rider is full size (scale 1) while riding', Object.values(res).every((r) => r.scale === 1));
  L.summary(h);
};
