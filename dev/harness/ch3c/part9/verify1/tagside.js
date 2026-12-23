// The baby's name tag and face: a still from 1.6 m south of the tank (the water side) and 1.6 m north (inland), paused
const L = require('./lib.js');
module.exports = async (page, h) => {
  const { check } = L;
  await page.setViewportSize({ width: 844, height: 390 });
  await L.gotoWV(page, h, L.seedV('done', { talked: ['hello', 'hattie', 'dusty', 'hollis', 'mama', 'baby-0'], done: true }, { snailsGiven: ['s1', 's2', 's3', 's4', 's5', 's6', 's7'], wandererFound: true }, { snails: ['s1', 's2', 's3', 's4', 's5', 's6', 's7'], wanderer: true }));
  await L.dive(page, 'snorkel'); await L.setup(page);
  const T = await page.evaluate(() => window.__ch3.parts.snails.TANK);
  await page.evaluate((T) => { const d = window.__dive, P = d.P, B = window.__b; for (let i = 0; i < 8; i++) { P.pos.set(T.x, -2.4, T.z - 6); P.vel.set(0, 0, 0); B.tick(); } B.swim({ x: T.x, y: -0.2, z: T.z - 5 }, 1, 0.4, 10); B.wait(0.5, 0); }, T);
  const px = {};
  for (const [nm, dz] of [['south', -1.4], ['north', 1.4]]) {
    await page.evaluate(([T, dz]) => { const d = window.__dive; d.G.paused = true; d.penguin.root.visible = false; d.camera.position.set(T.x + 0.4, T.y + 0.45, T.z + dz); d.camera.lookAt(T.x + 0.35, T.y + 0.25, T.z); d.camera.updateMatrixWorld(); window.__ch3.parts.snails.update(0, d.P, d.G.time, d.camera); }, [T, dz]);
    await page.waitForTimeout(300);
    await page.screenshot({ path: __dirname + '/shots/tag-' + nm + '.png' });
    // is the tag on screen and front-facing to this camera?
    px[nm] = await page.evaluate(() => { const d = window.__dive, tag = window.__ch3.parts.snails.meshes.tag; tag.updateWorldMatrix(true, false); const p = new tag.position.constructor(); tag.getWorldPosition(p); const n = new tag.position.constructor(0, 0, 1).transformDirection(tag.matrixWorld); const toCam = d.camera.position.clone().sub(p).normalize(); return { facing: +n.dot(toCam).toFixed(2), side: tag.material.side, visible: tag.visible }; });
  }
  console.log(JSON.stringify(px));
  check('the tag faces the water side (front-facing from the south)', px.south.facing > 0, JSON.stringify(px.south));
  L.summary(h);
};
