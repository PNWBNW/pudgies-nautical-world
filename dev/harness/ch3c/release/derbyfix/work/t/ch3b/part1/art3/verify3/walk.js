// verify3: walk all 16 panels in real time; shots at start (750ms), and end of camera move; dump words + geometry.
const fs = require('fs');
const OUT = __dirname + '/shots/';
const CAM = [10000, 9000, 4200, 6000, 9000, 9000, 6000, 9000, 9000, 9000, 9000, 9000, 2000, 9000, 1400, 4000];
module.exports = async (page, h) => {
  const [w, hh] = (process.env.SIZE || '844x390').split('x').map(Number);
  await page.setViewportSize({ width: w, height: hh });
  if (process.env.CALM) await page.emulateMedia({ reducedMotion: 'reduce' });
  const reqs = []; page.on('request', (r) => { reqs.push(r.url().replace('http://game.local/', '')); });
  await page.addInitScript(() => {
    window.__writes = [];
    for (const k of ['setItem', 'removeItem', 'clear']) { const o = Storage.prototype[k]; Storage.prototype[k] = function (...a) { if (window.__armed) window.__writes.push(k + ':' + a[0]); return o.apply(this, a); }; }
    const oo = indexedDB.open.bind(indexedDB); indexedDB.open = (...a) => { if (window.__armed) window.__writes.push('idb:' + a[0]); return oo(...a); };
  });
  await page.goto(h.url + '?stills=blubber', { waitUntil: 'load' });
  await page.waitForFunction(() => window.__stills && window.__stillsPlayer && window.__stillsPlayer.index === 0, null, { timeout: 60000 });
  await page.evaluate(() => { window.__armed = true; });
  const stor0 = await page.evaluate(() => JSON.stringify([Object.entries(localStorage), Object.entries(sessionStorage)]));
  const tag = process.env.TAG || `${w}x${hh}`;
  const data = [];
  for (let i = 0; i < 16; i++) {
    await page.waitForFunction((i) => window.__stillsPlayer.index === i, i, { timeout: 15000 });
    const t0 = Date.now();
    const grantsAtShow = await page.evaluate(() => JSON.stringify(window.__stills.grants));
    const times = process.env.CALM ? [1500] : [750, Math.max(CAM[i] + 400, 4800)];
    const act = [];
    for (const [k, t] of times.entries()) {
      const wait = t - (Date.now() - t0); if (wait > 0) await page.waitForTimeout(wait);
      act.push(Date.now() - t0);
      await page.screenshot({ path: `${OUT}${tag}-p${String(i + 1).padStart(2, '0')}-${process.env.CALM ? 'calm' : (k ? 'end' : 'start')}.png` });
    }
    const d = await page.evaluate(() => {
      const box = document.getElementById('stills'), vw = innerWidth, vh = innerHeight;
      const pan = [...box.querySelectorAll('.st-panel')].pop();
      const r = (e) => { const b = e.getBoundingClientRect(); return [Math.round(b.left), Math.round(b.top), Math.round(b.right), Math.round(b.bottom)]; };
      const capEl = box.querySelector('.st-cap');
      return { idx: window.__stillsPlayer.index, panels: box.querySelectorAll('.st-panel').length, cap: capEl.textContent, capRect: r(capEl), capFont: getComputedStyle(capEl).fontSize, capVis: getComputedStyle(capEl).opacity,
        bubbles: [...pan.querySelectorAll('.st-b')].map((b) => ({ text: b.textContent, who: (b.querySelector('.who') || {}).textContent || null, rect: r(b), font: getComputedStyle(b).fontSize, op: getComputedStyle(b).opacity })),
        imgs: [...pan.querySelectorAll('img')].map((m) => (m.getAttribute('src') || '').slice(0, 50)),
        drift: [...pan.querySelectorAll('.st-drift')].map((x) => ({ n: x.children.length, disp: getComputedStyle(x).display, vis: getComputedStyle(x).visibility, op: getComputedStyle(x).opacity })),
        live: (box.querySelector('[aria-live]') || {}).textContent, vw, vh, grants: JSON.stringify(window.__stills.grants), done: window.__stills.done,
        anims: document.getAnimations().filter((a) => a.playState === 'running').map((a) => { const k = a.effect.getKeyframes(); return Object.keys(k[0] || {}).filter((p) => !['offset', 'easing', 'composite', 'computedOffset'].includes(p)).join('+') + (a.effect.getComputedTiming().iterations === Infinity ? '*' : ''); }) };
    });
    d.grantsAtShow = grantsAtShow; d.act = act; data.push(d);
    await page.evaluate(() => window.__stillsPlayer.tap()); await page.waitForTimeout(320);
    const still = await page.evaluate((i) => window.__stillsPlayer.index === i && window.__stills.playing, i);
    if (still) await page.evaluate(() => window.__stillsPlayer.tap());
  }
  await page.waitForTimeout(1500);
  const end = await page.evaluate(() => ({ s: window.__stills, overlay: !!document.getElementById('stills'), writes: window.__writes }));
  const stor1 = await page.evaluate(() => JSON.stringify([Object.entries(localStorage), Object.entries(sessionStorage)]));
  const idb = await page.evaluate(async () => (indexedDB.databases ? (await indexedDB.databases()).map((d) => d.name) : 'n/a'));
  fs.writeFileSync(`${__dirname}/data-${tag}.json`, JSON.stringify({ data, end, storageSame: stor0 === stor1, stor0, idb, reqs: [...new Set(reqs)] }, null, 1));
  console.log('end', JSON.stringify(end), 'storageSame', stor0 === stor1, 'idb', JSON.stringify(idb));
  const errs = h.log.filter((l) => /pageerror|\[error\]/.test(l)); console.log('errors', errs.length, errs.slice(0, 3));
};
