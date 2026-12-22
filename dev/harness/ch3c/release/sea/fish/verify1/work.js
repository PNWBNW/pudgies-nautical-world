const L = require('./lib.js');
module.exports = async (page, h) => {
  await page.addInitScript(() => { const r = window.requestAnimationFrame; window.__cb = []; window.requestAnimationFrame = (f) => r.call(window, (t) => { const a = performance.now(); f(t); window.__cb.push(performance.now() - a); }); });
  await page.setViewportSize({ width: 844, height: 390 });
  await L.gotoWV(page, h, L.seed7()); await L.dive(page); await L.setup(page);
  const r = await page.evaluate(async () => {
    const d = window.__dive, P = d.P, way = [[-98, -126], [-68, -96], [-47, -84], [-47, -40], [-30, -63], [34, -82], [22, 14], [55, 60], [-18, 108], [-80, 104], [-106, 88], [-110, 18], [-112, -28]], T = [], dt = 1 / 60; let x = way[0][0], z = way[0][1], i = 0;
    d.G.paused = false; const S = [];
    for (let lap = 0; lap < 3; lap++) { const T = []; for (let t = 0; t < 70; t += dt) { const q = way[(i + 1) % way.length], dx = q[0] - x, dz = q[1] - z, l = Math.hypot(dx, dz); if (l < 1) i++; else { x += dx / l * 9 * dt; z += dz / l * 9 * dt; } P.pos.set(x, -1.4, z); P.vel.set(0, 0, 0); P.air = 20; P.yaw = Math.atan2(dx, dz); const a = performance.now(); d.step(dt); T.push(performance.now() - a); if (T.length % 600 === 0) await new Promise((r) => setTimeout(r, 0)); }
      T.sort((a, b) => a - b); S.push([T.reduce((a, b) => a + b, 0) / T.length, T[T.length >> 1], T[Math.floor(T.length * 0.95)]].map((q) => +q.toFixed(3))); }
    d.G.paused = false; const fr = [];
    for (const [x, z] of way) { P.pos.set(x, -1.4, z); for (let k = 0; k < 40; k++) { P.pos.set(x, -1.4, z); P.air = 20; d.step(1 / 30); } window.__cb.length = 0; for (let k = 0; k < 40; k++) { await new Promise((r) => window.requestAnimationFrame(r)); P.pos.set(x, -1.4, z); P.vel.set(0, 0, 0); P.air = 20; P.yaw += 0.1; } fr.push(...window.__cb.filter((q) => q > 0.5)); }
    fr.sort((a, b) => a - b); return { step: S, frame: { n: fr.length, median: +fr[fr.length >> 1].toFixed(2), mean: +(fr.reduce((a, b) => a + b, 0) / fr.length).toFixed(2) }, fish: d.fish.fish.length };
  });
  console.log(L.TAG, JSON.stringify(r));
};
