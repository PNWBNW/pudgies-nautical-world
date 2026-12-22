// Verifier 2: Dusty up in the Wet Barn's air pocket, seen from in the pocket (head out) and from below: does his hat
// clip the drawn roof? and the highest point of him against the drawn roof's slope over him.
const L = require('../../part7/lib.js');
const SH = __dirname + '/shots/';
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await L.gotoWV(page, h, L.seedStep('grapes', { talked: ['hello', 'hattie', 'dusty'] }));
  await L.dive(page, 'snorkel');
  await page.waitForFunction(() => window.__ch3 && window.__ch3.parts && window.__ch3.parts.cowboys, null, { timeout: 60000 });
  await L.setup(page);
  const r = await page.evaluate(() => { const d = window.__dive, P = d.P, f = window.__ch3.parts.cowboys.folk.dusty, wb = window.__ch3.C.L.wetBarn, V = window.__b.V;
    for (let i = 0; i < 150; i++) { P.pos.set(f.spot.x - 2.6, -2.75, f.spot.z - 0.4); P.vel.set(0, 0, 0); P.yaw = Math.atan2(2.6, 0.4); P.pitch = 0.1; P.air = P.airMax; d.step(1 / 30); }
    f.mesh.updateMatrixWorld(true); let top = -1e9, at = null; const a = f.mesh.geometry.attributes.position, v = new V();
    for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i).applyMatrix4(f.mesh.matrixWorld); if (v.y > top) { top = v.y; at = v.clone(); } }
    const cz = (wb.z0 + wb.z1) / 2, half = (wb.z1 - wb.z0) / 2 + 0.7, roofAt = -0.9 - (1.0) * Math.abs(at.z - cz) / half;
    d.penguin.body.visible = false;
    return { u: f.u, pose: f.pose, top: +top.toFixed(2), roofDrawnAt: +roofAt.toFixed(2), eave: -1.9, at: [at.x.toFixed(2), at.z.toFixed(2)] }; });
  console.log('DUSTY', JSON.stringify(r));
  await page.waitForTimeout(150); await page.screenshot({ path: SH + 'look-dusty-pocket.png' });
  L.check('Dusty up in the pocket: his top under the drawn roof slope', r.u === 1 && r.top < r.roofDrawnAt, JSON.stringify(r));
  L.summary(h);
};
