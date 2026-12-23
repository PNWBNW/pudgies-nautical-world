// why does art3/stills-perf.js report its two long tasks under "panel 0"? Same steps, with the index and the tasks logged.
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await page.addInitScript(() => { window.__long = []; window.__gl = [];
    for (const k of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced']) { const f = WebGL2RenderingContext.prototype[k]; WebGL2RenderingContext.prototype[k] = function (...a) { window.__gl.push(performance.now()); return f.apply(this, a); }; }
    try { new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__long.push([Math.round(e.startTime), Math.round(e.duration)]); }).observe({ entryTypes: ['longtask'] }); } catch (_) {} });
  await page.goto(h.url, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__dive && window.__dive.ALL_SPECIES.every((s) => window.__dive.portraits.has(s.id)), null, { timeout: 180000, polling: 500 });
  await page.waitForTimeout(1500);
  await page.evaluate(() => { window.__long = []; window.__gl = []; window.__c0 = performance.now(); import('/js/stills.js').then((m) => m.devPlay('blubber')); });
  await page.waitForFunction(() => window.__stillsPlayer && window.__stillsPlayer.index === 0, null, { timeout: 60000 });
  const a = await page.evaluate(() => ({ now: Math.round(performance.now() - window.__c0), idx: window.__stillsPlayer.index }));
  await page.evaluate(() => { const F = window.__F = { ix: [], t0: performance.now() }; const loop = (t) => { const i = window.__stillsPlayer.index; if (!F.ix.length || F.ix[F.ix.length - 1][1] !== i) F.ix.push([Math.round(t - window.__c0), i]); if (performance.now() - F.t0 < 2500) requestAnimationFrame(loop); }; requestAnimationFrame(loop); });
  await page.waitForTimeout(2800);
  const r = await page.evaluate(() => ({ t0: Math.round(window.__F.t0 - window.__c0), ix: window.__F.ix, long: window.__long.map(([s, d]) => [Math.round(s - window.__c0), d]), gl: window.__gl.length, glLast: window.__gl.length ? Math.round(window.__gl[window.__gl.length - 1] - window.__c0) : null }));
  console.log('index 0 seen at', JSON.stringify(a), JSON.stringify(r));
};
