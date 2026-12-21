// verify1: no WebGL draws while the stills cutscene plays; no long task > 100 ms in panel 1; preload while the title idles.
const L = require('../lib.js');
const init = () => {
  window.__gl = []; window.__long = []; window.__ctx = 0; window.__marks = {};
  const names = ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced', 'drawRangeElements', 'multiDrawArrays', 'multiDrawElements', 'clear', 'clearBufferfv', 'clearBufferiv', 'clearBufferuiv', 'clearBufferfi', 'blitFramebuffer', 'readPixels', 'compileShader', 'linkProgram', 'texImage2D', 'texSubImage2D', 'getProgramParameter'];
  for (const C of [window.WebGL2RenderingContext, window.WebGLRenderingContext]) {
    if (!C) continue;
    for (const k of names) { const f = C.prototype[k]; if (!f) continue; C.prototype[k] = function (...a) { window.__gl.push([performance.now(), k]); return f.apply(this, a); }; }
  }
  const gc = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...a) { if (/webgl/.test(t)) window.__ctx++; return gc.call(this, t, ...a); };
  try { new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__long.push([e.startTime, e.duration]); }).observe({ entryTypes: ['longtask'] }); } catch (_) {}
  // mark: when the mode becomes 'cutscene', when panel 1 is showing, when panel 1 ends
  const poll = () => { const d = window.__dive; if (d && d.G) { const m = window.__marks, s = d.stills && d.stills(); if (!m.cut && d.G.mode === 'cutscene') m.cut = performance.now(); if (m.cut && !m.p1 && s && s.playing && s.index === 0) m.p1 = performance.now(); if (m.p1 && !m.p2 && s && s.index > 0) m.p2 = performance.now(); if (m.cut && !m.end && d.G.mode !== 'cutscene') m.end = performance.now(); } requestAnimationFrame(poll); };
  requestAnimationFrame(poll);
  document.addEventListener('click', (e) => { if (e.target && e.target.id === 'start') { window.__marks = { tap: performance.now() }; } }, true);
};
const DRAW = /^(draw|multiDraw|clear|blit|readPixels)/;
module.exports = async (page, h) => {
  const { check } = L;
  await page.addInitScript(init);
  const mobile = process.argv.includes('--mobile');
  if (mobile) await page.setViewportSize({ width: 844, height: 390 });
  const tapEl = async (sel) => { const b = await page.locator(sel).boundingBox(); const x = b.x + b.width / 2, y = b.y + b.height / 2; return mobile ? page.touchscreen.tap(x, y) : page.mouse.click(x, y); };
  if (process.env.THROTTLE) { const c = await page.context().newCDPSession(page); await c.send('Emulation.setCPUThrottlingRate', { rate: +process.env.THROTTLE }); console.log('CPU throttled x' + process.env.THROTTLE); }
  const fresh = L.ch2Done();
  const runs = (process.env.WAITS || '0,2700,7000').split(',').map(Number);
  let reduced = false;
  for (const wait of runs.concat(['reduced'])) {
    if (wait === 'reduced') { reduced = true; await page.emulateMedia({ reducedMotion: 'reduce' }); }
    const w = reduced ? 4000 : wait, tag = reduced ? 'reduced motion, 4000 ms' : `${wait} ms`;
    await L.seed(page, h, fresh, 'waterville'); await page.goto(h.url); await L.ready(page);
    await page.waitForTimeout(w);
    const pre = await page.evaluate(() => ({ pics: performance.getEntriesByType('resource').filter((e) => /assets\/stills\/blubber\//.test(e.name)).length, draws: window.__gl.length, mode: window.__dive.G.mode }));
    await tapEl('#start');
    await page.waitForFunction(() => window.__marks.p1, null, { timeout: 60000 });
    await page.waitForTimeout(3300);   // panel 1 untouched
    const r = await page.evaluate((DRAWSRC) => {
      const DRAW = new RegExp(DRAWSRC), m = window.__marks, now = performance.now();
      const d = window.__gl.filter(([t]) => t >= m.cut);
      const p1end = m.p2 || now;
      return { marks: { tapToCut: Math.round(m.cut - m.tap), cutToP1: Math.round(m.p1 - m.cut), p1len: Math.round(p1end - m.p1) }, idx: window.__dive.stills().index, mode: window.__dive.G.mode,
        draws15: d.filter(([t, k]) => t < m.cut + 1500 && DRAW.test(k)).length, drawsP1: d.filter(([t, k]) => DRAW.test(k)).length, otherGL: d.filter(([t, k]) => !DRAW.test(k)).length, kinds: [...new Set(d.map((x) => x[1]))],
        longFromTap: window.__long.filter(([s, du]) => s + du >= m.tap).map(([s, du]) => [Math.round(s - m.tap), Math.round(du)]),
        longAll: window.__long.length, longP1: window.__long.filter(([s, du]) => s + du > m.p1 && s < p1end).map(([s, du]) => [Math.round(s - m.p1), Math.round(du)]) };
    }, DRAW.source);
    console.log(`tap at ${tag} (before: ${JSON.stringify(pre)}):`, JSON.stringify(r));
    check(`[${tag}] the cutscene is up`, r.mode === 'cutscene');
    check(`[${tag}] zero WebGL draws in the first 1.5 s of the cutscene`, r.draws15 === 0, `${r.draws15}`);
    check(`[${tag}] zero WebGL draws (and no shader/texture work) through panel 1`, r.drawsP1 === 0 && r.otherGL === 0, `${r.drawsP1} draws, ${r.otherGL} other: ${r.kinds}`);
    check(`[${tag}] no long task over 100 ms in panel 1`, r.longP1.every(([, d]) => d <= 100), JSON.stringify(r.longP1));
    check(`[${tag}] no long task over 100 ms from the tap on either`, r.longFromTap.every(([, d]) => d <= 100), JSON.stringify(r.longFromTap));
    if (w >= 7000) check(`[${tag}] every picture already fetched before the tap`, pre.pics >= 41, String(pre.pics));
    if (wait === 2700 && !reduced) await page.screenshot({ path: `${__dirname}/shots/cut-panel1${mobile ? '-m' : ''}.png` });
    // rotate / resize in the middle of the cutscene: still nothing draws
    if (wait === 7000 && !reduced && !mobile) {   // (--mobile: the cutscene is fullscreen, the harness can't resize)
      const n0 = await page.evaluate(() => window.__gl.length);
      await page.setViewportSize(mobile ? { width: 667, height: 375 } : { width: 1000, height: 600 }); await page.waitForTimeout(700);
      await page.setViewportSize(mobile ? { width: 844, height: 390 } : { width: 1280, height: 720 }); await page.waitForTimeout(500);
      const kinds = await page.evaluate((n0) => [...new Set(window.__gl.slice(n0).map((x) => x[1]))], n0);
      check(`[${tag}] a resize during the cutscene draws nothing`, kinds.filter((k) => DRAW.test(k)).length === 0, kinds.join(','));
    }
    // through the whole cutscene
    await L.tapTo(page, Infinity);
    await page.waitForFunction(() => window.__dive.G.mode === 'play', null, { timeout: 30000 });
    const whole = await page.evaluate((DRAWSRC) => { const DRAW = new RegExp(DRAWSRC), m = window.__marks; const d = window.__gl.filter(([t, k]) => t >= m.cut && t < m.end - 5); return { draws: d.filter((x) => DRAW.test(x[1])).length, other: d.filter((x) => !DRAW.test(x[1])).length, len: Math.round(m.end - m.cut), long: window.__long.filter(([s]) => s >= m.p1 && s < m.end - 50).map(([s, du]) => [Math.round(s - m.p1), Math.round(du)]).filter((x) => x[1] > 100) }; }, DRAW.source);
    console.log(`  whole cutscene (${tag}):`, JSON.stringify(whole));
    check(`[${tag}] zero WebGL draws through the whole cutscene (${whole.len} ms, tapped along)`, whole.draws === 0, JSON.stringify(whole));
    await page.waitForTimeout(1200);
    const after = await page.evaluate(() => { const m = window.__marks; const s = JSON.parse(localStorage.getItem('deep-breath-v1')); return { n: window.__gl.filter(([t, k]) => t > m.end && /^draw/.test(k)).length, seen: s.ch3 && s.ch3.seenOpening, traded: s.ch3 && s.ch3.traded, relics: s.relics, mode: window.__dive.G.mode, hat: window.__dive.penguin.hat.visible }; });
    check(`[${tag}] afterwards the dive draws, the opening is saved seen, the trade made`, after.n > 0 && after.seen && after.traded && after.relics.hat && after.relics.saddle && after.relics.bridle && after.mode === 'play', JSON.stringify(after));
    if (wait === 7000 && !reduced) await page.screenshot({ path: `${__dirname}/shots/cut-after${mobile ? '-m' : ''}.png` });
  }
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  // seen already: Waterville title fetches nothing of the opening; nor the reef or the Rime
  for (const [map, save] of [['waterville', L.ch2Done({ ch3: { step: 'arrive', seenOpening: true, traded: true }, relics: { ...L.RELICS2, hat: true, saddle: true, bridle: true } })], ['reef', L.ch2Done()], ['rime', L.ch2Done()], ['reef', null]]) {
    await L.seed(page, h, save, map); await page.goto(h.url); await L.ready(page); await page.waitForTimeout(4200);
    const res = await page.evaluate(() => performance.getEntriesByType('resource').map((e) => e.name).filter((n) => /stills|blubber|chapter3|ch3state|waterville|satchel/.test(n)).map((n) => n.split('/').pop()));
    const bad = res.filter((n) => /stills|blubber/.test(n) || (map !== 'waterville' && /chapter3|ch3state/.test(n)));
    check(`${map} title (${save ? 'ch2 done' : 'new player'}${map === 'waterville' ? ', opening seen' : ''}) fetches nothing of the opening`, bad.length === 0, res.join(','));
  }
  // the dev entry by its URL
  await L.seed(page, h, null, 'reef'); await page.goto(h.url + '?stills=blubber');
  await page.waitForFunction(() => window.__stillsPlayer && window.__stillsPlayer.index === 0, null, { timeout: 60000 });
  const t1 = await page.evaluate(() => performance.now()); await page.waitForTimeout(3300);
  const dv = await page.evaluate(([t1, DRAWSRC]) => { const DRAW = new RegExp(DRAWSRC); return { draws: window.__gl.filter(([t, k]) => t >= t1 && DRAW.test(k)).length, d15: window.__gl.filter(([t, k]) => t >= t1 && t < t1 + 1500 && DRAW.test(k)).length, long: window.__long.filter(([s, d]) => s + d > t1).map(([s, d]) => [Math.round(s - t1), Math.round(d)]) }; }, [t1, DRAW.source]);
  console.log('dev entry ?stills=blubber:', JSON.stringify(dv));
  check('dev entry (?stills=blubber): zero WebGL draws from panel 1 on', dv.draws === 0, JSON.stringify(dv));
  check('dev entry: no long task over 100 ms once panel 1 shows', dv.long.every(([, d]) => d <= 100), JSON.stringify(dv.long));
  await page.evaluate(() => window.__stillsPlayer.destroy()); await page.waitForTimeout(2500);
  const back = await page.evaluate(([DRAWSRC]) => { const n = performance.now(); return window.__gl.filter(([t, k]) => t > n - 1500).length; }, [DRAW.source]);
  check('dev entry closed: the title draws again (the warm-up was held, not dropped)', back > 0, String(back));
  L.summary(h);
};
