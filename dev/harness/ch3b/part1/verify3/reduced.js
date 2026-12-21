// verify3/reduced.js --mobile: prefers-reduced-motion -> fades only, nothing loops, no camera moves; grant + done once.
const L = require('./lib.js');
const W = 844, H = 390;
module.exports = async (page, h) => {
  await L.instrument(page);
  await page.setViewportSize({ width: W, height: H });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await L.seed(page, L.CH2_DONE, 'rime');
  const before = await L.storage(page);
  await page.goto(h.url + '?stills=blubber');
  await page.waitForFunction(() => window.__stillsPlayer && window.__stillsPlayer.index === 0, null, { timeout: 60000 });
  const bad = [], loops = [], moved = [];
  const sample = () => page.evaluate(() => {
    const box = document.getElementById('stills'); if (!box) return null;
    const out = { props: [], inf: 0, n: 0 };
    for (const a of box.getAnimations({ subtree: true })) {
      if (a.playState === 'finished') continue;
      out.n++;
      const t = a.effect.getTiming(); if (t.iterations === Infinity) out.inf++;
      for (const k of a.effect.getKeyframes()) for (const p of Object.keys(k)) if (!['offset', 'easing', 'composite', 'computedOffset'].includes(p)) out.props.push(p + (p === 'transform' ? ':' + k[p] : ''));
    }
    // also any CSS animations/transitions besides
    const cam = box.querySelector('.st-panel:last-child .st-cam');
    out.cam = cam ? getComputedStyle(cam).transform : null;
    return out;
  });
  for (let i = 0; i < 16; i++) {
    await page.waitForFunction((i) => window.__stillsPlayer.index === i, i, { timeout: 10000 });
    const a = await sample(); await page.waitForTimeout(700); const b = await sample(); await page.waitForTimeout(1200); const c = await sample();
    for (const x of [a, b, c]) { if (!x) continue; const np = x.props.filter((p) => p !== 'opacity'); if (np.length) bad.push(`p${i + 1}:${[...new Set(np)].join('|')}`); if (x.inf) loops.push(`p${i + 1}:${x.inf}`); }
    if (a && c && a.cam !== c.cam) moved.push(`p${i + 1}`);
    if ([3, 6, 12].includes(i)) await page.screenshot({ path: `${__dirname}/shots/calm-p${String(i + 1).padStart(2, '0')}.png` });
    await page.evaluate(() => window.__stillsPlayer.tap()); await page.waitForTimeout(300);
    await page.evaluate(() => window.__stillsPlayer.tap()); await page.waitForTimeout(200);
  }
  await page.waitForTimeout(800);
  L.check(bad.length === 0, 'reduced motion: only opacity animates', bad.slice(0, 8).join(' '));
  L.check(loops.length === 0, 'reduced motion: no infinite loops', loops.join(' '));
  L.check(moved.length === 0, 'reduced motion: camera still', moved.join(' '));
  const g = await page.evaluate(() => window.__stills);
  L.check(g.done === 1 && JSON.stringify(g.grants) === '[12]', 'reduced motion: grant once at 13, done once', JSON.stringify(g));
  const after = await L.storage(page); L.check(after === before, 'reduced: storage unchanged');
  const errs = L.errors(h); L.check(errs.length === 0, 'no console/page errors', JSON.stringify(errs.slice(0, 4)));
  L.done('verify3/reduced');
};
