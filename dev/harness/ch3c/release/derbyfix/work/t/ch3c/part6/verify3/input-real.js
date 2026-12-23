// verify3: REAL input only (no state pokes for the verbs). --mobile: two-finger touch through CDP (left thumb, right
// thumb, the DASH/BUBBLE buttons, the hop-on pill): ride, steer, gallop, tilt to dive, hop off; lean through a few bucks
// with the right thumb; the three stall jobs with ONE finger (tap BUBBLE, hold BUBBLE 2 s, tap BUBBLE / the bed's mark).
// Desktop: the doc's keys (W/S, A/D, arrows, Space, Q, E/Shift, 1/2/3). Positions are set by the test; verbs are real.
const L = require('./vlib.js');
const MOB = process.argv.includes('--mobile');
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await L.boot(page, h, L.seed6('mend', { talked: ['hello', 'hattie', 'dusty', 'fed', 'brushed', 'bedded', 'saddled', 'tip-tame'] }, L.STAL('Pickle', 'coral', 1)));
  const cdp = MOB ? await page.context().newCDPSession(page) : null;
  const touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y, id]) => ({ x, y, id, radiusX: 4, radiusY: 4, force: 1 })) });
  const center = (sel) => page.evaluate((sel) => { const r = document.querySelector(sel).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2, r.width, r.height]; }, sel);
  const S = () => L.ev(page, () => { const R = window.__ch3.parts.ride; return { mode: R.mode, speed: +R.speed.toFixed(2), yaw: +R.yaw.toFixed(2), pips: R.pips, gallop: R.gallop, y: +R.h.pos.y.toFixed(2) }; });
  const tap = async (sel, holdMs = 80) => { const [x, y] = await center(sel); if (MOB) { await touch('touchStart', [[x, y, 7]]); await page.waitForTimeout(holdMs); await touch('touchEnd', []); } else { await page.mouse.move(x, y); await page.mouse.down(); await page.waitForTimeout(holdMs); await page.mouse.up(); } };
  // wait in GAME time (headless frames are slow and capped at 0.05 s each, so wall time undercounts the game)
  const gwait = async (sec) => { const t0 = await page.evaluate(() => window.__dive.G.time); await page.waitForFunction((t) => window.__dive.G.time >= t, t0 + sec, { polling: 30, timeout: 180000 }); };
  const lane = { x: -120, z: -108, yaw: 0 };
  // the stallion by you, at the lane's start
  await L.ev(page, (lane) => { const d = window.__dive, P = d.P, B = window.__b, R = window.__ch3.parts.ride; P.pos.set(lane.x, -0.3, lane.z); P.yaw = lane.yaw; P.vel.set(0, 0, 0); for (let i = 0; i < 4; i++) B.tick(); R.place('near'); R.h.pos.set(lane.x + 2.2, -0.5, lane.z); for (let i = 0; i < 10; i++) B.tick(); }, lane);
  await page.waitForTimeout(600);
  const pillShown = await page.evaluate(() => !document.getElementById('ch3-mount').classList.contains('hidden'));
  const pillBox = await center('#ch3-mount');
  L.check('the hop-on pill shows by your stallion, 44 px+', pillShown && pillBox[2] >= 44 && pillBox[3] >= 44, JSON.stringify(pillBox));
  if (MOB) await tap('#ch3-mount'); else await page.keyboard.press('KeyQ');
  await page.waitForTimeout(1500);
  let s = await S();
  L.check(`hop on with ${MOB ? 'a tap on the pill' : 'Q'}`, s.mode === 'ridden', JSON.stringify(s));
  // go: left thumb up (or W), 3 s
  let s0 = await S(), top = 0;
  if (MOB) { await touch('touchStart', [[150, 300, 1]]); await touch('touchMove', [[150, 220, 1]]); }
  else await page.keyboard.down('KeyW');
  for (let i = 0; i < 12; i++) { await gwait(0.25); const q = await S(); top = Math.max(top, q.speed); }
  L.check(`it goes with ${MOB ? 'the left thumb' : 'W'} (up to 9 m/s)`, top > 8.5, `top ${top}`);
  // steer: right thumb right (or D), while the left thumb holds
  s0 = await S();
  if (MOB) { await touch('touchMove', [[150, 220, 1], [640, 250, 2]]); await touch('touchMove', [[150, 220, 1], [700, 250, 2]]); }
  else await page.keyboard.down('KeyD');
  await gwait(1.0);
  s = await S();
  if (!MOB) await page.keyboard.up('KeyD');
  L.check(`it steers with ${MOB ? 'the right thumb' : 'D'} (two fingers at once)`, Math.abs(s.yaw - s0.yaw) > 0.5 && s.speed > 6, `${s0.yaw} -> ${s.yaw}, speed ${s.speed}`);
  if (MOB) await touch('touchEnd', [[150, 220, 1]]);   // (the right thumb lifts; the left stays)
  // gallop: DASH (a third finger) or Space
  s0 = await S();
  if (MOB) { const [bx, by] = await center('#btnA'); await touch('touchStart', [[150, 220, 1], [bx, by, 3]]); await page.waitForTimeout(120); await touch('touchEnd', [[150, 220, 1]]); }
  else await page.keyboard.press('Space');
  let g = 0, gp = 3; for (let i = 0; i < 8; i++) { await page.waitForTimeout(100); const q = await S(); g = Math.max(g, q.speed); gp = Math.min(gp, q.pips); }
  L.check(`it gallops with ${MOB ? 'DASH' : 'Space'} (a pip used, faster than cruise)`, gp < s0.pips && g > 10, `pips ${s0.pips} -> ${gp}, top ${g}`);
  // tilt down to dive: right thumb down (or the down arrow); then let go
  if (MOB) { await touch('touchStart', [[150, 220, 1], [640, 250, 2]]); await touch('touchMove', [[150, 220, 1], [640, 290, 2]]); await touch('touchMove', [[150, 220, 1], [640, 330, 2]]); }
  else await page.keyboard.down('ArrowDown');
  let lo = 0; for (let i = 0; i < 10; i++) { await gwait(0.2); lo = Math.min(lo, (await S()).y); }
  if (MOB) await touch('touchEnd', [[150, 220, 1]]); else { await page.keyboard.up('ArrowDown'); }
  L.check(`it dives when you tilt down (${MOB ? 'right thumb' : 'down arrow'})`, lo < -1.2, `lowest ${lo}`);
  if (MOB) { await touch('touchEnd', []); } else await page.keyboard.up('KeyW');
  for (let i = 0; i < 24 && (s = await S()).y < -0.75; i++) await gwait(0.5);
  L.check('let go: it brings you back up to the top (within 12 s, from wherever the dive went)', s.y > -0.75, JSON.stringify(s));
  // hop off: pill or Q
  if (MOB) await tap('#ch3-mount'); else await page.keyboard.press('KeyQ');
  await page.waitForTimeout(800);
  s = await S();
  L.check(`hop off with ${MOB ? 'the pill' : 'Q'}`, s.mode !== 'ridden' && s.mode !== 'hop', JSON.stringify(s));
  // ---- taming: lean with the right thumb (or the keys) against a few bucks ----
  await L.ev(page, () => {
    const d = window.__dive, P = d.P, B = window.__b, c3 = window.__ch3, p = c3.parts, C = c3.C, S2 = p.stallion;
    const W = C.L.weeds[1], hs = S2.wild[1]; S2.claim(hs, 'tame'); hs.pos.set(W.x + 2, -1.6, W.z);
    P.pos.set(hs.pos.x, -0.4, hs.pos.z - 1.5); P.yaw = 0; for (let i = 0; i < 4; i++) B.tick();
    c3.ch3.setStep('tame'); c3.ch3.patch({ trust: 0 }); p.tame.log.length = 0; p.tame.start(hs, {});
  });
  const LEANK = { left: MOB ? [90, 0] : 'KeyD', right: MOB ? [-90, 0] : 'KeyA', breach: MOB ? [0, -90] : 'KeyW', dive: MOB ? [0, 90] : 'KeyS' };
  const LEANK2 = { left: 'ArrowRight', right: 'ArrowLeft', breach: 'ArrowUp', dive: 'ArrowDown' };
  let leaned = 0;
  for (let k = 0; k < 8; k++) {
    const st = await page.waitForFunction(() => { const t = window.__ch3.parts.tame; return t.busy && t.state === 'tell' && t.phaseT > 0.05 ? t.buck : (!t.busy ? 'gone' : false); }, null, { timeout: 15000, polling: 16 }).then((h) => h.jsonValue()).catch(() => 'timeout');
    if (st === 'gone' || st === 'timeout') break;
    if (MOB) { const [dx, dy] = LEANK[st]; await touch('touchStart', [[640, 220, 5]]); await touch('touchMove', [[640 + dx * 0.5, 220 + dy * 0.5, 5]]); await touch('touchMove', [[640 + dx, 220 + dy, 5]]); await page.waitForTimeout(500); await touch('touchEnd', []); }
    else { const key = k % 2 ? LEANK2[st] : LEANK[st]; await page.keyboard.down(key); await page.waitForTimeout(450); await page.keyboard.up(key); }
    leaned++;
    await page.waitForFunction(() => window.__ch3.parts.tame.state !== 'tell', null, { timeout: 5000, polling: 16 }).catch(() => {});
  }
  const tl = await L.ev(page, () => window.__ch3.parts.tame.log.filter((l) => l.ev === 'judge').map((l) => (l.good ? 'G' : l.wrong ? 'W' : '-') + l.buck[0]).join(' '));
  const goods = (tl.match(/G/g) || []).length, judged = tl.split(' ').filter(Boolean).length;
  L.check(`taming: real ${MOB ? 'right-thumb drags' : 'key presses (A/D/W/S and the arrows)'} lean against the bucks (most judged good)`, judged >= 4 && goods >= Math.ceil(judged * 0.6), `${tl} (leaned ${leaned})`);
  // name it by key / tap, so the rest goes on (finish the taming by the test)
  await L.ev(page, () => { const t = window.__ch3.parts.tame; if (t.busy) t.tameNow(); });
  await page.waitForFunction(() => window.__ch3.parts.tame.state === 'naming', null, { timeout: 15000 }).catch(() => {});
  if (MOB) await tap('#ch3-name-pick button:nth-child(3)'); else await page.keyboard.press('Digit3');
  await page.waitForTimeout(600);
  const named = await L.ev(page, () => ({ st: window.__ch3.ch3.ranch.stallion, step: window.__ch3.ch3.s.step, riding: window.__ch3.parts.ride.riding }));
  L.check(`a name picked with ${MOB ? 'a tap' : 'the key 3'}`, named.step === 'rideback' && named.st && named.st.name && named.riding, JSON.stringify(named));
  // ---- the stall, ONE finger: tap BUBBLE (FEED), hold BUBBLE 2 s (BRUSH), tap the bed's mark (BEDDING) ----
  await L.ev(page, () => {
    const d = window.__dive, P = d.P, B = window.__b, c3 = window.__ch3, p = c3.parts, V = B.V, wb = c3.C.L.wetBarn;
    if (p.story.open) p.story.hide(); p.ride.dismount('t');
    c3.ch3.patch({ talked: ['hello', 'hattie', 'dusty', 'tip-tame'] }); c3.ch3.setStep('care');
    p.ride.place('stall'); P.pos.set(wb.door.x - 3, -3.6, wb.door.z); for (let i = 0; i < 4; i++) B.tick();
    B.swim(new V(wb.door.x + 3, -4.0, wb.door.z), 0.8, 1.0, 20, 0.4); B.swim(p.care.jobPoint, 0.6, 0.5, 20, 0.4); B.wait(1);
    // (hold still there: the test keeps you on the spot while the real taps go in)
    window.__hold = setInterval(() => { P.pos.copy(p.care.jobPoint); P.vel.set(0, 0, 0); }, 30);
  });
  await page.waitForTimeout(500);
  const w0 = await page.evaluate(() => document.querySelector('#btnB span').textContent);
  await tap('#btnB', 100);
  await page.waitForFunction(() => window.__ch3.parts.care.done.feed, null, { timeout: 20000 }).catch(() => {});
  const w1 = await page.evaluate(() => document.querySelector('#btnB span').textContent);
  if (MOB) { const [x, y] = await center('#btnB'); await touch('touchStart', [[x, y, 8]]); await gwait(1.0); var ring = await page.evaluate(() => document.getElementById('btnB').classList.contains('ch3-holding')); await gwait(1.3); await touch('touchEnd', []); }
  else { await page.keyboard.down('KeyE'); await gwait(1.0); var ring = await page.evaluate(() => document.getElementById('btnB').classList.contains('ch3-holding')); await gwait(1.3); await page.keyboard.up('KeyE'); }
  await page.waitForTimeout(400);
  const mid = await L.ev(page, () => ({ ...window.__ch3.parts.care.done, w: document.querySelector('#btnB span').textContent, mark: [...document.querySelectorAll('#ch3-marks .ch3-mark:not(.hidden)')].map((b) => b.getAttribute('aria-label')) }));
  // the bed: tap its mark if it shows (the doc: "tap the stall's old seagrass bed"), else BUBBLE
  const markSel = await page.evaluate(() => { const b = [...document.querySelectorAll('#ch3-marks .ch3-mark:not(.hidden)')].find((x) => /bed/i.test(x.getAttribute('aria-label') || '')); if (!b) return null; b.id = b.id || 'v3-bedmark'; return '#' + b.id; });
  if (markSel) await tap(markSel, 90); else await tap('#btnB', 90);
  await page.waitForTimeout(800);
  const end = await L.ev(page, () => { clearInterval(window.__hold); return { ...window.__ch3.parts.care.done, step: window.__ch3.ch3.s.step, card: document.getElementById('story-title').textContent }; });
  console.log('stall', JSON.stringify({ w0, w1, ring, mid, markSel, end }));
  L.check('one finger: tap BUBBLE (FEED) feeds it', w0 === 'FEED' && end.feed, `${w0} ${JSON.stringify(end)}`);
  L.check(`one finger: hold BUBBLE${MOB ? '' : ' (E)'} 2 s brushes it (a hold ring shows)`, mid.brush && ring, JSON.stringify({ mid, ring }));
  L.check(`one finger: tap ${markSel ? "the bed's mark" : 'BUBBLE'} for fresh bedding; then the saddle card and step mend`, end.bed && end.step === 'mend' && end.card === 'Saddle and bridle', JSON.stringify({ markSel, end }));
  L.summary(h);
};
