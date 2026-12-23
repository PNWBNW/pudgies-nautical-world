// review: the bot's readCard alone on Brinewick's opening card, with a log of every nav pointerdown
const L = require('/tmp/claude-0/s/926375762468/scratchpad/ch3c/release/derbyfix/work/t/ch2/lib.js');
const { gotoMap } = require('/tmp/claude-0/s/926375762468/scratchpad/ch3c/release/derbyfix/work/t/unlock-helper.js');
module.exports = async (page, h) => {
  await gotoMap(page, h, 'rime'); await page.waitForFunction(() => window.__dive && window.__ch2); await page.waitForTimeout(600);
  await page.evaluate(() => { window.__pd = []; document.addEventListener('pointerdown', (e) => __pd.push([performance.now() | 0, e.target.dataset?.go, e.isTrusted]), true); __dive.startDive(); });
  await page.waitForTimeout(300);
  const pages = await L.readCard(page);
  for (const p of pages) console.log('CARD', p.title, '|', p.text.slice(0, 60));
  console.log('PD', JSON.stringify(await page.evaluate(() => __pd)));
};
