// Part 1, core: first view through the dev entry on a sideways phone (touch). No Skip, Esc ignored, tap finishes then advances,
// fast double taps count once, grant only as panel 13 shows, done once, nothing stored, the WebGL loop stands still,
// the game works afterwards (a snorkel dive).
const V = require('./vlib.js');
module.exports = async (page, h) => {
  const { ok } = V;
  await page.setViewportSize({ width: 844, height: 390 });
  await V.seed(page, V.ch2DoneSave(), 'rime');
  const reqs = []; page.on('request', (r) => reqs.push(new URL(r.url()).pathname));
  await page.goto(h.url); await page.waitForFunction(() => window.__dive && document.querySelector('.map-card'), null, { timeout: 60000 }); await page.waitForTimeout(1200);
  ok(!reqs.some((p) => /stills|blubberbay/.test(p)), 'plain load fetches no stills code');
  const S0 = await V.storage(page);
  ok(await page.evaluate(() => window.__dive.mapId) === 'rime', 'completed-ch2 save opens the Rime title');
  reqs.length = 0;
  await page.goto(h.url + '?stills=blubber');
  await page.waitForFunction(() => window.__stillsPlayer && window.__stillsPlayer.index === 0, null, { timeout: 60000 });
  const S1 = await V.storage(page);
  ok(S1 === S0, 'storage after dev-entry load == plain load (nothing written by starting the scene)');
  let s = await V.st(page);
  ok(s.open && s.playing && !s.skip, 'first view: overlay open, no Skip button', JSON.stringify(s.skip));
  ok(s.journal === true, 'game held still (G.journal) while playing');
  await V.countRenders(page);
  const r0 = await V.renders(page);
  await page.keyboard.press('Escape'); await page.waitForTimeout(300);
  s = await V.st(page); ok(s.playing && s.index === 0, 'Esc does nothing on a first view');
  await page.screenshot({ path: V.SHOTS + 'core-p01.png' });
  // tap while words pop -> finishes, no advance
  await page.waitForTimeout(1500);
  await page.touchscreen.tap(422, 195); await page.waitForTimeout(120);   // settle the caption
  s = await V.st(page);
  if (s.index === 0) { await page.waitForTimeout(400); await page.touchscreen.tap(422, 195); }
  await page.waitForFunction(() => window.__stillsPlayer.index === 1, null, { timeout: 5000 });
  await page.waitForTimeout(260);
  await page.touchscreen.tap(422, 195);   // panel 2: words still popping
  await page.waitForTimeout(150);
  s = await V.st(page);
  ok(s.index === 1 && s.bubbles.length >= 2 && s.bubbles.join(' ').includes('Follow its light'), 'tap while popping finishes panel 2 (both bubbles out) and does not advance', JSON.stringify(s.bubbles));
  // two taps 100 ms apart -> one advance
  await page.waitForTimeout(400);
  await page.touchscreen.tap(422, 195); await page.waitForTimeout(100); await page.touchscreen.tap(422, 195);
  await page.waitForTimeout(400);
  s = await V.st(page); ok(s.index === 2, 'two taps 100 ms apart advance once', 'index ' + s.index);
  const r1 = await V.renders(page);
  ok(r1 - r0 <= 1, 'WebGL frame loop (not warm.js) does not render while the scene plays', `${r1 - r0} renders over ~3 s`);
  // the rest: finish each panel, check words, screenshot, check the grant timing
  const want = {
    2: ['The same mark.'], 3: ['Click.'], 4: ['Nobody has been in here for a very long time.'], 5: ["The Shardbearer's hat."], 8: ['He never got round to it. You can.'],
    9: ["Well, I'll be. That's X's hat.", "And that, if my one good eye don't lie, is my compass."],
    10: ["He promised me this a long, long time back. Always said he'd bring it round.", 'Looks like you finished his chore for him.'],
    11: ["A deal's a deal. Can't ride where you're goin' without these.", 'Treat that critter kind, now.'],
    12: ['Compass traded. Saddle and bridle received.'],
    13: ["Head for warm water. There's a place called Waterville, where folks ride the rolling shores on seahorses.", "Tell 'em Tom sent you."],
    14: ["It's a little big. It'll do."],
  };
  for (let i = 2; i < 16; i++) {
    await page.waitForFunction((i) => window.__stillsPlayer.index === i, i, { timeout: 8000 });
    s = await V.st(page);
    if (i < 12) ok(s.log.grants.length === 0, `no grant yet on panel ${i + 1}`);
    if (i === 12) ok(JSON.stringify(s.log.grants) === '[12]', 'grant fires as panel 13 shows', JSON.stringify(s.log.grants));
    if (i === 12) ok(await V.storage(page) === S0, 'grant panel: player stored nothing');
    if (i === 7) {   // the note: wait for it to be written
      await page.waitForTimeout(5200);
      const note = await page.evaluate(() => document.querySelector('#stills .st-panel:last-child .st-note')?.textContent);
      ok(note && /Note to self:\s*trade Tom Finley the compass\.\s*Don't forget this time\.\s*\u2014 X/.test(note), 'panel 8 note text', JSON.stringify(note));
    } else {
      await page.waitForTimeout(300);
      if ((await V.st(page)).hint === '0') { await page.touchscreen.tap(422, 195); await page.waitForTimeout(900); }   // finish (only if still popping)
      else await page.waitForTimeout(600);
    }
    s = await V.st(page);
    if (want[i]) { const got = [s.cap, ...s.bubbles.map((b) => b.replace(/^Tom/, ''))].filter(Boolean); ok(want[i].every((w) => got.some((g) => g.includes(w))), `panel ${i + 1} words`, JSON.stringify(got)); }
    await page.screenshot({ path: V.SHOTS + `core-p${String(i + 1).padStart(2, '0')}.png` });
    ok(s.index === i, `panel ${i + 1} held after finishing tap`);
    if (i === 15) await page.keyboard.press('Enter');   // (a touch tap here clicks through to the title: clickthrough.js)
    else await page.touchscreen.tap(422, 195);
    await page.waitForTimeout(300);
  }
  await page.waitForFunction(() => window.__stills && !window.__stills.playing, null, { timeout: 8000 }).catch(async () => { console.log('STUCK', JSON.stringify(await V.st(page))); await page.screenshot({ path: V.SHOTS + 'core-stuck.png' }); await page.touchscreen.tap(422, 195); await page.waitForTimeout(800); console.log('after another tap', JSON.stringify(await V.st(page))); });
  s = await V.st(page);
  ok(s.log.done === 1 && JSON.stringify(s.log.grants) === '[12]', 'done once, grant once', JSON.stringify(s.log));
  ok(!s.open && s.journal === false, 'overlay gone, game released');
  ok(await V.storage(page) === S0, 'after the scene: localStorage/sessionStorage/IndexedDB/cookies byte-identical');
  await page.waitForTimeout(600);
  const r2 = await V.renders(page); await page.waitForTimeout(800);
  ok(await V.renders(page) > r2, 'WebGL loop renders again after the scene');
  // game still playable: Dive in on the snorkel
  await page.tap('#start'); await page.waitForTimeout(1500);
  const g = await page.evaluate(() => ({ mode: window.__dive.G.mode, outfit: JSON.parse(localStorage.getItem('deep-breath-v1')).outfit }));
  ok(g.mode !== 'title', 'Dive in works after the scene', JSON.stringify(g));
  await page.screenshot({ path: V.SHOTS + 'core-after-dive.png' });
  const e = V.errs(h); ok(e.length === 0, 'no page/console errors', JSON.stringify(e));
  V.finish('CORE');
};
