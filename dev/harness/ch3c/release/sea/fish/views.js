// Pictures from the story's places, as the game shows them, to look at (base and here): shots/view-<base|sea>-N.png
const L = require('./lib.js');
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await L.gotoWV(page, h, L.seed7()); await L.dive(page); await L.setup(page);
  for (const [i, k] of [0, 2, 4, 5, 9, 11].entries()) {
    const [, x, y, z, fx, fz] = L.SPOTS[k];
    await page.evaluate(([x, y, z, fx, fz]) => { const d = window.__dive, P = d.P, dt = 1 / 30, yaw = Math.atan2(x - fx, z - fz), len = Math.hypot(x - fx, z - fz); d.G.paused = false; d.fish.reset(); P.pos.set(fx, y, fz); d.fish.populate(fx, y, fz, yaw);
      for (let s = -20; s < len; s += 6.5 * dt) { const u = Math.max(0, s) / len; P.pos.set(fx + (x - fx) * u, y, fz + (z - fz) * u); P.vel.set(0, 0, 0); P.yaw = yaw; P.pitch = -0.05; P.air = 30; d.step(dt); } d.G.paused = true; }, [x, y, z, fx, fz]);
    await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r)))));
    await page.screenshot({ path: `${L.SHOTS}/view-${L.SEA ? 'sea' : 'base'}-${i}.png` });
  }
};
