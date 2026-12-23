// Skip (only when skippable), keys, stop(), Esc; desktop keyboard at 844x390, plus a touch tap on Skip under --mobile.
const V = require('./vlib.js');
module.exports = async (page, h) => {
  const { ok } = V;
  await page.setViewportSize({ width: 844, height: 390 });
  await V.seed(page, V.ch2DoneSave(), 'rime');
  await page.goto(h.url + '?stills=blubber&skip=1');
  await page.waitForFunction(() => window.__stillsPlayer && window.__stillsPlayer.index === 0, null, { timeout: 60000 });
  const S0 = await page.evaluate(() => localStorage.getItem('deep-breath-v1') + '|' + localStorage.getItem('deep-breath-map'));
  let s = await V.st(page);
  ok(!!s.skip && s.skip.w >= 44 && s.skip.h >= 44 && s.skip.y < 30 && s.skip.right < 30, 'Skip shown top-right, >= 44 px', JSON.stringify(s.skip));
  await page.screenshot({ path: V.SHOTS + 'skip-p01.png' });
  // the game's own key listeners must not see Space/Enter/Right
  await page.evaluate(() => { window.__gk = 0; window.addEventListener('keydown', () => window.__gk++); document.addEventListener('keydown', () => window.__gk++); });
  await page.waitForTimeout(2200);
  for (const k of ['Space', 'Enter', 'ArrowRight']) { await page.keyboard.press(k); await page.waitForTimeout(300); }
  s = await V.st(page);
  ok(s.index >= 1, 'keys advance', 'index ' + s.index);
  ok(await page.evaluate(() => window.__gk) === 0, 'the game never sees Space/Enter/Right while playing');
  // Skip -> panel 13 + grant, then ends by itself
  const t0 = Date.now();
  if (h.page && process.argv.includes('--mobile')) { const b = s.skip; await page.touchscreen.tap(b.x + b.w / 2, b.y + b.h / 2); } else await page.click('#stills .st-skip');
  await page.waitForTimeout(250);
  s = await V.st(page);
  ok(s.index === 12 && JSON.stringify(s.log.grants) === '[12]', 'Skip jumps to panel 13 and grants', JSON.stringify(s.log));
  await page.screenshot({ path: V.SHOTS + 'skip-p13.png' });
  await page.waitForFunction(() => !window.__stills.playing, null, { timeout: 6000 });
  s = await V.st(page);
  ok(s.log.done === 1 && s.log.grants.length === 1 && !s.open, 'then ends by itself, done once', `${Date.now() - t0} ms ` + JSON.stringify(s.log));
  ok(await page.evaluate(() => localStorage.getItem('deep-breath-v1') + '|' + localStorage.getItem('deep-breath-map')) === S0, 'nothing stored by Skip (and no click-through)');
  // after the grant: Esc ends at once, no second grant
  await page.evaluate(() => import('/js/stills.js').then((m) => { window.__p2 = m.devPlay('blubber', { skippable: true }); }));
  await page.waitForFunction(() => window.__stillsPlayer.index === 0 && window.__stills.playing, null, { timeout: 10000 });
  for (let i = 0; i < 60; i++) { if ((await V.st(page)).index >= 13) break; await page.evaluate(() => window.__stillsPlayer.tap()); await page.waitForTimeout(260); }
  s = await V.st(page); ok(s.index === 13 && JSON.stringify(s.log.grants) === '[12]', 'second play: walked past the grant', JSON.stringify(s));
  await page.keyboard.press('Escape'); await page.waitForTimeout(200);
  s = await V.st(page); ok(!s.open && s.log.done === 1 && s.log.grants.length === 1, 'Esc after the grant ends at once, no second grant', JSON.stringify(s.log));
  // stop() before the grant: neither callback
  await page.evaluate(() => import('/js/stills.js').then((m) => { window.__p3 = m.devPlay('blubber', { skippable: true }); }));
  await page.waitForFunction(() => window.__stillsPlayer.index === 0 && window.__stills.playing, null, { timeout: 10000 });
  for (let i = 0; i < 12; i++) { await page.evaluate(() => window.__stillsPlayer.tap()); await page.waitForTimeout(260); }
  const r3 = await page.evaluate(async () => { window.__stillsPlayer.stop(); const r = await window.__p3; return { r, log: window.__stills, journal: window.__dive.G.journal }; });
  ok(r3.r && r3.r.stopped && r3.log.grants.length === 0 && r3.log.done === 0 && r3.journal === false, 'stop() before 13: no grant, no done, game released', JSON.stringify(r3));
  // Skip during the very first moments (before panel 1 shows) and Skip button focus+Enter
  await page.evaluate(() => import('/js/stills.js').then((m) => { const old = window.__stillsPlayer; window.__p4 = m.devPlay('blubber', { skippable: true }); const t = () => { const s = window.__stillsPlayer; if (s !== old && s.playing) { window.__skipAt = s.index; s.skip(); } else setTimeout(t, 0); }; t(); }));
  await page.waitForTimeout(500);
  s = await V.st(page); ok(s.index === 12 && s.log.grants.length === 1, 'Skip at once lands on 13 (no panel-1 race)', JSON.stringify(s));
  await page.waitForTimeout(3500);
  s = await V.st(page); ok(!s.open && s.log.done === 1 && s.index === -1, 'and ends', JSON.stringify(s));
  await page.evaluate(() => import('/js/stills.js').then((m) => { window.__p5 = m.devPlay('blubber', { skippable: true }); }));
  await page.waitForFunction(() => window.__stillsPlayer.index === 0, null, { timeout: 10000 });
  console.log('stills overlays in DOM:', await page.evaluate(() => document.querySelectorAll('#stills').length), 'skip at index', await page.evaluate(() => window.__skipAt));
  await page.evaluate(() => [...document.querySelectorAll('#stills .st-skip')].pop().focus()); await page.keyboard.press('Enter'); await page.waitForTimeout(300);
  s = await V.st(page); ok(s.index === 12 && s.log.grants.length === 1, 'Enter on focused Skip skips (not advance)', JSON.stringify(s));
  await page.waitForTimeout(3500);
  // a non-skippable play: Skip hidden and skip() refused
  await page.evaluate(() => import('/js/stills.js').then((m) => { window.__p6 = m.devPlay('blubber', { skippable: false }); }));
  await page.waitForFunction(() => window.__stillsPlayer.index === 0, null, { timeout: 10000 });
  await page.evaluate(() => window.__stillsPlayer.skip()); await page.waitForTimeout(300);
  s = await V.st(page); ok(!s.skip && s.index === 0 && s.log.grants.length === 0, 'not skippable: no button, skip() refused', JSON.stringify(s));
  await page.evaluate(() => window.__stillsPlayer.stop());
  const e = V.errs(h); ok(e.length === 0, 'no page/console errors', JSON.stringify(e));
  V.finish('SKIP');
};
