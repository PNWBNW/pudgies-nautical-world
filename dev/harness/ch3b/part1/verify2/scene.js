// verify2: independent full play-through on a sideways phone. Checks the doc's shot list (words verbatim), layers,
// parallax / idle motion actually running, grant timing, storage untouched, frame times, then a snorkel dive.
const fs = require('fs');
const OUT = __dirname + '/shots/';
const ORIGIN = 'http://game.local';
let P = 0, F = 0; const fails = [];
const ok = (c, m, x = '') => { c ? P++ : (F++, fails.push(m)); console.log((c ? 'PASS ' : 'FAIL ') + m + (x ? '  ' + x : '')); };
const save = () => ({
  score: 4321, shells: 12, bait: 4, counts: {}, records: {}, firstDepth: {}, seen: {}, outfit: 'snorkel',
  story: { step: 5, done: true, hints: 0 }, brinewick: 'went', shellIds: [1, 2, 3], rimeShellIds: [4, 5],
  ch2: { step: 'done', clues: ['c1', 'c2', 'c3'], met: true, held: ['compass', 'tooth', 'horn', 'lens'], placed: ['compass', 'tooth', 'horn', 'lens'], wrong: 1, key: true, done: true },
  relics: { compass: true, tooth: true, horn: true, lens: true, key: true }, completed: { ch1: true, ch2: true },
});
// the doc's words per panel (CHAPTER3.md, Chapter 3 opening), joined
const DOC = {
  1: "Back at the Berg, the Shardbearer's key is heavy in your satchel.",
  2: 'Glass that holds a sun... You followed his story this far. Follow its light.',
  3: 'The same mark.', 4: 'Click.', 5: 'Nobody has been in here for a very long time.', 6: "The Shardbearer's hat.", 7: '',
  8: "Note to self: trade Tom Finley the compass. Don't forget this time. \u2014 X",
  9: 'He never got round to it. You can.',
  10: "Well, I'll be. That's X's hat. And that, if my one good eye don't lie, is my compass.",
  11: "He promised me this a long, long time back. Always said he'd bring it round. Looks like you finished his chore for him.",
  12: "A deal's a deal. Can't ride where you're goin' without these. Treat that critter kind, now.",
  13: 'Compass traded. Saddle and bridle received.',
  14: "Head for warm water. There's a place called Waterville, where folks ride the rolling shores on seahorses. Tell 'em Tom sent you.",
  15: "It's a little big. It'll do.", 16: '',
};
const storage = (page) => page.evaluate(() => JSON.stringify(Object.keys(localStorage).sort().map((k) => [k, localStorage.getItem(k)]).concat(Object.keys(sessionStorage).map((k) => ['s:' + k, sessionStorage.getItem(k)]))));
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await page.goto(ORIGIN + '/style.css');
  await page.evaluate((s) => { localStorage.clear(); localStorage.setItem('deep-breath-v1', JSON.stringify(s)); localStorage.setItem('deep-breath-map', 'rime'); }, save());
  const reqs = []; page.on('request', (r) => reqs.push(new URL(r.url()).pathname));
  await page.goto(h.url);
  await page.waitForFunction(() => window.__dive && document.querySelector('.map-card'), null, { timeout: 60000 });
  await page.waitForTimeout(1500);
  ok(!reqs.some((p) => /stills|blubber/.test(p)), 'plain load: no stills code or art fetched');
  const S0 = await storage(page);
  reqs.length = 0;
  await page.goto(h.url + '?stills=blubber');
  await page.waitForFunction(() => window.__stillsPlayer && window.__stillsPlayer.index === 0, null, { timeout: 60000 });
  await page.waitForTimeout(1200);   // let the title's own warm-up finish
  const artBytes = reqs.filter((p) => /\.webp|\.png|\.svg/.test(p));
  console.log('art requests so far', artBytes.length);
  // frame recorder
  await page.evaluate(() => { const f = window.__fr = []; let last = performance.now(); const loop = (t) => { f.push(t - last); last = t; if (window.__frOn !== false) requestAnimationFrame(loop); }; requestAnimationFrame(loop);
    window.__lt = []; try { new PerformanceObserver((l) => l.getEntries().forEach((e) => window.__lt.push(e.duration))).observe({ entryTypes: ['longtask'] }); } catch (_) {} });
  let st = await page.evaluate(() => ({ skip: !!document.querySelector('#stills .st-skip:not([hidden])'), role: document.querySelector('#stills').getAttribute('role'), live: !!document.querySelector('#stills [aria-live]') }));
  ok(!st.skip, 'first view: no Skip'); ok(st.role === 'dialog' && st.live, 'dialog + aria-live');
  await page.keyboard.press('Escape'); await page.waitForTimeout(200);
  ok(await page.evaluate(() => window.__stillsPlayer.playing && window.__stillsPlayer.index === 0), 'Esc ignored on first view');
  const info = [];
  for (let i = 0; i < 16; i++) {
    await page.waitForFunction((i) => window.__stillsPlayer.index === i, i, { timeout: 15000 });
    // let it play naturally (no finishing tap) 2.5 s, probe running animations, then let words finish naturally
    await page.waitForTimeout(2500);
    const pr = await page.evaluate(() => {
      const el = document.querySelector('#stills .st-panel:last-child');
      const props = (sel) => [...el.querySelectorAll(sel)].flatMap((n) => n.getAnimations().filter((a) => a.playState === 'running').map((a) => Object.keys(a.effect.getKeyframes()[0]).filter((k) => !['offset', 'easing', 'composite', 'computedOffset'].includes(k)).join('+')));
      return { layers: el.querySelectorAll('.st-par').length, srcs: [...el.querySelectorAll('.st-par img')].map((i) => (i.src.startsWith('data:') ? 'svg' : i.src.split('/').pop())),
        par: props('.st-par'), fx: props('.st-fx'), idle: props('.st-par img'), cam: props('.st-cam') };
    });
    await page.screenshot({ path: OUT + `p${String(i + 1).padStart(2, '0')}-mid.png` });
    await page.waitForFunction(() => getComputedStyle(document.querySelector('#stills .st-hint')).opacity !== '0', null, { timeout: 15000 }).catch(() => {});
    await page.waitForTimeout(400);
    const w = await page.evaluate(() => { const el = document.querySelector('#stills .st-panel:last-child'); const note = el.querySelector('.st-note');
      return { cap: document.querySelector('#stills .st-cap').textContent, b: [...el.querySelectorAll('.st-b')].map((b) => b.childNodes[b.childNodes.length - 1].textContent), whos: [...el.querySelectorAll('.st-b .who')].map((x) => x.textContent), note: note ? [...note.querySelectorAll('.ln')].map((l) => l.textContent).join(' ') : '',
        grants: window.__stills.grants.slice(), off: [...el.querySelectorAll('.st-b')].some((b) => { const r = b.getBoundingClientRect(); return r.left < 0 || r.top < 0 || r.right > innerWidth || r.bottom > innerHeight; }) }; });
    await page.screenshot({ path: OUT + `p${String(i + 1).padStart(2, '0')}.png` });
    const got = [w.cap, ...w.b, w.note].filter(Boolean).join(' ');
    ok(got === DOC[i + 1], `panel ${i + 1} words verbatim`, got === DOC[i + 1] ? '' : JSON.stringify(got));
    ok(!w.off, `panel ${i + 1} bubbles on screen`);
    ok(JSON.stringify(w.grants) === (i >= 12 ? '[12]' : '[]'), `panel ${i + 1} grants ${JSON.stringify(w.grants)}`);
    info.push({ n: i + 1, ...pr, whos: w.whos });
    if (i === 12) ok(await storage(page) === S0, 'at the grant the player stored nothing');
    await page.touchscreen.tap(300, 200);   // advance
    await page.waitForTimeout(300);
  }
  await page.waitForFunction(() => !window.__stills.playing, null, { timeout: 8000 });
  await page.evaluate(() => { window.__frOn = false; });
  fs.writeFileSync(__dirname + '/scene-panels.json', JSON.stringify(info, null, 1));
  for (const x of info) console.log(`p${x.n} layers=${x.layers} [${x.srcs.join(',')}] cam=${x.cam} par=${x.par} fx=${x.fx} idle=${x.idle}`);
  const parPanels = info.filter((x) => x.par.length > 0).length;
  ok(info.every((x) => x.layers >= 2 && x.layers <= 4), 'doc: 2 to 4 layers on every panel', info.filter((x) => x.layers < 2).map((x) => x.n).join(','));
  ok(parPanels >= 8, `doc: layered parallax runs (panels with parallax: ${parPanels}/16)`);
  const charIdle = info.filter((x) => x.idle.some((p) => p && p !== 'transform') || x.fx.length).length;
  ok(charIdle >= 4, `doc: per-panel actions (key turns, needle, boot taps, split slides): panels with layer actions ${charIdle}`);
  const fr = await page.evaluate(() => window.__fr.slice(5)), lt = await page.evaluate(() => window.__lt);
  const s = fr.slice().sort((a, b) => a - b), mean = fr.reduce((a, b) => a + b, 0) / fr.length;
  const p95 = s[Math.floor(s.length * 0.95)], over = fr.filter((x) => x > 25).length / fr.length;
  console.log(`frames ${fr.length} mean ${mean.toFixed(2)} ms (${(1000 / mean).toFixed(1)} fps) p95 ${p95.toFixed(1)} over25 ${(over * 100).toFixed(1)}% longtasks ${JSON.stringify(lt.map(Math.round))}`);
  ok(1000 / mean >= 55 && over < 0.02, 'about 60 fps through the scene (headless, software compositing)');
  const st2 = await page.evaluate(() => ({ g: window.__stills, open: !!document.querySelector('#stills:not(.st-gone)'), j: window.__dive.G.journal }));
  ok(st2.g.done === 1 && JSON.stringify(st2.g.grants) === '[12]', 'done once, grant once');
  ok(!st2.open && st2.j === false, 'overlay gone, game released');
  ok(await storage(page) === S0, 'storage byte-identical after the scene');
  const art = reqs.filter((p) => /assets\/stills/.test(p));
  const bytes = [...new Set(art)].reduce((a, p) => a + fs.statSync('/home/user/ch3-build' + p).size, 0) + fs.statSync('/home/user/ch3-build/js/blubberbay.js').size;
  ok(bytes < 400 * 1024, `doc: art under 400 KB (fetched ${(bytes / 1024).toFixed(0)} KB)`);
  await page.waitForTimeout(800);
  await page.tap('#start'); await page.waitForTimeout(2500);
  const g = await page.evaluate(() => ({ mode: window.__dive.G.mode, outfit: JSON.parse(localStorage.getItem('deep-breath-v1')).outfit, map: window.__dive.mapId }));
  ok(g.mode !== 'title' && g.outfit === 'snorkel', 'snorkel dive works after the scene', JSON.stringify(g));
  await page.screenshot({ path: OUT + 'after-dive.png' });
  const e = h.log.filter((l) => /pageerror|^\[error\]|^\[warning\]/.test(l));
  ok(e.length === 0, 'no console errors/warnings or page errors', JSON.stringify(e));
  console.log(`SCENE: ${P} pass, ${F} fail`); if (F) { console.log('FAILS: ' + fails.join(' | ')); process.exitCode = 1; }
};
