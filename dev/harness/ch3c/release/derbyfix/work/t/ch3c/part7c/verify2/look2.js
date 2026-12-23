// Verifier 2: the treading folk from a little below, from the side (is the sand visibly under their feet?), and the
// exact gap from each treading person's lowest vertex to the sand right under it; water depth at their spot.
const L = require('../../part7/lib.js');
const SH = __dirname + '/shots/';
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await L.gotoWV(page, h, L.seedStep('grapes', { talked: ['hello', 'hattie', 'dusty'] }));
  await L.dive(page, 'snorkel');
  await page.waitForFunction(() => window.__ch3 && window.__ch3.parts && window.__ch3.parts.cowboys, null, { timeout: 60000 });
  await L.setup(page);
  const gaps = await page.evaluate(() => { const d = window.__dive, w = d.world, cb = window.__ch3.parts.cowboys, V = window.__b.V, out = {};
    for (let i = 0; i < 60; i++) d.step(1 / 30);
    for (const id of ['hattie', 'hollis', 'pip', 'tumble']) { const f = cb.folk[id]; f.mesh.updateMatrixWorld(true); let lo = null; const a = f.mesh.geometry.attributes.position, v = new V();
      let best = 1e9, at = null; for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i).applyMatrix4(f.mesh.matrixWorld); const g = v.y + w.floorDepth(v.x, v.z); if (g < best) { best = g; at = v.clone(); } }
      out[id] = { depthAtSpot: +w.floorDepth(f.spot.x, f.spot.z).toFixed(2), minGap: +best.toFixed(2), at: at && [at.x.toFixed(2), at.y.toFixed(2), at.z.toFixed(2)], pose: f.pose, u: f.u }; }
    return out; });
  console.log('GAPS', JSON.stringify(gaps));
  const shot = async (name, id, dx, y, dz, pitch, hide = true) => {
    await page.evaluate(([id, dx, y, dz, pitch, hide]) => { const d = window.__dive, P = d.P, f = window.__ch3.parts.cowboys.folk[id]; const x = f.spot.x + dx, z = f.spot.z + dz;
      for (let i = 0; i < 90; i++) { P.pos.set(x, y, z); P.vel.set(0, 0, 0); P.yaw = Math.atan2(f.spot.x - x, f.spot.z - z); P.pitch = pitch; P.air = P.airMax; d.step(1 / 30); } d.penguin.body.visible = !hide; }, [id, dx, y, dz, pitch, hide]);
    await page.waitForTimeout(150); await page.screenshot({ path: SH + 'look-' + name + '.png' });
  };
  await shot('hollis-side-deep', 'hollis', 4.5, -1.3, 0.5, 0.15);
  await shot('hollis-from-sea', 'hollis', 0.5, -1.0, -5.0, 0.2);
  await shot('hattie-below', 'hattie', 3.5, -1.6, -1.5, 0.35);
  await shot('hattie-above', 'hattie', 2.5, -0.2, -3.0, -0.25, false);
  await shot('kids-top', 'pip', -1.5, -0.25, -4.5, -0.2, false);
  L.summary(h);
};
