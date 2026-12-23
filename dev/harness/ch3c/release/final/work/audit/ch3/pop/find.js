// verify1/find.js: can a kid find corral #3 after the saddle card? Views toward it from corral #1, mid-way, 30 m.
const L = require('./lib.js');
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await L.gotoWV(page, h, L.seed7());
  await L.dive(page, 'snorkel'); await L.setup(page);
  const look = async (name, x, y, z, tx, ty, tz) => {
    await page.evaluate(([x, y, z, tx, ty, tz]) => { const d = window.__dive, P = d.P; d.input.state.enabled = false; const yaw = Math.atan2(tx - x, tz - z), pitch = Math.atan2(ty - y, Math.hypot(tx - x, tz - z)); for (let i = 0; i < 40; i++) { P.pos.set(x, y, z); P.vel.set(0, 0, 0); P.yaw = yaw; P.pitch = pitch; P.air = 30; d.step(1 / 30); } }, [x, y, z, tx, ty, tz]);
    await page.waitForTimeout(250);
    await page.screenshot({ path: `${__dirname}/shots/${name}.png` });
  };
  await look('f1-from-corral1-top', -32, -0.4, -92, 42, -2, -92);
  await look('f2-from-corral1-under', -32, -2.5, -92, 42, -3, -92);
  await look('f3-from-x0-top', 0, -0.4, -92, 42, -2, -92);
  await look('f4-from-x10-under', 10, -2.5, -92, 42, -3, -92);
  L.summary(h);
};
