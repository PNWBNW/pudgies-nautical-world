// 60 fps sideways (844x390, iPhone 13 touch): rAF intervals through the whole scene, at 1x and at a 4x CPU throttle
// (a mid phone's main thread), started early (title still warming) to be adversarial; long tasks logged.
const V = require('./vlib.js');
module.exports = async (page, h) => {
  const { ok } = V;
  const THR = +(process.env.THR || 1), EARLY = !!process.env.EARLY;
  await page.setViewportSize({ width: 844, height: 390 });
  await page.addInitScript(() => { window.__long = []; try { new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__long.push([e.startTime, e.duration]); }).observe({ entryTypes: ['longtask'] }); } catch (_) {} });
  await V.seed(page, V.ch2DoneSave(), 'rime');
  const cdp = await page.context().newCDPSession(page);
  await page.goto(h.url);
  await page.waitForFunction(() => window.__dive, null, { timeout: 120000 });
  if (!EARLY) await page.waitForFunction(() => window.__dive.ALL_SPECIES.every((s) => window.__dive.portraits.has(s.id)), null, { timeout: 240000, polling: 500 }), await page.waitForTimeout(1500);
  if (THR > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: THR });
  await page.evaluate(() => { window.__t0 = performance.now(); import('/js/stills.js').then((m) => m.devPlay('blubber')); });
  await page.waitForFunction(() => window.__stillsPlayer && window.__stillsPlayer.index === 0, null, { timeout: 60000 });
  await page.evaluate(() => { const F = window.__F = { d: [], per: {}, ix: [], t1: performance.now() }; let last = performance.now(); const loop = (t) => { const d = t - last; last = t; if (!window.__stills.playing) return; F.d.push(d); const i = window.__stillsPlayer.index; (F.per[i] = F.per[i] || []).push(d); if (!F.ix.length || F.ix[F.ix.length - 1][1] !== i) F.ix.push([t, i]); requestAnimationFrame(loop); }; requestAnimationFrame(loop); });
  for (let i = 0; i < 16; i++) {
    await page.waitForFunction((i) => window.__stillsPlayer.index === i, i, { timeout: 15000 });
    await page.waitForTimeout(3200);   // watch the panel (camera, idle, words)
    await page.touchscreen.tap(422, 60);   // (top centre: over the sky, not over a title button)
    await page.waitForTimeout(300);
    if ((await page.evaluate(() => window.__stillsPlayer.index)) === i) { await page.touchscreen.tap(422, 60); await page.waitForTimeout(100); }
  }
  await page.waitForFunction(() => !window.__stills.playing, null, { timeout: 8000 });
  const R = await page.evaluate(() => ({ d: window.__F.d, per: window.__F.per, long: window.__long.filter((x) => x[0] > window.__t0).map((x) => Math.round(x[1])), longAt: window.__long.filter((x) => x[0] > window.__t0).map(([st, du]) => { let at = 'before recorder'; for (const [t, i] of window.__F.ix) if (t <= st + du) at = 'panel ' + (i + 1) + ' +' + Math.round(st - t); return [Math.round(du), at]; }) }));
  const d = R.d.slice(2), n = d.length, q = (p) => [...d].sort((a, b) => a - b)[Math.floor(p * n)];
  const fps = 1000 / (d.reduce((a, b) => a + b, 0) / n), over = d.filter((x) => x > 25).length;
  console.log(`THR ${THR} EARLY ${EARLY}: frames ${n} mean ${fps.toFixed(1)} fps p50 ${q(0.5).toFixed(1)} p95 ${q(0.95).toFixed(1)} p99 ${q(0.99).toFixed(1)} max ${Math.max(...d).toFixed(0)} >25ms ${over} (${(100 * over / n).toFixed(1)}%) long tasks ${JSON.stringify(R.long)}`);
  console.log('long tasks at', JSON.stringify(R.longAt));
  for (const [i, a] of Object.entries(R.per)) { const s = [...a].sort((x, y) => x - y); console.log(`  panel ${+i + 1} n ${a.length} p50 ${s[Math.floor(a.length / 2)].toFixed(1)} p95 ${s[Math.floor(a.length * 0.95)].toFixed(1)} max ${s[a.length - 1].toFixed(0)} >25 ${a.filter((x) => x > 25).length}`); }
  ok(fps >= 55 && q(0.5) <= 17.5, `sideways mean fps >= 55 (THR ${THR})`, fps.toFixed(1));
  ok(q(0.95) <= 20 && over / n <= 0.03, `p95 <= 20 ms, <= 3% over 25 ms (THR ${THR})`);
  const e = V.errs(h); ok(e.length === 0, 'no page/console errors', JSON.stringify(e));
  V.finish('PERF');
};
