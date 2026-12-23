module.exports = async (page, h) => {
  const map = process.env.MAP || 'reef';
  await require('/tmp/claude-0/s/926375762468/scratchpad/ch3c/release/derbyfix/work/t/unlock-helper.js').gotoMap(page, h, map);
  await page.waitForFunction(() => window.__dive, null, { timeout: 90000 });
  await page.evaluate(async () => { const W = await import('/js/world.js'); window.__W = W; });
  const r = await page.evaluate(process.env.EXPR);
  console.log(typeof r === 'string' ? r : JSON.stringify(r));
};
