// page load: time from navigation to the game being ready (window.__dive) and to the first frames, on each map
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  for (const q of ['', '?map=rime', '', '?map=rime', '', '?map=rime']) {
    const U = require('/tmp/claude-0/s/926375762468/scratchpad/ch3c/release/derbyfix/work/t/unlock-helper.js'), m = U.mapFromQuery(q) || 'reef';
    await U.seedSave(page, h, { map: m });   // (the Rime Coast opens through the save: chapter one done)
    const t0 = Date.now();
    await page.goto(h.url); await page.waitForFunction(() => window.__dive, null, { timeout: 120000, polling: 50 });
    const t1 = Date.now();
    await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
    const t2 = Date.now();
    const nav = await page.evaluate(() => { const n = performance.getEntriesByType('navigation')[0]; return { dcl: Math.round(n.domContentLoadedEventEnd), heap: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1e6) : null }; });
    console.log((q || 'reef').padEnd(10), 'ready ms', t1 - t0, 'first frames ms', t2 - t0, JSON.stringify(nav));
  }
};
