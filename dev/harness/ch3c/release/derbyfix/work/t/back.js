const D = __dirname + '/gfx-verify/';
module.exports = async (page, h) => {
  await page.goto(h.url); await page.waitForTimeout(1000); await page.click('#start'); await page.waitForTimeout(1000);
  await page.addStyleTag({ content: '#story{display:none!important}' });
  const T = process.env.TAG || '';
  for (const [o, y] of [['snorkel', -4], ['scuba', -4], ['scuba', -40]]) {
    await page.evaluate(([o, y]) => { const d = window.__dive; d.G.paused = false; d.setOutfit(o); const p = d.P.pos.clone(); if (y < -10) { p.set(Math.sin(100 * 0.035) * 14 + 6, y, 96); } else p.y = y;
      for (let i = 0; i < 90; i++) { d.P.pos.copy(p); d.P.vel.set(0, 0, 0); d.P.yaw = 0; d.P.pitch = 0; d.P.air = 90; d.step(1 / 60); }
      d.camera.fov = 22; d.camera.updateProjectionMatrix(); d.G.paused = true; }, [o, y]);
    await page.waitForTimeout(400); await page.screenshot({ path: D + `16-back-${o}${y}${T}.png` });
    await page.evaluate(() => { const d = window.__dive; d.G.paused = false; d.step(1 / 60); });
  }
};
