// Rescue and roam inside the Knotted Halls (reef).
//  rescue: out of air at N random spots in the maze's water (half snorkel, half scuba), no input: does the diver end up
//          breathing? counts frames in rock, the camera in rock, the time it takes.
//  roam:   a steering bot (like vfy/roam.js: yaw/pitch at the next point, stick forward; air kept topped up) swims every
//          passage both ways, in from the throat, out at the Ruin Door and back; counts stuck spots, frames in rock,
//          camera in rock or walled off from the diver.
// node harness.js maze/rr.js [--mobile]   (N=200)
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await page.goto(h.url); await page.waitForFunction(() => window.__dive, null, { timeout: 90000 });
  await page.click('#start'); await page.waitForTimeout(600);
  await page.evaluate(async () => { const W = await import('/js/world.js'); window.__fyf = W.floorY; const C = await import('/js/cave.js'); window.__caveDefs = C.caveDefs; document.getElementById('story').classList.add('hidden'); });
  const N = +(process.env.N || 200);
  const out = [];
  for (let batch = 0; batch < N / 10; batch++) {
    const r = await page.evaluate((batch) => {
      const d = window.__dive, P = d.P, w = d.world, st = d.input.state, fy = window.__fyf, m = w.systems.find((s) => s.name === 'Knotted Halls');
      let seed = 5000 + batch * 7919; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      const b = m.box, res = [];
      for (let k = 0; k < 10; k++) {
        const i = batch * 10 + k, outfit = i % 2 ? 'scuba' : 'snorkel';
        let p = null;
        for (let tries = 0; tries < 3000 && !p; tries++) {
          const x = b.min.x + rnd() * (b.max.x - b.min.x), y = b.min.y + rnd() * (b.max.y - b.min.y), z = b.min.z + rnd() * (b.max.z - b.min.z);
          if (m.airDist(x, y, z) > -1.2 || w.solids.dist(x, y, z) < 1.1 || y > fy(x, z) - 0.5) continue;   // in the cave's water, under the ground
          if (d.airStops.over({ x, y, z }) || w.vents.some((v) => (x - v.x) ** 2 + (z - v.z) ** 2 < 3.3 ** 2 && y - v.y > -2.6 && y - v.y < 7.1)) continue;
          const pk = m.pocketOver(x, y, z); if (pk && pk.y - y < 1.2) continue;
          p = [x, y, z];
        }
        if (!p) { res.push({ i, outfit, none: true }); continue; }
        d.setOutfit(outfit, false);
        P.pos.set(...p); P.vel.set(0, 0, 0); P.floatUp = false; P.phase = false; P.roofT = 0; P.stunT = 0; P.caveLeft = Infinity; P.dashT = 0; P.charging = false;
        d.G.paused = false; st.moveY = 0; st.moveX = 0; P.air = 0.02;
        let t = 0, phased = false, nBad = 0, first = null, nCam = 0, ok = false, wasFloat = false;
        while (t < 90) {
          d.step(1 / 30); t += 1 / 30; phased = phased || P.phase; wasFloat = wasFloat || P.floatUp;
          const q = P.pos, sd = w.solids.dist(q.x, q.y, q.z);
          if (!P.phase && sd < -0.3) { nBad++; first = first || [q.x, q.y, q.z].map((v) => +v.toFixed(1)); }
          const c = d.camera.position; if (t > 0.1 && w.solids.dist(c.x, c.y, c.z) < -0.05) nCam++;   // (the first frames after a teleport the camera is still on its way)
          if (wasFloat && !P.floatUp) { ok = true; break; }
        }
        res.push({ i, outfit, start: p.map((v) => +v.toFixed(1)), secs: +t.toFixed(1), ok, phased, nBad, first, nCam, end: [P.pos.x, P.pos.y, P.pos.z].map((v) => +v.toFixed(1)), surf: w.surfaceAt(P.pos) });
      }
      return res;
    }, batch);
    for (const x of r) { out.push(x); if (!x.ok || x.nBad || x.phased || x.nCam || x.secs > 20) console.log('NOTE', JSON.stringify(x)); }
  }
  const ok = out.filter((x) => x.ok), secs = ok.map((x) => x.secs).sort((a, b) => a - b);
  const by = {}; for (const x of out) { const k = x.outfit; const e = by[k] || (by[k] = { n: 0, ok: 0, phased: 0, bad: 0, cam: 0, worst: 0 }); e.n++; if (x.ok) e.ok++; if (x.phased) e.phased++; if (x.nBad) e.bad++; if (x.nCam) e.cam++; e.worst = Math.max(e.worst, x.secs || 0); }
  console.log('RESCUE BY', JSON.stringify(by));
  console.log('RESCUE TOTAL', out.length, 'ok', ok.length, 'none', out.filter((x) => x.none).length, 'phased', out.filter((x) => x.phased).length, 'bad', out.filter((x) => x.nBad).length, 'cam', out.filter((x) => x.nCam).length, 'mean', (secs.reduce((a, b) => a + b, 0) / secs.length).toFixed(1), 'p95', secs[Math.floor(secs.length * 0.95)], 'max', secs[secs.length - 1]);

  // ---------- roam ----------
  const roam = await page.evaluate(() => {
    const d = window.__dive, P = d.P, w = d.world, st = d.input.state, fy = window.__fyf;
    const bot = { on: false }; const poll0 = d.input.poll;
    d.input.poll = (dt) => { poll0(dt); if (bot.on) { st.moveY = 1; st.moving = true; st.moveX = 0; st.lookDX = 0; st.lookDY = 0; st.lookX = 0; st.lookY = 0; st.lookIdle = 0; } };
    const def = window.__caveDefs().find((c) => c.name === 'Knotted Halls'), node = {};
    for (const n of def.nodes) node[n[0]] = n.slice(1, 4);
    const legs = [];
    const E = node.E, X = node.X;
    legs.push(['above throat', [E[0], -10, E[2] - 4]], ['throat', E]);
    // every passage, there and back, in the def's order (a bot that tries every turning)
    let at = 'E';
    const path = (a, b) => { const p = def.passages.find((q) => (q[0] === a && q[q.length - 1] === b) || (q[0] === b && q[q.length - 1] === a)); const pts = p.slice(1, -1).map((q) => q.slice(0, 3)); return p[0] === a ? pts : pts.reverse(); };
    const adj = {}; for (const p of def.passages) { const a = p[0], b = p[p.length - 1]; (adj[a] = adj[a] || []).push(b); (adj[b] = adj[b] || []).push(a); }
    const hop = (a, b) => { for (const q of path(a, b)) legs.push([a + '>' + b, q]); legs.push([b, node[b]]); };
    // a walk that crosses every passage (depth first, back the way it came)
    const seen = new Set();
    const dfs = (u) => { for (const v of adj[u]) { const k = [u, v].sort().join('-'); if (seen.has(k)) continue; seen.add(k); hop(u, v); if (v !== 'X') dfs(v); else legs.push(['outside door', [X[0] + 7, X[1] + 1.5, X[2] + 1]], ['door again', X]); hop(v, u); } };
    dfs('E');
    legs.push(['out of throat', [E[0], -10, E[2] - 4]]);
    const res = { legs: legs.length, t: 0, reached: 0, stuck: [], bad: 0, firstBad: null, cam: 0, camBlocked: 0, firstCam: null, worstCam: 9 };
    d.setOutfit('scuba', false);
    P.pos.set(E[0] + 3, -3, E[2] - 10); P.vel.set(0, 0, 0);
    for (const [name, tg] of legs) {
      bot.on = true; d.G.paused = false;
      let t = 0, best = 1e9, lastBest = 1e9, lastT = 0, stuck = false;
      while (t < 40) {
        const dx = tg[0] - P.pos.x, dy = tg[1] - P.pos.y, dz = tg[2] - P.pos.z, dist = Math.hypot(dx, dy, dz);
        if (dist < 1.6) break;
        P.yaw = Math.atan2(dx, dz); P.pitch = Math.max(-1.2, Math.min(1.2, Math.atan2(dy, Math.hypot(dx, dz))));
        P.air = 250; P.stunT = 0; P.inkT = 0;
        d.step(1 / 30); t += 1 / 30; res.t += 1 / 30;
        best = Math.min(best, dist);
        if (t - lastT > 5) { if (lastBest - best < 0.8) { stuck = true; break; } lastBest = best; lastT = t; }
        const p = P.pos, sd = w.solids.dist(p.x, p.y, p.z);
        if (sd < -0.3) { res.bad++; res.firstBad = res.firstBad || name + '@' + [p.x, p.y, p.z].map((v) => v.toFixed(1)); }
        const c = d.camera.position, cs = w.solids.dist(c.x, c.y, c.z);
        if (w.inCave(p, 1)) { res.worstCam = Math.min(res.worstCam, cs);
          if (cs < -0.05) { res.cam++; res.firstCam = res.firstCam || 'rock ' + name + '@' + [c.x, c.y, c.z].map((v) => v.toFixed(1)); }
          else if (w.solids.clearTo(p, c, 0.05) < 0.98) { res.camBlocked++; res.firstCam = res.firstCam || 'blocked ' + name + '@' + [c.x, c.y, c.z].map((v) => v.toFixed(1)); } }
      }
      if (stuck || t >= 40) { res.stuck.push(name + ' at ' + [P.pos.x, P.pos.y, P.pos.z].map((v) => v.toFixed(1)) + ' -> ' + tg.map((v) => v.toFixed(1))); P.pos.set(...tg); P.vel.set(0, 0, 0); }
      else res.reached++;
    }
    bot.on = false;
    res.t = +res.t.toFixed(0); res.worstCam = +res.worstCam.toFixed(2);
    return res;
  });
  console.log('ROAM', JSON.stringify(roam));
  const errs = h.log.filter((l) => /pageerror|\[error\]/.test(l));
  console.log('errors:', errs.length, errs.slice(0, 3).join(' | '));
};
