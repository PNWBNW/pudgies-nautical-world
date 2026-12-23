// where does the untapped hello fire? each spot alone, fresh state each time
const V = require('./vlib.js');
module.exports = async (page, h) => {
  const mobile = process.argv.includes('--mobile');
  if (!mobile) await page.setViewportSize({ width: 844, height: 390 });
  await V.gotoWV(page, h, V.seedStep('arrive'));
  await V.dive(page, 'snorkel');
  const ha = await V.who(page, 'hattie'), du = await V.who(page, 'dusty');
  const spots = [['barn pocket (in the Wet Barn)', -47, -2.6, -51.5, Math.atan2(du.x + 47, du.z + 51.5)], ['barn pocket west', -50, -2.4, -50, 0], ['by Dusty on floor', du.x - 1.5, du.y + 1, du.z, 0], ['under pier 4.5 m', ha.ax, -4.5, ha.az - 2, 0], ['under pier 2.8 m', ha.ax - 5, -2.8, ha.az - 6, 0], ['surface 10 m off', ha.ax - 10, -0.3, ha.az - 6, 0]];
  for (const [n, x, y, z, yaw] of spots) {
    await page.evaluate(() => { const c = window.__ch3.ch3; c.patch({ talked: [] }); window.__ch3.parts.story.hide(); });
    await V.put(page, x, y, z, yaw, 0, 60);
    const s = await V.st(page); const pp = await V.pp(page);
    const surf = await page.evaluate(() => ({ surf: window.__dive.P.surf, surfaced: window.__dive.P.surfaced }));
    console.log(n.padEnd(32), 'kind', s.kind, 'pos', pp.x.toFixed(1), pp.y.toFixed(2), pp.z.toFixed(1), 'dHattie', Math.hypot(pp.x - ha.x, pp.z - ha.z).toFixed(1), JSON.stringify(surf));
    if (s.kind === 'hello' && /barn/.test(n)) { await page.waitForTimeout(500); await page.screenshot({ path: __dirname + `/shots/hello-in-barn-${mobile ? 'm' : 'd'}.png` }); }
  }
  V.summary(h);
};
