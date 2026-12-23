// Part 1 exit: 60 fps on a phone held sideways. As the dev entry plays it (the game stands still behind it, as the real
// opening will), once the title has settled, sideways at 844 x 390, the whole scene is tapped through while a rAF loop records every
// frame's interval; long tasks are counted. Static checks: 16 panels, 2 to 4 layers each, the grant only on panel 13,
// the art under 400 KB, no SVG filter or blur anywhere (CSS or art), each layer an <img>.
const L = require('../lib.js');
module.exports = async (page, h) => {
  const { check } = L;
  const W = +(process.env.W || 844), H = +(process.env.H || 390);
  await page.setViewportSize({ width: W, height: H });
  await page.addInitScript(() => {
    window.__long = []; try { new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__long.push([Math.round(e.startTime), Math.round(e.duration)]); }).observe({ entryTypes: ['longtask'] }); } catch (_) { /* no long tasks */ }
  });
  // the title first, as a player sees it: Dive in comes once the game has settled (its portraits drawn in the idle gaps),
  // then the scene starts the way the dev entry starts it (the game standing still behind it)
  await page.goto(h.url, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__dive && window.__dive.ALL_SPECIES.every((s) => window.__dive.portraits.has(s.id)), null, { timeout: 180000, polling: 500 });
  await page.waitForTimeout(1500);
  await page.evaluate(() => { window.__long = []; import('/js/stills.js').then((m) => m.devPlay('blubber')); });
  await page.waitForFunction(() => window.__stillsPlayer && window.__stillsPlayer.index === 0, null, { timeout: 60000 });
  // static checks
  const S = await page.evaluate(async () => {
    const B = (await import('/js/blubberbay.js')).BLUBBER_BAY;
    const uniq = new Set(B.flatMap((p) => p.layers.map((l) => l.svg)));
    const svgBytes = [...uniq].reduce((a, s) => a + new TextEncoder().encode(s).length, 0);
    const urlBytes = [...uniq].reduce((a, s) => a + ('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s)).length, 0);
    const css = document.getElementById('stills-css').textContent;
    const filt = [...uniq].filter((s) => /<filter|feGaussianBlur|filter=|blur\(/i.test(s)).length;
    const src = await (await fetch('/js/stills.js')).text() + await (await fetch('/js/blubberbay.js')).text();
    return { panels: B.length, layers: B.map((p) => p.layers.filter((l) => !l.drift).length), drifts: B.map((p) => p.layers.filter((l) => l.drift).length), specks: B.map((p) => p.layers.filter((l) => l.drift).reduce((a, l) => a + l.n, 0)), grants: B.map((p, i) => (p.grant ? i : -1)).filter((i) => i >= 0), svgBytes, urlBytes,
      cssFilter: /(^|[^-])filter\s*:|blur\(|backdrop-filter/i.test(css), filt, srcFilter: /backdrop-filter|filter\s*:\s*blur|<filter|feGaussianBlur/.test(src) };
  });
  { const fs = require('fs'), d = '/home/user/ch3-build/assets/stills/blubber/'; const b = fs.readdirSync(d).reduce((a, f) => a + fs.statSync(d + f).size, 0); check(b < 1.6 * 1024 * 1024, 'painted pictures (WebP folder) under 1.6 MB', (b / 1024).toFixed(0) + ' KB in ' + fs.readdirSync(d).length + ' files'); }
  console.log('art', JSON.stringify(S));
  check(S.panels === 16, '16 panels');
  check(S.layers.every((n) => n >= 2 && n <= 4), 'every panel has 2 to 4 picture layers', JSON.stringify(S.layers));
  check(S.drifts.every((n) => n <= 1) && S.specks.every((n) => n <= 24), 'at most one drift layer (snow or dust) per panel, 24 specks at most', JSON.stringify(S.drifts) + ' ' + JSON.stringify(S.specks));
  check(S.grants.length === 1 && S.grants[0] === 12, 'only panel 13 grants');
  check(S.svgBytes < 400 * 1024, 'art under 400 KB', `${(S.svgBytes / 1024).toFixed(1)} KB of SVG (${(S.urlBytes / 1024).toFixed(1)} KB as data: URLs)`);
  check(!S.cssFilter && S.filt === 0 && !S.srcFilter, 'no filter or blur in the CSS or the art');
  // the frames
  await page.evaluate(() => {
    const F = window.__F = { d: [], per: {}, run: true, ix: [] }; let last = performance.now();
    F.t0 = performance.now(); const loop = (t) => { const d = t - last; last = t; if (F.run) { F.d.push(d); const i = window.__stillsPlayer.index; if (!F.ix.length || F.ix[F.ix.length - 1][1] !== i) F.ix.push([t, i]); (F.per[i] = F.per[i] || []).push(d); requestAnimationFrame(loop); } };
    requestAnimationFrame(loop);
  });
  const imgs = [];
  for (let i = 0; i < 16; i++) {
    await page.waitForFunction((i) => window.__stillsPlayer.index === i, i, { timeout: 10000 });
    imgs.push(await page.evaluate(() => { const p = document.querySelector('#stills .st-panel:last-child'); return { layers: [...p.querySelectorAll('.st-par')].filter((e) => !e.querySelector('.st-drift')).length, drift: p.querySelectorAll('.st-par .st-drift').length, imgs: p.querySelectorAll('.st-par > .st-fx > img').length }; }));
    await page.waitForFunction(() => document.querySelector('#stills .st-hint').style.opacity !== '0', null, { timeout: 9000 }).catch(() => {});
    await page.waitForTimeout(1500);
    await page.touchscreen.tap(W / 2, H / 2);
    await page.waitForTimeout(40);
  }
  await page.waitForFunction(() => !window.__stills.playing, null, { timeout: 5000 });
  const R = await page.evaluate(() => { window.__F.run = false; return { ix: window.__F.ix, t0: window.__F.t0, d: window.__F.d, per: window.__F.per, long: window.__long, log: window.__stills }; });
  check(imgs.every((x) => x.drift <= 1 && x.layers === x.imgs && x.layers >= 2 && x.layers <= 4), 'each picture layer is one <img> in the DOM, 2 to 4 per panel (drift layers hold only specks, one at most)', JSON.stringify(imgs.map((x) => x.imgs)));
  const q = (a, p) => { const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(p * s.length))]; };
  const d = R.d.slice(2), n = d.length, dropped = d.filter((x) => x > 25).length;
  const fps = 1000 / (d.reduce((a, b) => a + b, 0) / n);
  console.log(`frames ${n}  mean fps ${fps.toFixed(1)}  p50 ${q(d, 0.5).toFixed(1)} ms  p95 ${q(d, 0.95).toFixed(1)} ms  p99 ${q(d, 0.99).toFixed(1)} ms  max ${Math.max(...d).toFixed(1)} ms  >25 ms: ${dropped} (${(100 * dropped / n).toFixed(1)}%)  long tasks during the play ${R.long.filter((x) => x[0] > R.t0).length} ${JSON.stringify(R.long.filter((x) => x[0] > R.t0).map((x) => x[1]))} (before it, the title's own: ${R.long.filter((x) => x[0] <= R.t0).length})`);
  for (const [st, du] of R.long.filter((x) => x[0] > R.t0)) { let at = null; for (const [t, i] of R.ix) if (t <= st + du) at = [i, Math.round(st - t)]; console.log(`  long task ${du} ms: panel ${at ? at[0] + 1 : '?'}, ${at ? at[1] : '?'} ms after it began`); }
  for (const [i, a] of Object.entries(R.per)) if (+i >= 0) console.log(`  panel ${+i + 1}`.padEnd(11), `p50 ${q(a, 0.5).toFixed(1)}  p95 ${q(a, 0.95).toFixed(1)}  max ${Math.max(...a).toFixed(1)}  >25: ${a.filter((x) => x > 25).length}/${a.length}`);
  check(fps >= 55 && q(d, 0.5) <= 17.5, '60 fps sideways: mean fps >= 55, p50 <= 17.5 ms', `mean ${fps.toFixed(1)}, p50 ${q(d, 0.5).toFixed(1)}`);
  check(q(d, 0.95) <= 20 && dropped / n <= 0.03, 'p95 <= 20 ms, at most 3% of frames over 25 ms', `p95 ${q(d, 0.95).toFixed(1)}, ${(100 * dropped / n).toFixed(1)}%`);
  check(R.log.grants.length === 1 && R.log.done === 1, 'grant once, done once', JSON.stringify(R.log));
  const errs = L.errors(h); check(errs.length === 0, 'page errors: 0', errs.slice(0, 3).join(' | '));
  L.done('STILLS-PERF');
};
