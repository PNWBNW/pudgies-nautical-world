// Part 1 exit: Skip only after the first view (the caller says so: skippable); Skip jumps to panel 13's grant, then ends;
// Esc does the same; Space, Enter and Right advance and never reach the game's own key listeners; the Skip button is a
// 44 px+ target at the top right. Desktop (mouse and keyboard).
const L = require('./lib.js');
module.exports = async (page, h) => {
  const { check } = L;
  await L.openTitle(page, h, { w: 1280, hh: 720 });
  const before = await L.storage(page);
  await page.evaluate(() => { window.__leak = 0; window.addEventListener('keydown', () => { window.__leak++; }); document.addEventListener('keydown', () => { window.__leak++; }); });
  const settled = () => page.waitForFunction(() => document.querySelector('#stills .st-hint').style.opacity !== '0', null, { timeout: 9000 });
  // A: keyboard advance, then the Skip button
  await L.play(page, { skippable: true }); await L.waitIndex(page, 0);
  let st = await L.state(page);
  check(st.skip, 'A: Skip shown when skippable');
  const r = await page.evaluate(() => { const b = document.querySelector('#stills .st-skip').getBoundingClientRect(); return { x: b.x, y: b.y, w: b.width, h: b.height, vw: innerWidth }; });
  check(r.w >= 44 && r.h >= 44 && r.y < 30 && r.x + r.w > r.vw - 30, 'A: Skip is 44 px+ at the top right', JSON.stringify(r));
  for (const [k, want] of [['Space', 1], ['Enter', 2], ['ArrowRight', 3]]) {
    await settled(); await page.waitForTimeout(280);
    await page.keyboard.press(k); await page.waitForTimeout(150);
    st = await L.state(page); check(st.index === want, `A: ${k} advances to panel ${want + 1}`, JSON.stringify({ i: st.index }));
  }
  check(await page.evaluate(() => window.__leak) === 0, 'A: no key reached the game\'s listeners', String(await page.evaluate(() => window.__leak)));
  await page.click('#stills .st-skip'); await page.waitForTimeout(200);
  st = await L.state(page);
  check(st.index === 12 && st.T.grants.length === 1 && st.T.grants[0].showing === 12, 'A: Skip jumps to panel 13 and grants', JSON.stringify({ i: st.index, g: st.T.grants }));
  check(!st.skip, 'A: Skip gone once used');
  check(st.T.done.length === 0, 'A: not ended at once (panel 13 shows a moment)');
  await page.waitForFunction(() => window.__T.done.length > 0, null, { timeout: 5000 }).catch(() => {});
  st = await L.state(page);
  check(st.T.done.length === 1 && !st.open, 'A: then it ends by itself (onDone once)', JSON.stringify(st.T.done));
  check(st.T.grants.length === 1, 'A: grant once');
  // B: Esc skips
  await L.play(page, { skippable: true }); await L.waitIndex(page, 0); await page.waitForTimeout(900);
  await page.keyboard.press('Escape'); await page.waitForTimeout(200);
  st = await L.state(page);
  check(st.index === 12 && st.T.grants.length === 1, 'B: Esc jumps to the grant', JSON.stringify({ i: st.index, g: st.T.grants }));
  await page.waitForTimeout(400); await page.mouse.click(640, 360); await page.waitForTimeout(200);
  st = await L.state(page);
  check(st.T.done.length <= 1 && st.T.grants.length === 1, 'B: a tap there changes nothing more', JSON.stringify(st.T));
  await page.waitForFunction(() => window.__T.done.length > 0, null, { timeout: 5000 }).catch(() => {});
  st = await L.state(page); check(st.T.done.length === 1 && !st.open, 'B: ends, onDone once', JSON.stringify(st.T.done));
  // C: Skip after the grant ends at once, no second grant
  await L.play(page, { skippable: true }); await L.waitIndex(page, 0);
  for (let i = 0; i < 13; i++) { await page.evaluate(() => window.__S.tap()); await page.waitForTimeout(260); if (await page.evaluate(() => window.__S.index) === i) { await page.evaluate(() => window.__S.tap()); await page.waitForTimeout(260); } }
  st = await L.state(page);
  check(st.index === 13 && st.T.grants.length === 1, 'C: played on to panel 14, granted once', JSON.stringify({ i: st.index, g: st.T.grants }));
  await page.click('#stills .st-skip'); await page.waitForTimeout(150);
  st = await L.state(page);
  check(!st.open && st.T.done.length === 1 && st.T.grants.length === 1, 'C: Skip after the grant ends at once, no second grant', JSON.stringify(st.T));
  // D: Enter on the focused Skip button is the button (Skip), not an advance
  await L.play(page, { skippable: true }); await L.waitIndex(page, 0); await page.waitForTimeout(600);
  await page.focus('#stills .st-skip'); await page.keyboard.press('Enter'); await page.waitForTimeout(200);
  st = await L.state(page);
  check(st.index === 12 && st.T.grants.length === 1, 'D: Enter on the Skip button skips', JSON.stringify({ i: st.index }));
  await page.waitForFunction(() => window.__T.done.length > 0, null, { timeout: 5000 }).catch(() => {});
  check(await page.evaluate(() => window.__leak) === 0, 'D: still no key reached the game');
  const after = await L.storage(page);
  check(before === after, 'storage byte-identical after all that');
  // E: the dev entry, ?stills=blubber&skip=1
  await page.goto(h.url + '?stills=blubber&skip=1', { waitUntil: 'load' });
  await page.waitForFunction(() => window.__stillsPlayer && window.__stillsPlayer.index === 0, null, { timeout: 60000 });
  check(await page.evaluate(() => !document.querySelector('#stills .st-skip').hidden), 'E: dev entry with &skip=1 offers Skip');
  check(await page.evaluate(() => window.__dive.G.journal === true), 'E: the game stands still behind it');
  await page.click('#stills .st-skip');
  await page.waitForFunction(() => window.__stills && !window.__stills.playing, null, { timeout: 6000 });
  const log = await page.evaluate(() => ({ s: window.__stills, j: window.__dive.G.journal }));
  check(log.s.grants.length === 1 && log.s.grants[0] === 12 && log.s.done === 1 && log.j === false, 'E: dev entry: grant at 13, done, game running again', JSON.stringify(log));
  check(before === await L.storage(page), 'E: dev entry stored nothing');
  const errs = L.errors(h); check(errs.length === 0, 'page errors: 0', errs.slice(0, 3).join(' | '));
  L.done('STILLS-SKIP');
};
