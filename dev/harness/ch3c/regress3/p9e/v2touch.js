// verify2 --mobile (landscape phone, touch only): the left thumb (CDP touch) swims you at s6 on its ledge top; let go, you
// glide to rest, it comes 1.5 s after you are still (not while the thumb still pushes you on); the pip. Old Wanderer by
// thumb: LEAVE HER by a real tap on BUBBLE, the kid's card, closed with a tap on its Next/Close. Then a tap on TALK by
// Hollis gives it, read on by tapping the card's Next arrow.
const L = require('../../part9/verify2/v2lib.js');
module.exports = async (page, h) => {
  const { check } = L;
  await page.setViewportSize({ width: 844, height: 390 });
  await L.gotoWV(page, h, L.seedV('done', { done: true, derbyWon: true, talked: ['ending', 'tip-board'] }));
  await L.dive(page, 'snorkel'); await L.v2(page);
  const cdp = await page.context().newCDPSession(page);
  const touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y, id]) => ({ x, y, id, radiusX: 4, radiusY: 4, force: 1 })) });
  const sample = () => page.evaluate(() => { const d = window.__dive, sn = window.__ch3.parts.snails.state(); return { t: d.G.time, v: d.P.vel.length(), dwell: sn.dwell, target: sn.target, carried: sn.carried.slice(), wanderer: sn.wanderer, word: sn.word, reach: window.__ch3.parts.snails.reach('s6') }; });
  // 3.5 m off s6, a little above it, facing it
  const st0 = await page.evaluate(() => { const d = window.__dive, P = d.P, sn = window.__ch3.parts.snails, c = sn.centre('s6'); const x = c.x - 3.5, z = c.z, y = c.y + 0.35; for (let i = 0; i < 10; i++) { P.pos.set(x, y, z); P.vel.set(0, 0, 0); P.yaw = Math.atan2(c.x - x, c.z - z); P.pitch = -0.08; d.step(1 / 30); } return { x, y, z }; });
  // thumb forward, held: swim in; keep pushing past it a moment (while pushed, it must not come)
  await touch('touchStart', [[150, 250, 1]]); await touch('touchMove', [[150, 205, 1]]);
  let s = await sample(), k = 0, pushedNear = 0;
  while (k++ < 120 && s.reach > 0.9) { await page.waitForTimeout(40); s = await sample(); }
  for (let j = 0; j < 6; j++) { await page.waitForTimeout(40); s = await sample(); if (s.reach < 1.2 && s.v >= 0.3) pushedNear++; }
  const whilePushed = s.carried.includes('s6');
  console.log('pushed: k', k, 'reach', s.reach.toFixed(2), 'v', s.v.toFixed(2), 'pushedNear', pushedNear);
  await touch('touchEnd', []);
  await L.gwait(page, 2.5);
  // a second go, as a child would: from 3.5 m back, thumb on, let go about 2 m out, glide in (a nudge if short)
  await page.evaluate(() => { const d = window.__dive, P = d.P, sn = window.__ch3.parts.snails, c = sn.centre('s6'); const x = c.x - 3.5, z = c.z, y = c.y + 0.35; P.pos.set(x, y, z); P.vel.set(0, 0, 0); P.yaw = Math.atan2(c.x - x, c.z - z); P.pitch = -0.08; });
  await touch('touchStart', [[150, 250, 1]]); await touch('touchMove', [[150, 215, 1]]);
  s = await sample(); k = 0;
  while (k++ < 120 && s.reach > 2.0) { await page.waitForTimeout(25); s = await sample(); }
  await touch('touchEnd', []);
  console.log('let go at reach', s.reach.toFixed(2), 'v', s.v.toFixed(2));
  // let go: glide to rest; it comes 1.5 s after still
  const seq = [];
  for (let j = 0; j < 120; j++) { await L.gwait(page, 0.05); s = await sample(); seq.push([+s.t.toFixed(2), +s.v.toFixed(2), s.dwell, s.target, +s.reach.toFixed(2)]); if (s.carried.includes('s6')) break; }
  const tGot = seq.length ? seq[seq.length - 1][0] : null;
  const firstStill = seq.find((q) => q[1] < 0.3 && q[3] === 's6');
  console.log('touch seq (t, v, dwell, target)', JSON.stringify(seq.filter((_, i) => i % 3 === 0)));
  check('thumb at it: while still pushed on past it, it does not come', !whilePushed, `pushed near ${pushedNear} samples`);
  check('let go: you glide to rest by it and it comes about 1.5 s after (1.3..1.9 s from the first still sample)', s.carried.includes('s6') && firstStill && tGot - firstStill[0] >= 1.3 && tGot - firstStill[0] <= 1.9, firstStill ? (tGot - firstStill[0]).toFixed(2) : 'never still');
  check('the snail pip shows (touch)', await page.evaluate(() => !document.getElementById('ch3-snail-pips').classList.contains('hidden')));
  await page.screenshot({ path: __dirname + '/shots/t-pip.png' });
  // Old Wanderer: placed beside her; LEAVE HER by a real tap on BUBBLE
  await page.evaluate(() => { const B = window.__b, P = window.__dive.P, sn = window.__ch3.parts.snails, a = B.spotFor('s8'), c = sn.centre('s8'); P.pos.set(a.x, a.y, a.z); P.vel.set(0, 0, 0); P.yaw = Math.atan2(c.x - a.x, c.z - a.z); });
  for (let j = 0; j < 60; j++) { await L.gwait(page, 0.1); s = await sample(); if (s.word === 'LEAVE HER') break; }
  const btn = await page.evaluate(() => { const b = document.getElementById('btnB'), r = b.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2, t: b.textContent.trim(), w: r.width }; });
  check('by Old Wanderer, still: found, BUBBLE reads LEAVE HER (touch)', s.wanderer && /LEAVE HER/.test(btn.t), JSON.stringify(btn));
  await page.touchscreen.tap(btn.x, btn.y); await page.waitForTimeout(400);
  let c = await L.card(page);
  check('a tap on LEAVE HER: the kid\'s line', c && /^(Pip|Tumble)$/.test(c.title) && c.text.trim() === '"That one\'s a mama, she lives here!"', JSON.stringify(c));
  await page.screenshot({ path: __dirname + '/shots/t-leave.png' });
  const nx = await page.evaluate(() => { const r = document.querySelector('#ch3-nav [data-go="1"]').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
  await page.touchscreen.tap(nx.x, nx.y); await page.waitForTimeout(300);
  check('a tap on Close shuts it', !(await L.card(page)));
  // to Hollis (at the top), TALK by a tap, read on with taps on Next
  await page.evaluate(() => { const B = window.__b, P = window.__dive.P, f = window.__ch3.parts.cowboys.folk.hollis; for (let i = 0; i < 10; i++) { P.pos.set(f.pos.x + 2.2, -2.0, f.pos.z - 0.5); P.vel.set(0, 0, 0); window.__dive.step(1 / 30); } B.swim({ x: f.pos.x + 2.2, y: -0.25, z: f.pos.z - 0.5 }, 0.8, 0.3, 5); P.yaw = Math.atan2(f.pos.x - P.pos.x, f.pos.z - P.pos.z); B.wait(1, 0); });
  await page.waitForTimeout(300);
  const tb = await page.evaluate(() => { const b = document.getElementById('btnB'), r = b.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2, t: b.textContent.trim() }; });
  check('by Hollis: BUBBLE reads TALK', /TALK/.test(tb.t), tb.t);
  const sh0 = (await L.S(page)).shells;
  await page.touchscreen.tap(tb.x, tb.y); await page.waitForTimeout(400);
  const seen = [];
  for (let j = 0; j < 12; j++) { c = await L.card(page); if (!c) break; seen.push(c.title); const r = await page.evaluate(() => { const r = document.querySelector('#ch3-nav [data-go="1"]').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }); await page.touchscreen.tap(r.x, r.y); await page.waitForTimeout(300); }
  s = await L.S(page);
  console.log('pages by tap', JSON.stringify(seen));
  check('TALK by tap gives it: Gumdrop, +5, read to the end by taps', seen.includes('Gumdrop') && s.shells === sh0 + 5 && s.given.join() === 's6' && !s.open, JSON.stringify({ seen, d: s.shells - sh0 }));
  await page.screenshot({ path: __dirname + '/shots/t-after.png' });
  L.summary(h);
};
