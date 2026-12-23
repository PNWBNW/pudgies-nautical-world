// verify2/guide.js: leaving the Wet Barn on mending day, can you see where to go? Screens facing corral #3 from the barn
// door (surface and 2 m), and from corral #1; and whether the glows are drawn at those distances.
const L = require('../lib.js');
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await L.gotoWV(page, h, L.seed7());
  await L.dive(page, 'snorkel'); await L.setup(page);
  const G = await page.evaluate(() => { const c = window.__ch3, cr = c.C.L.corrals.find((k) => k.id === 3), wb = c.C.L.wetBarn, c1 = c.C.L.corrals.find((k) => k.id === 1); c.parts.story.hide?.(); return { cr: { x: cr.x, z: cr.z }, door: wb.door, c1: { x: c1.x, z: c1.z } }; });
  const shot = async (name, x, y, z) => {
    const yaw = Math.atan2(G.cr.x - x, G.cr.z - z);
    const r = await page.evaluate(([x, y, z, yaw]) => { const d = window.__dive, P = d.P; d.input.state.enabled = false; for (let i = 0; i < 45; i++) { P.pos.set(x, y, z); P.vel.set(0, 0, 0); P.yaw = yaw; P.pitch = 0; P.air = 30; d.step(1 / 30); } const m = window.__ch3.parts.mend; return { glow: m.meshes.glow.visible, dist: +Math.hypot(d.camera.position.x - window.__ch3.C.L.corrals.find((k) => k.id === 3).x, d.camera.position.z - window.__ch3.C.L.corrals.find((k) => k.id === 3).z).toFixed(1), marks: [...document.querySelectorAll('#ch3-marks .ch3-mark:not(.hidden)')].length }; }, [x, y, z, yaw]);
    await page.waitForTimeout(300);
    await page.screenshot({ path: __dirname + '/shots/g-' + name + '.png' });
    console.log(name, JSON.stringify(r));
  };
  await shot('door-surface', G.door.x - 4, -0.4, G.door.z - 3);
  await shot('door-2m', G.door.x - 4, -2, G.door.z - 3);
  await shot('corral1', G.c1.x + 10, -0.4, G.c1.z);
  await shot('halfway', (G.c1.x + G.cr.x) / 2, -0.4, G.cr.z);
  L.summary(h);
};
