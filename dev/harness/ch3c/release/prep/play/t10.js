module.exports = async (page, h) => {
  const S = '/tmp/claude-0/s/926375762468/scratchpad/ch3c/release/prep/play/shots/' + (process.env.TAG || 'x') + '/shots/';
  await page.goto(h.url); await page.waitForTimeout(900);
  await page.screenshot({ path: S + 'l-portrait.png' });
  console.log('rotate shown in portrait:', await page.evaluate(() => getComputedStyle(document.getElementById('rotate')).display));
  for (const [w, hh, tag] of [[844, 390, 'full'], [844, 300, 'bars']]) {
    await page.setViewportSize({ width: w, height: hh }); await page.waitForTimeout(500);
    if (tag === 'full') { console.log('rotate in landscape:', await page.evaluate(() => getComputedStyle(document.getElementById('rotate')).display)); await page.screenshot({ path: S + 'l-title-full.png' }); }
    else {
      await page.screenshot({ path: S + 'l-title-bars.png' });
      const fit = await page.evaluate(() => { const r = document.querySelector('#title .panel').getBoundingClientRect(); return { top: r.top, bottom: r.bottom, vh: innerHeight }; });
      console.log('title panel at 300px high', JSON.stringify(fit));
      await page.click('#start'); await page.waitForTimeout(1200);
      await page.screenshot({ path: S + 'l-play-bars.png' });
      await page.tap('#story-x'); await page.waitForTimeout(300); await page.screenshot({ path: S + 'l-play-clear.png' });
      await page.tap('#menu'); await page.waitForTimeout(300); await page.screenshot({ path: S + 'l-menu.png' });
    }
  }
};
