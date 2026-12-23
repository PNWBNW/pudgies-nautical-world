// verify3: exact mid-animation frames: pause all animations, seek to T ms, screenshot.
const OUT = __dirname + '/shots/';
const WANT = { 3: [2400, 2700, 3000, 3300, 4200], 4: [900, 1300, 1450, 1530, 1650, 1800, 1950, 2200, 2700, 5900], 7: [300, 700, 1000, 1300, 1500, 1650, 1800, 2000, 2300, 2700], 8: [400, 900, 1500, 2100, 2600, 3300, 3900],
  12: [400, 1150, 1900], 13: [300, 600, 900, 1150, 1400, 1700, 2000], 15: [100, 300, 480, 620, 760, 1000, 1400], 16: [300, 600, 900, 1200, 1500, 1700, 2100, 3900] };
module.exports = async (page, h) => {
  const [w, hh] = (process.env.SIZE || '844x390').split('x').map(Number);
  await page.setViewportSize({ width: w, height: hh });
  await page.goto(h.url + '?stills=blubber', { waitUntil: 'load' });
  await page.waitForFunction(() => window.__stillsPlayer && window.__stillsPlayer.index === 0, null, { timeout: 60000 });
  for (let i = 0; i < 16; i++) {
    await page.waitForFunction((i) => window.__stillsPlayer.index === i, i, { timeout: 15000 });
    const ts = WANT[i + 1];
    if (ts) {
      const info = await page.evaluate(() => { const A = document.getAnimations().filter((a) => a.playState !== 'finished'); A.forEach((a) => a.pause()); return { n: A.length, ct: A.map((a) => Math.round(a.currentTime)).slice(0, 8) }; });
      console.log('panel', i + 1, JSON.stringify(info));
      for (const t of ts) {
        await page.evaluate((t) => { document.getAnimations().forEach((a) => { try { if (a.playState === 'finished') return; a.pause(); const e = a.effect.getComputedTiming().endTime; a.currentTime = Math.min(t, e); } catch (e) {} }); }, t);
        await page.waitForTimeout(80);
        await page.screenshot({ path: `${OUT}seek${w}-p${String(i + 1).padStart(2, '0')}-s${String(t).padStart(4, '0')}.png` });
      }
      await page.evaluate(() => document.getAnimations().forEach((a) => { if (a.playState === 'paused') a.play(); }));
    }
    if (!ts) await page.waitForTimeout(700);
    await page.evaluate(() => window.__stillsPlayer.tap()); await page.waitForTimeout(320);
    if (await page.evaluate((i) => window.__stillsPlayer.index === i && window.__stills.playing, i)) await page.evaluate(() => window.__stillsPlayer.tap());
  }
  await page.waitForTimeout(800);
  console.log('end', JSON.stringify(await page.evaluate(() => window.__stills)));
};
