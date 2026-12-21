// verify2 helpers (my own; only the save seeding/goto/dive come from part 4's lib, which builds on ch3b/part3's)
const L4 = require('../../part4/lib.js');
const TALKED = ['hello', 'hattie', 'dusty'];
const seed = (step = 'grapes', extra = {}) => L4.seedStep(step, { talked: TALKED.slice(), ...extra });
let pass = 0, fail = 0;
const fails = [];
function check(name, ok, info = '') { if (ok) pass++; else { fail++; fails.push(name); } console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${info ? '  ' + info : ''}`); }
function summary(h) {
  const errs = (h.log || []).filter((l) => l.startsWith('[pageerror]') || l.startsWith('[error]'));
  check('no page errors or console errors', errs.length === 0, errs.slice(0, 5).join(' | '));
  console.log(`RESULT ${pass} pass, ${fail} fail${fail ? ' :: ' + fails.join(' ; ') : ''}`);
  if (fail) process.exitCode = 1;
}
// in the page: a "thumbs" bot. It drives the input state only (left stick moveY, right stick lookX/lookY, A/B buttons):
// no P.yaw/P.pitch writes, no teleports. It counts the real air warning (audio.lowAir calls) and floating up.
function inPage() {
  if (window.__v) return;
  const d = window.__dive, P = d.P, st = d.input.state, V = P.pos.constructor;
  const V2 = { bot: false, mY: 0, lX: 0, lY: 0, t: 0, lowAir: 0, floats: 0, minAir: 1e9, a: 0, b: 0 };
  window.__v = V2;
  const la = d.audio.lowAir; d.audio.lowAir = (...a) => { if (V2.bot || V2.count) V2.lowAir++; return la.apply(d.audio, a); };
  const poll0 = d.input.poll;
  d.input.poll = (dt) => { poll0(dt); if (V2.bot) { st.moveY = V2.mY; st.moveX = 0; st.moving = V2.mY !== 0; st.lookDX = 0; st.lookDY = 0; st.lookX = V2.lX; st.lookY = V2.lY; if (V2.lX || V2.lY) st.lookIdle = 0; } };
  V2.tick = (dt = 1 / 30) => {
    if (V2.a === 1) { st.a.pressed = true; st.a.down = true; V2.a = 2; } else if (V2.a === 2) { st.a.down = false; st.a.released = true; V2.a = 0; }
    if (V2.b === 1) { st.b.pressed = true; st.b.down = true; V2.b = 2; } else if (V2.b === 2) { st.b.down = false; st.b.released = true; V2.b = 0; }
    d.step(dt); V2.t += dt;
    V2.minAir = Math.min(V2.minAir, P.air);
    if (P.floatUp) V2.floats++;
  };
  const ang = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  // the right thumb: turn the view toward t (a thumb's gain, clamped to a full push)
  V2.steer = (t, gain = 2.5) => {
    const dx = t.x - P.pos.x, dy = t.y - P.pos.y, dz = t.z - P.pos.z;
    const yw = Math.atan2(dx, dz), pt = Math.max(-1.0, Math.min(1.0, Math.atan2(dy, Math.hypot(dx, dz))));
    const ey = ang(yw - P.yaw), ep = pt - P.pitch;
    V2.lX = Math.max(-1, Math.min(1, -ey * gain)); V2.lY = Math.max(-1, Math.min(1, ep * gain));
    if (Math.abs(V2.lX) < 0.15) V2.lX = Math.abs(ey) > 0.02 ? -Math.sign(ey) * 0.15 : 0;
    if (Math.abs(V2.lY) < 0.15) V2.lY = Math.abs(ep) > 0.02 ? Math.sign(ep) * 0.15 : 0;
    return { d: Math.hypot(dx, dy, dz), dh: Math.hypot(dx, dz), ey };
  };
  V2.run = (secs, f) => { V2.bot = true; let T = 0; while (T < secs) { if (f && f(T) === true) break; V2.tick(); T += 1 / 30; } V2.lX = V2.lY = 0; V2.mY = 0; return T; };
  // swim to t with the stick at thr, steering with the right thumb (slows the stick while turning hard, as people do)
  V2.swimTo = (t, thr = 1, r = 1, maxT = 60, guard) => V2.run(maxT, () => { const s = V2.steer(t); V2.mY = Math.abs(s.ey) > 1.2 ? 0.25 : Math.min(thr, 0.3 + s.d / 5); if (guard && guard()) return true; return s.d < r; });
  V2.tapA = () => { V2.a = 1; }; V2.tapB = () => { V2.b = 1; };
  V2.lockShown = () => !document.getElementById('lock').classList.contains('hidden');
  V2.V = V;
}
const setup = (page) => page.evaluate(inPage);
module.exports = { ...L4, seed, check, summary, setup, TALKED };
