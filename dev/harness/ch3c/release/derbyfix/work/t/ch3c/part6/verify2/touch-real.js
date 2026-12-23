// verify2 (--mobile): real touches only (CDP touch events, through input.js), game stepped by hand between them.
//  1. taming with the RIGHT thumb alone: each tell, a drag on the right half the way to lean, let go; tamed?
//  2. naming by a tap; riding: the left thumb up = go, a second finger on the right = steer (two fingers, never three)
//  3. the stall jobs with ONE thumb: tap BUBBLE (FEED), hold BUBBLE 2 s (BRUSH), tap the bed's mark (BEDDING)
// node harness.js ch3c/part6/verify2/touch-real.js --mobile
const L = require('./vlib.js');
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  const vp = page.viewportSize();
  console.log('viewport', JSON.stringify(vp));
  await L.boot(page, h, L.seed6('catch', { trust: 0 }));
  const cdp = await page.context().newCDPSession(page);
  // stop the game's own frame loop: only our ticks move the game (deterministic between touches); we render for shots
  await L.ev(page, () => { window.__raf0 = window.requestAnimationFrame; window.requestAnimationFrame = () => 0; });
  await page.waitForTimeout(300);
  const snap = async (n) => { await L.ev(page, () => window.__dive.ink.render()); await page.screenshot({ path: __dirname + '/shots/' + n }); };
  const T = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts });
  const tick = (n) => L.ev(page, (n) => { for (let i = 0; i < n; i++) window.__b.tick(); }, n);
  let maxTouches = 0; const track = (pts) => { maxTouches = Math.max(maxTouches, pts.length); return pts; };
  const R1 = { x: Math.round(vp.width * 0.72), y: Math.round(vp.height * 0.5), id: 2 }, L1 = { x: Math.round(vp.width * 0.2), y: Math.round(vp.height * 0.7), id: 1 };
  // 1. taming: the right thumb only
  await L.ev(page, () => { const d = window.__dive, P = d.P, B = window.__b, c = window.__ch3, p = c.parts, C = c.C; const w = p.stallion.wild[2], wd = C.L.weeds[1]; w.pos.set(wd.x + 4, Math.max(-3, wd.floor + 1.4), wd.z); for (let i = 0; i < 20; i++) { P.pos.set(w.pos.x - 3, w.pos.y + 0.5, w.pos.z); P.vel.set(0, 0, 0); B.tick(); } c.ch3.setStep('tame'); p.tame.start(w, {}); });
  const DIR = { left: [1, 0], right: [-1, 0], breach: [0, 1], dive: [0, -1] };
  let tamed = false, bucks = 0, goods = 0, judges = [];
  for (let k = 0; k < 120 && !tamed; k++) {
    const s = await L.ev(page, () => { const B = window.__b, t = window.__ch3.parts.tame; let n = 0; while (t.busy && !(t.state === 'tell' && t.phaseT >= 0.4) && t.state !== 'naming' && n++ < 400) B.tick(); return { st: t.state, buck: t.buck, busy: t.busy, lean: t.lean }; });
    if (!s.busy || s.st === 'naming') { tamed = s.st === 'naming'; break; }
    const [dx, dy] = DIR[s.buck];
    await T('touchStart', track([R1])); await tick(1);
    for (let q = 1; q <= 3; q++) { await T('touchMove', [{ ...R1, x: R1.x + dx * 18 * q, y: R1.y - dy * 18 * q }]); await tick(1); }
    const ln = await L.ev(page, () => window.__ch3.parts.tame.lean);
    await tick(10); await T('touchEnd', []); await tick(1);
    const j = await L.ev(page, () => { const lg = window.__ch3.parts.tame.log; const l = [...lg].reverse().find((x) => x.ev === 'judge'); return l; }); if (bucks < 3) console.log('judge', JSON.stringify(j), JSON.stringify(s));
    bucks++; if (j && j.good) goods++; judges.push((j && j.good ? 'G' : 'x') + s.buck[0] + `(${ln.x.toFixed(1)},${ln.y.toFixed(1)})`);
  }
  const tm = await L.ev(page, () => { const t = window.__ch3.parts.tame; return { state: t.state, trust: t.trust, inputs: document.querySelectorAll('input,textarea,[contenteditable="true"]').length }; });
  console.log('tame', bucks, goods, judges.join(' '), JSON.stringify(tm));
  L.check('taming with the right thumb alone: every lean judged good, tamed', tamed && goods === bucks, `${goods}/${bucks} ${JSON.stringify(tm)}`);
  await tick(50);
  await snap('touch-names.png');
  await page.tap('#ch3-name-pick button:nth-child(1)'); await tick(5);
  const named = await L.ev(page, () => ({ step: window.__ch3.ch3.s.step, riding: window.__ch3.parts.ride.riding, open: window.__ch3.parts.story.open, toast: [...document.querySelectorAll('#toasts > *, .toast')].map((t) => t.textContent).join('|') }));
  console.log('named', JSON.stringify(named));
  L.check('a tap on a name: named, riding', named.step === 'rideback' && named.riding, JSON.stringify(named));
  // 2. riding with two fingers
  await tick(30);
  const y0 = await L.ev(page, () => ({ yaw: window.__ch3.parts.ride.yaw, x: window.__ch3.parts.ride.h.pos.x, z: window.__ch3.parts.ride.h.pos.z }));
  await T('touchStart', track([L1])); await tick(1);
  for (let q = 1; q <= 4; q++) { await T('touchMove', [{ ...L1, y: L1.y - 16 * q }]); await tick(1); }
  await tick(90);
  const go = await L.ev(page, () => ({ sp: window.__ch3.parts.ride.speed, yaw: window.__ch3.parts.ride.yaw }));
  await T('touchStart', track([{ ...L1, y: L1.y - 64 }, R1])); await tick(1);
  for (let q = 1; q <= 4; q++) { await T('touchMove', [{ ...L1, y: L1.y - 64 }, { ...R1, x: R1.x + 16 * q }]); await tick(1); }
  await tick(30);
  const st = await L.ev(page, () => ({ sp: window.__ch3.parts.ride.speed, yaw: window.__ch3.parts.ride.yaw }));
  await T('touchEnd', []); await tick(30);
  console.log('ride', JSON.stringify({ y0, go, st, maxTouches }));
  L.check('left thumb up: it goes at 9 m/s', go.sp > 8.9, go.sp);
  L.check('a second finger right: it steers right (yaw falls) while still going', st.yaw < go.yaw - 0.5 && st.sp > 7, JSON.stringify([go, st]));
  // 3. the stall jobs with one thumb (the stallion in its stall; you at the stall front)
  await L.ev(page, () => { const d = window.__dive, P = d.P, B = window.__b, c = window.__ch3, p = c.parts, R = p.ride; if (R.mounted) R.dismount('t'); c.ch3.setStep('care'); R.place('stall'); const J = p.care.jobPoint; for (let i = 0; i < 30; i++) { P.pos.copy(J); P.vel.set(0, 0, 0); P.yaw = Math.PI / 2; B.tick(); } });
  const btn = await page.locator('#btnB').boundingBox();
  const B1 = { x: Math.round(btn.x + btn.width / 2), y: Math.round(btn.y + btn.height / 2), id: 3 };
  const word = () => L.ev(page, () => window.__ch3.C.act.word);
  const w0 = await word();
  await T('touchStart', track([B1])); await tick(2); await T('touchEnd', []); await tick(100);
  const w1 = await word();
  await snap('touch-brush-before.png');
  await T('touchStart', track([B1])); await tick(30);
  const mid = await L.ev(page, () => ({ brush: window.__ch3.parts.care.done.brush, ring: document.getElementById('btnB').classList.contains('ch3-holding') }));
  await snap('touch-brush-holding.png');
  await tick(33); await T('touchEnd', []); await tick(3);
  const w2 = await word();
  const mk = await L.ev(page, () => { const m = [...document.querySelectorAll('#ch3-marks .ch3-mark:not(.hidden)')]; return m.map((b) => { const r = b.getBoundingClientRect(); return { l: b.getAttribute('aria-label'), x: r.x + r.width / 2, y: r.y + r.height / 2, w: r.width }; }); });
  console.log('marks', JSON.stringify(mk));
  const bedMark = mk.find((m) => /bedding/i.test(m.l));
  if (bedMark) { await T('touchStart', track([{ x: Math.round(bedMark.x), y: Math.round(bedMark.y), id: 4 }])); await tick(2); await T('touchEnd', []); await tick(5); }
  const done = await L.ev(page, () => ({ ...window.__ch3.parts.care.done, step: window.__ch3.ch3.s.step, title: document.getElementById('story-title').textContent, open: window.__ch3.parts.story.open }));
  console.log('jobs', w0, w1, JSON.stringify(mid), w2, JSON.stringify(done));
  await snap('touch-saddle-card.png');
  L.check('one thumb: tap BUBBLE = FEED; BUBBLE then reads BRUSH', w0 === 'FEED' && w1 === 'BRUSH', `${w0} ${w1}`);
  L.check('one thumb: hold BUBBLE 1 s: not yet (the hold ring shows); 2 s: brushed', !mid.brush && mid.ring && done.brush, JSON.stringify(mid));
  L.check('one thumb: tap the bed mark = fresh bedding (a 44 px+ target)', !!bedMark && bedMark.w >= 44 && done.bed, JSON.stringify(bedMark));
  L.check('all three: the saddle card, step mend', done.open && done.title === 'Saddle and bridle' && done.step === 'mend', JSON.stringify(done));
  L.check('never more than two fingers at once', maxTouches <= 2, maxTouches);
  L.summary(h);
};
