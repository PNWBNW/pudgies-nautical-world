const { gotoMap, seedSave } = require('/tmp/claude-0/s/926375762468/scratchpad/ch3c/release/derbyfix/work/t/unlock-helper.js');
module.exports = async (page, h) => {
  await gotoMap(page, h, 'reef'); await page.waitForFunction(() => window.__dive); await page.waitForTimeout(1200);
  const a = await page.evaluate(() => [__dive.mapId, document.querySelector('[data-map=rime] .msub').textContent]);
  await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('deep-breath-v1')); s.ch2 = { step: 'done', done: true, key: true }; localStorage.setItem('deep-breath-v1', JSON.stringify(s)); });
  await page.reload(); await page.waitForFunction(() => window.__dive); await page.waitForTimeout(800);
  const b = await page.evaluate(() => [__dive.mapId, document.querySelector('[data-map=rime] .msub').textContent, JSON.parse(localStorage.getItem('deep-breath-v1')).ch2]);
  console.log('reef sub', JSON.stringify(a), JSON.stringify(b), 'errors', h.log.filter((l) => /pageerror|\[error\]/.test(l)).length);
};
