// verify2 perf: sideways phone, scene played through with natural pacing (3.5 s per panel), no screenshots during
// the measure. rAF intervals + long tasks, split into the first 3 s (load) and the rest.
const ORIGIN = 'http://game.local';
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await page.goto(ORIGIN + '/style.css');
  await page.evaluate(() => { localStorage.clear(); localStorage.setItem('deep-breath-v1', JSON.stringify({ score: 10, outfit: 'snorkel', story: { step: 5, done: true }, completed: { ch1: true, ch2: true }, ch2: { step: 'done', done: true, key: true }, relics: { compass: true, key: true } })); localStorage.setItem('deep-breath-map', 'rime'); });
  await page.goto(h.url); await page.waitForFunction(() => window.__dive && document.querySelector('.map-card'), null, { timeout: 60000 }); await page.waitForTimeout(9000); await page.evaluate(() => { window.__lt0 = []; new PerformanceObserver((l) => l.getEntries().forEach((e) => window.__lt0.push(Math.round(e.duration)))).observe({ entryTypes: ['longtask'] }); }); await page.waitForTimeout(3000); console.log('idle-title long tasks in 3 s:', JSON.stringify(await page.evaluate(() => window.__lt0))); await page.evaluate(() => { import('/js/stills.js').then((m) => m.devPlay('blubber')); });
  await page.waitForFunction(() => window.__dive && window.__stillsPlayer && window.__stillsPlayer.index === 0, null, { timeout: 60000 });
  await page.evaluate(() => { const f = window.__fr = []; let last = performance.now(); const t0 = last; const loop = (t) => { f.push([t - t0, t - last]); last = t; if (!window.__frOff) requestAnimationFrame(loop); }; requestAnimationFrame(loop);
    window.__lt = []; new PerformanceObserver((l) => l.getEntries().forEach((e) => window.__lt.push([Math.round(e.startTime), Math.round(e.duration), window.__stillsPlayer.index]))).observe({ entryTypes: ['longtask'] }); });
  for (let i = 0; i < 16; i++) {
    await page.waitForFunction((i) => window.__stillsPlayer.index === i, i, { timeout: 15000 });
    await page.waitForTimeout(3500);
    if (await page.evaluate(() => getComputedStyle(document.querySelector('#stills .st-hint')).opacity === '0')) { await page.touchscreen.tap(400, 200); await page.waitForTimeout(400); }
    await page.touchscreen.tap(400, 200); await page.waitForTimeout(100);
  }
  await page.waitForFunction(() => !window.__stills.playing, null, { timeout: 8000 });
  const r = await page.evaluate(() => { window.__frOff = true; return { f: window.__fr, lt: window.__lt }; });
  const fr = r.f.slice(3).map((x) => x[1]);
  const s = fr.slice().sort((a, b) => a - b), mean = fr.reduce((a, b) => a + b, 0) / fr.length;
  const by = {};
  console.log(`frames ${fr.length} mean ${mean.toFixed(2)} ms = ${(1000 / mean).toFixed(1)} fps, p50 ${s[s.length >> 1].toFixed(1)} p95 ${s[Math.floor(s.length * .95)].toFixed(1)} p99 ${s[Math.floor(s.length * .99)].toFixed(1)} max ${s[s.length - 1].toFixed(0)}; >25ms ${(fr.filter((x) => x > 25).length / fr.length * 100).toFixed(2)}%`);
  console.log('long tasks [start ms, dur ms, panel index]: ' + JSON.stringify(r.lt));
  const bad = r.f.filter((x) => x[1] > 34).map((x) => [Math.round(x[0]), Math.round(x[1])]);
  console.log('frames > 34 ms [t, dur]: ' + JSON.stringify(bad));
  const errs = h.log.filter((l) => /pageerror|^\[error\]/.test(l));
  console.log('errors: ' + JSON.stringify(errs));
  console.log((1000 / mean >= 57 ? 'PASS' : 'FAIL') + ' mean fps >= 57');
};
