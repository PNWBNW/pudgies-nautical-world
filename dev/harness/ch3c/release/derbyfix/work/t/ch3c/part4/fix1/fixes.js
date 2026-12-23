// fix1: the three verify1 findings, after the fix.
// 1. Ma Hattie's hello opens only with your head up in the open air near the pier, and once open it is read to its end:
//    TALK (BUBBLE, E, or anyone's row) turns its page, never swaps it for somebody else's card.
// 2. The rules board is reachable from the keyboard: Tab reaches its mark, Enter reads it, E shuts it.
// 3. TALK does nothing while stunned or floating up (BUBBLE, E and a tap on a mark alike); it works again after.
const V = require('../verify1/vlib.js');
module.exports = async (page, h) => {
  const mobile = process.argv.includes('--mobile');
  if (!mobile) await page.setViewportSize({ width: 844, height: 390 });
  await V.gotoWV(page, h, V.seedStep('arrive'));
  await V.dive(page, 'snorkel');
  const ha = await V.who(page, 'hattie'), du = await V.who(page, 'dusty');
  const story = () => page.evaluate(() => { const s = window.__ch3.parts.story; return { open: s.open, kind: s.kind, speaker: s.speaker, page: s.page, pages: s.pages }; });
  // a fresh start at a spot: moved, forgotten and shut in one go (the page's own frames run between evaluates)
  const fresh = (x, y, z, yaw = 0, n = 45) => page.evaluate(([x, y, z, yaw, n]) => { const d = window.__dive, P = d.P, c = window.__ch3; P.pos.set(x, y, z); P.vel.set(0, 0, 0); c.ch3.patch({ talked: [] }); c.parts.story.hide(); for (let i = 0; i < n; i++) { P.pos.set(x, y, z); P.vel.set(0, 0, 0); P.yaw = yaw; P.pitch = 0; d.step(1 / 30); } }, [x, y, z, yaw, n]);
  const press = () => page.evaluate(() => { const d = window.__dive; d.input.state.b.pressed = true; d.step(1 / 30); d.input.state.b.pressed = false; d.step(1 / 30); });

  // ---- 1. the hello ----
  // the open-air check alone, at a few spots (fresh each time)
  const spots = [['in the Wet Barn\'s pocket', -47, -2.6, -51.5, false], ['the pocket\'s west side', -50, -2.4, -50, false], ['under the pier\'s planks, at the surface', -40, -0.3, -50, false],
    ['2.8 m under, south of the pier', ha.ax - 5, -2.8, ha.az - 6, false], ['the open surface 10 m off', ha.ax - 10, -0.3, ha.az - 6, true], ['the open surface by the rules board', -25, -0.3, -47.5, true]];
  for (const [n, x, y, z, want] of spots) {
    await fresh(x, y, z);
    const s = await story();
    V.check(`hello ${want ? 'opens' : 'stays shut'}: ${n}`, (s.kind === 'hello') === want, JSON.stringify(s));
  }
  // open it at the surface, then TALK as if someone else were nearest: the hello reads on
  await fresh(ha.ax - 10, -0.3, ha.az - 6, 0, 20);
  let s = await story();
  V.check('the hello is up (page 1 of 3)', s.kind === 'hello' && s.page === 0 && s.pages === 3, JSON.stringify(s));
  const swapped = await page.evaluate(() => { window.__ch3.parts.story.talkTo('dusty'); const s = window.__ch3.parts.story; return { kind: s.kind, speaker: s.speaker, page: s.page }; });
  V.check('TALK for Dusty while the hello is up turns its page, not Dusty\'s card', swapped.kind === 'hello' && swapped.speaker === 'hattie' && swapped.page === 1, JSON.stringify(swapped));
  await page.evaluate(() => window.__ch3.parts.story.talkTo('sunny'));
  s = await story();
  V.check('and again: its last page', s.kind === 'hello' && s.page === 2, JSON.stringify(s));
  await press();
  s = await story();
  V.check('BUBBLE on the last page shuts it', !s.open, JSON.stringify(s));
  // a talk card is not swapped either: Dusty's card, then a press while someone else is nearest
  await V.put(page, -47, -2.6, -51.5, Math.atan2(0.8, 2.6), 0, 20);
  await page.evaluate(() => window.__ch3.C.act.press(window.__dive.P));
  s = await story();
  V.check('Dusty\'s card opens by TALK', s.speaker === 'dusty' && s.page === 0, JSON.stringify(s));
  await page.evaluate(() => window.__ch3.parts.story.talkTo('hattie'));
  s = await story();
  V.check('a TALK for someone else reads on in Dusty\'s card', s.speaker === 'dusty' && s.page === 1, JSON.stringify(s));
  await page.evaluate(() => window.__ch3.parts.story.hide());

  // ---- 3. stunned / floating up: TALK does nothing ----
  await V.put(page, -47, -2.6, -51.5, Math.atan2(0.8, 2.6), 0, 20);
  s = await V.st(page);
  V.check('by Dusty: BUBBLE reads TALK', s.word === 'TALK', JSON.stringify(s));
  const stunned = await page.evaluate(() => { const d = window.__dive, P = d.P; P.stunT = 2; d.input.state.b.pressed = true; d.step(1 / 30); d.input.state.b.pressed = false; const s = window.__ch3.parts.story; const r = { open: s.open, cd: P.bubbleCd }; return r; });
  V.check('stunned: BUBBLE opens no card (and blows no ring)', !stunned.open && !(stunned.cd > 0), JSON.stringify(stunned));
  const markStunned = await page.evaluate(() => { const b = [...document.querySelectorAll('#ch3-marks .ch3-mark')].find((b) => /Dusty/.test(b.getAttribute('aria-label') || '')); if (!b) return { none: true }; b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true })); return { open: window.__ch3.parts.story.open }; });
  V.check('stunned: a tap on Dusty\'s mark opens no card', markStunned.open === false, JSON.stringify(markStunned));
  const floating = await page.evaluate(() => { const d = window.__dive, P = d.P; P.stunT = 0; P.floatUp = true; const ok = window.__ch3.C.act.press(P); const r = { ok, open: window.__ch3.parts.story.open }; P.floatUp = false; return r; });
  V.check('floating up: TALK opens no card', !floating.ok && !floating.open, JSON.stringify(floating));
  await page.evaluate(() => { const P = window.__dive.P; P.stunT = 0; P.floatUp = false; });
  await V.put(page, -47, -2.6, -51.5, Math.atan2(0.8, 2.6), 0, 5);
  await press();
  s = await story();
  V.check('steady again: BUBBLE opens Dusty\'s card', s.speaker === 'dusty', JSON.stringify(s));
  await page.evaluate(() => window.__ch3.parts.story.hide());

  // ---- 2. the rules board from the keyboard (real frames from here) ----
  await page.evaluate(() => { window.__ch3.ch3.patch({ talked: ['hello', 'hattie', 'dusty'] }); });
  await V.put(page, -25, -0.3, -46.8, Math.PI, 0.25, 30);
  await page.waitForTimeout(400);
  s = await V.st(page);
  V.check('by the board: its mark shows, BUBBLE stays BUBBLE (no word of its own)', s.marks.includes('Read the rules board') && s.btn === 'BUBBLE', JSON.stringify(s));
  let found = false;
  for (let i = 0; i < 25 && !found; i++) {
    await page.keyboard.press('Tab');
    found = await page.evaluate(() => (document.activeElement?.getAttribute('aria-label') || '') === 'Read the rules board');
  }
  V.check('Tab reaches the board\'s mark', found);
  const others = await page.evaluate(() => [...document.querySelectorAll('#ch3-marks .ch3-mark')].filter((b) => !/rules/.test(b.getAttribute('aria-label') || '')).map((b) => b.tabIndex));
  V.check('marks with a word on BUBBLE stay out of the Tab order', others.every((t) => t === -1), JSON.stringify(others));
  if (found) {
    await page.screenshot({ path: __dirname + `/shots/board-focus-${mobile ? 'm' : 'd'}.png` });
    await page.keyboard.press('Enter'); await page.waitForTimeout(300);
    const c = await V.card(page); s = await V.st(page);
    V.check('Enter reads the rules', s.kind === 'board' && c && /Critters eat before cowpokes do/.test(c.text), JSON.stringify(c));
    await page.screenshot({ path: __dirname + `/shots/board-read-${mobile ? 'm' : 'd'}.png` });
    const air0 = await page.evaluate(() => window.__dive.P.air);
    await page.keyboard.press('KeyE'); await page.waitForTimeout(300);
    s = await V.st(page); const air1 = await page.evaluate(() => ({ air: window.__dive.P.air, cd: window.__dive.P.bubbleCd }));
    V.check('E shuts the rules (no ring blown)', !s.open && !(air1.cd > 0) && air1.air >= air0 - 0.5, JSON.stringify({ s, air0, air1 }));
  }
  V.summary(h);
};
