// verify2: how far each cut-out sits from its painted place on the back plate (screen px), at start and end of the camera move
const fs = require('fs');
const CAM = [10000, 9000, 4200, 6000, 9000, 9000, 6000, 9000, 9000, 9000, 9000, 9000, 2000, 9000, 1400, 4000];
module.exports = async (page, h) => {
  const [w, hh] = (process.env.SIZE || '1280x720').split('x').map(Number);
  await page.setViewportSize({ width: w, height: hh });
  const src = fs.readFileSync('/home/user/ch3-build/js/blubberbay.js', 'utf8'); const CUTS = JSON.parse(src.match(/const CUTS = (\{.*?\});/)[1]);
  await page.goto(h.url + '?stills=blubber', { waitUntil: 'load' });
  await page.waitForFunction(() => window.__stillsPlayer && window.__stillsPlayer.index === 0, null, { timeout: 60000 });
  const meas = () => page.evaluate((CUTS) => { const pan = [...document.querySelectorAll('#stills .st-panel')].pop(); const ims = [...pan.querySelectorAll('img')].filter((m) => /webp/.test(m.src));
    const R = ims.map((m) => ({ n: m.getAttribute('src').replace(/.*\/|\.webp/g, ''), r: m.getBoundingClientRect() })); const back = R.find((x) => /^p\d\d$/.test(x.n)); if (!back) return [];
    const k = back.r.width / 1376; return R.filter((x) => x !== back && CUTS[x.n] && x.n !== 'key').map((x) => { const c = CUTS[x.n]; const ex = back.r.left + (c[0] + c[2] / 2) * k, ey = back.r.top + (c[1] + c[3] / 2) * k; return x.n + ' dx=' + (x.r.left + x.r.width / 2 - ex).toFixed(1) + ' dy=' + (x.r.top + x.r.height / 2 - ey).toFixed(1) + ' (src px ' + ((x.r.left + x.r.width / 2 - ex) / k).toFixed(1) + ',' + ((x.r.top + x.r.height / 2 - ey) / k).toFixed(1) + ')'; }); }, CUTS);
  for (let i = 0; i < 16; i++) {
    await page.waitForFunction((i) => window.__stillsPlayer.index === i, i, { timeout: 15000 });
    await page.waitForTimeout(250); const a = await meas(); await page.waitForTimeout(CAM[i] + 400); const b = await meas();
    console.log(i + 1, 'start', a.join(' | '), '\n   end  ', b.join(' | '));
    await page.evaluate(() => window.__stillsPlayer.tap()); await page.waitForTimeout(320);
    if (await page.evaluate((i) => window.__stillsPlayer.index === i && window.__stills.playing, i)) await page.evaluate(() => window.__stillsPlayer.tap());
  }
};
