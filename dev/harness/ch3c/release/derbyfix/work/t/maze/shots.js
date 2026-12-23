// Screenshots in the Knotted Halls (player camera, 844x390, snorkel unless OUTFIT=scuba). node harness.js maze/shots.js
const OUT = process.env.OUT || '/tmp/claude-0/s/926375762468/scratchpad/ch3c/release/derbyfix/work/t/next/cave/';
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await page.goto(h.url); await page.waitForFunction(() => window.__dive, null, { timeout: 90000 }); await page.waitForTimeout(600);
  await page.click('#start'); await page.waitForTimeout(500);
  await page.evaluate((o) => { const d = window.__dive; document.getElementById('story').classList.add('hidden'); if (o === 'scuba') d.setOutfit('scuba'); }, process.env.OUTFIT || 'snorkel');
  const view = async (name, from, at, off = 0, frames = 150) => {
    const info = await page.evaluate(([from, at, frames, off]) => {
      const d = window.__dive, P = d.P;
      P.pos.set(...from); P.vel.set(0, 0, 0);
      const dx = at[0] - from[0], dy = at[1] - from[1], dz = at[2] - from[2];
      P.yaw = Math.atan2(dx, dz); P.pitch = Math.max(-1, Math.min(1, Math.atan2(dy, Math.hypot(dx, dz))));
      P.air = 25; P.floatUp = false; P.stunT = 0; d.G.paused = false;
      for (let i = 0; i < frames; i++) { P.yaw = Math.atan2(at[0] - P.pos.x, at[2] - P.pos.z) + off; P.pitch = Math.max(-1, Math.min(1, Math.atan2(at[1] - P.pos.y, Math.hypot(at[0] - P.pos.x, at[2] - P.pos.z)))); P.vel.set(0, 0, 0); P.pos.set(...from); d.step(1 / 60); }
      const c = d.camera.position;
      return { pos: P.pos.toArray().map((v) => +v.toFixed(1)), cam: c.toArray().map((v) => +v.toFixed(1)), camSolid: +d.world.solidDist(c).toFixed(2), air: +P.air.toFixed(1) };
    }, [from, at, frames, off]);
    await page.waitForTimeout(300);
    await page.screenshot({ path: OUT + name + '.png' });
    console.log(name, JSON.stringify(info));
  };
  const spots = JSON.parse(process.env.SPOTS || 'null') || [
    ['maze-01-throat-from-above', [-28, -15, 70], [-35, -24, 79.5]],
    ['maze-02-throat-inside', [-35.3, -24.5, 79.6], [-37, -34, 89]],
    ['maze-03-anchor-hall', [-34, -33.5, 84], [-40, -35.5, 91.5]],
    ['maze-04-fork-junction', [-36.8, -36, 93.5], [-35.5, -38.5, 100]],
    ['maze-05-hall-of-faces', [-38.5, -40.5, 103], [-45, -40.5, 110]],
    ['maze-06-air-dome', [-41, -39, 106], [-42, -36.5, 108.5]],
    ['maze-07-dead-end-whelk', [-47, -37, 93], [-54, -38.5, 96.8]],
    ['maze-08-dead-end-starfish', [-46.5, -40.5, 104.6], [-53, -41.5, 103.5]],
    ['maze-09-dead-end-cairn', [-39.5, -46, 116.5], [-43.8, -48, 121]],
    ['maze-10-spring-in-tunnel', [-33, -40, 103.5], [-26.5, -41, 101.5]],
    ['maze-11-shard-hall', [-35, -45.5, 115], [-30.5, -46, 116.8]],
    ['maze-12-back-way', [-29, -66, 132.5], [-29.5, -72, 141]],
    ['maze-13-ruin-door', [2, -95, 197], [-8, -97, 192]],
  ];
  for (const [n, f, a, off] of spots) await view(n, f, a, off || 0);
  const errs = h.log.filter((l) => /pageerror|\[error\]/.test(l));
  console.log('errors:', errs.length, errs.slice(0, 3).join(' | '));
};
