// verify3: slow motion (every Web Animation at 1/K speed), real-time shots at K*t: true mid-animation frames, no seeking.
const OUT = __dirname + '/shots/';
const K = 5;
const WANT = { 3: [2400, 2700, 3000, 3300, 4200], 4: [700, 1000, 1250, 1400, 1530, 1650, 1800, 1950, 2200, 2700], 7: [300, 700, 1000, 1300, 1500, 1650, 1800, 2000, 2300, 2700], 8: [400, 900, 1500, 2100, 2600, 3300, 3900, 4400],
  12: [700, 1150, 1900], 13: [300, 600, 800, 1000, 1200, 1400, 1700, 2100], 15: [200, 350, 480, 620, 760, 1000], 16: [200, 400, 600, 900, 1200, 1500, 1700, 2100, 3000] };
module.exports = async (page, h) => {
  const [w, hh] = (process.env.SIZE || '844x390').split('x').map(Number);
  await page.setViewportSize({ width: w, height: hh });
  await page.addInitScript((K) => { const o = Element.prototype.animate; Element.prototype.animate = function (...a) { const an = o.apply(this, a); an.playbackRate = 1 / K; return an; }; }, K);
  await page.goto(h.url + '?stills=blubber', { waitUntil: 'load' });
  await page.waitForFunction(() => window.__stillsPlayer && window.__stillsPlayer.index === 0, null, { timeout: 60000 });
  for (let i = 0; i < 16; i++) {
    await page.waitForFunction((i) => window.__stillsPlayer.index === i, i, { timeout: 30000, polling: 30 });
    const t0 = Date.now(), ts = WANT[i + 1];
    for (const t of ts || []) {
      const wait = t * K - (Date.now() - t0); if (wait > 0) await page.waitForTimeout(wait);
      const at = Math.round((Date.now() - t0) / K);
      await page.screenshot({ path: `${OUT}slow${w}-p${String(i + 1).padStart(2, '0')}-s${String(t).padStart(4, '0')}.png` });
      if (Math.abs(at - t) > 60) console.log('late', i + 1, t, at);
    }
    if (!ts) await page.waitForTimeout(500);
    await page.evaluate(() => window.__stillsPlayer.tap()); await page.waitForTimeout(320);
    if (await page.evaluate((i) => window.__stillsPlayer.index === i && window.__stills.playing, i)) await page.evaluate(() => window.__stillsPlayer.tap());
  }
  await page.waitForTimeout(1500);
  console.log('end', JSON.stringify(await page.evaluate(() => window.__stills)));
};
