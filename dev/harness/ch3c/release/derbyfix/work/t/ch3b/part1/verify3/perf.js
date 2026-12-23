// verify3/perf.js --mobile: rAF frame times across the whole scene, sideways, motion on, real touch taps (incl. wipes).
const L = require('./lib.js');
const W = 844, H = 390;
module.exports = async (page, h) => {
  await page.setViewportSize({ width: W, height: H });
  await L.seed(page, L.CH2_DONE, 'rime');
  await page.goto(h.url);
  await page.waitForFunction(() => window.__dive, null, { timeout: 60000 });
  await page.waitForTimeout(6000);   // let the title settle (warm.js etc.)
  await page.evaluate(() => {
    const r = window.__pf = { fr: [], lt: [], on: false };
    try { new PerformanceObserver((l) => { for (const e of l.getEntries()) if (r.on) r.lt.push([Math.round(e.duration), window.__stillsPlayer && window.__stillsPlayer.index, Math.round(e.startTime - (r.t0||0))]); }).observe({ type: 'longtask' }); } catch (_) {}
    let last = 0; const f = (t) => { if (r.on && last && t - last > 25) (r.big = r.big || []).push([Math.round(t - last), window.__stillsPlayer && window.__stillsPlayer.index]); if (r.on && last) r.fr.push(t - last); last = t; requestAnimationFrame(f); }; requestAnimationFrame(f);
  });
  // start through the dev entry's module (same as ?stills=blubber) without reloading
  await page.evaluate(() => import('/js/stills.js').then((m) => { m.devPlay('blubber'); }));
  await page.waitForFunction(() => window.__stillsPlayer && window.__stillsPlayer.index === 0, null, { timeout: 30000 });
  await page.waitForTimeout(1200);
  await page.evaluate(() => { window.__pf.on = true; window.__pf.t0 = performance.now(); });
  for (let i = 0; i < 16; i++) {
    await page.waitForFunction((i) => window.__stillsPlayer.index === i, i, { timeout: 10000 }).catch(() => {});
    await page.waitForTimeout(3000);
    await L.tapAt(page, W * 0.5, H * 0.5); await page.waitForTimeout(400);
    const idx = await page.evaluate(() => window.__stillsPlayer.index);
    if (idx === i) { await L.tapAt(page, W * 0.5, H * 0.5); }
  }
  await page.waitForTimeout(500);
  const r = await page.evaluate(() => { window.__pf.on = false; return window.__pf; });
  const fr = r.fr.slice().sort((a, b) => a - b), n = fr.length, tot = r.fr.reduce((a, b) => a + b, 0);
  const p = (q) => fr[Math.min(n - 1, Math.floor(q * n))].toFixed(1);
  const over = r.fr.filter((x) => x > 25).length;
  const fps = (n / tot) * 1000;
  console.log(`frames ${n} mean fps ${fps.toFixed(1)} p50 ${p(0.5)} p95 ${p(0.95)} p99 ${p(0.99)} max ${fr[n - 1].toFixed(0)} >25ms ${over} (${(100 * over / n).toFixed(2)}%) longtasks ${JSON.stringify(r.lt)}\nbig frames ${JSON.stringify(r.big)}`);
  L.check(fps >= 57, 'mean fps >= 57 (headless software compositing)', fps.toFixed(1));
  L.check(over / n < 0.02, '< 2% frames over 25 ms', `${over}/${n}`);
  const errs = L.errors(h); L.check(errs.length === 0, 'no console/page errors', JSON.stringify(errs.slice(0, 4)));
  L.done('verify3/perf');
};
