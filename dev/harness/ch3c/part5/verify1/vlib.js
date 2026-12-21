// verify1 helpers: my own in-page bot (stick + buttons through input.state, after poll), on top of the part 3/4 save helpers
const L4 = require('../../part4/lib.js');
const seedV = (step = 'grapes', extra = {}) => L4.seedStep(step, { talked: ['hello', 'hattie', 'dusty'], ...extra });
function inPage() {
  if (window.__v) return;
  const d = window.__dive, P = d.P, st = d.input.state, c3 = window.__ch3, V = P.pos.constructor;
  const B = window.__v = { on: false, mx: 0, my: 0, t: 0, minAir: 1e9, warn: false, floats: 0, maxSpeed: 0, errs: [] };
  const poll0 = d.input.poll;
  d.input.poll = (dt) => { poll0(dt); if (B.on) { st.moveX = B.mx; st.moveY = B.my; st.moving = B.my !== 0 || B.mx !== 0; st.lookDX = 0; st.lookDY = 0; st.lookX = 0; st.lookY = 0; } };
  B.tick = (dt = 1 / 30) => {
    d.step(dt); B.t += dt;
    B.minAir = Math.min(B.minAir, P.air);
    const surf = d.world.surfaceAt(P.pos), top = surf !== null && surf - P.pos.y < d.TUNE.SURFACE_BAND;
    if (P.air < (P.outfit === 'snorkel' ? 6 : 30) && !top) B.warn = true;
    if (P.floatUp) B.floats++;
  };
  B.face = (t, w = 1) => {   // turn the view toward t (as the right thumb would), return the distance
    const dx = t.x - P.pos.x, dy = t.y - P.pos.y, dz = t.z - P.pos.z, dist = Math.hypot(dx, dy, dz);
    if (dist < 1e-4) return 0;
    const yw = Math.atan2(dx, dz), pt = Math.max(-1.04, Math.min(1.04, Math.atan2(dy, Math.hypot(dx, dz))));
    P.yaw += Math.atan2(Math.sin(yw - P.yaw), Math.cos(yw - P.yaw)) * w; P.pitch += (pt - P.pitch) * w;
    return dist;
  };
  B.tap = (btn) => { st[btn].pressed = true; st[btn].down = true; B.tick(); st[btn].down = false; st[btn].pressed = false; st[btn].released = true; B.tick(); st[btn].released = false; };
  B.idle = (secs) => { B.on = true; B.mx = 0; B.my = 0; for (let T = 0; T < secs; T += 1 / 30) B.tick(); B.on = false; };
  B.go = (t, thr = 1, r = 0.8, maxT = 60, w = 0.35, each) => {
    B.on = true; B.my = thr; let T = 0;
    while (T < maxT) { const dd = B.face(t, w); if (dd < r) break; if (each && each()) break; B.tick(); T += 1 / 30; B.maxSpeed = Math.max(B.maxSpeed, P.vel.length()); }
    B.on = false; B.my = 0; return T;
  };
  B.seedRand = (seed) => { let s = seed * 2654435761 >>> 0; c3.C.rand = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  B.V = V; B.parts = c3.parts; B.C = c3.C;
}
const setup = (page) => page.evaluate(inPage);
module.exports = { ...L4, seedV, setup };
