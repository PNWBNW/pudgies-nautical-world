// Exit (4): while the opening's stills play, nothing draws with WebGL (the first 1.5 s and on), and panel 1 has no long
// task over 100 ms. Both ways in: the real first Dive in on Waterville (tapped early, while the title is still warming
// shaders and portraits, and tapped late), and the dev entry (?stills). WAIT=ms before the tap (default: 1200 and 9000).
const L = require('/tmp/claude-0/s/926375762468/scratchpad/ch3c/release/prep/tests/part3b/lib.js');
const init = () => {
  window.__gl = []; window.__long = [];
  for (const C of [window.WebGL2RenderingContext, window.WebGLRenderingContext]) {
    if (!C) continue;
    for (const k of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced', 'drawRangeElements', 'clear']) {
      const f = C.prototype[k]; if (!f) continue;
      C.prototype[k] = function (...a) { window.__gl.push(performance.now()); return f.apply(this, a); };
    }
  }
  try { new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__long.push([e.startTime, e.duration]); }).observe({ entryTypes: ['longtask'] }); } catch (_) { /* none */ }
};
module.exports = async (page, h) => {
  const { check } = L;
  await page.addInitScript(init);
  const mobile = process.argv.includes('--mobile');
  if (mobile) await page.setViewportSize({ width: 844, height: 390 });
  const fresh = L.ch2Done();
  const waits = process.env.WAIT ? [+process.env.WAIT] : [1200, 9000];
  for (const wait of waits) {
    await L.goto(page, h, fresh, 'waterville');   // (goto waits 300 ms after the game is up)
    await page.waitForTimeout(wait);
    const before = await page.evaluate(() => window.__gl.length);
    const pre = await page.evaluate(() => ({ pics: performance.getEntriesByType('resource').filter((e) => /assets\/stills\/blubber\/.*\.webp/.test(e.name)).length, css: !!document.getElementById('stills-css') }));
    if (wait >= 5000) check(`title idle ${wait} ms: all the opening's pictures are fetched and the player's style sheet is in, before the tap`, pre.pics >= 41 && pre.css, JSON.stringify(pre));
    await page.evaluate(() => { window.__gl = []; window.__long = []; window.__t0 = performance.now(); document.getElementById('start').click(); });
    await page.waitForFunction(() => { const s = window.__dive.stills(); return s && s.playing && s.index === 0; }, null, { timeout: 60000 });
    const tShow = await page.evaluate(() => performance.now());
    await page.waitForTimeout(3200);   // panel 1, untouched
    const r = await page.evaluate((tShow) => {
      const t0 = window.__t0;
      return { mode: window.__dive.G.mode, idx: window.__dive.stills().index, draws15: window.__gl.filter((t) => t >= t0 && t < t0 + 1500).length, drawsAll: window.__gl.length,
        long: window.__long.filter(([s]) => s >= t0).map(([s, d]) => [Math.round(s - t0), Math.round(d)]), open: Math.round(tShow - t0) };
    }, tShow);
    console.log(`real, tapped ${wait} ms in (title drew ${before} times before):`, JSON.stringify(r));
    check(`real Dive in after ${wait} ms: the cutscene is up, still on panel 1`, r.mode === 'cutscene' && r.idx === 0);
    check(`real Dive in after ${wait} ms: zero WebGL draws in the first 1.5 s`, r.draws15 === 0, String(r.draws15));
    check(`real Dive in after ${wait} ms: zero WebGL draws all through panel 1 (3.2 s)`, r.drawsAll === 0, String(r.drawsAll));
    check(`real Dive in after ${wait} ms: no long task over 100 ms in panel 1`, r.long.every(([, d]) => d <= 100), JSON.stringify(r.long));
    check(`real Dive in after ${wait} ms: panel 1 is showing within 600 ms of the tap`, r.open <= 600, r.open + ' ms');
    if (wait === waits[0] && !mobile) await page.screenshot({ path: __dirname + '/shots/cutscene-panel1.png' });
    // tap through to the end: the game draws again and the dive starts
    await L.tapTo(page, Infinity);
    await page.waitForFunction(() => window.__dive.G.mode === 'play', null, { timeout: 20000 });
    await page.waitForTimeout(600);
    const after = await page.evaluate(() => ({ n: window.__gl.length, progs: window.__dive.renderer.info.programs.length, seen: JSON.parse(localStorage.getItem('deep-breath-v1')).ch3.seenOpening }));
    check(`after the cutscene (${wait} ms): the dive draws again, opening saved as seen`, after.n > 0 && after.seen === true, JSON.stringify(after));
  }
  // the dev entry, early (the title still warming)
  for (const wait of [1200]) {
    await L.goto(page, h, null, 'reef');
    await page.waitForTimeout(wait);
    if (wait === 1200) {   // the reef title never fetches the opening (nor does Waterville once it has been seen)
      await page.waitForTimeout(3500);
      const n = await page.evaluate(() => performance.getEntriesByType('resource').filter((e) => /stills|blubber/.test(e.name)).length);
      check('the reef title fetches nothing of the opening', n === 0, String(n));
    }
    await page.evaluate(() => { window.__gl = []; window.__long = []; window.__t0 = performance.now(); (async () => { const m = await import('/js/stills.js'), panels = await (await import('/js/blubberbay.js')).BLUBBER_BAY; await m.preload(panels, { decode: 3 }).catch(() => {}); const G = window.__dive.G, log = window.__stills = { grants: [], done: 0, playing: true }; G.journal = true; const s = window.__stillsPlayer = m.createStills(); await s.play(panels, { skippable: false, onGrant: (i) => log.grants.push(i), onDone: () => { log.done++; } }); log.playing = false; G.journal = false; G.redraw = true; })(); });
    await page.waitForFunction(() => window.__stillsPlayer && window.__stillsPlayer.index === 0, null, { timeout: 60000 });
    const tShow = await page.evaluate(() => performance.now());
    await page.waitForTimeout(3200);
    const r = await page.evaluate((tShow) => { const t0 = tShow; return { draws15: window.__gl.filter((t) => t >= t0 && t < t0 + 1500).length, drawsAll: window.__gl.filter((t) => t >= t0).length, long: window.__long.filter(([s]) => s >= t0).map(([s, d]) => [Math.round(s - t0), Math.round(d)]) }; }, tShow);
    console.log(`dev entry, ${wait} ms in:`, JSON.stringify(r));
    check(`dev entry after ${wait} ms: zero WebGL draws from panel 1 on (1.5 s, and 3.2 s)`, r.draws15 === 0 && r.drawsAll === 0, `${r.draws15} / ${r.drawsAll}`);
    check(`dev entry after ${wait} ms: no long task over 100 ms once panel 1 shows`, r.long.every(([, d]) => d <= 100), JSON.stringify(r.long));
    // back on the title afterwards the warm-up carries on (it was held, not dropped)
    await page.evaluate(() => window.__stillsPlayer.destroy());
    await page.waitForTimeout(1500);
    const back = await page.evaluate(() => ({ j: window.__dive.G.journal, mode: window.__dive.G.mode }));
    check('dev entry closed: the title is back', back.mode === 'title' && !back.j, JSON.stringify(back));
  }
  L.summary(h);
};
