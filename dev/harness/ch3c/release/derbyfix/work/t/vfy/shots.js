// Player-camera views of the Rime Coast at 844x390. SET=name filter; OUT=prefix
const OUT = process.env.OUT || '/tmp/claude-0/s/926375762468/scratchpad/ch3c/release/derbyfix/work/t/vfy/s-';
const V = [
  ['01-spawn', [0, -1.2, -156], [0, -1.5, -120]],
  ['02-kelp', [30, -4, -145], [42, -5, -128]],
  ['03-flats-to-trench', [0, -9, -60], [0, -25, 0]],
  ['04-lip-down', [2, -16, -14], [8, -40, 10]],
  ['05-trench-along', [-60, -30, 1], [0, -38, 8]],
  ['06-trench-deep', [100, -58, 40], [150, -66, 26]],
  ['07-pit-from-rim', [58, -50, 14], [58, -90, 34]],
  ['07b-pit-rim', [58, -54, 24], [58, -95, 36]],
  ['08b-pit-floor-side', [54, -92, 32], [66, -80, 36]],
  ['08-pit-floor-up', [56, -93, 30], [58, -40, 36]],
  ['09-under-ice', [122, -5, 0], [140, -1, 20]],
  ['09b-ice-hole', [150, -10, 18], [158, -1, 25]],
  ['09c-ice-dark', [160, -22, 0], [175, -8, 30]],
  ['10-crown-below', [32, -26, 4], [48, -8, 23]],
  ['11-crown-surface', [10, -0.7, -10], [48, 6, 23]],
  ['12-post', [2, -15, -32], [2.5, -16, -20]],
  ['13-berg-keel', [-55, -10, -22], [-55, -16, 0]],
  ['14-west-edge', [-180, -12, -40], [-215, -10, -40]],
  ['15-trench-end', [160, -62, 22], [188, -72, 14]],
  ['17-north-cliff', [40, -8, 160], [40, -6, 200]],
  ['18-flats-kelp-bed', [-150, -3, -140], [-138, -6, -118]],
  ['16-north-plateau', [-120, -10, 80], [-120, -12, 140]],
];
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await require('/tmp/claude-0/s/926375762468/scratchpad/ch3c/release/derbyfix/work/t/unlock-helper.js').gotoMap(page, h, 'rime'); await page.waitForFunction(() => window.__dive, null, { timeout: 90000 });
  await page.click('#start'); await page.waitForTimeout(800);
  await page.evaluate(() => { const x = document.getElementById('story-x'); x && x.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); });
  const only = process.env.SET ? process.env.SET.split(',') : null;
  for (const [name, p, look] of V) {
    if (only && !only.some((s) => name.includes(s))) continue;
    const info = await page.evaluate(([p, look]) => {
      const d = window.__dive, P = d.P;
      d.setOutfit('scuba', false); d.G.paused = false;
      const aim = () => { const dx = look[0] - P.pos.x, dy = look[1] - P.pos.y, dz = look[2] - P.pos.z; P.yaw = Math.atan2(dx, dz); P.pitch = Math.max(-1.2, Math.min(1.2, Math.atan2(dy, Math.hypot(dx, dz)))); };
      for (let i = 0; i < 90; i++) { P.pos.set(p[0], p[1], p[2]); P.vel.set(0, 0, 0); P.air = 250; P.stunT = 0; P.inkT = 0; aim(); d.step(1 / 30); }
      d.fx.inkClear && d.fx.inkClear();
      d.G.paused = true;
      d.renderer.info.autoReset = true;
      return { cam: d.camera.position.toArray().map((v) => +v.toFixed(1)) };
    }, [p, look]);
    await page.waitForTimeout(400);
    const stats = await page.evaluate(() => { const r = window.__dive.renderer; return { tri: r.info.render.triangles, calls: r.info.render.calls }; });
    await page.screenshot({ path: OUT + name + '.png' });
    console.log(name, JSON.stringify(info), JSON.stringify(stats));
    await page.evaluate(() => { window.__dive.G.paused = false; });
  }
};
