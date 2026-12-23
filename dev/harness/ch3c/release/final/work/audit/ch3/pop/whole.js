// verify1/whole.js: corral #3 outside mending day (step grapes), same views, for GAME_ROOT build vs base (OUT tag)
const L = require('./lib.js');
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await L.gotoWV(page, h, L.seed5('grapes'));
  await L.dive(page, 'snorkel'); await L.setup(page);
  const tag = process.env.OUT || 'x';
  await page.evaluate(() => { window.__hideP = true; const d = window.__dive, r0 = d.renderer.render.bind(d.renderer); d.renderer.render = (sc, cam) => { d.penguin.root.visible = false; return r0(sc, cam); }; });
  const look = async (name, x, y, z, tx, ty, tz) => {
    await page.evaluate(([x, y, z, tx, ty, tz]) => { const d = window.__dive, P = d.P; d.input.state.enabled = false; const yaw = Math.atan2(tx - x, tz - z), pitch = Math.atan2(ty - y, Math.hypot(tx - x, tz - z)); for (let i = 0; i < 40; i++) { P.pos.set(x, y, z); P.vel.set(0, 0, 0); P.yaw = yaw; P.pitch = pitch; P.air = 30; d.step(1 / 30); } }, [x, y, z, tx, ty, tz]);
    await page.waitForTimeout(300);
    await page.screenshot({ path: `${__dirname}/shots/${name}-${tag}.png` });
  };
  await look('h1', 42 - 14, -2.6, -92 + 4, 42, -4.5, -92);
  await look('h2', 42 + 14, -2.6, -92 + 2, 42, -4.5, -92);
  await look('h3', 42, -0.5, -92 + 12, 42, -5, -92);
  L.summary(h);
};
