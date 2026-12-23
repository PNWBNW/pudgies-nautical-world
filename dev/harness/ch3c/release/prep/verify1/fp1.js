// the opening's panels 1, 2, 11, 14 on phones on their sides (and a desktop)
const { L, snap, stills } = require('./flib.js');
module.exports = async (page, h) => {
  const sizes = (process.env.SIZES || '844x390,667x375,1280x720').split(',').map((s) => s.split('x').map(Number)), want = (process.env.P || '1,2,11,14').split(',').map(Number);
  await page.setViewportSize({ width: sizes[0][0], height: sizes[0][1] });
  await L.gotoWV(page, h, L.seedStep('arrive')); await stills(page);
  await page.waitForFunction(() => window.__stillsPlayer.index === 0, null, { timeout: 60000 });
  for (let i = 0; i < 16; i++) {
    await page.waitForTimeout(want.includes(i + 1) ? 6800 : 500);
    if (want.includes(i + 1)) for (const [w, hh] of sizes) { await page.setViewportSize({ width: w, height: hh }); await page.waitForTimeout(500); await snap(page, `opening-${String(i + 1).padStart(2, '0')}-${w}x${hh}`); }
    if (i + 1 >= Math.max(...want)) break;
    for (let k = 0; k < 8 && await page.evaluate(() => window.__stillsPlayer.index) === i; k++) { await page.evaluate(() => window.__stillsPlayer.tap()); await page.waitForTimeout(350); }
  }
};
