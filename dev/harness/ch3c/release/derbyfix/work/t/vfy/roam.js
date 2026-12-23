// 5-minute scripted roam through every part of the Rime Coast, steering like a player (yaw/pitch toward a waypoint, swim forward).
// Logs: time in solids, under the floor, outside, camera in rock/ice/under floor, stuck spots; fish seen (species, depth, inside solids).
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await require('/tmp/claude-0/s/926375762468/scratchpad/ch3c/release/derbyfix/work/t/unlock-helper.js').gotoMap(page, h, 'rime'); await page.waitForFunction(() => window.__dive, null, { timeout: 90000 });
  await page.click('#start'); await page.waitForTimeout(600);
  await page.evaluate(() => {
    const d = window.__dive, P = d.P, st = d.input.state;
    const bot = { on: false };
    const poll0 = d.input.poll;
    d.input.poll = (dt) => { poll0(dt); if (bot.on) { st.moveY = 1; st.moving = true; st.lookDX = 0; st.lookDY = 0; st.lookIdle = 0; } };
    window.__bot = bot;
  });
  await page.evaluate(async () => { const W = await import('/js/world.js'); window.__fyf = W.floorY; });
  const R = [
    ['spawn', 0, -2, -150], ['Shore Tangle', 42, -5, -128], ['flats', 90, -6, -110], ['Olive Reach', 128, -5, -92], ['Far Kelp', 182, -4, -142],
    ['SE edge', 222, -5, -110], ['E flats', 190, -8, -40], ['under ice A', 150, -8, 0], ['under ice B', 120, -10, 30], ['pocket', 126, -3, 8],
    ['under ice C', 170, -12, 40], ['pocket2', 152, -3, 44], ['ice east', 195, -10, 30], ['E edge', 222, -12, 20], ['trench end', 186, -66, 14],
    ['trench E', 150, -70, 24], ['trench', 110, -62, 39], ['trench', 80, -55, 40], ['pit rim', 58, -50, 34], ['pit floor', 58, -97, 34],
    ['pit up', 58, -45, 34], ['crown keel', 48, -18, 23], ['clam', 51, -25, 8], ['Blue Burrow', 80, -36, 49], ['play', 30, -45, 22],
    ['Pup Hollow', 3, -43, 23], ['trench', -10, -40, 7], ['berg -55', -55, -22, 0], ['trench', -50, -33, 1], ['trench', -110, -33, -2],
    ['berg -104', -104, -20, 2], ['trench W', -170, -29, -18], ['berg -150', -150, -20, -9], ['W end', -205, -28, -21], ['W edge', -225, -10, -21],
    ['plateau', -172, -10, 80], ['berg keel', -172, -12, 112], ['N Fringe', -122, -12, 118], ['N edge', -60, -10, 195], ['flat N', -60, -3, 104],
    ['berg keel N', 46, -14, 132], ['N edge2', 60, -12, 195], ['berg NE', 176, -12, 124], ['NE corner', 222, -10, 195], ['plateau mid', 100, -15, 90],
    ['lip', 2, -17, -20], ['flats W', -58, -6, -96], ['Rustweed', -138, -5, -118], ['SW corner', -225, -2, -160], ['shore', 0, -1, -200],
  ];
  const res = [];
  for (const [name, x, y, z] of R) {
    const r = await page.evaluate(([name, x, y, z]) => {
      const d = window.__dive, P = d.P, w = d.world, cam = d.camera;
      const W = { floorY: (a, b) => -w.floorDepth?.(a, b) };
      window.__bot.on = true; d.G.paused = false; d.setOutfit && P.outfit !== 'scuba' && d.setOutfit('scuba', false);
      const tgt = { x, y, z };
      let t = 0, best = 1e9, lastBest = 1e9, lastT = 0, stuck = null, nBad = 0, nCam = 0, firstBad = null, firstCam = null, maxD = 0, edgeMin = 99;
      const fy = (a, b) => { return window.__fyf(a, b); };
      while (t < 60) {
        const dx = tgt.x - P.pos.x, dy = tgt.y - P.pos.y, dz = tgt.z - P.pos.z, dist = Math.hypot(dx, dy, dz);
        if (dist < 3) break;
        P.yaw = Math.atan2(dx, dz); P.pitch = Math.max(-1.2, Math.min(1.2, Math.atan2(dy, Math.hypot(dx, dz))));
        P.air = 250; P.stunT = 0; P.inkT = 0;
        d.step(1 / 30); t += 1 / 30;
        if (dist < best - 0.01) best = dist;
        if (t - lastT > 6) { if (lastBest - best < 1) { stuck = [P.pos.x, P.pos.y, P.pos.z].map(v => +v.toFixed(1)); break; } lastBest = best; lastT = t; }
        const p = P.pos, sd = w.solids.dist(p.x, p.y, p.z), f = fy(p.x, p.z);
        let b = null; if (!(p.x === p.x)) b = 'NaN'; else if (sd < -0.3) b = 'solid' + sd.toFixed(2); else if (p.y < f - 0.3) b = 'underfloor'; else if (w.edge(p.x, p.z) < -12) b = 'outside'; else if (p.y > 0.3) b = 'above';
        if (b) { nBad++; firstBad = firstBad || b + '@' + [p.x, p.y, p.z].map(v => v.toFixed(1)); }
        const c = cam.position, cs = w.solids.dist(c.x, c.y, c.z), cf = fy(c.x, c.z);
        let cb = null; if (cs < -0.05) cb = 'solid' + cs.toFixed(2); else if (c.y < cf - 0.05) cb = 'underfloor';
        if (cb) { nCam++; firstCam = firstCam || cb + '@' + [c.x, c.y, c.z].map(v => v.toFixed(1)); }
        maxD = Math.max(maxD, -p.y); edgeMin = Math.min(edgeMin, w.edge(p.x, p.z));
      }
      window.__bot.on = false;
      const fish = {};
      for (const f of d.fish.fish) { if (f.dead) continue; const k = f.sp.id; const e = fish[k] || (fish[k] = { n: 0, dmin: 999, dmax: 0, bad: 0 }); e.n++; e.dmin = Math.min(e.dmin, +(-f.pos.y).toFixed(0)); e.dmax = Math.max(e.dmax, +(-f.pos.y).toFixed(0)); if (w.solids.dist(f.pos.x, f.pos.y, f.pos.z) < -0.4 || f.pos.y < fy(f.pos.x, f.pos.z) - 0.5 || f.pos.y > 0.2) e.bad++; }
      return { name, t: +t.toFixed(1), reached: !stuck && t < 60, stuck, nBad, firstBad, nCam, firstCam, maxD: +maxD.toFixed(1), edgeMin: +edgeMin.toFixed(1), at: [P.pos.x, P.pos.y, P.pos.z].map(v => +v.toFixed(1)), fish };
    }, [name, x, y, z]).catch(e => ({ name, err: String(e) }));
    res.push(r);
    if (!r.reached) { // teleport on so the roam covers everything
      await page.evaluate(([x, y, z]) => { const P = window.__dive.P; P.pos.set(x, y, z); P.vel.set(0, 0, 0); }, [x, y, z]);
    }
    console.log(JSON.stringify(r));
  }
  const tot = res.reduce((a, r) => ({ t: a.t + (r.t || 0), bad: a.bad + (r.nBad || 0), cam: a.cam + (r.nCam || 0), stuck: a.stuck + (r.reached ? 0 : 1) }), { t: 0, bad: 0, cam: 0, stuck: 0 });
  console.log('TOTAL', JSON.stringify(tot));
};
