// stills at DPR 1: each wild snail where it lives, from about a metre off (a fresh save: none taken)
const L = require('../part8/lib.js');
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await L.gotoWV(page, h, L.seed6('graze', { talked: ['hello', 'hattie', 'dusty', 'hollis', 'tip-snail'], seenOpening: true }));
  await L.dive(page, 'snorkel');
  await page.evaluate(() => { window.__ch3.parts.snails.TUNE.HOLD = 1e9; });
  const sp = await page.evaluate(() => window.__ch3.parts.snails.spots.map((s) => ({ id: s.id, x: s.x, y: s.y, z: s.z, u: [s.up.x, s.up.y, s.up.z], d: [s.dir.x, s.dir.y, s.dir.z] })));
  for (const s of sp) {
    const off = s.id === 's8' ? 1.9 : 0.85;
    // from the side the head faces and off the surface it clings to
    let cx = s.x + s.u[0] * off * 0.8 + s.d[0] * off * 0.6, cy = s.y + s.u[1] * off * 0.8 + s.d[1] * off * 0.6 + 0.15, cz = s.z + s.u[2] * off * 0.8 + s.d[2] * off * 0.6;
    cy = Math.min(cy, -0.25);
    await L.put(page, cx + 2, Math.min(cy, -0.4), cz + 2, 0, 0, 20);
    await page.evaluate(([c, t]) => { const d = window.__dive; d.G.paused = true; d.penguin.root.visible = false; d.camera.position.set(...c); d.camera.lookAt(...t); d.camera.updateMatrixWorld(); d.topside?.update(0, d.camera, null); window.__ch3.parts.snails.update(1 / 30, d.P, d.G.time, d.camera); }, [[cx, cy, cz], [s.x, s.y + 0.06, s.z]]);
    await page.waitForTimeout(250);
    await page.screenshot({ path: __dirname + '/shots/wild-' + s.id + '.png' });
    await page.evaluate(() => { const d = window.__dive; d.G.paused = false; d.penguin.root.visible = true; });
  }
  L.summary(h);
};
