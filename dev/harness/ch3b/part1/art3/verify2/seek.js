// verify2: exact mid-animation frames: at each wanted panel, pause every animation and seek to T ms, screenshot.
const OUT = __dirname + '/shots/';
const WANT = { 4: [1150, 1350, 1520, 1700, 1900, 2300], 7: [300, 700, 1000, 1400, 1700, 1800, 2000, 2300, 2700], 13: [300, 560, 800, 1000, 1200, 1500], 15: [150, 350, 560, 760, 900, 1400], 16: [200, 400, 700, 1000, 1300, 1600, 2000, 4000], 3: [2300, 2700, 3200, 4200], 12: [400, 1150, 1900], 1: [300, 5000, 10000], 14:[300, 9000], 5: [300, 4500, 9000], 10: [200,390,580] };
module.exports = async (page, h) => {
  const [w, hh] = (process.env.SIZE || '844x390').split('x').map(Number);
  await page.setViewportSize({ width: w, height: hh });
  await page.goto(h.url + '?stills=blubber', { waitUntil: 'load' });
  await page.waitForFunction(() => window.__stillsPlayer && window.__stillsPlayer.index === 0, null, { timeout: 60000 });
  for (let i = 0; i < 16; i++) {
    await page.waitForFunction((i) => window.__stillsPlayer.index === i, i, { timeout: 15000 });
    const ts = WANT[i + 1];
    if (ts) {
      const info = await page.evaluate(() => { const A = document.getAnimations().filter((a) => a.playState !== 'finished'); A.forEach((a) => a.pause()); return { n: A.length, ct: A.map((a) => Math.round(a.currentTime)).slice(0, 6) }; });
      console.log('panel', i + 1, JSON.stringify(info));
      for (const t of ts) {
        await page.evaluate((t) => { document.getAnimations().forEach((a) => { try { if (a.playState === 'finished') return; a.pause(); const e = a.effect.getComputedTiming().endTime; a.currentTime = Math.min(t, e - 1); } catch (e) {} }); }, t);
        await page.waitForTimeout(60);
        await page.screenshot({ path: `${OUT}seek${w}-p${String(i + 1).padStart(2, '0')}-s${t}.png` });
      }
      await page.evaluate(() => document.getAnimations().forEach((a) => { if (a.playState === 'paused') a.play(); }));
    }
    await page.evaluate(() => window.__stillsPlayer.tap()); await page.waitForTimeout(320);
    if (await page.evaluate((i) => window.__stillsPlayer.index === i && window.__stills.playing, i)) await page.evaluate(() => window.__stillsPlayer.tap());
  }
  await page.waitForTimeout(800);
  console.log('end', JSON.stringify(await page.evaluate(() => window.__stills)));
};
