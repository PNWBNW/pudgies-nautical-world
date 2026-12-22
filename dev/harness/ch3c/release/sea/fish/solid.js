// Three minutes of the lagoon with somebody swimming a round of the story's places, mending day on (all the folk out):
// no fish, big or little, in a rock, a wall, the Wet Barn, a corral, or a penguin; and the pairs keep in pairs.
const L = require('./lib.js');
module.exports = async (page, h) => {
  const mob = process.argv.includes('--mobile'); if (mob) await page.setViewportSize({ width: 844, height: 390 });
  await L.gotoWV(page, h, L.seed7()); await L.dive(page); await L.setup(page);
  const r = await page.evaluate((SPOTS) => {
    const d = window.__dive, P = d.P, w = d.world, S = w.solids.withRocks || w.solids, S0 = w.solids, LM = w.landmarks, dt = 1 / 30, B = LM.wetBarn;
    const folk = (window.__ch3.parts.cowboys || {}).list || [], bx = [-53, -41, -55, -45];
    const o = { fishFrames: 0, littleFrames: 0, rock: 0, sand: 0, above: 0, pen: 0, barn: 0, folk: 0, diver: 0, folkOn: 0, ex: {}, pairN: 0, pairNear: 0, pairMax: 0, apart: 0 };
    const note = (k, m) => { o[k]++; if (!o.ex[k]) o.ex[k] = m; }, apartT = new Map();
    let t = 0, i = 0; let sx = SPOTS[0][1], sz = SPOTS[0][3];
    const look = (x, y, z, size, id, state) => {
      if (S.dist(x, y, z) < 0) note('rock', [id, state, x.toFixed(1), y.toFixed(1), z.toFixed(1), S0.dist(x, y, z) < 0 ? 'solid' : 'boulder']);
      if (y < -w.floorDepth(x, z) - 0.05) note('sand', [id, state, x.toFixed(1), y.toFixed(1), z.toFixed(1)]);
      if (y > 0.05 && state !== 'fly') note('above', [id, state, y.toFixed(2)]);
      if (state !== 'fly') for (const c of LM.corrals) if (Math.hypot(x - c.x, z - c.z) < c.r) note('pen', [id, state, c.id]);
      if (x > bx[0] && x < bx[1] && z > bx[2] && z < bx[3] && y < -0.9) note('barn', [id, state]);
      for (const f of folk) if (f.on && Math.hypot(f.pos.x - x, f.pos.y - y, f.pos.z - z) < 0.75) note('folk', [id, state, f.id || f.name]);
    };
    for (; t < 180; t += dt) {
      const q = SPOTS[(i + 1) % SPOTS.length], dx = q[1] - sx, dz = q[3] - sz, l = Math.hypot(dx, dz);
      if (l < 1) i++; else { sx += dx / l * 6.5 * dt; sz += dz / l * 6.5 * dt; }
      P.pos.set(sx, -1.3, sz); P.vel.set(0, 0, 0); P.air = 30; P.yaw = Math.atan2(dx, dz); d.step(dt);
      o.folkOn = Math.max(o.folkOn, folk.filter((f) => f.on).length);
      for (const f of d.fish.fish) {
        if (f.dead || f.state === 'hide' || f.sp.quirk === 'bury') continue;
        o.fishFrames++; look(f.pos.x, f.pos.y, f.pos.z, f.sp.size, f.sp.id, f.state);
      }
      if (d.fish.shoals) d.fish.shoals.each((x, y, z, s, seen) => { if (!seen) return; o.littleFrames++; look(x, y, z, s, 'little', ''); if (Math.hypot(x - P.pos.x, y - P.pos.y, z - P.pos.z) < 0.7) note('diver', []); });
      for (const g of new Set(d.fish.fish.filter((f) => f.sp.id === 'flutter' && !f.dead).map((f) => f.group))) {
        const m = g.members.filter((f) => !f.dead); if (m.length < 2) continue;
        const a = m[0].pos.distanceTo(m[1].pos); o.pairN++; if (a < 2.5) o.pairNear++; o.pairMax = Math.max(o.pairMax, a);
        const u = a >= 2.5 ? (apartT.get(g) || 0) + dt : 0; apartT.set(g, u); o.apart = Math.max(o.apart, u);
      }
    }
    o.pairMax = +o.pairMax.toFixed(1); o.apart = +o.apart.toFixed(1); o.pairShare = +(o.pairNear / (o.pairN || 1)).toFixed(3); return o;
  }, L.SPOTS);
  console.log(JSON.stringify(r));
  if (L.SEA) {
    for (const k of ['rock', 'sand', 'above', 'pen', 'barn', 'folk', 'diver']) L.check(`no fish: ${k}`, r[k] === 0, `${r[k]} ${JSON.stringify(r.ex[k] || '')}`);
    L.check('the folk were out, and there were fish to look at', r.folkOn >= 6 && r.fishFrames > 100000 && r.littleFrames > 20000, `${r.folkOn} ${r.fishFrames} ${r.littleFrames}`);
    L.check('butterflyfish keep in pairs (within 2.5 m of each other nearly always, never apart for long)', r.pairN > 2000 && r.pairShare > 0.93 && r.apart < 5, `${r.pairShare}, longest apart ${r.apart} s, farthest ${r.pairMax} m`);
  }
  L.summary(h);
};
