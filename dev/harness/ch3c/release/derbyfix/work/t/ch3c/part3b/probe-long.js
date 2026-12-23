// what are the long tasks when the dev entry starts the scene (as art3/stills-perf.js does)? A CPU profile of the first 3 s.
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await page.addInitScript(() => { window.__long = []; try { new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__long.push([Math.round(e.startTime), Math.round(e.duration)]); }).observe({ entryTypes: ['longtask'] }); } catch (_) {} });
  await page.goto(h.url, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__dive && window.__dive.ALL_SPECIES.every((s) => window.__dive.portraits.has(s.id)), null, { timeout: 180000, polling: 500 });
  await page.waitForTimeout(1500);
  if (process.env.PRELOAD) { await page.evaluate(async () => { const st = await import('/js/stills.js'), bb = await import('/js/blubberbay.js'); const t = performance.now(); await st.preload(bb.BLUBBER_BAY, { decode: 3 }); window.__pre = performance.now() - t; }); await page.waitForTimeout(2500); console.log('preload took', await page.evaluate(() => Math.round(window.__pre)), 'ms; long tasks in it', JSON.stringify(await page.evaluate(() => window.__long.slice(-8)))); }
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 500 }); await cdp.send('Profiler.start');
  const t0 = await page.evaluate(() => { window.__long = []; import('/js/stills.js').then((m) => m.devPlay('blubber')); return performance.now(); });
  await page.waitForFunction(() => window.__stillsPlayer && window.__stillsPlayer.index === 0, null, { timeout: 60000 });
  const t1 = await page.evaluate(() => performance.now());
  if (process.env.STATIC) await page.evaluate(async () => { const B = (await import('/js/blubberbay.js')).BLUBBER_BAY; const src = await (await fetch('/js/stills.js')).text() + await (await fetch('/js/blubberbay.js')).text(); return /backdrop-filter|filter\s*:\s*blur|<filter|feGaussianBlur/.test(src); });
  await page.waitForTimeout(3000);
  const { profile } = await cdp.send('Profiler.stop');
  const long = await page.evaluate(() => window.__long);
  console.log('panel 1 at', Math.round(t1 - t0), 'ms; long tasks (ms after the call, duration):', JSON.stringify(long.map(([s, d]) => [Math.round(s - t0), d])));
  const self = new Map(); const dt = profile.timeDeltas, byId = new Map(profile.nodes.map((n) => [n.id, n]));
  profile.samples.forEach((id, i) => { const n = byId.get(id); const k = `${n.callFrame.functionName || '(anon)'} ${n.callFrame.url.split('/').pop()}:${n.callFrame.lineNumber}`; self.set(k, (self.get(k) || 0) + (dt[i] || 0) / 1000); });
  console.log([...self].sort((a, b) => b[1] - a[1]).slice(0, 14).map(([k, v]) => `${v.toFixed(0)} ms  ${k}`).join('\n'));
};
