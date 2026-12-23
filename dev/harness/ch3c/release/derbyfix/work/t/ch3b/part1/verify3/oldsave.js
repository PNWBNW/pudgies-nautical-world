// verify3/oldsave.js --mobile: a pre-chapter-3 save (chapter 2 completed) loads on both maps, a snorkel dive starts,
// and the bytes written match the live game's (run twice: GAME_ROOT=deep-dive TAG=live, GAME_ROOT=ch3-build TAG=build).
const L = require('./lib.js');
const fs = require('fs');
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  const out = {};
  for (const map of ['rime', 'reef']) {
    await L.seed(page, L.CH2_DONE, map);
    await page.goto(h.url);
    await page.waitForFunction(() => window.__dive && document.querySelector('.map-card'), null, { timeout: 60000 });
    await page.waitForTimeout(1500);
    const a = await page.evaluate(() => ({ save: localStorage.getItem('deep-breath-v1'), map: window.__dive.mapId, cards: [...document.querySelectorAll('.map-card')].map((c) => c.textContent.replace(/\s+/g, ' ').trim()) }));
    await page.tap('#start'); await page.waitForTimeout(3500);
    const b = await page.evaluate(() => ({ save: localStorage.getItem('deep-breath-v1'), mode: window.__dive.G.mode, outfit: JSON.parse(localStorage.getItem('deep-breath-v1')).outfit, scripts: performance.getEntriesByType('resource').map((r) => r.name).filter((n) => /stills|blubber|assets\/stills/.test(n)) }));
    out[map] = { a, b };
    console.log(map, 'loaded map', a.map, 'cards', JSON.stringify(a.cards), '| after Dive in mode', b.mode, 'outfit', b.outfit, 'stills fetched', JSON.stringify(b.scripts));
  }
  fs.writeFileSync(`${__dirname}/oldsave-${process.env.TAG}.json`, JSON.stringify(out, null, 1));
  const errs = L.errors(h); console.log('errors', JSON.stringify(errs));
};
