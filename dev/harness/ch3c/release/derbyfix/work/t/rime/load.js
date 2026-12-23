module.exports = async (page, h) => {
  const S = '/tmp/claude-0/s/926375762468/scratchpad/ch3c/release/derbyfix/work/t/rime/';
  await page.setViewportSize({ width: 844, height: 390 });
  const t0 = Date.now();
  await require('/tmp/claude-0/s/926375762468/scratchpad/ch3c/release/derbyfix/work/t/unlock-helper.js').gotoMap(page, h, 'rime'); await page.waitForTimeout(2500);
  console.log('load ms', Date.now() - t0);
  await page.screenshot({ path: S + 'r-title.png' });
  const info = await page.evaluate(() => { const w = window.__dive.world; return { id: w.mapId, lm: Object.keys(w.landmarks), shells: w.shells.length, kelp: w.kelpSpots.length, vents: w.vents.length, col: w.colliders.length, tris: w.triangles ? w.triangles() : 0 }; });
  console.log(JSON.stringify(info));
  await page.click('#start'); await page.waitForTimeout(3000);
  await page.screenshot({ path: S + 'r-spawn.png' });
};
