// tray abuse: double taps, take-back mid-flight, swim away with three placed, X then hover, keys
const L = require('./lib.js');
module.exports = async (page0, h) => {
  const { context, page } = await L.ctx(h.browser, 844, 390);
  await L.seed(page, { story: L.CH1, outfit: 'scuba', ch2: { step: 'pups', met: true, held: ['tooth', 'compass', 'lens'], placed: [], wrong: 0 } }, 'rime');
  await page.evaluate(() => __dive.startDive()); await page.waitForTimeout(400);
  const go = (n = 1) => page.evaluate((n) => { const d = __dive, P = d.P; for (let i = 0; i < n; i++) { P.vel.set(0, 0, 0); P.air = 300; d.step(1 / 30); } }, n);
  const near = () => page.evaluate(() => { const d = __dive, c = d.story.clam, P = d.P, f = c.face.clone().setY(0).normalize(); P.pos.set(c.pos.x + f.x * 4, c.pos.y + 2.5, c.pos.z + f.z * 4); });
  const S = () => page.evaluate(() => { const c = __dive.story.clam; return { tray: c.trayOpen, placed: __dive.story.ch2.s.placed.slice(), objs: c.objects.map((o) => o.id[0] + ':' + o.mode + (o.socket >= 0 ? o.socket : '')).join(' '), sub: document.getElementById('ct-sub').textContent }; });
  const tap = (sel) => page.evaluate((sel) => document.querySelector(sel).dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true })), sel);
  await near(); await go(20);
  let s = await S(); L.ok(s.tray, 'tray up with three held: ' + s.sub);
  // double tap a tile
  await tap('.ct-tile[data-obj="tooth"]'); await tap('.ct-tile[data-obj="tooth"]'); await go(1);
  s = await S(); L.ok(s.placed.join() === 'tooth', 'double tap on a tile places it once: ' + s.placed);
  // take back mid-flight, then place it again mid-flight home
  await tap('.ct-slot[data-i="0"]'); await go(5); await tap('.ct-tile[data-obj="tooth"]'); await go(40);
  s = await S(); L.ok(s.placed.join() === 'tooth' && /t:socket0/.test(s.objs), 'take back mid-flight then place again: ' + s.objs);
  // place two quickly, take back the first while the second flies
  await tap('.ct-tile[data-obj="compass"]'); await go(3); await tap('.ct-tile[data-obj="lens"]'); await go(3); await tap('.ct-slot[data-i="0"]'); await go(60);
  s = await S(); console.log(JSON.stringify(s));
  L.ok(s.placed.join() === 'compass,lens' && /c:socket0/.test(s.objs) && /l:socket1/.test(s.objs) && /t:away/.test(s.objs), 'take back #1 while #3 flies: the rest move up ' + s.objs);
  // keys: 1 places tile 1 (tooth), Backspace takes back the last
  await page.keyboard.press('1'); await go(30); s = await S(); const k1 = s.placed.join();
  await page.keyboard.press('Backspace'); await go(30); s = await S();
  L.ok(k1 === 'compass,lens,tooth' && s.placed.join() === 'compass,lens', 'keys 1 and Backspace: ' + k1 + ' -> ' + s.placed);
  // place the third, swim away (20 m), come back: tray again, three in their sockets
  await tap('.ct-tile[data-obj="tooth"]'); await go(40);
  await page.evaluate(() => { const d = __dive, c = d.story.clam, P = d.P; for (let i = 0; i < 30; i++) { P.pos.set(c.pos.x + 20, c.pos.y + 4, c.pos.z); P.vel.set(0, 0, 0); d.step(1 / 30); } });
  s = await S(); L.ok(!s.tray && s.placed.length === 3, 'swim away with three placed: tray down, three kept ' + s.objs);
  await near(); await go(20); s = await S(); L.ok(s.tray && /1 still with the pups/.test(s.sub), 'back again: tray up, "' + s.sub + '"');
  // X, then hover right there for 10 s: does it come back?
  await tap('#clam-x'); await near(); await go(300); s = await S();
  console.log('after X and 10 s hovering at the clam: tray', s.tray);
  L.ok(!s.tray, 'X closes it and it stays closed while hovering (by design: swim 8.4 m off to bring it back)');
  // win the fourth while at the clam (tray was closed by X): does it come up?
  await page.evaluate(() => { __dive.story.ch2.win('horn'); __dive.story.pups.resync(); }); await near(); await go(30); s = await S();
  L.ok(s.tray, 'winning the fourth re-arms it: tray up ' + s.sub);
  // 4th placed then immediately try to take one back / place again
  await tap('.ct-tile[data-obj="horn"]'); await tap('.ct-slot[data-i="0"]'); await tap('.ct-tile[data-obj="horn"]'); await go(2);
  s = await S(); L.ok(s.placed.join() === 'compass,lens,tooth,horn', 'after the fourth: no take-back, no double place ' + s.placed);
  await go(150); s = await S(); const st = await page.evaluate(() => __dive.story.ch2.s);
  L.ok(st.wrong === 1 && st.held.length === 0 && !s.tray, 'wrong order checked once: ' + JSON.stringify(st) + ' tray ' + s.tray);
  // the hold: penguin still while the tray is up
  await context.close(); L.summary('TRAY');
};
