// verify2: reduced motion (fades only, at every moment incl. mid-wipe) and Skip (seen-before), keys, storage.
const ORIGIN = 'http://game.local';
let P = 0, F = 0; const fails = [];
const ok = (c, m, x = '') => { c ? P++ : (F++, fails.push(m)); console.log((c ? 'PASS ' : 'FAIL ') + m + (x ? '  ' + x : '')); };
const storage = (page) => page.evaluate(() => JSON.stringify(Object.keys(localStorage).sort().map((k) => [k, localStorage.getItem(k)])));
const anims = (page) => page.evaluate(() => {
  const box = document.querySelector('#stills'); if (!box) return [];
  return box.getAnimations({ subtree: true }).filter((a) => a.playState === 'running' || a.playState === 'paused').map((a) => {
    const ks = a.effect.getKeyframes(); const props = new Set(); ks.forEach((k) => Object.keys(k).forEach((p) => { if (!['offset', 'easing', 'composite', 'computedOffset'].includes(p)) props.add(p); }));
    return { props: [...props].join('+'), inf: a.effect.getTiming().iterations === Infinity, cls: a.effect.target.className };
  });
});
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await page.goto(ORIGIN + '/style.css');
  await page.evaluate(() => { localStorage.clear(); localStorage.setItem('deep-breath-v1', JSON.stringify({ score: 10, outfit: 'snorkel', story: { step: 5, done: true }, completed: { ch1: true, ch2: true }, ch2: { step: 'done', done: true, key: true }, relics: { compass: true, key: true } })); localStorage.setItem('deep-breath-map', 'rime'); });
  const S0 = await storage(page);
  // ---- reduced motion, first view ----
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(h.url + '?stills=blubber');
  await page.waitForFunction(() => window.__stillsPlayer && window.__stillsPlayer.index === 0, null, { timeout: 60000 });
  const bad = []; let camMoves = 0;
  for (let i = 0; i < 16; i++) {
    await page.waitForFunction((i) => window.__stillsPlayer.index === i, i, { timeout: 15000 });
    for (const dt of [30, 200, 600, 1800]) {   // sample at several moments, including mid cross-fade
      await page.waitForTimeout(dt === 30 ? 30 : dt - 0);
      for (const a of await anims(page)) { if (a.props !== 'opacity') bad.push(`p${i + 1}:${a.props}:${a.cls}`); if (a.inf && a.cls !== 'st-hint') bad.push(`p${i + 1}:loop:${a.cls}`); }
    }
    const t = await page.evaluate(() => { const c = document.querySelector('#stills .st-panel:last-child .st-cam'); return [c.style.transform, getComputedStyle(c).transform]; });
    await page.waitForTimeout(500);
    const t2 = await page.evaluate(() => getComputedStyle(document.querySelector('#stills .st-panel:last-child .st-cam')).transform);
    if (t2 !== t[1]) camMoves++;
    if (i === 12) await page.screenshot({ path: __dirname + '/shots/calm-p13.png' });
    if (i === 1) await page.screenshot({ path: __dirname + '/shots/calm-p02.png' });
    const keys = ['Space', 'Enter', 'ArrowRight'];
    await page.waitForFunction(() => getComputedStyle(document.querySelector('#stills .st-hint')).opacity !== '0', null, { timeout: 8000 }).catch(() => {});
    await page.keyboard.press(keys[i % 3]); await page.waitForTimeout(300);
  }
  await page.waitForFunction(() => !window.__stills.playing, null, { timeout: 8000 });
  ok(bad.length === 0, 'reduced motion: only opacity animates, nothing loops (sampled 4x per panel incl. mid-fade)', JSON.stringify([...new Set(bad)].slice(0, 12)));
  ok(camMoves === 0, 'reduced motion: camera never moves');
  let g = await page.evaluate(() => window.__stills);
  ok(g.done === 1 && JSON.stringify(g.grants) === '[12]', 'reduced: keys Space/Enter/Right advanced through all 16; grant once at 13, done once', JSON.stringify(g));
  ok(await storage(page) === S0, 'reduced: storage untouched');
  // ---- motion on, a control: transforms do run (so the probe can see them) ----
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  // ---- Skip, seen before ----
  await page.goto(h.url + '?stills=blubber&skip=1');
  await page.waitForFunction(() => window.__stillsPlayer && window.__stillsPlayer.index === 0, null, { timeout: 60000 });
  await page.waitForTimeout(500);
  const ctl = await anims(page);
  ok(ctl.some((a) => /transform/.test(a.props)), 'control (motion on): transforms run', JSON.stringify(ctl.map((a) => a.props)));
  const sk = await page.evaluate(() => { const b = document.querySelector('#stills .st-skip'); const r = b.getBoundingClientRect(); return { hidden: b.hidden, w: r.width, h: r.height, top: r.top, right: innerWidth - r.right, text: b.textContent }; });
  ok(!sk.hidden && sk.w >= 44 && sk.h >= 44 && sk.top < 40 && sk.right < 40, 'Skip top right, 44 px+', JSON.stringify(sk));
  await page.tap('#stills .st-skip');
  await page.waitForTimeout(400);
  g = await page.evaluate(() => ({ i: window.__stillsPlayer.index, ...window.__stills }));
  ok(g.i === 12 && JSON.stringify(g.grants) === '[12]', 'Skip jumps to panel 13 and grants', JSON.stringify(g));
  await page.screenshot({ path: __dirname + '/shots/skip-p13.png' });
  await page.waitForFunction(() => !window.__stills.playing, null, { timeout: 6000 }).catch(() => {});
  g = await page.evaluate(() => window.__stills);
  ok(g.done === 1 && g.grants.length === 1, 'Skip then ends by itself', JSON.stringify(g));
  // Esc after the grant (seen before): play to panel 14, Esc ends at once, no second grant
  await page.goto(h.url + '?stills=blubber&skip=1');
  await page.waitForFunction(() => window.__stillsPlayer && window.__stillsPlayer.index === 0, null, { timeout: 60000 });
  for (let i = 0; i < 14; i++) { await page.evaluate(() => { window.__stillsPlayer.tap(); }); await page.waitForTimeout(270); await page.evaluate(() => { window.__stillsPlayer.tap(); }); await page.waitForTimeout(270); }
  const at = await page.evaluate(() => window.__stillsPlayer.index);
  await page.keyboard.press('Escape'); await page.waitForTimeout(300);
  g = await page.evaluate(() => window.__stills);
  ok(at >= 13 && g.done === 1 && g.grants.length === 1, 'Esc after the grant ends at once, one grant', `at ${at} ` + JSON.stringify(g));
  ok(await storage(page) === S0, 'skip runs: storage untouched');
  // stop() before 13: neither grant nor done
  await page.goto(h.url + '?stills=blubber');
  await page.waitForFunction(() => window.__stillsPlayer && window.__stillsPlayer.index === 0, null, { timeout: 60000 });
  await page.evaluate(() => window.__stillsPlayer.stop()); await page.waitForTimeout(300);
  g = await page.evaluate(() => ({ ...window.__stills, el: document.querySelectorAll('#stills').length }));
  ok(g.done === 0 && g.grants.length === 0, 'stop() before 13: no grant, no done', JSON.stringify(g));
  const e = h.log.filter((l) => /pageerror|^\[error\]/.test(l));
  ok(e.length === 0, 'no page/console errors', JSON.stringify(e));
  console.log(`CALM-SKIP: ${P} pass, ${F} fail`); if (F) { console.log('FAILS: ' + fails.join(' | ')); process.exitCode = 1; }
};
