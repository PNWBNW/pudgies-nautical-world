const L = require('../lib.js');
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await L.gotoWV(page, h, L.seed7());
  await L.dive(page, 'snorkel'); await L.setup(page);
  const r = await page.evaluate(() => {
    const d = window.__dive, P = d.P, c = window.__ch3, m = c.parts.mend, C = c.C;
    const cr = C.L.corrals.find((k) => k.id === 3), wb = C.L.wetBarn;
    return { start: [P.pos.x, P.pos.y, P.pos.z].map((v) => +v.toFixed(1)), yaw: P.yaw, wb: JSON.stringify(wb).slice(0, 400), marlow: C.L.marlow, cr, route: m.route.map((f) => [+f.x.toFixed(1), +f.z.toFixed(1)]), fog: d.scene.fog && { t: d.scene.fog.type, den: d.scene.fog.density }, care: c.parts.care.jobPoint, story: c.parts.story.open, surfaceAtStart: d.world.surfaceAt(P.pos) };
  });
  console.log(JSON.stringify(r, null, 0));
  await page.screenshot({ path: __dirname + '/shots/probe-start.png' });
};
