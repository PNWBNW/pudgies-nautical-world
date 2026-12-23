const { gotoMap } = require('/tmp/claude-0/s/926375762468/scratchpad/ch3c/release/derbyfix/work/t/unlock-helper.js');
const S = '/tmp/claude-0/s/926375762468/scratchpad/ch3c/release/derbyfix/work/t/ch2merge/replay/shots/' + (process.env.TAG || 'look') + '-';
module.exports = async (page, h) => {
  await gotoMap(page, h, 'reef'); await page.waitForFunction(() => window.__dive && window.__dive.story); await page.waitForTimeout(600);
  for (const [w, hh] of [[844, 390], [844, 300], [390, 844]]) {
    await page.setViewportSize({ width: w, height: hh }); await page.waitForTimeout(300);
    await page.screenshot({ path: S + `title-${w}x${hh}.png` });
  }
  await page.setViewportSize({ width: 844, height: 390 });
  await page.evaluate(() => __dive.startDive()); await page.waitForTimeout(400);
  await page.evaluate(() => document.getElementById('menu').click()); await page.waitForTimeout(400);
  for (const [w, hh] of [[844, 390], [844, 300], [390, 844]]) {
    await page.setViewportSize({ width: w, height: hh }); await page.waitForTimeout(300);
    await page.screenshot({ path: S + `menu-${w}x${hh}.png` });
  }
};
