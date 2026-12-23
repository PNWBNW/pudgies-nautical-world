// Out of air from 300 random reachable spots on the Rime Coast (150 snorkel within 12 m, or anywhere with SNORKEL_DEEP=1; 150 scuba anywhere;
// a third of each under the sea ice, a third in the trench); no input: does the diver always end up breathing?
module.exports = async (page, h) => {
  await require('/tmp/claude-0/s/926375762468/scratchpad/ch3c/release/derbyfix/work/t/unlock-helper.js').gotoMap(page, h, 'rime'); await page.waitForFunction(() => window.__dive, null, { timeout: 90000 });
  await page.click('#start'); await page.waitForTimeout(600);
  await page.evaluate(async () => { const W = await import('/js/world.js'); window.__fyf = W.floorY; });
  const out = [];
  for (let batch = 0; batch < 30; batch++) {
    const r = await page.evaluate(([batch, DEEP]) => {
      const d = window.__dive, P = d.P, w = d.world, st = d.input.state, fy = window.__fyf, L = w.landmarks;
      let seed = 1000 + batch * 7919; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      const res = [];
      for (let k = 0; k < 10; k++) {
        const i = batch * 10 + k, outfit = i % 2 ? 'scuba' : 'snorkel', kind = ['any', 'ice', 'trench'][Math.floor(i / 2) % 3];
        let p = null;
        for (let tries = 0; tries < 400 && !p; tries++) {
          let x, z;
          if (kind === 'ice') { x = L.seaIce.x0 + rnd() * (L.seaIce.x1 - L.seaIce.x0); z = -40 + rnd() * 110; if (w.surfaceAt({ x, y: -3, z }) !== null) continue; }
          else if (kind === 'trench') { x = -200 + rnd() * 388; const t = w.trenchAt(x); z = t.z + (rnd() * 2 - 1) * t.half; }
          else { x = -208 + rnd() * 416; z = -175 + rnd() * 355; }
          if (w.edge(x, z) < 1) continue;
          const f = fy(x, z), lo = outfit === 'snorkel' && !DEEP ? Math.max(f + 0.8, -11.5) : f + 0.8;   // (SNORKEL_DEEP=1: the snorkel anywhere, as deep as the scuba)
          if (lo > -1) continue;
          const y = lo + rnd() * (-0.9 - lo);
          if (w.solids.dist(x, y, z) < 1.2) continue;
          if (DEEP && (d.airStops?.over({ x, y, z }) || w.vents.some((v) => (x - v.x) ** 2 + (z - v.z) ** 2 < 3.3 ** 2 && y - v.y > -2.6 && y - v.y < 7.1))) continue;   // (in a vent's or a spring's bubbles you are breathing)
          p = [x, y, z];
        }
        if (!p) { res.push({ i, kind, outfit, none: true }); continue; }
        d.setOutfit(outfit, false);
        P.pos.set(p[0], p[1], p[2]); P.vel.set(0, 0, 0); P.floatUp = false; P.phase = false; P.roofT = 0; P.stunT = 0; P.caveLeft = Infinity; P.dashT = 0; P.charging = false; P.ghost = true;
        d.G.paused = false; st.moveY = 0; st.moveX = 0;
        P.air = 0.02;
        let t = 0, phased = false, nBad = 0, first = null, nCam = 0, ok = false, wasFloat = false;
        while (t < 90) {
          d.step(1 / 30); t += 1 / 30; phased = phased || P.phase; wasFloat = wasFloat || P.floatUp;
          const q = P.pos, sd = w.solids.dist(q.x, q.y, q.z);
          if (!P.phase && (sd < -0.3 || q.y < fy(q.x, q.z) - 0.3)) { nBad++; first = first || [q.x, q.y, q.z].map(v => +v.toFixed(1)); }
          const c = d.camera.position; if (w.solids.dist(c.x, c.y, c.z) < -0.05) nCam++;
          if (wasFloat && !P.floatUp) { ok = true; break; }
        }
        res.push({ i, kind, outfit, start: p.map(v => +v.toFixed(1)), secs: +t.toFixed(1), ok, phased, nBad, first, nCam, end: [P.pos.x, P.pos.y, P.pos.z].map(v => +v.toFixed(1)), surf: w.surfaceAt(P.pos) });
      }
      return res;
    }, [batch, !!process.env.SNORKEL_DEEP]);
    for (const x of r) { out.push(x); if (!x.ok || x.nBad || x.phased || x.nCam || x.secs > 20) console.log('NOTE', JSON.stringify(x)); }
  }
  const ok = out.filter(x => x.ok), secs = ok.map(x => x.secs).sort((a, b) => a - b);
  const by = {}; for (const x of out) { const k = x.kind + '/' + x.outfit; const e = by[k] || (by[k] = { n: 0, ok: 0, phased: 0, bad: 0, worst: 0 }); e.n++; if (x.ok) e.ok++; if (x.phased) e.phased++; if (x.nBad) e.bad++; e.worst = Math.max(e.worst, x.secs || 0); }
  console.log('BY', JSON.stringify(by));
  console.log('TOTAL', out.length, 'ok', ok.length, 'none', out.filter(x => x.none).length, 'phased', out.filter(x => x.phased).length, 'bad', out.filter(x => x.nBad).length, 'cam', out.filter(x => x.nCam).length, 'mean', (secs.reduce((a, b) => a + b, 0) / secs.length).toFixed(1), 'p95', secs[Math.floor(secs.length * 0.95)], 'max', secs[secs.length - 1]);
};
