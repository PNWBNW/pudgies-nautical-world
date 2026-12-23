// verify3/endpose.js --mobile: shots at the END of each panel's camera/parallax move (max layer offset), and mid-dive on 16.
const L = require('./lib.js');
const W = 844, H = 390;
const WANT = { 1: 9600, 4: 9600, 8: 9600, 9: 9600, 10: 9600, 11: 9600, 13: 9600 };
module.exports = async (page, h) => {
  await page.setViewportSize({ width: W, height: H });
  await L.seed(page, L.CH2_DONE, 'rime');
  await page.goto(h.url + '?stills=blubber');
  await page.waitForFunction(() => window.__stillsPlayer && window.__stillsPlayer.index === 0, null, { timeout: 60000 });
  for (let i = 0; i < 16; i++) {
    await page.waitForFunction((i) => window.__stillsPlayer.index === i, i, { timeout: 10000 });
    if (WANT[i]) { await page.waitForTimeout(WANT[i]); await page.screenshot({ path: `${__dirname}/shots/end-p${String(i + 1).padStart(2, '0')}.png` }); }
    if (i === 15) { for (const t of [350, 700, 1100]) { await page.waitForTimeout(t === 350 ? 350 : 350); await page.screenshot({ path: `${__dirname}/shots/dive-${t}.png` }); } }
    if (i < 15) { await page.waitForTimeout(300); await page.evaluate(() => window.__stillsPlayer.tap()); await page.waitForTimeout(300); if (await page.evaluate((i) => window.__stillsPlayer.index === i, i)) await page.evaluate(() => window.__stillsPlayer.tap()); }
  }
};
