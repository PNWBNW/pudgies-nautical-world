// part 5 test helpers, on top of part 4's (seedStep, gotoWV, dive, put, run, check, summary, ...)
const L4 = require('../part4/lib.js');
const TALKED = ['hello', 'hattie', 'dusty'];
// a save at `step` with the hello and Dusty heard (the story at the grapes), `extra` into ch3
const seed5 = (step = 'grapes', extra = {}) => L4.seedStep(step, { talked: TALKED.slice(), ...extra });
// in the page: the bot's thumbs (the ch2/lib.js pattern: poll() runs, then the bot's stick wins), and helpers
function inPage() {
  const d = window.__dive, P = d.P, st = d.input.state, c3 = window.__ch3, parts = c3.parts, V = P.pos.constructor;
  if (window.__b) return;
  const B = window.__b = { bot: false, thr: 0, t: 0, minAir: 1e9, warn: false, floats: 0, log: [], kx: 0 };
  const poll0 = d.input.poll;
  d.input.poll = (dt) => { poll0(dt); if (B.bot) { st.moveY = B.thr; st.moving = B.thr > 0; st.moveX = 0; st.lookDX = 0; st.lookDY = 0; st.lookX = 0; st.lookY = 0; st.lookIdle = 0; } };
  B.tick = (dt = 1 / 30) => {
    d.step(dt); B.t += dt;
    B.minAir = Math.min(B.minAir, P.air);
    const surf = d.world.surfaceAt(P.pos), atTop = surf !== null && surf - P.pos.y < d.TUNE.SURFACE_BAND;
    if (P.air < (P.outfit === 'snorkel' ? 6 : 30) && !atTop) B.warn = true;
    if (P.floatUp) B.floats++;
  };
  B.aim = (t, w = 1) => {
    const dx = t.x - P.pos.x, dy = t.y - P.pos.y, dz = t.z - P.pos.z, dist = Math.hypot(dx, dy, dz);
    if (dist < 1e-4) return 0;
    const yw = Math.atan2(dx, dz), pt = Math.max(-1.04, Math.min(1.04, Math.atan2(dy, Math.hypot(dx, dz))));
    const da = Math.atan2(Math.sin(yw - P.yaw), Math.cos(yw - P.yaw));
    P.yaw += da * w; P.pitch += (pt - P.pitch) * w;
    return dist;
  };
  B.press = (btn = 'b') => { st[btn].pressed = true; st[btn].down = true; B.tick(); st[btn].down = false; st[btn].released = true; B.tick(); };
  B.wait = (secs, thr = 0) => { B.bot = true; B.thr = thr; for (let T = 0; T < secs; T += 1 / 30) B.tick(); B.bot = false; };
  // swim to a point with the stick at thr (the view turned to it, as a thumb would), until within r or out of time
  B.swim = (t, thr = 1, r = 0.8, maxT = 60, w = 0.35) => {
    B.bot = true; B.thr = thr; let T = 0;
    while (T < maxT) { const dd = B.aim(t, w); if (dd < r) break; B.tick(); T += 1 / 30; }
    B.bot = false; B.thr = 0; return T;
  };
  B.parts = parts; B.V = V;
}
const setup = (page) => page.evaluate(inPage);
module.exports = { ...L4, TALKED, seed5, setup };
