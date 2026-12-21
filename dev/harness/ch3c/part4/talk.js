// Part 4 exit: one thumb can talk; talking never moves the camera or the penguin.
// - within 6 m a mark shows and BUBBLE reads TALK; beyond, neither;
// - a real touch on the mark, a real touch on BUBBLE and the E key each open the card; no stick appears, and the
//   penguin (pos, yaw, pitch) and the camera are where they were; TALK costs no air and blows no ring;
// - BUBBLE alone reads the whole card and shuts it (one thumb); the X shuts it; the marks hide while a card is up;
// - the hello fires once near the pier, never again after a reload; a tapped rider reins in beside you.
// node harness.js ch3c/part4/talk.js [--mobile]
const L = require('./lib.js');
module.exports = async (page, h) => {
  const mobile = process.argv.includes('--mobile');
  if (!mobile) await page.setViewportSize({ width: 844, height: 390 });
  const tap = async (x, y) => (mobile ? page.touchscreen.tap(x, y) : page.mouse.click(x, y));
  const centre = (sel) => page.evaluate((sel) => { const r = document.querySelector(sel).getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2, r.width, r.height]; }, sel);
  const snap = () => page.evaluate(() => { const d = window.__dive, P = d.P; return { p: [P.pos.x, P.pos.y, P.pos.z, P.yaw, P.pitch], cam: [...d.camera.matrixWorld.elements], air: P.air, cd: P.bubbleCd, stick: getComputedStyle(document.getElementById('stick')).opacity, stick2: getComputedStyle(document.getElementById('stick2')).opacity, moving: d.input.state.moving, t: d.G.time }; });
  const delta = (a, b) => Math.max(...a.p.map((v, i) => Math.abs(v - b.p[i])), ...a.cam.map((v, i) => Math.abs(v - b.cam[i])));
  const settle = async () => { await page.waitForTimeout(2500); };

  // ---- the hello: once, near the pier ----
  await L.gotoWV(page, h);
  await L.dive(page);
  let s = await L.st(page);
  L.check('at the spawn: no card, BUBBLE reads BUBBLE, no mark', !s.open && s.btn === 'BUBBLE' && s.word === null && s.marks.length === 0, JSON.stringify(s));
  const ha = await L.who(page, 'hattie');
  await L.put(page, ha.ax, -0.35, ha.az - 22, 0);
  s = await L.st(page);
  L.check('22 m from Ma Hattie: still no card', !s.open && !s.talked.includes('hello'), JSON.stringify(s));
  await L.put(page, ha.ax, -0.35, ha.az - 11, 0);
  s = await L.st(page); let c = await L.card(page);
  L.check('near the pier: Ma Hattie\'s hello opens by itself', s.open && s.kind === 'hello' && c && c.title === 'Ma Hattie Marlow' && /Tom Finley sent you/.test(c.text) && s.talked.includes('hello') && s.talked.includes('hattie'), JSON.stringify({ s, c }));
  L.check('11 m off: no mark, BUBBLE reads BUBBLE (out of talking range)', s.marks.length === 0 && s.btn === 'BUBBLE', JSON.stringify(s));
  // shut it with the X (a real touch)
  { const [x, y] = await centre('#story-x'); await tap(x, y); await page.waitForTimeout(200); }
  s = await L.st(page);
  L.check('the X shuts the card', !s.open, JSON.stringify(s));
  await L.put(page, ha.ax, -0.35, ha.az - 30, 0); await L.put(page, ha.ax, -0.35, ha.az - 11, 0); await L.run(page, 3);
  s = await L.st(page);
  L.check('swimming off and back: the hello does not open again', !s.open, JSON.stringify(s));

  // ---- in range: the mark and the word ----
  await L.put(page, ha.ax, -0.35, ha.az - 6.6, 0);
  s = await L.st(page);
  L.check('6.6 m off: no mark, no word', s.marks.length === 0 && s.word === null, JSON.stringify(s));
  await L.put(page, ha.ax, -0.35, ha.az - 4, 0);
  s = await L.st(page);
  L.check('4 m off: her speech mark shows and BUBBLE reads TALK', s.marks.length === 1 && s.marks[0] === 'Talk to Ma Hattie Marlow' && s.btn === 'TALK' && s.word === 'TALK', JSON.stringify(s));
  const lab = await page.evaluate(() => document.getElementById('btnB').getAttribute('aria-label'));
  L.check('BUBBLE\'s label says Talk', lab === 'Talk', lab);

  // ---- a real touch on the mark: the card opens; nothing moved; no stick ----
  await settle();
  const a0 = await snap(); await page.waitForTimeout(500); const a1 = await snap();
  const drift = delta(a0, a1);
  const mk = await centre('#ch3-marks .ch3-mark:not(.hidden)');
  L.check('the mark is 44 px or more and on the screen', mk[2] >= 44 && mk[3] >= 44 && mk[0] > 22 && mk[1] > 22, JSON.stringify(mk));
  await tap(mk[0], mk[1]); await page.waitForTimeout(500);
  const a2 = await snap(); s = await L.st(page); c = await L.card(page);
  L.check('a touch on the mark opens her card', s.open && s.speaker === 'hattie' && c && c.title === 'Ma Hattie Marlow', JSON.stringify({ s, c }));
  L.check('the touch moved neither the penguin nor the camera (still as before, drift ' + drift.toExponential(1) + ')', delta(a1, a2) <= drift + 1e-6 && a2.t > a1.t, `moved ${delta(a1, a2).toExponential(2)}`);
  L.check('no stick appeared, nothing is "moving"', a2.stick === '0' && a2.stick2 === '0' && !a2.moving, JSON.stringify([a2.stick, a2.stick2, a2.moving]));
  L.check('the marks hide while the card is up', s.marks.length === 0, JSON.stringify(s.marks));
  // one thumb: BUBBLE (TALK) turns the pages and shuts the card; no ring, no air spent
  const seen = [c.text];
  const bb = await centre('#btnB');
  for (let i = 0; i < 3; i++) { await tap(bb[0], bb[1]); await page.waitForTimeout(350); c = await L.card(page); seen.push(c && c.text); }
  L.check('TALK turns the pages: all four of the hello, in order', seen.length === 4 && /Tom Finley sent you/.test(seen[0]) && /tide dragged in/.test(seen[1]) && /catch your own/.test(seen[2]) && /Dusty down at the Wet Barn/.test(seen[3]), JSON.stringify(seen.map((t) => t && t.slice(0, 30))));
  await tap(bb[0], bb[1]); await page.waitForTimeout(350);
  const a3 = await snap(); s = await L.st(page);
  L.check('TALK on the last page shuts the card', !s.open, JSON.stringify(s));
  L.check('talking blew no bubble ring and cost no air', a3.cd === 0 && a3.air >= a2.air - 1e-6, JSON.stringify({ cd: a3.cd, air: [a2.air, a3.air] }));
  L.check('and still nothing has moved', delta(a2, a3) <= drift + 1e-6, `moved ${delta(a2, a3).toExponential(2)}`);

  // ---- a real touch on BUBBLE opens it; the card's own buttons work ----
  await tap(bb[0], bb[1]); await page.waitForTimeout(350);
  s = await L.st(page);
  L.check('a touch on BUBBLE (TALK) opens her card', s.open && s.speaker === 'hattie', JSON.stringify(s));
  { const nb = await centre('#ch3-nav [data-go="1"]'); L.check('the card\'s next button is 44 px or more', nb[2] >= 44 && nb[3] >= 44, JSON.stringify(nb)); await tap(nb[0], nb[1]); await page.waitForTimeout(250); }
  c = await L.card(page);
  L.check('the card\'s own arrow turns the page', c && /tide dragged in/.test(c.text), c && c.text.slice(0, 40));
  { const [x, y] = await centre('#story-x'); await tap(x, y); await page.waitForTimeout(200); }

  // ---- the E key ----
  await page.keyboard.press('KeyE'); await page.waitForTimeout(350);
  s = await L.st(page); const a4 = await snap();
  L.check('E opens her card', s.open && s.speaker === 'hattie', JSON.stringify(s));
  L.check('E moved nothing', delta(a3, a4) <= drift + 1e-6, `moved ${delta(a3, a4).toExponential(2)}`);
  for (let i = 0; i < 4; i++) { await page.keyboard.press('KeyE'); await page.waitForTimeout(250); }
  s = await L.st(page);
  L.check('E reads it through and shuts it', !s.open, JSON.stringify(s));

  // ---- a rider: tap their mark and they rein in alongside; you are not moved ----
  // (before any dive below 1.6 m: a penguin that has dived floats upright at the top and bobs on the waves)
  const ab = await L.who(page, 'abe');
  await L.put(page, ab.x + 2, -0.35, ab.z - 3, 0, 0, 30);
  await settle();
  s = await L.st(page);
  L.check('a rider in range shows a mark and TALK', s.marks.includes('Talk to Little Abe Sprocket') && s.btn === 'TALK', JSON.stringify(s));
  const r0 = await snap(); await page.waitForTimeout(400); const r1 = await snap(); const rd = delta(r0, r1);
  const am = await page.evaluate(() => { const b = [...document.querySelectorAll('#ch3-marks .ch3-mark:not(.hidden)')].find((b) => /Abe/.test(b.getAttribute('aria-label'))); const r = b.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; });
  await tap(am[0], am[1]); await page.waitForTimeout(2500);
  const r2 = await snap(); s = await L.st(page); c = await L.card(page);
  const ab2 = await L.who(page, 'abe');
  const gap = Math.hypot(ab2.x - r2.p[0], ab2.z - r2.p[2]);
  L.check('his card opens with his line', s.speaker === 'abe' && c && c.title === 'Little Abe Sprocket' && /gonna win next year/.test(c.text), JSON.stringify({ s, c }));
  L.check('he has reined in alongside (within 3.5 m) and stays', gap < 3.5, `gap ${gap.toFixed(2)} m`);
  L.check('you and the camera were not moved by it', delta(r1, r2) <= rd + 1e-6, `moved ${delta(r1, r2).toExponential(2)} (drift ${rd.toExponential(1)})`);
  await page.waitForTimeout(1500);
  const ab3 = await L.who(page, 'abe');
  L.check('he waits while the card is open', Math.hypot(ab3.x - ab2.x, ab3.z - ab2.z) < 0.4, Math.hypot(ab3.x - ab2.x, ab3.z - ab2.z).toFixed(2));
  await page.keyboard.press('KeyE'); await L.run(page, 12);
  await page.evaluate(() => window.__ch3.parts.story.hide());
  const ab4 = await L.who(page, 'abe'); s = await L.st(page);
  L.check('the card shut, he rides on', !s.open && Math.hypot(ab4.x - ab3.x, ab4.z - ab3.z) > 3, Math.hypot(ab4.x - ab3.x, ab4.z - ab3.z).toFixed(2));

  // ---- out of range, BUBBLE is the bubble ring again ----
  await L.put(page, ha.ax, -3, ha.az - 20, 0); await L.run(page, 0.3);
  const b0 = await snap();
  await tap(bb[0], bb[1]); await page.waitForTimeout(300);
  const b1 = await snap(); s = await L.st(page);
  L.check('out of range BUBBLE blows a ring as ever (cooldown, air spent, no card)', b1.cd > 0 && b1.air < b0.air - 2 && !s.open && s.btn === 'BUBBLE', JSON.stringify({ cd: b1.cd, air: [b0.air, b1.air], s }));

  // ---- after a reload: no hello again; her card is there for a tap ----
  await page.reload(); await L.ready(page); await page.waitForTimeout(300);
  await L.dive(page);
  await L.put(page, ha.ax, -0.35, ha.az - 11, 0); await L.run(page, 4);
  s = await L.st(page);
  L.check('after a reload the hello never opens again', !s.open && s.talked.includes('hello'), JSON.stringify(s));
  await L.put(page, ha.ax, -0.35, ha.az - 4, 0);
  await page.keyboard.press('KeyE'); await page.waitForTimeout(300);
  c = await L.card(page);
  L.check('but she says it again if asked', c && /Tom Finley sent you/.test(c.text), c && c.text.slice(0, 40));
  L.summary(h);
};
