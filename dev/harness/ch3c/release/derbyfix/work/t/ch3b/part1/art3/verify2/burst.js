// verify2: burst screenshots across the entry of chosen panels (from the tap that leaves the previous one), labelled by ms since tap.
const OUT = __dirname + '/shots/';
const WANT = (process.env.PANELS || '4,7,13,15,16').split(',').map(Number);
module.exports = async (page, h) => {
  const [w, hh] = (process.env.SIZE || '844x390').split('x').map(Number);
  await page.setViewportSize({ width: w, height: hh });
  await page.goto(h.url + '?stills=blubber', { waitUntil: 'load' });
  await page.waitForFunction(() => window.__stillsPlayer && window.__stillsPlayer.index === 0, null, { timeout: 60000 });
  for (let i = 0; i < 16; i++) {
    await page.waitForFunction((i) => window.__stillsPlayer.index === i, i, { timeout: 15000 });
    await page.waitForTimeout(WANT.includes(i + 2) ? 4500 : 600);   // let the previous panel settle fully before the tap we time from
    await page.evaluate(() => window.__stillsPlayer.tap()); await page.waitForTimeout(320);
    if (await page.evaluate((i) => window.__stillsPlayer.index === i && window.__stills.playing, i)) await page.evaluate(() => window.__stillsPlayer.tap());
    if (WANT.includes(i + 2)) { const t0 = Date.now(); const dur = +(process.env.DUR || 3200); let k = 0;
      while (Date.now() - t0 < dur) { const t = Date.now() - t0; const idx = await page.evaluate(() => window.__stillsPlayer.index);
        await page.screenshot({ path: `${OUT}b${w}-p${String(i + 2).padStart(2, '0')}-${String(k++).padStart(2, '0')}-${String(t).padStart(4, '0')}ms-i${idx}.png` }); } console.log('panel', i + 2, 'frames', k); }
  }
  await page.waitForTimeout(800);
  console.log('end', JSON.stringify(await page.evaluate(() => window.__stills)));
};
