// verify3 helpers (round 3 verifier). Save seeding/loading from part 4's lib (which builds on ch3b/part3's); the bot is
// my own: it writes only the input state (left stick moveY, right stick lookX/lookY, A = DASH, B = BUBBLE), counts the
// game's own air warning (audio.lowAir) and the HUD's warning class, and never teleports during a "play" run.
const L4 = require('../../part4/lib.js');
const TALKED = ['hello', 'hattie', 'dusty'];
const seed = (step = 'grapes', extra = {}) => L4.seedStep(step, { talked: TALKED.slice(), ...extra });
let pass = 0, fail = 0;
const fails = [];
function check(name, ok, info = '') { if (ok) pass++; else { fail++; fails.push(name); } console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${info ? '  ' + info : ''}`); return ok; }
function summary(h) {
  const errs = (h.log || []).filter((l) => l.startsWith('[pageerror]') || l.startsWith('[error]'));
  check('no page errors or console errors', errs.length === 0, errs.slice(0, 5).join(' | '));
  console.log(`RESULT ${pass} pass, ${fail} fail${fail ? ' :: ' + fails.join(' ; ') : ''}`);
  if (fail) process.exitCode = 1;
}
function inPage() {
  if (window.__q) return;
  const d = window.__dive, P = d.P, st = d.input.state, V = P.pos.constructor;
  const Q = { bot: false, mY: 0, lX: 0, lY: 0, t: 0, lowAir: 0, warnHud: 0, floats: 0, minAir: 1e9, a: 0, b: 0, aHold: 0 };
  window.__q = Q;
  const la = d.audio.lowAir; d.audio.lowAir = (...a) => { Q.lowAir++; return la.apply(d.audio, a); };
  const poll0 = d.input.poll;
  d.input.poll = (dt) => { poll0(dt); if (Q.bot) { st.moveY = Q.mY; st.moveX = 0; st.moving = Q.mY !== 0; st.lookDX = 0; st.lookDY = 0; st.lookX = Q.lX; st.lookY = Q.lY; if (Q.lX || Q.lY) st.lookIdle = 0; } };
  const air = document.getElementById('air') || document.querySelector('.air');
  Q.tick = (dt = 1 / 30) => {
    if (Q.a === 1) { st.a.pressed = true; st.a.down = true; Q.a = 2; } else if (Q.a === 2) { st.a.down = false; st.a.released = true; Q.a = 0; }
    if (Q.b === 1) { st.b.pressed = true; st.b.down = true; Q.b = 2; } else if (Q.b === 2) { st.b.down = false; st.b.released = true; Q.b = 0; }
    d.step(dt); Q.t += dt;
    Q.minAir = Math.min(Q.minAir, P.air);
    if (P.floatUp) Q.floats++;
    if (document.querySelector('#air.low')) Q.warnHud++;
    if (Q.onTick) Q.onTick();
  };
  const ang = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  Q.steer = (t, gain = 2.2) => {
    const dx = t.x - P.pos.x, dy = t.y - P.pos.y, dz = t.z - P.pos.z;
    const yw = Math.atan2(dx, dz), pt = Math.max(-1.0, Math.min(1.0, Math.atan2(dy, Math.hypot(dx, dz))));
    const ey = ang(yw - P.yaw), ep = pt - P.pitch;
    Q.lX = Math.max(-1, Math.min(1, -ey * gain)); Q.lY = Math.max(-1, Math.min(1, ep * gain));
    if (Math.abs(Q.lX) < 0.12) Q.lX = Math.abs(ey) > 0.03 ? -Math.sign(ey) * 0.12 : 0;
    if (Math.abs(Q.lY) < 0.12) Q.lY = Math.abs(ep) > 0.03 ? Math.sign(ep) * 0.12 : 0;
    return { d: Math.hypot(dx, dy, dz), dh: Math.hypot(dx, dz), ey };
  };
  Q.run = (secs, f) => { Q.bot = true; let T = 0; while (T < secs) { if (f && f(T) === true) break; Q.tick(); T += 1 / 30; } Q.lX = Q.lY = 0; Q.mY = 0; return T; };
  Q.swimTo = (t, thr = 1, r = 1, maxT = 60, guard) => Q.run(maxT, () => { const s = Q.steer(t); Q.mY = Math.abs(s.ey) > 1.0 ? 0.2 : thr; if (guard && guard()) return true; return s.d < r; });
  Q.tapA = () => { Q.a = 1; }; Q.tapB = () => { Q.b = 1; };
  Q.lockShown = () => !document.getElementById('lock').classList.contains('hidden');
  Q.word = () => document.querySelector('#btnB span')?.textContent;
  Q.atTop = () => { const sy = d.world.surfaceAt(P.pos); return sy !== null && sy - P.pos.y < d.TUNE.SURFACE_BAND; };
  Q.V = V;
  Q.seedRand = (seed) => { const C = window.__ch3.C; let s = (seed * 2654435761) >>> 0; C.rand = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
}
const setup = (page) => page.evaluate(inPage);
const mobile = process.argv.includes('--mobile');
module.exports = { ...L4, seed, check, summary, setup, TALKED, mobile, SHOTS: __dirname + '/shots' };
