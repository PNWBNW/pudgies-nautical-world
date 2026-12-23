// verify2: no WebGL work while the opening plays; no long task in panel 1. Real tap on Dive in at awkward moments.
const L = require('../lib.js');
const path = require('path');
let pass = 0, fail = 0;
const ck = (n, ok, info = '') => { console.log((ok ? 'PASS ' : 'FAIL ') + n + (info ? '  ' + info : '')); ok ? pass++ : fail++; return ok; };
const init = () => {
  window.__gl = []; window.__long = [];
  const NAMES = ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced', 'drawRangeElements', 'clear', 'multiDrawArrays', 'multiDrawElements', 'compileShader', 'linkProgram', 'readPixels', 'blitFramebuffer', 'texImage2D', 'texSubImage2D'];
  for (const C of [window.WebGL2RenderingContext, window.WebGLRenderingContext]) {
    if (!C) continue;
    for (const k of NAMES) { const f = C.prototype[k]; if (!f) continue; C.prototype[k] = function (...a) { window.__gl.push([performance.now(), k]); return f.apply(this, a); }; }
  }
  try { new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__long.push([e.startTime, e.duration]); }).observe({ entryTypes: ['longtask'] }); } catch (_) {}
};
module.exports = async (page, h) => {
  const mobile = process.argv.includes('--mobile');
  await page.addInitScript(init);
  if (mobile) await page.setViewportSize({ width: 844, height: 390 });
  const tap = async (x, y) => mobile ? page.touchscreen.tap(x, y) : page.mouse.click(x, y);
  const cases = [['old ch2 save, tap at once', L.ch2Done(), 0], ['old ch2 save, tap 2.7 s in (preload just begun)', L.ch2Done(), 2400], ['old ch2 save, tap 8 s in', L.ch2Done(), 7700],
    ['after Replay three (hat held, Skip offered), tap 1 s in', L.ch2Done({ relics: { ...L.RELICS2, hat: true, saddle: true, bridle: true }, look: { hat: true }, completed: { ch1: true, ch2: true, ch3: true } }), 700]];
  for (const [name, save, wait] of cases) {
    await L.goto(page, h, save, 'waterville');
    await page.waitForTimeout(wait);
    const sr = await page.evaluate(() => { const r = document.getElementById('start').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
    await page.evaluate(() => { window.__gl = []; window.__long = []; window.__tPre = performance.now(); window.__t0 = 0; document.addEventListener('click', (e) => { if (!window.__t0 && e.target.closest('#start')) window.__t0 = performance.now(); }, { capture: true, once: false }); });
    await tap(sr[0], sr[1]);
    await page.waitForFunction(() => { const s = window.__dive.stills(); return window.__dive.G.mode === 'cutscene' && s && s.playing && s.index === 0; }, null, { timeout: 60000 });
    const tShow = await page.evaluate(() => performance.now());
    await page.waitForTimeout(3000);
    const r1 = await page.evaluate((tShow) => { const t0 = window.__t0; const g = window.__gl.filter(([t]) => t >= t0);
      return { tapLag: Math.round(t0 - window.__tPre), open: Math.round(tShow - t0), idx: window.__dive.stills().index, mode: window.__dive.G.mode, gl15: g.filter(([t]) => t < t0 + 1500).length, glAll: g.length, kinds: [...new Set(g.map((x) => x[1]))],
        longTap: window.__long.filter(([s, d]) => s + d >= t0).map(([s, d]) => [Math.round(s - t0), Math.round(d)]), longP1: window.__long.filter(([s, d]) => s + d >= tShow).map(([s, d]) => [Math.round(s - tShow), Math.round(d)]) }; }, tShow);
    console.log(name, JSON.stringify(r1));
    ck(`${name}: cutscene up on panel 1`, r1.mode === 'cutscene' && r1.idx === 0);
    ck(`${name}: zero WebGL calls (draw/clear/compile/upload) in the first 1.5 s`, r1.gl15 === 0, `${r1.gl15} ${r1.kinds}`);
    ck(`${name}: zero WebGL calls through 3 s of panel 1`, r1.glAll === 0, `${r1.glAll} ${r1.kinds}`);
    ck(`${name}: no long task over 100 ms from the tap through panel 1`, r1.longTap.every(([, d]) => d <= 100), JSON.stringify(r1.longTap));
    ck(`${name}: no long task over 100 ms while panel 1 shows`, r1.longP1.every(([, d]) => d <= 100), JSON.stringify(r1.longP1));
    ck(`${name}: panel 1 within 1 s of the tap`, r1.open <= 1000, r1.open + ' ms');
    if (wait === 0) await page.screenshot({ path: path.join(__dirname, 'shots', `cut-panel1${mobile ? '-m' : ''}.png`) });
    // a few panels on: still nothing drawn
    await L.tapTo(page, 4); await page.waitForTimeout(1500);
    const r2 = await page.evaluate(() => ({ n: window.__gl.filter(([t]) => t >= window.__t0).length, idx: window.__dive.stills().index, long: window.__long.filter(([s]) => s >= window.__t0).map(([s, d]) => Math.round(d)).filter((d) => d > 100) }));
    ck(`${name}: by panel ${r2.idx + 1} still zero WebGL calls`, r2.n === 0 && r2.idx >= 4, JSON.stringify(r2));
    if (wait === 0) { console.log('  long tasks > 100ms through panel 5:', JSON.stringify(r2.long)); await page.screenshot({ path: path.join(__dirname, 'shots', `cut-panel5${mobile ? '-m' : ''}.png`) }); }
    if (name.startsWith('after Replay')) {
      const skip = await page.evaluate(() => { const b = [...document.querySelectorAll('#stills button')].find((x) => /skip/i.test(x.textContent || x.getAttribute('aria-label') || '')); if (!b) return null; const r = b.getBoundingClientRect(); return { w: r.width, h: r.height, vis: getComputedStyle(b).display !== 'none' && !b.hidden }; });
      ck(`${name}: Skip is offered`, !!skip && skip.vis && skip.w > 0, JSON.stringify(skip));
    }
    await L.tapTo(page, Infinity);
    await page.waitForFunction(() => window.__dive.G.mode === 'play', null, { timeout: 30000 });
    await page.waitForTimeout(800);
    const a = await page.evaluate(() => ({ draws: window.__gl.filter(([t, k]) => /^draw/.test(k)).length, sv: JSON.parse(localStorage.getItem('deep-breath-v1')), hat: window.__dive.penguin.hat.visible, y: window.__dive.P.pos.y }));
    ck(`${name}: afterwards the dive draws, opening seen, trade made, hat on`, a.draws > 0 && a.sv.ch3.seenOpening === true && a.sv.ch3.traded === true && a.sv.relics.hat && a.sv.relics.saddle && a.sv.relics.bridle && a.hat, JSON.stringify({ d: a.draws, ch3: a.sv.ch3, relics: a.sv.relics }));
    ck(`${name}: ch2 and earlier keys untouched`, JSON.stringify(a.sv.ch2) === JSON.stringify(save.ch2) && JSON.stringify(a.sv.story) === JSON.stringify(save.story) && JSON.stringify(a.sv.completed) === JSON.stringify(save.completed));
  }
  // the title's warm-up was held, not dropped: play the dev entry over the reef title, close it, programs go on being drawn
  await L.goto(page, h, null, 'reef'); await page.waitForTimeout(4000);
  const res = await page.evaluate(() => performance.getEntriesByType('resource').filter((e) => /stills|blubber/.test(e.name)).length);
  ck('reef title fetched nothing of the opening', res === 0, String(res));
  await L.goto(page, h, L.ch2Done(), 'rime'); await page.waitForTimeout(4000);
  const res2 = await page.evaluate(() => performance.getEntriesByType('resource').filter((e) => /stills|blubber|chapter3|waterville|ch3state/.test(e.name)).map((e) => e.name.split('/').pop()));
  ck('Rime title fetched nothing of the opening', res2.filter((n) => /stills|blubber/.test(n)).length === 0, res2.join(','));
  // Waterville with the opening already seen: no preload
  await L.goto(page, h, L.ch2Done({ ch3: { step: 'arrive', seenOpening: true, traded: true }, relics: { ...L.RELICS2, hat: true, saddle: true, bridle: true } }), 'waterville'); await page.waitForTimeout(4500);
  const res3 = await page.evaluate(() => performance.getEntriesByType('resource').filter((e) => /assets\/stills/.test(e.name)).length);
  ck('Waterville, opening seen: no pictures fetched at the title', res3 === 0, String(res3));
  const e = L.errors(h); ck('no page/console errors', e.length === 0, e.slice(0, 3).join(' | '));
  console.log(`RESULT ${fail ? 'FAIL' : 'PASS'} (${pass} passed, ${fail} failed)`); if (fail) process.exitCode = 1;
};
