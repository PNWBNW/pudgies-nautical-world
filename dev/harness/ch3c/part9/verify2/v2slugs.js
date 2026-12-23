// verify2 stills: the 12 sea slugs on the corral posts, the camera 1.1 m out from each, a little to the side
const L = require('./v2lib.js');
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 640, height: 360 });
  await L.gotoWV(page, h, L.seedV('done', { done: true, derbyWon: true }));
  await L.dive(page, 'snorkel'); await L.v2(page);
  const n = await page.evaluate(() => window.__ch3.parts.snails.slugSpots.length);
  for (let k = 0; k < n; k++) {
    await page.evaluate((k) => { const d = window.__dive, sn = window.__ch3.parts.snails, q = sn.slugSpots[k]; for (let i = 0; i < 5; i++) { d.P.pos.set(q.x + q.out.x * 4, -1, q.z + q.out.z * 4); d.P.vel.set(0, 0, 0); d.step(1 / 30); }
      const cx = q.x + q.out.x * 1.0 + q.side.x * 0.5, cz = q.z + q.out.z * 1.0 + q.side.z * 0.5; d.G.paused = true; d.penguin.root.visible = false; d.camera.position.set(cx, q.y + 0.25, cz); d.camera.lookAt(q.x, q.y + 0.1, q.z); d.camera.updateMatrixWorld(); }, k);
    await page.waitForTimeout(200);
    await page.screenshot({ path: __dirname + '/shots/slug-' + k + '.png' });
    await page.evaluate(() => { const d = window.__dive; d.G.paused = false; d.penguin.root.visible = true; });
  }
  L.summary(h);
};
