// verify2's own helpers: a thumbs-only race bot (it only ever sets the stick and taps BUBBLE / the pill), the real way
// in (swim to the stallion, Hop on, ride to Ma Hattie, TALK), and readers. Seeds/dive come from the shared harness libs.
const L = require('../lib.js');   // (save seeding + dive only: L.seed8 builds a step-'derby' save, L.gotoWV, L.dive, L.setup)
let fails = 0, passes = 0;
function check(name, ok, info = '') { console.log((ok ? 'PASS ' : 'FAIL ') + name + (info ? '  ' + info : '')); if (!ok) fails++; else passes++; return ok; }
function summary(h) { const e = h.log.filter((l) => /pageerror|\[error\]/.test(l)); check('no console errors / page errors', e.length === 0, e.slice(0, 3).join(' | ')); console.log(`RESULT ${fails ? 'FAIL' : 'PASS'} (${passes} passed, ${fails} failed)`); if (fails) process.exitCode = 1; }

function botInPage() {
  if (window.__v2) return;
  const d = window.__dive, st = d.input.state, c = window.__ch3, D = c.parts.derby, R = c.parts.ride, P = d.P;
  const ang = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
  const mul = (a) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const V = window.__v2 = { on: false, mx: 0, my: 0, tapB: false, tapA: false, t: 0, o: null, warn: false, minAir: 1e9, log: [], maxSpeed: 0, folkLow: [] };
  const poll0 = d.input.poll;
  // (steering: the keyboard's A/D is moveX; a phone's right thumb is lookX: V.look picks the right thumb)
  d.input.poll = (dt) => { poll0(dt); if (V.on) { st.moveY = V.my; st.moving = V.my > 0; st.moveX = V.look ? 0 : V.mx; st.lookX = V.look ? V.mx : 0; st.lookY = 0; st.lookDX = 0; st.lookDY = 0; st.lookIdle = 2;
    if (V.tapB) { st.b.pressed = true; st.b.down = true; V.tapB = false; V.bSet = true; } else if (V.bSet) { st.b.pressed = false; st.b.down = false; V.bSet = false; }
    if (V.tapA) { st.a.pressed = true; st.a.down = true; V.tapA = false; V.aSet = true; } else if (V.aSet) { st.a.pressed = false; st.a.down = false; V.aSet = false; } } };
  V.tick = (dt = 1 / 30) => {
    d.step(dt); V.t += dt;
    V.minAir = Math.min(V.minAir, P.air);
    if (P.air < (P.outfit === 'snorkel' ? 6 : 30)) V.warn = true;
  };
  // steer the stallion (yaw) toward (x, z), stick full
  V.steerTo = (x, z, gain = 3) => { const want = Math.atan2(x - R.h.pos.x, z - R.h.pos.z); const dy = ang(want, R.yaw); V.mx = Math.max(-1, Math.min(1, -dy * gain)); return dy; };
  // the race policy
  V.start = (o) => {
    V.o = { seed: 1, help: true, chains: 5, lanes: false, react: 1, noise: 0.5, look: 9, gain: 3, ...o };
    V.rng = mul(V.o.seed * 104729 + 7);
    // which 10 ring chains (lap x chain) to aim for: exactly `chains` of them, at random
    const all = []; for (let i = 0; i < 10; i++) all.push(i);
    for (let i = all.length - 1; i > 0; i--) { const j = Math.floor(V.rng() * (i + 1)); [all[i], all[j]] = [all[j], all[i]]; }
    V.aimChains = new Set(all.slice(0, V.o.chains));
    V.helpAt = -1; V.wob = 0; V.latBias = (V.rng() - 0.5) * 3;
    V.o.look = 8 + V.rng() * 3; V.o.gain = 2.4 + V.rng() * 1.4;
  };
  V.drive = () => {
    const o = V.o, me = D.me, h = R.h; if (!h || !o) return;
    V.my = 1;
    const s = me.s, lapNow = Math.max(0, Math.floor(me.prog / D.LEN));
    V.wob += 1 / 30; const sway = Math.sin(V.wob * 0.7 + o.seed) * o.noise + V.latBias;
    let lat = sway, tx = null, tz = null;
    // rings: chain k (0..4) of this lap
    for (let i = 0; i < D.RINGS.length; i++) { const rg = D.RINGS[i]; let dd = rg.s - s; if (dd < -D.LEN / 2) dd += D.LEN; if (dd > -1 && dd < 20) { const chain = Math.floor(i / 3) + 5 * lapNow; if (V.aimChains.has(chain)) { lat = rg.lat; } else if (o.dodge) { lat = rg.lat >= 0 ? rg.lat - 4.2 : rg.lat + 4.2; } break; } }
    // (weakest: drift into every jellyfish stretch's middle rather than round them; ride into Rosa's walls)
    if (o.jellies) for (const j of D.JELLIES) { let dd = j.s - s; if (dd < -D.LEN / 2) dd += D.LEN; if (dd > 0 && dd < 7) { lat = j.lat; break; } }
    // the kelp lanes (variant): along the chord, its middle (+ a little wander)
    if (o.lanes) for (const ln of D.LANES) {
      let d0 = ln.s0 - s; if (d0 < -D.LEN / 2) d0 += D.LEN;
      const rx = h.pos.x - ln.ax, rz = h.pos.z - ln.az, u = (rx * ln.ux + rz * ln.uz) / ln.ch, w = rx * ln.uz - rz * ln.ux;
      const inside = u > -0.02 && u < 0.98 && Math.abs(w) < 6;
      if (inside) { const ua = Math.min(1.08, u + o.look / ln.ch), wa = Math.sin(V.wob * 1.3) * o.laneWander; tx = ln.ax + ln.ux * ua * ln.ch + ln.uz * wa; tz = ln.az + ln.uz * ua * ln.ch - ln.ux * wa; break; }
      if (d0 > 0 && d0 < 14) { tx = ln.ax + ln.ux * 6; tz = ln.az + ln.uz * 6; break; }
    }
    if (tx === null) { lat = Math.max(-5.5, Math.min(5.5, lat)); const T = D.posAt(s + o.look, lat); tx = T.x; tz = T.z; }
    const dyaw = V.steerTo(tx, tz, o.gain);
    if (o.gallop && Math.abs(dyaw) < 0.2 && (V.galT = (V.galT || 0) - 1 / 30) <= 0) { V.tapA = true; V.galT = o.gallop; }
    V.maxSpeed = Math.max(V.maxSpeed, 0);
    if (o.help && c.C.act.word === 'HELP') { if (V.helpAt < 0) V.helpAt = V.t + o.react; if (V.t >= V.helpAt) { V.helpAt = -1; V.tapB = true; V.log.push({ ev: 'tapHELP', t: +V.t.toFixed(2) }); } }
  };
  // every rider penguin and Ma Hattie: nobody stands on the sea floor; at the surface (y of their feet/body vs 0)
  V.folkCheck = () => {
    const cb = c.parts.cowboys; let low = null;
    for (const id of ['hattie', 'jinx', 'sunny', 'barnaby', 'rosa', 'abe']) { const f = cb.folk[id]; if (!f || !f.mesh.visible) continue; if (f.pos.y < -0.9 && (!low || f.pos.y < low.y)) low = { id, y: +f.pos.y.toFixed(2), pose: f.pose }; }
    if (low) V.folkLow.push({ t: +V.t.toFixed(1), ...low });
  };
}
const setup = async (page) => { await L.setup(page); await page.evaluate(botInPage); };

// the real way in: swim to your stallion, Hop on (the pill), ride to Ma Hattie at the line, BUBBLE on TALK
async function rideToLine(page, mobile = false) {
  const already = await page.evaluate(() => window.__ch3.parts.ride.riding);
  if (!already) {
  await page.evaluate(() => { const c = window.__ch3, R = c.parts.ride; const h = R.h; window.__b.swim({ x: h.pos.x, y: h.pos.y + 0.5, z: h.pos.z }, 1, 2.5, 90); });
  for (let k = 0; k < 40; k++) {
    const vis = await page.evaluate(() => !document.getElementById('ch3-mount').classList.contains('hidden'));
    if (vis) break;
    await page.evaluate(() => { const R = window.__ch3.parts.ride, h = R.h; window.__b.swim({ x: h.pos.x, y: h.pos.y + 0.3, z: h.pos.z }, 0.6, 1.2, 1); window.__v2.tick(); });
  }
  if (mobile) await page.tap('#ch3-mount'); else await page.click('#ch3-mount');
  await page.evaluate(() => { for (let i = 0; i < 30; i++) window.__v2.tick(); });
  }
  const mounted = await page.evaluate(() => window.__ch3.parts.ride.riding);
  // ride to the line
  const r = await page.evaluate(() => {
    const V = window.__v2, c = window.__ch3, D = c.parts.derby, R = c.parts.ride; V.on = true;
    const ls = D.lineSpot; let T = 0, word = null;
    // round the pier's west end (it runs x -21..-58 at z -50, the Wet Barn under its end), as a player steers round it
    const wps = [[-66, -64], [-67, -40], [ls.x, ls.z]]; let wi = 0;
    while (T < 120) { const [wx, wz] = wps[wi]; const dd = Math.hypot(R.h.pos.x - wx, R.h.pos.z - wz); if (wi < wps.length - 1 && dd < 4) { wi++; continue; }
      V.my = wi < wps.length - 1 || dd > 5 ? 1 : 0.0; V.steerTo(wx, wz, 3); V.tick(); T += 1 / 30; word = c.C.act.word; if (wi === wps.length - 1 && word === 'TALK' && dd < 8 && /hattie/.test(c.C.act.best?.id || '')) break; }
    V.my = 0; V.mx = 0; for (let i = 0; i < 10; i++) V.tick();
    return { T: +T.toFixed(1), word: c.C.act.word, who: c.C.act.best?.id || null, energy: R.energy, d: Math.hypot(R.h.pos.x - ls.x, R.h.pos.z - ls.z) };
  });
  r.mounted = mounted;
  return r;
}
// tap BUBBLE (TALK) at Ma Hattie and wait for the 3-2-1 to finish (or a card)
async function talkStart(page, mobile = false) {
  if (mobile) await page.tap('#btnB'); else await page.keyboard.press('KeyE');
  return page.evaluate(() => { const V = window.__v2, c = window.__ch3, D = c.parts.derby; V.my = 1; V.mx = 0; let T = 0; const states = [];
    while (T < 12) { V.tick(); T += 1 / 30; if (states[states.length - 1] !== D.stateName) states.push(D.stateName); if (D.stateName === 'race') break; if (c.parts.story.open && D.stateName === 'line') break; }
    return { states, card: c.parts.story.open ? document.getElementById('story-text').textContent : null, title: c.parts.story.open ? document.getElementById('story-title').textContent : null, tries: c.ch3.s.tries }; });
}
// the race, 5 s at a time; returns derby state at your finish
async function race(page, o, maxT = 300) {
  await page.evaluate((o) => window.__v2.start(o), o);
  let T = 0, r;
  while (T < maxT) {
    r = await page.evaluate((still) => { const V = window.__v2, D = window.__ch3.parts.derby; for (let i = 0; i < 150; i++) { if (still) { V.my = 0; V.mx = 0; } else V.drive(); V.tick(); if (i % 15 === 0) V.folkCheck(); if (D.me.done) break; } return { done: D.me.done, st: D.stateName }; }, !!o.still);
    T += 5; if (r.done) break;
  }
  return page.evaluate(() => { const V = window.__v2, D = window.__ch3.parts.derby; V.my = 0; V.mx = 0; const s = D.state(); s.items = D.me.items; s.log = D.TUNE ? null : null; s.dlog = D.log.slice(-80); s.vlog = V.log.slice(); return s; });
}
// read on through cards with BUBBLE until step done / back at line / maxT
async function readOn(page, maxT = 90, mobile = false) {
  const pages = [];
  for (let T = 0; T < maxT; T += 0.5) {
    const r = await page.evaluate(() => { const c = window.__ch3, V = window.__v2; for (let i = 0; i < 15; i++) { V.folkCheck(); V.tick(); }
      return { open: c.parts.story.open, title: document.getElementById('story-title').textContent, text: document.getElementById('story-text').textContent, step: c.ch3.s.step, st: c.parts.derby.stateName }; });
    if (r.open) { if (!pages.length || pages[pages.length - 1].text !== r.text) pages.push({ title: r.title, text: r.text }); if (mobile) await page.tap('#btnB'); else await page.keyboard.press('KeyE'); }
    if (!r.open && r.step === 'done') break;
    if (!r.open && r.st === 'line' && pages.length) break;
  }
  return pages;
}
module.exports = { L, check, summary, setup, rideToLine, talkStart, race, readOn, botInPage };
