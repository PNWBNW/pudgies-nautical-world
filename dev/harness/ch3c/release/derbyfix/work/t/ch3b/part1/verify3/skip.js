// verify3/skip.js --mobile: second view (skip=1). Skip button placement/size, Skip -> 13 grant -> end; after-grant Skip ends at once.
const L = require('./lib.js');
const W = 844, H = 390;
module.exports = async (page, h) => {
  await L.instrument(page);
  await page.setViewportSize({ width: W, height: H });
  await L.seed(page, L.CH2_DONE, 'rime');
  const before = await L.storage(page);
  // A: Skip on panel 2 via a real touch tap on the button
  await page.goto(h.url + '?stills=blubber&skip=1');
  await page.waitForFunction(() => window.__stillsPlayer && window.__stillsPlayer.index === 0, null, { timeout: 60000 });
  await page.waitForTimeout(1500);
  await L.tapAt(page, W / 2, H / 2); await page.waitForTimeout(300); await L.tapAt(page, W / 2, H / 2);
  await page.waitForFunction(() => window.__stillsPlayer.index === 1, null, { timeout: 8000 });
  let s = await L.st(page);
  L.check(!!s.skip, 'Skip shown when skippable', JSON.stringify(s.skip));
  if (s.skip) {
    const [x, y, w, hh] = s.skip;
    L.check(w >= 44 && hh >= 44, 'Skip at least 44x44 css px', `${w}x${hh}`);
    L.check(x + w > W - 40 && y < 40, 'Skip top-right', JSON.stringify(s.skip));
    await page.screenshot({ path: __dirname + '/shots/skip-visible.png' });
    await L.tapAt(page, x + w / 2, y + hh / 2);
  }
  await page.waitForTimeout(400);
  s = await L.st(page);
  L.check(s.idx === 12 && JSON.stringify(s.log.grants) === '[12]', 'Skip jumps to panel 13 and grants once', JSON.stringify({ idx: s.idx, g: s.log.grants }));
  await page.screenshot({ path: __dirname + '/shots/skip-p13.png' });
  // taps on the skip-shown panel 13 shouldn't double end
  await L.tapAt(page, W / 2, H / 2); await page.waitForTimeout(300); await L.tapAt(page, W / 2, H / 2);
  await page.waitForFunction(() => window.__stills && window.__stills.done >= 1, null, { timeout: 8000 }).catch(() => {});
  await page.waitForTimeout(1500);
  s = await L.st(page);
  L.check(s.log.done === 1 && s.log.grants.length === 1 && !s.open, 'after Skip: ends by itself, done once, grant once', JSON.stringify(s.log));
  const m = await page.evaluate(() => window.__dive.G.mode);
  L.check(m === 'title', 'no click-through after skip end', m);
  // B: watch to 14, then Esc ends at once without a second grant
  await page.goto(h.url + '?stills=blubber&skip=1');
  await page.waitForFunction(() => window.__stillsPlayer && window.__stillsPlayer.index === 0, null, { timeout: 60000 });
  for (let i = 0; i < 13; i++) { await page.evaluate(() => { window.__stillsPlayer.tap(); }); await page.waitForTimeout(300); await page.evaluate(() => { window.__stillsPlayer.tap(); }); await page.waitForFunction((i) => window.__stillsPlayer.index === i + 1, i, { timeout: 8000 }); await page.waitForTimeout(280); }
  s = await L.st(page);
  L.check(s.idx === 13 && s.log.grants.length === 1, 'reached panel 14, one grant', JSON.stringify({ i: s.idx, g: s.log.grants }));
  const t0 = Date.now();
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => window.__stills.done === 1, null, { timeout: 4000 }).catch(() => {});
  s = await L.st(page);
  L.check(s.log.done === 1 && s.log.grants.length === 1 && Date.now() - t0 < 1500, 'Esc after grant ends at once, no 2nd grant', JSON.stringify(s.log) + ` ${Date.now() - t0}ms`);
  // C: keyboard Space/Enter/Right advance, and never reach game keys (title Enter would start the dive)
  await page.goto(h.url + '?stills=blubber');
  await page.waitForFunction(() => window.__stillsPlayer && window.__stillsPlayer.index === 0, null, { timeout: 60000 });
  await page.evaluate(() => { window.__keysSeen = 0; document.addEventListener('keydown', () => window.__keysSeen++); });
  for (const k of ['Space', 'Enter', 'ArrowRight']) {
    const i0 = await page.evaluate(() => window.__stillsPlayer.index);
    await page.waitForTimeout(300); await page.keyboard.press(k); await page.waitForTimeout(300); await page.keyboard.press(k);
    await page.waitForTimeout(400);
    const i1 = await page.evaluate(() => window.__stillsPlayer.index);
    L.check(i1 === i0 + 1, `key ${k} finishes then advances`, `${i0}->${i1}`);
  }
  const ks = await page.evaluate(() => ({ k: window.__keysSeen, mode: window.__dive.G.mode }));
  L.check(ks.k === 0 && ks.mode === 'title', 'keys never reach game listeners', JSON.stringify(ks));
  const after = await L.storage(page);
  L.check(after === before, 'storage byte-identical through skip runs');
  const w = await page.evaluate(() => window.__w);
  L.check(w.writes.length === 0 && w.idb.length === 0, 'no writes / IDB in last page', JSON.stringify(w.writes.slice(0, 3)));
  const errs = L.errors(h); L.check(errs.length === 0, 'no console/page errors', JSON.stringify(errs.slice(0, 4)));
  L.done('verify3/skip');
};
