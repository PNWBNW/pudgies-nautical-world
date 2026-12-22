// verify1: my own helpers. Reuses only the seeding/loading helpers (gotoWV, dive, setup, seed8, read, check, summary).
// The bot steers from part 2's course landmark (world.landmarks.derby.course) and the rings' drawn instance matrices,
// not from derby.js's own course math; it starts the race by a real BUBBLE press / tap on Ma Hattie's TALK.
const L = require('../lib.js');
const MOB = process.argv.includes('--mobile');
function vbInPage() {
  if (window.__vb) return;
  const d = window.__dive, st = d.input.state, c = window.__ch3, D = c.parts.derby, R = c.parts.ride, B = window.__b;
  const ang = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
  const CP = d.world.landmarks.derby.course, N = CP.length;
  const segL = []; let LEN = 0; for (let i = 0; i < N; i++) { const j = (i + 1) % N; const l = Math.hypot(CP[j].x - CP[i].x, CP[j].z - CP[i].z); segL.push(l); LEN += l; }
  const SEG = LEN / N;
  // rings as drawn: the instanced mesh with 15 instances whose geometry is a torus+floats
  const ringMesh = D.meshes.find((m) => m.isInstancedMesh && m.count === 15);
  const M = new d.P.pos.constructor(); const m4 = new (ringMesh.instanceMatrix.constructor === Float32Array ? Object : Object)();
  const rings = [];
  const arr = ringMesh.instanceMatrix.array;
  for (let i = 0; i < 15; i++) rings.push({ x: arr[i * 16 + 12], z: arr[i * 16 + 14], idx: -1 });
  const nearestIdx = (x, z, i0 = null, w = 20) => { let bi = 0, bd = Infinity; const rng = i0 === null ? [0, N - 1] : [i0 - w, i0 + w]; for (let k = rng[0]; k <= rng[1]; k++) { const i = ((k % N) + N) % N; const dd = (CP[i].x - x) ** 2 + (CP[i].z - z) ** 2; if (dd < bd) { bd = dd; bi = i; } } return bi; };
  for (const r of rings) r.idx = nearestIdx(r.x, r.z);
  const vb = window.__vb = { o: null, idx: null, steer: 0, thr: 0, planned: 0, rng: null, helpAt: -1, log: [], wantHelp: false, brushAt: [] };
  const mul = (a) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const poll0 = d.input.poll;
  d.input.poll = (dt) => { poll0(dt); if (vb.o) { st.moveY = vb.thr; st.moving = vb.thr > 0; st.moveX = vb.steer; st.lookX = 0; st.lookY = 0; st.lookDX = 0; st.lookDY = 0; st.lookIdle = 2; } };
  let take = new Map(), lapK = 0;
  vb.drive = () => {
    const o = vb.o, h = R.h; if (!o || !h) return;
    if (o.manual) return;
    if (o.still) { vb.steer = 0; vb.thr = 0; return; }
    vb.thr = 1;
    vb.idx = nearestIdx(h.pos.x, h.pos.z, vb.idx);
    // next ring ahead within ~20 m (by course index), if planned
    let tgt = null;
    for (const r of rings) {
      let di = r.idx - vb.idx; if (di < -N / 2) di += N; if (di > N / 2) di -= N;
      const dm = di * SEG;
      if (dm > 1.5 && dm < 20) {
        const key = r.idx + ':' + Math.floor((D.me.prog + 20) / LEN);
        if (!take.has(key)) take.set(key, vb.rng() < o.rings);
        if (take.get(key)) { tgt = r; break; }
      }
    }
    let tx, tz;
    if (tgt) { tx = tgt.x; tz = tgt.z; }
    else { const j = (vb.idx + Math.round(o.look / SEG)) % N; tx = CP[j].x; tz = CP[j].z; }
    const want = Math.atan2(tx - h.pos.x, tz - h.pos.z), dy = ang(want, R.yaw);
    vb.steer = Math.max(-1, Math.min(1, -dy * o.gain));
    // injected kelp brushes (the weakest decent player: 3 of them, the most a decent player has)
    for (const b of vb.brushAt) if (!b.done && D.me.prog > b.at) { b.done = true; D.brush(); }
  };
  vb.start = (o) => {
    vb.o = { seed: 1, rings: 0.5, look: 10, gain: 3, still: false, brushes: 0, ...o };
    vb.rng = mul(vb.o.seed * 9973 + 7);
    take = new Map(); vb.idx = null;
    vb.brushAt = []; for (let k = 0; k < vb.o.brushes; k++) vb.brushAt.push({ at: 100 + vb.rng() * 1000, done: false });
  };
  vb.stop = () => { vb.o = null; vb.steer = 0; vb.thr = 0; };
  vb.ticks = (n, stopOn = null) => { for (let i = 0; i < n; i++) { vb.drive(); B.tick(); if (stopOn && stopOn()) return i; } return n; };
  vb.LEN = LEN;
}
async function pressB(page) {
  if (MOB) { await page.tap('#btnB'); }
  else { await page.keyboard.down('KeyE'); await page.waitForTimeout(60); await page.keyboard.up('KeyE'); }
  await page.evaluate(() => { for (let i = 0; i < 3; i++) window.__b.tick(); });
}
// mounted, by the line, near Ma Hattie; then a real TALK press. Returns what happened.
async function talkHattie(page, energy = null) {
  const pre = await L.toLine(page, energy);
  const word = await page.evaluate(() => window.__ch3.C.act.word);
  const btn = await page.evaluate(() => document.querySelector('#btnB span').textContent);
  await pressB(page);
  await page.evaluate(() => { for (let i = 0; i < 6; i++) window.__b.tick(); });
  const after = await page.evaluate(() => { const c = window.__ch3, D = c.parts.derby; return { state: D.stateName, open: c.parts.story.open, title: document.getElementById('story-title').textContent, text: document.getElementById('story-text').textContent, tries: c.ch3.s.tries }; });
  return { word, btn, ...after };
}
// one race, from the 3-2-1 to home. o: bot options; help: true|false; react: s
async function raceIt(page, o, help, react = 0.8, maxT = 330) {
  await page.evaluate(vbInPage);
  await page.evaluate((o) => window.__vb.start(o), o);
  // wait for lineup -> count -> race
  let T = 0, helpPressed = false, helpSeen = false, helpSeenAt = 0;
  while (T < maxT) {
    const s = await page.evaluate(() => { const vb = window.__vb, D = window.__ch3.parts.derby, c = window.__ch3; vb.ticks(60, () => c.C.act.word === 'HELP' && !vb.__helpSeen); const w = c.C.act.word; if (w === 'HELP') vb.__helpSeen = true; return { st: D.stateName, done: D.me.done, word: w, t: window.__b.t, btn: document.querySelector('#btnB span').textContent }; });
    T += 2;
    if (s.word === 'HELP' && !helpSeen) { helpSeen = true; helpSeenAt = s.t; }
    if (help && s.word === 'HELP' && !helpPressed) {
      // reaction time: keep riding (the bot) for `react` s, then a real press/tap
      await page.evaluate((n) => window.__vb.ticks(n), Math.round(react * 30));
      const w2 = await page.evaluate(() => ({ w: window.__ch3.C.act.word, btn: document.querySelector('#btnB span').textContent }));
      if (w2.w === 'HELP') { await pressB(page); helpPressed = w2.btn; }
    }
    if (s.done) break;
  }
  const out = await page.evaluate(() => { const D = window.__ch3.parts.derby; window.__vb.stop(); return D.state(); });
  out.helpSeen = helpSeen; out.helpPressed = helpPressed; out.T = T;
  return out;
}
// read every card on (a real press each time), until step done or back at the line
async function readCards(page, maxT = 160) {
  const pages = [];
  for (let T = 0; T < maxT; T++) {
    const r = await page.evaluate(() => { const c = window.__ch3; for (let i = 0; i < 30 && !c.parts.story.open; i++) window.__b.tick(); return { open: c.parts.story.open, title: document.getElementById('story-title').textContent, text: document.getElementById('story-text').textContent, step: c.ch3.s.step, st: c.parts.derby.stateName }; });
    if (r.open) { if (!pages.length || pages[pages.length - 1].text !== r.text) pages.push({ title: r.title, text: r.text }); await pressB(page); await page.waitForTimeout(30); }
    if (r.step === 'done' && !r.open) break;
    if (r.st === 'line' && pages.length >= 2 && !r.open) break;
  }
  return pages;
}
module.exports = { ...L, vbInPage, pressB, talkHattie, raceIt, readCards, MOB };
