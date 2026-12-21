// verify1: walk all 16 panels, screenshot at given times after each panel shows, dump words and geometry.
const fs = require('fs');
const OUT = __dirname + '/shots/';
module.exports = async (page, h) => {
  const [w, hh] = (process.env.SIZE || '844x390').split('x').map(Number);
  const times = (process.env.TIMES || '700,1500,4200,9800').split(',').map(Number);
  const only = process.env.ONLY ? process.env.ONLY.split(',').map(Number) : null;
  await page.setViewportSize({ width: w, height: hh });
  if (process.env.CALM) await page.emulateMedia({ reducedMotion: 'reduce' });
  const reqs = []; page.on('request', (r) => { if (/stills\/|\.webp|\.jpg|\.png/.test(r.url())) reqs.push(r.url().replace('http://game.local/', '')); });
  await page.goto(h.url + '?stills=blubber', { waitUntil: 'load' });
  const stor0 = await page.evaluate(() => JSON.stringify([Object.entries(localStorage), Object.entries(sessionStorage)]));
  await page.waitForFunction(() => window.__stills && window.__stillsPlayer && window.__stillsPlayer.index === 0, null, { timeout: 60000 });
  const tag = process.env.TAG || `${w}x${hh}`;
  const data = [];
  for (let i = 0; i < 16; i++) {
    await page.waitForFunction((i) => window.__stillsPlayer.index === i, i, { timeout: 15000 });
    const t0 = Date.now();
    const grantsAtShow = await page.evaluate(() => JSON.stringify(window.__stills.grants));
    const shoot = !only || only.includes(i + 1);
    for (const t of (shoot ? times : [600])) {
      const wait = t - (Date.now() - t0); if (wait > 0) await page.waitForTimeout(wait);
      if (shoot) await page.screenshot({ path: `${OUT}${tag}-p${String(i + 1).padStart(2, '0')}-t${t}.png` });
    }
    const d = await page.evaluate(() => {
      const box = document.getElementById('stills'), vw = innerWidth, vh = innerHeight;
      const pan = [...box.querySelectorAll('.st-panel')].pop();
      const r = (e) => { const b = e.getBoundingClientRect(); return [Math.round(b.left), Math.round(b.top), Math.round(b.right), Math.round(b.bottom)]; };
      const capEl = box.querySelector('.st-cap');
      return { idx: window.__stillsPlayer.index, cap: capEl.textContent, capRect: r(capEl), capFont: getComputedStyle(capEl).fontSize, capVis: getComputedStyle(capEl).opacity,
        bubbles: [...pan.querySelectorAll('.st-b')].map((b) => ({ text: b.textContent, who: (b.querySelector('.who') || {}).textContent || null, rect: r(b), font: getComputedStyle(b).fontSize, cls: b.className, colT: getComputedStyle(b.parentElement).transform })),
        imgs: [...pan.querySelectorAll('img')].map((m) => (m.getAttribute('src') || '').slice(0, 60)),
        drift: [...pan.querySelectorAll('.st-drift')].map((x) => ({ n: x.children.length, disp: getComputedStyle(x).display })),
        live: (box.querySelector('[aria-live]') || {}).textContent, vw, vh, grants: JSON.stringify(window.__stills.grants), done: window.__stills.done,
        running: document.getAnimations().filter((a) => a.playState === 'running').length };
    });
    d.grantsAtShow = grantsAtShow; data.push(d);
    await page.evaluate(() => window.__stillsPlayer.tap()); await page.waitForTimeout(320);
    const still = await page.evaluate((i) => window.__stillsPlayer.index === i && window.__stills.playing, i);
    if (still) await page.evaluate(() => window.__stillsPlayer.tap());
  }
  await page.waitForTimeout(1500);
  const end = await page.evaluate(() => ({ s: window.__stills, overlay: !!document.getElementById('stills') }));
  const stor1 = await page.evaluate(() => JSON.stringify([Object.entries(localStorage), Object.entries(sessionStorage)]));
  const idb = await page.evaluate(async () => (indexedDB.databases ? (await indexedDB.databases()).map((d) => d.name) : 'n/a'));
  fs.writeFileSync(`${__dirname}/data-${tag}.json`, JSON.stringify({ data, end, storageSame: stor0 === stor1, stor0, idb, reqs: [...new Set(reqs)] }, null, 1));
  console.log('end', JSON.stringify(end), 'storageSame', stor0 === stor1, 'idb', JSON.stringify(idb));
  const errs = h.log.filter((l) => /pageerror|\[error\]/.test(l)); console.log('errors', errs.length, errs.slice(0, 3));
};
