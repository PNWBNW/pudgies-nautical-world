// review: the bot's own opening (F.open, then readCard) with a log of every pointerdown on the card
const F = require('/tmp/claude-0/s/926375762468/scratchpad/ch3c/release/derbyfix/work/t/ch2/flow.js');
const L = require('/tmp/claude-0/s/926375762468/scratchpad/ch3c/release/derbyfix/work/t/ch2/lib.js');
module.exports = async (page, h) => {
  const ctx = F.makeCtx(page, h);
  await F.open(ctx);
  await page.evaluate(() => { window.__pd = []; document.addEventListener('pointerdown', (e) => __pd.push([performance.now() | 0, e.target.dataset?.go, e.isTrusted, document.querySelectorAll('#ch2-nav .ch2-dots i.on')[0] ? [...document.querySelectorAll('#ch2-nav .ch2-dots i')].findIndex((i) => i.classList.contains('on')) : -1]), true); });
  const t0 = Date.now();
  const pages = await L.readCard(page);
  for (const p of pages) console.log('CARD', p.title, '|', p.text.slice(0, 60));
  console.log('PD', Date.now() - t0, JSON.stringify(await page.evaluate(() => __pd)));
};
