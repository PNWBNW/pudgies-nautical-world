const V = require('../verify1/vlib.js');
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await V.gotoWV(page, h, V.seedStep('arrive'));
  await V.dive(page, 'snorkel');
  const ha = await V.who(page, 'hattie');
  const k = () => page.evaluate(() => window.__ch3.parts.story.kind);
  for (const id of ['sunny', 'rosa', 'abe']) for (let i = 0; i < 4; i++) { const r = await V.who(page, id); await V.put(page, r.x + 1.5, Math.min(-0.3, r.y), r.z + 1.5, 0, 0, 30); const kk = await k(); console.log(id, i, r.x.toFixed(1), r.y.toFixed(2), r.z.toFixed(1), 'dH', Math.hypot(r.x + 1.5 - ha.x, r.z + 1.5 - ha.z).toFixed(1), kk); if (kk) return; }
  const r = await V.who(page, 'sunny'); await V.put(page, r.x, -0.3, r.z, 0, 0, 2); await page.waitForTimeout(4000); const P = await V.pp(page); console.log('after sunny wait', await k(), JSON.stringify(P), Math.hypot(P.x - ha.x, P.z - ha.z));
};
