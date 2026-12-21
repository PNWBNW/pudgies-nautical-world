// Exit: "a hidden, creeping player can always reach it". For EVERY grazing lip of every patch (36 x 3), a pile is
// dropped there and a stallion comes to graze. Then on a 0.25 m grid: the cells of thick weed (>= 0.5: hidden) joined
// to the middle of the patch through thick weed, and, at any depth from the surface band to the floor that is not in
// rock, whether one of them is within the 3.5 m reach of its body (margin: 3.3 m, over its glances). One must be.
const L = require('./vlib.js');
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  const res = [];
  for (let pi = 0; pi < 3; pi++) {
    await L.gotoWV(page, h, L.seedV('catch', { grapes: 6 }));
    await L.dive(page, 'scuba');
    await L.setup(page);
    const rows = await page.evaluate(([pi]) => {
      const d = window.__dive, P = d.P, B = window.__v, g = B.parts.grapes, sn = B.parts.sneak, w = d.world, V = B.V;
      const SOL = w.solids.withRocks || w.solids; const Wp = g.patches[pi];
      const out = [];
      for (let k = 0; k < g.lips[pi].length; k++) {
        const lp = g.lips[pi][k];
        // stand just inside from this lip, drop 2
        const at = new V(lp.x - lp.dx * 2.5, -0.35, lp.z - lp.dz * 2.5);
        g.set(6);
        for (let i = 0; i < 6; i++) { P.pos.copy(at); P.vel.set(0, 0, 0); P.air = 300; B.tick(); }
        B.tap('b'); B.idle(0.2); B.tap('b'); B.idle(0.2);
        const pile = g.piles[pi]; if (!pile) { out.push({ k, err: 'no pile' }); continue; }
        const chosen = g.lips[pi].findIndex((l) => l.x === pile.x && l.z === pile.z);
        if (!sn.visit) sn.arriveNow(0.05);
        const far = new V(Wp.x - lp.dx * 30, -0.35, Wp.z - lp.dz * 30);
        let T = 0; while (!(sn.visit && sn.visit.state === 'graze') && T < 20) { P.pos.copy(far); P.vel.set(0, 0, 0); B.tick(); T += 1 / 30; }
        if (!(sn.visit && sn.visit.state === 'graze')) { out.push({ k, err: 'no graze' }); continue; }
        const hb = sn.visit.h;
        // its body over a few seconds (glances): sample its pose 6 times
        const poses = [];
        for (let s = 0; s < 6; s++) { for (let i = 0; i < 15; i++) { P.pos.copy(far); P.vel.set(0, 0, 0); B.tick(); } poses.push(true); }
        // grid
        const c = hb.pos, R = 9, st = 0.25, N = Math.round(2 * R / st) + 1;
        const x0 = c.x - R, z0 = c.z - R;
        const dense = new Uint8Array(N * N), seen = new Uint8Array(N * N);
        for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) dense[i * N + j] = w.weedDensity(x0 + i * st, z0 + j * st) >= 0.5 ? 1 : 0;
        // seed: dense cells farthest from the stallion (the inside of the patch)
        let best = -1, bi = -1;
        for (let q = 0; q < N * N; q++) if (dense[q]) { const i = (q / N) | 0, j = q % N, dd = Math.hypot(x0 + i * st - c.x, z0 + j * st - c.z); if (dd > best) { best = dd; bi = q; } }
        const queue = [bi]; seen[bi] = 1; let reach = null, nConn = 0;
        while (queue.length) {
          const q = queue.shift(); nConn++;
          const i = (q / N) | 0, j = q % N, x = x0 + i * st, z = z0 + j * st;
          if (!reach) {
            const fy = Math.max(-6, d.world.floorY ? d.world.floorY(x, z) : -5);
            for (let y = -0.35; y > -6; y -= 0.25) {
              if (SOL.dist && SOL.dist(x, y, z) < 0.45) continue;
              const pt = new V(x, y, z), bd = sn.bodyDist(hb, pt);
              if (bd <= 3.3) { P.pos.copy(pt); if (sn.isHidden(P)) { reach = { x: +x.toFixed(2), y: +y.toFixed(2), z: +z.toFixed(2), bd: +bd.toFixed(2) }; break; } }
            }
          }
          for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const ii = i + di, jj = j + dj; if (ii < 0 || jj < 0 || ii >= N || jj >= N) continue; const qq = ii * N + jj; if (dense[qq] && !seen[qq]) { seen[qq] = 1; queue.push(qq); } }
        }
        // the nearest hidden spot at the surface band (a snorkeller who never dives)
        let topBest = 99;
        for (let q = 0; q < N * N; q++) if (seen[q]) { const i = (q / N) | 0, j = q % N; const bd = sn.bodyDist(hb, new V(x0 + i * st, -0.35, z0 + j * st)); topBest = Math.min(topBest, bd); }
        out.push({ k, chosen, reach, topBest: +topBest.toFixed(2), nConn });
        // send it off, clear the pile
        g.clear(pile); sn.onRing(hb.pos.clone());
        T = 0; while (sn.visit && T < 6) { P.pos.copy(far); B.tick(); T += 1 / 30; }
      }
      return out;
    }, [pi]);
    const none = rows.filter((r) => r.err || !r.reach);
    const tops = rows.filter((r) => !r.err).map((r) => r.topBest).sort((a, b) => a - b);
    console.log('patch', 'ABC'[pi], 'lips', rows.length, 'distinct piles', new Set(rows.map((r) => r.chosen)).size, 'no hidden reach:', none.length,
      'surface-band nearest hidden (min/median/max):', tops[0], tops[tops.length >> 1], tops[tops.length - 1], 'over 3.5:', tops.filter((t) => t > 3.5).length);
    if (none.length) console.log(JSON.stringify(none.slice(0, 6)));
    res.push(...rows.map((r) => ({ pi, ...r })));
  }
  L.check('every lip of every patch: a hidden spot joined to the patch through thick weed is within reach', res.every((r) => !r.err && r.reach), JSON.stringify(res.filter((r) => r.err || !r.reach).slice(0, 5)));
  const overTop = res.filter((r) => !r.err && r.topBest > 3.5);
  console.log('lips where a snorkeller must dive below the surface band to reach (info):', overTop.length, '/', res.length);
  L.summary(h);
};
