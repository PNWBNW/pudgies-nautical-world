const V = require('../verify1/vlib.js');
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await V.gotoWV(page, h, V.seedStep('arrive'));
  await V.dive(page, 'snorkel');
  const ha = await V.who(page, 'hattie'), du = await V.who(page, 'dusty'), ho = await V.who(page, 'hollis');
  await page.evaluate(() => { const c = document.getElementById('story'); new MutationObserver(() => { if (!c.classList.contains('hidden') && !window.__at) { const P = window.__dive.P; window.__at = { x: P.pos.x, y: P.pos.y, z: P.pos.z, surf: P.surf, fu: P.floatUp }; } }).observe(c, { attributes: true }); });
  const spots = [['barn pocket', -47, -2.6, -51.5], ['by Dusty', du.x - 1.5, du.y + 1, du.z], ['porch', ho.ax, -0.3, ho.az - 2], ['porch under', ho.ax, -2.5, ho.az - 3], ['spawn', -98, -0.6, -130], ['pier underneath deep', ha.ax, -4.5, ha.az - 2], ['board', -25, -2.5, -47.5], ['planks', -40, -0.3, -50], ['barn west', -50, -2.4, -50], ['u2.8', ha.ax - 5, -2.8, ha.az - 6]];
  for (const [n, x, y, z] of spots) { await V.put(page, x, y, z, 0, 0, 90); const a = await page.evaluate(() => window.__at); console.log(n, JSON.stringify(a)); if (a) break; }
};
