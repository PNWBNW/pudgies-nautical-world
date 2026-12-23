// a snail model up close, from its side, its front and above (debugging the look)
const L = require('../part8/lib.js');
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await L.gotoWV(page, h, L.seed6('graze', { talked: ['hello', 'hattie', 'dusty', 'hollis', 'tip-snail'], seenOpening: true }));
  await L.dive(page, 'snorkel');
  await page.evaluate(() => { window.__ch3.parts.snails.TUNE.HOLD = 1e9; });
  const id = process.env.SNAIL || 's6';
  const s = await page.evaluate((id) => { const s = window.__ch3.parts.snails.spots.find((q) => q.id === id); return { x: s.x, y: s.y, z: s.z, u: s.up.toArray(), d: s.dir.toArray() }; }, id);
  const side = [s.u[1] * s.d[2] - s.u[2] * s.d[1], s.u[2] * s.d[0] - s.u[0] * s.d[2], s.u[0] * s.d[1] - s.u[1] * s.d[0]];
  const views = { side: side, front: s.d, top: s.u, three: side.map((v, i) => v * 0.6 + s.d[i] * 0.6 + s.u[i] * 0.5) };
  const R = +(process.env.R || 0.45);
  await L.put(page, s.x + 3, Math.min(s.y + 1, -0.4), s.z + 3, 0, 0, 10);
  for (const [nm, v] of Object.entries(views)) {
    const c = [s.x + v[0] * R + s.u[0] * 0.05, s.y + v[1] * R + s.u[1] * 0.05, s.z + v[2] * R + s.u[2] * 0.05];
    await page.evaluate(([c, t, u]) => { const d = window.__dive; d.G.paused = true; d.penguin.root.visible = false; d.camera.up.set(...u); d.camera.position.set(...c); d.camera.lookAt(...t); d.camera.updateMatrixWorld(); d.topside?.update(0, d.camera, null); window.__ch3.parts.snails.update(1 / 30, d.P, d.G.time, d.camera); }, [c, [s.x + s.u[0] * 0.05, s.y + s.u[1] * 0.05, s.z + s.u[2] * 0.05], nm === 'top' ? s.d : s.u]);
    await page.waitForTimeout(200);
    await page.screenshot({ path: __dirname + '/shots/model-' + nm + '.png' });
  }
  await page.evaluate(() => { const d = window.__dive; d.camera.up.set(0, 1, 0); d.G.paused = false; d.penguin.root.visible = true; });
  L.summary(h);
};
