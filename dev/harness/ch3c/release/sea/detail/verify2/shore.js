const L = require('../lib.js');
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 1000, height: 520 }); await L.gotoWV(page, h, L.seed7({}, 'grapes')); await L.dive(page); await L.setup(page);
  for (const [n, x, z, yaw] of [['s26', 0, 26, 0], ['s25', -3, 25, 0.2], ['s29', 2, 29.5, 0], ['m', -21, -46, 3.14], ['m2', -27, -62, 1.4]]) {
    const r = await page.evaluate(([x, z, yaw]) => { const d = window.__dive, P = d.P, l = window.__ch3.parts.life; d.input.state.enabled = false; for (let i = 0; i < 300; i++) { P.pos.x = x; P.pos.z = z; if (i < 2) P.pos.y = -0.3; P.dived = true; P.vel.set(0, 0, 0); P.yaw = yaw; P.pitch = 0; P.air = 30; d.step(1 / 30); } const c = d.camera.position, f = new P.pos.constructor(); d.camera.getWorldDirection(f); return { cam: c.toArray().map((v) => +v.toFixed(1)), f: f.toArray().map((v) => +v.toFixed(2)), above: d.topside.above, n: l.kinds.crabs.mesh.count, list: l.kinds.crabs.list.filter((o) => o.shore).map((o) => [o.x, o.y, o.z, Math.hypot(o.x - c.x, o.z - c.z)].map((v) => +v.toFixed(1)).join()) }; }, [x, z, yaw]);
    console.log(n, JSON.stringify(r)); await page.screenshot({ path: `${__dirname}/shots/shore-${n}.png` });
  } L.summary(h);
};
