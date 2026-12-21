// Screenshots chosen panels through the real player at 1600x800 (stage scale 1), every finite animation finished. PANELS=5,9,10,14
const OUT = __dirname + '/shots/';
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 1600, height: 800 });
  await page.goto(h.url + '?stills=blubber');
  await page.waitForFunction(() => window.__stillsPlayer && window.__stillsPlayer.index === 0, null, { timeout: 60000 });
  const want = (process.env.PANELS || '5,9,10,14').split(',').map(Number);
  for (let i = 0; i < 16; i++) {
    await page.waitForFunction((i) => window.__stillsPlayer.index === i, i, { timeout: 8000 });
    if (want.includes(i + 1)) {
      await page.waitForTimeout(1200);
      await page.evaluate(() => window.__stillsPlayer.tap()); await page.waitForTimeout(400);
      await page.evaluate(() => { for (const a of document.getAnimations()) { const t = a.effect.getTiming(); if (t.iterations !== Infinity) a.finish(); } });
      await page.waitForTimeout(200);
      await page.screenshot({ path: `${OUT}art-p${String(i + 1).padStart(2, '0')}.png` });
    } else { await page.evaluate(() => window.__stillsPlayer.tap()); await page.waitForTimeout(280); }
    await page.evaluate(() => window.__stillsPlayer.tap()); await page.waitForTimeout(280);
  }
};
