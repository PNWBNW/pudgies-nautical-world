// verify3's own helpers. Save seeding and the dive come from the shared libs (ch3c/part8/lib.js -> part7..part4, ch3b/part3);
// the race bot, the way to the line, the card reader and the checks here are verify3's own.
// The bot only ever sets the stick (moveY forward, moveX steer) and taps BUBBLE, through the game's own input.poll seam.
const L = require('../lib.js');
let fails = 0, passes = 0;
function check(name, ok, info = '') { console.log((ok ? 'PASS ' : 'FAIL ') + name + (info ? '  ' + info : '')); if (!ok) fails++; else passes++; return ok; }
function summary(h) { const e = h.log.filter((l) => /pageerror|\[error\]/.test(l)); check('no console errors / page errors', e.length === 0, e.slice(0, 3).join(' | ')); console.log(`RESULT ${fails ? 'FAIL' : 'PASS'} (${passes} passed, ${fails} failed)`); if (fails) process.exitCode = 1; }

function botInPage() {
  if (window.__v3) return;
  const d = window.__dive, st = d.input.state, c = window.__ch3, D = c.parts.derby, R = c.parts.ride, P = d.P;
  const ang = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
  const mul = (a) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const V = window.__v3 = { on: false, mx: 0, my: 0, tapB: false, t: 0, o: null, low: [], minAir: 1e9, airWarn: false, maxScale: 0, folkY: {}, me: [] };
  const poll0 = d.input.poll;
  d.input.poll = (dt) => { poll0(dt); if (V.on) { st.moveY = V.my; st.moving = V.my > 0; st.moveX = V.mx; st.lookX = 0; st.lookY = 0; st.lookDX = 0; st.lookDY = 0; st.lookIdle = 2;
    if (V.tapB) { st.b.pressed = true; st.b.down = true; V.tapB = false; V.bSet = true; } else if (V.bSet) { st.b.pressed = false; st.b.down = false; st.b.released = true; V.bSet = false; } } };
  V.tick = (dt = 1 / 30) => {
    d.step(dt); V.t += dt;
    V.minAir = Math.min(V.minAir, P.air);
    if (P.air < (P.outfit === 'snorkel' ? 6 : 30)) V.airWarn = true;
    // every penguin you can see in the derby: never low in the water (sitting on the sea floor) while out
    const cb = c.parts.cowboys;
    for (const id of ['hattie', 'jinx', 'sunny', 'barnaby', 'rosa', 'abe']) {
      const f = cb.folk[id]; if (!f || !f.mesh.visible) continue;
      const y = f.mesh.position.y; const o = V.folkY[id] || (V.folkY[id] = { min: 9, max: -9, poses: new Set() });
      o.min = Math.min(o.min, y); o.max = Math.max(o.max, y); if (f.pose) o.poses.add(f.pose);
    }
  };
  // human-ish: the aim is refreshed only every `lag` frames (a slow thumb), with a wide personal line
  V.start = (o) => {
    V.o = { seed: 1, help: true, ringP: 0.55, react: 2.5, stopOnHelp: true, look: 9, gain: 1.6, lag: 6, wide: 3, jellies: true, ...o };
    V.rng = mul(V.o.seed * 15485863 + 11);
    V.take = new Map(); V.helpAt = -1; V.frame = 0; V.aimYaw = null; V.bias = (V.rng() - 0.5) * 2 * V.o.wide; if (typeof V.o.bias === 'number') V.bias = V.o.bias; V.ph = V.rng() * 6;
    V.on = true; V.my = 1; V.mx = 0; V.trace = [];
  };
  V.drive = () => {
    const o = V.o, me = D.me, h = R.h; if (!h || !o) return;
    V.frame++;
    // HELP: a kid stops (lets go of the stick) and taps it after a while; or rides on and never taps
    if (c.C.act.word === 'HELP') {
      if (o.help) { if (o.stopOnHelp) V.my = 0; if (V.helpAt < 0) V.helpAt = V.t + o.react; if (V.t >= V.helpAt) { V.helpAt = -1; V.tapB = true; V.my = 1; } }
    } else V.my = 1;
    if (V.frame % o.lag === 0 || V.aimYaw === null) {
      const s = me.s;
      let lat = V.bias + Math.sin(V.t * 0.35 + V.ph) * (V.o.sway ?? 1.5);
      for (const rg of D.RINGS) { let dd = rg.s - s; if (dd < -D.LEN / 2) dd += D.LEN; if (dd > -1 && dd < 18) { const k = rg.s + 1000 * Math.floor(me.prog / D.LEN); if (!V.take.has(k)) V.take.set(k, V.rng() < o.ringP); if (V.take.get(k)) lat = rg.lat; break; } }
      if (o.jellies) for (const j of D.JELLIES) { let dd = j.s - s; if (dd < -D.LEN / 2) dd += D.LEN; if (dd > 0 && dd < 8) { lat = j.lat; break; } }   // (rides into the jellies)
      lat = Math.max(-6.5, Math.min(6.5, lat));
      const T = D.posAt(s + o.look, lat);
      V.aimYaw = Math.atan2(T.x - h.pos.x, T.z - h.pos.z);
    }
    const dy = ang(V.aimYaw, R.yaw);
    V.mx = Math.max(-1, Math.min(1, -dy * o.gain));
  };
  V.ticks = (n) => { for (let i = 0; i < n; i++) { if (V.on && V.o) V.drive(); V.tick(); if (V.on && V.o && (V.frame % 15 === 0)) { const m = D.me; V.trace.push([+D.state().raceT.toFixed(1), +m.prog.toFixed(0), +R.speed.toFixed(1), +m.d.toFixed(1), +m.wrongT.toFixed(1), +m.offT.toFixed(1)]); } } };
  V.stop = () => { V.on = false; V.o = null; V.mx = 0; V.my = 0; };
}
const setup = async (page) => { await L.setup(page); await page.evaluate(botInPage); };

// on your stallion near the line (placed: the way in is tested elsewhere), then TALK to Ma Hattie with BUBBLE
async function atLine(page, energy = 1) {
  return page.evaluate((e) => {
    const c = window.__ch3, R = c.parts.ride, D = c.parts.derby, V = window.__v3;
    if (R.mounted) R.dismount();
    R.place('near'); const ls = D.lineSpot; R.h.pos.set(ls.x - 3, -0.4, ls.z + 2.5); R.h.yaw = Math.atan2(ls.x - R.h.pos.x, ls.z - R.h.pos.z); R.mount(null, { seated: true });
    R.energy = e;
    for (let i = 0; i < 20; i++) V.tick();
    return { word: c.C.act.word, energy: R.energy, riding: R.riding, d: Math.hypot(R.h.pos.x - ls.x, R.h.pos.z - ls.z) };
  }, energy);
}
// BUBBLE once through the real input (the poll seam), a few frames
const tapB = (page) => page.evaluate(() => { const V = window.__v3; V.on = true; V.my = 0; V.mx = 0; V.tapB = true; for (let i = 0; i < 4; i++) V.tick(); V.on = false; });
const card = (page) => page.evaluate(() => { const c = document.getElementById('story'); return c.classList.contains('hidden') ? null : { title: document.getElementById('story-title').textContent, text: document.getElementById('story-text').textContent }; });
const dst = (page) => page.evaluate(() => { const c = window.__ch3; return { ...c.parts.derby.state(), step: c.ch3.s.step, tries: c.ch3.s.tries, energy: +c.parts.ride.energy.toFixed(3) }; });
// ride the race with the bot from the 3-2-1 until home (or maxT s of game time)
async function ride(page, o, maxT = 330) {
  await page.evaluate((o) => window.__v3.start(o), o);
  let T = 0, s;
  while (T < maxT) { s = await page.evaluate(() => { window.__v3.ticks(150); const D = window.__ch3.parts.derby; return { st: D.stateName, done: D.me.done }; }); T += 5; if (s.done) break; }
  const out = await page.evaluate(() => { const D = window.__ch3.parts.derby, s = D.state(); s.items = D.me.items; const tr = window.__v3.trace; s.slow = []; for (let i = 0; i < tr.length; i++) if (tr[i][0] > 4 && tr[i][2] < 6) s.slow.push(tr[i]); s.slow = s.slow.slice(0, 40); s.second = D.riders.filter((r) => !r.done).map((r) => +(r.prog - r.debt).toFixed(1)).sort((a, b) => b - a)[0] ?? null; window.__v3.stop(); return s; });
  out.T = T; return out;
}
// read every card as it comes, tapping BUBBLE (the real button seam), until `until()` (in page) or maxT s
async function readCards(page, maxT = 150, stopAtLine = false) {
  const pages = [];
  for (let T = 0; T < maxT; T++) {
    const r = await page.evaluate(() => {
      const c = window.__ch3, V = window.__v3, out = [];
      for (let i = 0; i < 30; i++) {
        if (c.parts.story.open) { out.push({ title: document.getElementById('story-title').textContent, text: document.getElementById('story-text').textContent }); V.on = true; V.my = 0; V.mx = 0; V.tapB = true; for (let k = 0; k < 8; k++) V.tick(); V.on = false; }
        else V.tick();
      }
      return { out, step: c.ch3.s.step, st: c.parts.derby.stateName, open: c.parts.story.open };
    });
    for (const p of r.out) { const l = pages[pages.length - 1]; if (!l || l.text !== p.text || l.title !== p.title) pages.push(p); }
    if (r.step === 'done' && !r.open) break;
    if (stopAtLine && r.st === 'line' && !r.open && pages.length) break;
  }
  return pages;
}
module.exports = { L, check, summary, setup, atLine, tapB, card, dst, ride, readCards };
