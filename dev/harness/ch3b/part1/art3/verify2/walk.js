// verify2: walk all 16 panels; screenshots at start, per-panel mid times, and end of camera move; dump words/geometry.
const fs = require('fs');
const OUT = __dirname + '/shots/';
const MID = { 3: [2500, 2900, 3400], 4: [1300, 1500, 1650, 1900, 2300], 7: [500, 900, 1300, 1700, 2000, 2500], 8: [900, 1500, 2300, 3200, 3700], 12: [900, 1400], 13: [650, 900, 1200, 1600], 15: [250, 450, 700, 1100], 16: [500, 800, 1100, 1500, 2000], 10: [1200, 1400] };
const CAM = [10000, 9000, 4200, 6000, 9000, 9000, 6000, 9000, 9000, 9000, 9000, 9000, 2000, 9000, 1400, 4000];
module.exports = async (page, h) => {
  const [w, hh] = (process.env.SIZE || '844x390').split('x').map(Number);
  const mids = !process.env.NOMID;
  await page.setViewportSize({ width: w, height: hh });
  if (process.env.CALM) await page.emulateMedia({ reducedMotion: 'reduce' });
  const reqs = []; page.on('request', (r) => { reqs.push(r.url().replace('http://game.local/', '')); });
  // storage write spies
  await page.addInitScript(() => { window.__w = []; const s = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { window.__w.push('set:' + k); return s.call(this, k, v); };
    const o = indexedDB.open.bind(indexedDB); indexedDB.open = (...a) => { window.__w.push('idb:' + a[0]); return o(...a); };
    const c = Object.getOwnPropertyDescriptor(Document.prototype, 'cookie'); Object.defineProperty(document, 'cookie', { get() { return c.get.call(document); }, set(v) { window.__w.push('cookie'); c.set.call(document, v); } }); });
  await page.goto(h.url + '?stills=blubber' + (process.env.SKIP ? '&skip=1' : ''), { waitUntil: 'load' });
  await page.waitForFunction(() => window.__stills && window.__stillsPlayer && window.__stillsPlayer.index === 0, null, { timeout: 60000 });
  const wAtStart = await page.evaluate(() => window.__w.slice());
  const tag = process.env.TAG || `${w}x${hh}`;
  const data = [];
  for (let i = 0; i < 16; i++) {
    await page.waitForFunction((i) => window.__stillsPlayer.index === i, i, { timeout: 15000 });
    const t0 = Date.now();
    const grantsAtShow = await page.evaluate(() => JSON.stringify(window.__stills.grants));
    const end = Math.max(CAM[i], 4500) + 700;
    const times = [...new Set([900, ...(mids ? (MID[i + 1] || []) : []), 4200, end])].sort((a, b) => a - b);
    for (const t of times) {
      const wait = t - (Date.now() - t0); if (wait > 0) await page.waitForTimeout(wait);
      const name = t === end ? 'end' : 't' + t;
      await page.screenshot({ path: `${OUT}${tag}-p${String(i + 1).padStart(2, '0')}-${name}.png` });
    }
    const d = await page.evaluate(() => {
      const box = document.getElementById('stills'), vw = innerWidth, vh = innerHeight;
      const pan = [...box.querySelectorAll('.st-panel')].pop();
      const r = (e) => { const b = e.getBoundingClientRect(); return [Math.round(b.left), Math.round(b.top), Math.round(b.right), Math.round(b.bottom)]; };
      const capEl = box.querySelector('.st-cap');
      return { idx: window.__stillsPlayer.index, npanels: box.querySelectorAll('.st-panel').length, cap: capEl.textContent, capRect: r(capEl), capFont: getComputedStyle(capEl).fontSize, capVis: getComputedStyle(capEl).opacity,
        bubbles: [...pan.querySelectorAll('.st-b')].map((b) => ({ text: b.textContent, who: (b.querySelector('.who') || {}).textContent || null, whoVis: b.querySelector('.who') ? getComputedStyle(b.querySelector('.who')).display + '/' + getComputedStyle(b.querySelector('.who')).opacity : null, rect: r(b), font: getComputedStyle(b).fontSize, cls: b.className, op: getComputedStyle(b).opacity })),
        imgs: [...pan.querySelectorAll('img')].map((m) => { const s = m.getAttribute('src') || ''; return { src: s.slice(0, 50), rect: r(m), op: getComputedStyle(m).opacity, ok: m.complete && m.naturalWidth > 0 }; }),
        drift: [...pan.querySelectorAll('.st-drift')].map((x) => ({ n: x.children.length, disp: getComputedStyle(x).display })),
        live: (box.querySelector('[aria-live]') || {}).textContent, vw, vh, grants: JSON.stringify(window.__stills.grants), done: window.__stills.done,
        running: document.getAnimations().filter((a) => a.playState === 'running').length,
        props: [...new Set(document.getAnimations().flatMap((a) => a.effect && a.effect.getKeyframes ? a.effect.getKeyframes().flatMap((k) => Object.keys(k)) : []))].filter((p) => !['offset', 'easing', 'composite', 'computedOffset'].includes(p)) };
    });
    d.grantsAtShow = grantsAtShow; data.push(d);
    await page.evaluate(() => window.__stillsPlayer.tap()); await page.waitForTimeout(320);
    const still = await page.evaluate((i) => window.__stillsPlayer.index === i && window.__stills.playing, i);
    if (still) await page.evaluate(() => window.__stillsPlayer.tap());
  }
  await page.waitForTimeout(3200);
  const end = await page.evaluate(() => ({ s: window.__stills, overlay: !!document.getElementById('stills'), w: window.__w }));
  fs.writeFileSync(`${__dirname}/data-${tag}.json`, JSON.stringify({ data, end, wAtStart, reqs: [...new Set(reqs)] }, null, 1));
  console.log('end', JSON.stringify(end), 'wAtStart', JSON.stringify(wAtStart));
  const errs = h.log.filter((l) => /pageerror|\[error\]/.test(l)); console.log('errors', errs.length, errs.slice(0, 3));
};
