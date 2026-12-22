// Work a frame: the game's own step (no drawing), on a set round of the story's places, and the fish's share of it. Base and here.
const L = require('./lib.js');
module.exports = async (page, h) => {
  if (!process.argv.includes('--mobile')) await page.setViewportSize({ width: 844, height: 390 }); 
  await L.gotoWV(page, h, L.seed7()); await L.dive(page); await L.setup(page);
  const run = () => page.evaluate((SPOTS) => {
    const d = window.__dive, P = d.P, dt = 1 / 60, T = [], F = [], O = []; let x = SPOTS[0][1], z = SPOTS[0][3], i = 0, spent = 0;
    const up = d.fish.update; d.fish.update = function (...a) { const t = performance.now(); up.apply(this, a); spent = performance.now() - t; };
    for (let t = 0; t < 100; t += dt) {
      const q = SPOTS[(i + 1) % SPOTS.length], dx = q[1] - x, dz = q[3] - z, l = Math.hypot(dx, dz);
      if (l < 1) i++; else { x += dx / l * 9 * dt; z += dz / l * 9 * dt; }
      P.pos.set(x, -1.4, z); P.vel.set(0, 0, 0); P.air = 30; P.yaw = Math.atan2(dx, dz);
      const a = performance.now(); d.step(dt); T.push(performance.now() - a); F.push(spent); O.push(T[T.length - 1] - spent);
    }
    d.fish.update = up;
    T.sort((a, b) => a - b); F.sort((a, b) => a - b); O.sort((a, b) => a - b); const m = (l) => l.reduce((p, q) => p + q, 0) / l.length, p = (l, k) => l[Math.floor(l.length * k)];
    return { step: m(T), median: p(T, 0.5), p95: p(T, 0.95), fish: m(F), fish95: p(F, 0.95), fish99: p(F, 0.99), o50: p(O, 0.5), o95: p(O, 0.95), drawnFish: d.fish.fish.length };
  }, L.SPOTS);
  // and a whole frame, drawn (this machine draws in software: mostly the picture)
  const all = []; for (let k = 0; k < 3; k++) all.push(await run());
  const mid = (k) => all.map((r) => r[k]).sort((a, b) => a - b)[1];
  console.log('WORK ms: step', mid('step').toFixed(3), 'median', mid('median').toFixed(3), 'p95', mid('p95').toFixed(3), '| fish', mid('fish').toFixed(3), 'p95', mid('fish95').toFixed(3), 'p99', mid('fish99').toFixed(2), '| the rest', mid('o50').toFixed(2), 'p95', mid('o95').toFixed(2), '| fish out', mid('drawnFish'));
  const fr = await page.evaluate(async (SPOTS) => {
    const d = window.__dive, out = [];
    for (const s of SPOTS) { let n = 0; const P = d.P; for (let i = 0; i < 60; i++) { P.pos.set(s[1], s[2], s[3]); P.vel.set(0, 0, 0); P.air = 30; P.yaw = 0.5; d.step(1 / 30); }
      await new Promise((r) => requestAnimationFrame(r)); const t0 = performance.now(); await new Promise((r) => { const f = () => { P.pos.set(s[1], s[2], s[3]); P.air = 30; if (++n < 20) requestAnimationFrame(f); else r(); }; requestAnimationFrame(f); }); out.push((performance.now() - t0) / 20); }
    return out;
  }, L.SPOTS);
  console.log('FRAME ms (drawn, software GL) mean', (fr.reduce((a, b) => a + b, 0) / fr.length).toFixed(1), fr.map((q) => q.toFixed(0)).join(' '));
  L.summary(h);
};
