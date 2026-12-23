// part 7c copy: the folk swim now (docs/CHAPTER3.md 'Decided' 10); a swimmer (Dusty, the kids) comes up to the surface
// to talk once you are by them, so this waits for that (about a second) where the original talked at once.
// (and the wait for Sunny is 120 s of real time, not 60: her lap, slowed to a walk near you, is about a minute, and the
// two seconds of game time given Dusty to come up shift her phase; base build: Sunny came by 23 s after the dive, here 27 s)
// verify3/real.js: the part 4 exits in real time (the game's own frame loop, no d.step), as a player would do it:
// swim up to the pier with real keys (desktop) or a real thumb on the stick (--mobile, CDP touches); the hello opens
// by itself; one thumb (BUBBLE) or E reads and shuts it; the penguin hovers and the camera holds still while a card is
// up; desktop mouse click on a mark; a drag that starts on a mark is no stick; Dusty in the barn; a rider reins in.
const V = require('../../../part4/verify3/v3lib.js');
module.exports = async (page, h) => {
  const M = V.mobile;
  await page.setViewportSize({ width: 844, height: 390 });
  await V.gotoWV(page, h, V.seedStep('arrive'));
  await V.dive(page, 'snorkel');
  const T = M ? await V.touch(page) : null;
  const tapAt = async (x, y) => (M ? page.touchscreen.tap(x, y) : page.mouse.click(x, y));
  const ha = await V.folk(page, 'hattie');
  // ---- swim north to the pier, really ----
  await V.put(page, ha.ax, -0.4, ha.az - 40, 0, 0, 5);
  let s = await V.state(page);
  V.check('40 m south of the pier: no card yet', !s.open, JSON.stringify(s));
  if (M) { await T.start([{ x: 150, y: 260, id: 1 }]); await T.move([{ x: 150, y: 200, id: 1 }]); } else await page.keyboard.down('KeyW');
  let opened = null, before = [];
  const t0 = Date.now();
  while (Date.now() - t0 < 45000) {
    await page.waitForTimeout(150);
    const r = await page.evaluate(() => { const d = window.__dive, c = window.__ch3, P = d.P; return { open: c.parts.story.open, kind: c.parts.story.kind, x: P.pos.x, y: P.pos.y, z: P.pos.z, surf: P.surf }; });
    if (r.open) { opened = r; break; }
    before.push(r);
  }
  if (M) await T.end([]); else await page.keyboard.up('KeyW');
  const dist = opened ? Math.hypot(opened.x - ha.x, opened.z - ha.z) : null;
  V.check('swimming up for real, Ma Hattie\'s hello opens by itself near the pier', !!opened && opened.kind === 'hello' && dist < 17, JSON.stringify({ opened, dist, last: before[before.length - 1], frames: before.length }));
  V.check('the swim really moved the penguin (it was a real swim)', before.length > 2 && Math.abs(before[before.length - 1].z - (ha.az - 40)) > 10, JSON.stringify(before.slice(-1)));
  await page.screenshot({ path: V.SHOTS + `/real-hello${M ? '-m' : ''}.png` });
  // ---- the card is up: hover, the camera holds ----
  await page.waitForTimeout(1500);
  const a = await V.snap(page); await page.waitForTimeout(4000); const b = await V.snap(page);
  const dp = Math.hypot(a.pos[0] - b.pos[0], a.pos[2] - b.pos[2]);
  V.check('card up, no input, 4 s: the penguin hovers (moves < 0.15 m across)', dp < 0.15, `moved ${dp.toFixed(3)} m; game time ${a.t.toFixed(1)} -> ${b.t.toFixed(1)}`);
  V.check('card up, 4 s: yaw and pitch unchanged', Math.abs(a.yaw - b.yaw) < 1e-6 && Math.abs(a.pitch - b.pitch) < 1e-6, JSON.stringify([a.yaw, b.yaw, a.pitch, b.pitch]));
  const camRot = V.maxDiff(a.cam.slice(0, 11), b.cam.slice(0, 11)), camPos = Math.hypot(a.cam[12] - b.cam[12], a.cam[14] - b.cam[14]);
  V.check('card up, 4 s: the camera holds (no idle orbit)', camRot < 0.01 && camPos < 0.2, `rot ${camRot.toFixed(4)} pos ${camPos.toFixed(3)}`);
  V.check('the breath is held while the card is up', b.air >= a.air - 1e-6, JSON.stringify([a.air, b.air]));
  // ---- one thumb / E reads it through and shuts it ----
  const bb = await V.rect(page, '#btnB');
  const pages = [];
  for (let i = 0; i < 5; i++) {
    const c = await V.state(page); pages.push(c.open ? c.text.slice(0, 30) : null);
    if (!c.open) break;
    if (M) await tapAt(bb.x, bb.y); else await page.keyboard.press('KeyE');
    await page.waitForTimeout(400);
  }
  s = await V.state(page); const c1 = await V.snap(page);
  V.check((M ? 'BUBBLE taps' : 'E presses') + ' read all four pages and shut the hello', pages.filter(Boolean).length === 4 && !s.open, JSON.stringify(pages));
  V.check('no bubble ring was blown reading it', c1.cd <= 0, 'bubbleCd ' + c1.cd);
  const moved = Math.hypot(c1.pos[0] - b.pos[0], c1.pos[2] - b.pos[2]);
  V.check('reading it moved nothing (penguin < 0.15 m)', moved < 0.15 && Math.abs(c1.yaw - b.yaw) < 1e-6, `moved ${moved.toFixed(3)}`);
  // ---- up to her mark; a click (desktop) or a tap (mobile) on the mark ----
  await V.put(page, ha.ax, -0.4, ha.az - 4, 0, 0, 10);
  await page.waitForTimeout(1500);
  let mk = await V.markRect(page, 'Talk to Ma Hattie Marlow');
  s = await V.state(page);
  V.check('4 m off: her mark is up and BUBBLE reads TALK', !!mk && s.btn === 'TALK', JSON.stringify({ mk, btn: s.btn }));
  V.check('her mark is the topmost thing under its centre', mk && mk.hit, JSON.stringify(mk));
  // a drag that starts on the mark: no stick, no look, the card opens (pointerdown), nothing turns
  const d0 = await V.snap(page);
  if (M) { await T.start([{ x: mk.x, y: mk.y, id: 3 }]); for (let k = 1; k <= 6; k++) { await T.move([{ x: mk.x - k * 25, y: mk.y + k * 8, id: 3 }]); await page.waitForTimeout(40); } await page.waitForTimeout(300); }
  else { await page.mouse.move(mk.x, mk.y); await page.mouse.down(); for (let k = 1; k <= 6; k++) { await page.mouse.move(mk.x - k * 25, mk.y + k * 8); await page.waitForTimeout(40); } await page.waitForTimeout(300); }
  const d1 = await V.snap(page);
  if (M) await T.end([]); else await page.mouse.up();
  await page.waitForTimeout(300);
  const d2 = await V.snap(page);
  s = await V.state(page);
  V.check('a press on her mark opens her card', s.open && s.speaker === 'hattie', JSON.stringify(s));
  V.check('dragging off the mark started no stick and no look', d1.stick === '0' && d1.stick2 === '0' && !d1.moving, JSON.stringify([d1.stick, d1.stick2, d1.moving]));
  V.check('dragging off the mark turned nothing (yaw, pitch, camera)', Math.abs(d2.yaw - d0.yaw) < 1e-6 && Math.abs(d2.pitch - d0.pitch) < 1e-6 && V.maxDiff(d0.cam.slice(0, 11), d2.cam.slice(0, 11)) < 0.01, JSON.stringify({ yaw: [d0.yaw, d2.yaw], pitch: [d0.pitch, d2.pitch] }));
  // X shuts it
  const x = await V.rect(page, '#story-x'); await tapAt(x.x, x.y); await page.waitForTimeout(300);
  s = await V.state(page); V.check('the X shuts it', !s.open);
  // ---- Dusty in the Wet Barn, from the barn floor beside him (no air there) ----
  const du = await V.folk(page, 'dusty');
  await V.put(page, du.ax + 2.2, du.ay, du.az, -Math.PI / 2, 0, 10);
  await page.evaluate(() => { const d = window.__dive; for (let i = 0; i < 60; i++) d.step(1 / 30); });
  await page.waitForTimeout(1200);
  s = await V.state(page); mk = await V.markRect(page, 'Talk to Dusty Reed');
  V.check('on the barn floor by Dusty: TALK and his mark', s.btn === 'TALK' && !!mk, JSON.stringify({ btn: s.btn, mk, marks: s.marks }));
  if (mk) await tapAt(mk.x, mk.y); await page.waitForTimeout(400);
  s = await V.state(page);
  V.check((M ? 'a tap' : 'a click') + ' on his mark opens Dusty\'s card', s.open && s.speaker === 'dusty' && /Sea grapes/.test(s.text), JSON.stringify(s));
  const e0 = await V.snap(page); await page.waitForTimeout(8000); const e1 = await V.snap(page);
  V.check('8 s with Dusty\'s card up, under water: no air spent, never floating up', e1.air >= e0.air - 1e-6 && !e1.floatUp, JSON.stringify([e0.air, e1.air, e1.floatUp]));
  for (let i = 0; i < 3; i++) { if (M) await tapAt(bb.x, bb.y); else await page.keyboard.press('KeyE'); await page.waitForTimeout(400); }
  s = await V.state(page);
  V.check('three presses read Dusty through and shut him; the step is now grapes', !s.open && s.step === 'grapes' && ['hello', 'hattie', 'dusty'].every((k) => s.talked.includes(k)), JSON.stringify(s));
  const q = await V.rect(page, '#quest'); await tapAt(q.x, q.y); await page.waitForTimeout(300);
  s = await V.state(page);
  V.check('\'?\' says "Find sea grapes on the flats."', s.open && /Find sea grapes on the flats\./.test(s.text), s.text);
  await tapAt(q.x, q.y); await page.waitForTimeout(300);
  // ---- a rider, met in real time: wait at a point of Sunny's loop for her to come by, tap her mark ----
  const loop = await page.evaluate(() => { const r = window.__ch3.parts.cowboys.folk.sunny.rider; return { x: r.px[0], z: r.pz[0], x1: r.px[8], z1: r.pz[8] }; });
  const yaw = V.yawTo(loop.x + 3, loop.z, loop.x1, loop.z1);
  await V.put(page, loop.x + 3, -0.4, loop.z, yaw, 0, 5);
  let got = null; const t1 = Date.now();
  while (Date.now() - t1 < 120000) { await page.waitForTimeout(250); mk = await V.markRect(page, "Talk to Sunny Marlow"); if (mk && mk.hit) { got = mk; break; } }
  V.check('Sunny comes by on her loop and her mark shows (real time)', !!got, JSON.stringify(mk));
  if (got) {
    // the mark's speed while she is in reach (px/s over 1 s)
    const sp = []; for (let i = 0; i < 6; i++) { const m0 = await V.markRect(page, 'Talk to Sunny Marlow'); const t = Date.now(); await page.waitForTimeout(150); const m1 = await V.markRect(page, 'Talk to Sunny Marlow'); if (m0 && m1) sp.push(Math.round(Math.hypot(m1.x - m0.x, m1.y - m0.y) / ((Date.now() - t) / 1000))); }
    console.log('  Sunny\'s mark speed px/s', JSON.stringify(sp));
    const r0 = await V.snap(page);
    // tap where the mark is right now; if it slid away under the test's latency, BUBBLE (TALK) is the one-thumb way
    mk = await V.markRect(page, 'Talk to Sunny Marlow');
    if (mk) await tapAt(mk.x, mk.y);
    await page.waitForTimeout(250);
    s = await V.state(page); let how = 'mark';
    if (!s.open) { how = 'BUBBLE'; if (M) await tapAt(bb.x, bb.y); else await page.keyboard.press('KeyE'); await page.waitForTimeout(250); }
    const trace = []; for (let i = 0; i < 14; i++) { const q = await V.snap(page); trace.push(q.cam.slice(8, 11).map((v) => +v.toFixed(3)).join(',') + ' @' + q.cam.slice(12, 15).map((v) => +v.toFixed(2)).join(',')); await page.waitForTimeout(250); }
    console.log('  how', how, 'pre', r0.cam.slice(8, 11).map((v) => +v.toFixed(3)).join(','), 'trace', JSON.stringify(trace));
    const r1 = await V.snap(page); s = await V.state(page);
    const rd = await page.evaluate(() => { const d = window.__dive, P = d.P, f = window.__ch3.parts.cowboys.folk.sunny, m = f.rider.mount; m.updateMatrixWorld(true); m.geometry.computeBoundingBox(); const bx = m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld); return { d: Math.hypot(f.pos.x - P.pos.x, f.pos.z - P.pos.z), inMount: bx.containsPoint(P.pos), mountD: bx.distanceToPoint(P.pos) }; });
    V.check('Sunny\'s card opens (by ' + how + ')', s.open && s.speaker === 'sunny', JSON.stringify(s));
    V.check('she reins in beside you (within 4 m) while it is up', rd.d < 4, JSON.stringify(rd));
    V.check('her stallion does not swallow the penguin (> 0.3 m from its box)', !rd.inMount && rd.mountD > 0.3, JSON.stringify(rd));
    const rm = Math.hypot(r1.pos[0] - r0.pos[0], r1.pos[2] - r0.pos[2]);
    V.check('talking to a rider moved neither you nor the camera\'s aim', rm < 0.2 && Math.abs(r1.yaw - r0.yaw) < 1e-6 && V.maxDiff(r0.cam.slice(0, 11), r1.cam.slice(0, 11)) < 0.02, `moved ${rm.toFixed(3)} cam ${V.maxDiff(r0.cam.slice(0, 11), r1.cam.slice(0, 11)).toFixed(4)}`);
    await page.screenshot({ path: V.SHOTS + `/real-sunny${M ? '-m' : ''}.png` });
  }
  V.summary(h);
};
