const L = require('./lib.js');
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await L.gotoWV(page, h, L.seed5('catch', { grapes: 2 }));
  await L.dive(page, 'snorkel');
  await L.setup(page);
  const a = await page.evaluate(() => { const P = window.__dive.P, B = window.__b; for (let i = 0; i < 60; i++) { P.pos.set(-130, -2.2, -20); P.vel.set(0, 0, 0); B.tick(); } return [P.pos.y, P.surfaced, P.floatUp, window.__dive.G.mode, window.__dive.G.paused]; });
  await page.waitForTimeout(300);
  const b = await page.evaluate(() => { const P = window.__dive.P; return [P.pos.y, P.surfaced, P.floatUp, window.__dive.input.state.enabled]; });
  console.log(JSON.stringify({ a, b }));
  L.summary(h);
};
