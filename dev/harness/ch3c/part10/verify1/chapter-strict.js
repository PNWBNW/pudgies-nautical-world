// Exit (part 10): a bot plays the whole of chapter three on the snorkel, from a fresh chapter-two-complete save to the
// ending card, with no teleports and no air warning. Run with --mobile (the phone profile: touch, its viewport).
// One page, no reload. The bot only steers (the view turned and the left stick pushed, as the thumbs do), presses
// BUBBLE / DASH / the pill, and taps the cards' buttons; it never sets a position. A watcher checks every tick and every
// real frame: any move over 1.5 m in one frame is a jump, allowed only where the game itself moves you (hopping on or
// off, landing on a stallion's back, the stallion walking into its stall, Ma Hattie lining you up, the far HELP fade).
// The opening tapped through; Ma Hattie's hello; Dusty (TALK); three grapes dived for at flat B; DROP at Whisper Weed
// B, hide, the stallion comes by itself, creep, DASH; the tame (a careful player: leans the right way most times, FEEDs
// in a breather); a name tapped; ridden home on the thumbs; FEED, BRUSH, BEDDING; mending day (five PLANTs, the kelp
// strand, Sunny); supper; swim to corral #1, hop on by the pill, ride to the line, TALK to Ma Hattie; the Coral Derby
// (HELP for Abe); the ribbon, Jinx; the ending card.
// node harness.js ch3c/part10/chapter.js --mobile
const L = require('../lib.js');
const fs = require('fs');
const MOB = process.argv.includes('--mobile');
const SEED = +(process.env.SEED || 5);
module.exports = async (page, h) => {
  const { check } = L;
  if (!MOB) await page.setViewportSize({ width: 844, height: 390 });
  const s0 = L.ch2Done(); check('(seed) a pure pre-chapter-3 save', !s0.ch3 && !s0.ranch && !s0.look && !s0.relics.hat && !s0.relics.saddle, JSON.stringify(s0.relics));
  await L.gotoWV(page, h, s0);
  const tap = async (sel) => { const b = await page.evaluate((sel) => { const e = document.querySelector(sel); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }, sel); if (!b) return false; if (MOB) await page.touchscreen.tap(b.x, b.y); else await page.mouse.click(b.x, b.y); return true; };
  await tap('.outfit-card[data-outfit="snorkel"]');
  await tap('#start');
  await L.waitStills(page);
  const st0 = await L.tapTo(page, Infinity, 300);
  await page.waitForFunction(() => window.__dive.G.mode === 'play' && !window.__dive.stills()?.playing, null, { timeout: 30000 });
  await page.waitForTimeout(400);
  await page.evaluate(() => { window.__dive.input.state.enabled = true; });
  await L.setup(page);
  check('the opening played through; in the water on the snorkel', st0 && !st0.playing && (await page.evaluate(() => window.__dive.P.outfit)) === 'snorkel', await page.evaluate(() => window.__dive.P.outfit));
  // ---- the watcher: jumps per tick and per real frame; the thumbs ----
  await page.evaluate(() => {
    const d = window.__dive, P = d.P, B = window.__b, c = window.__ch3, p = c.parts, R = p.ride, D = p.derby, tm = p.tame, st = d.input.state;
    const W = window.__W = { jumps: [], last: P.pos.clone(), mounted: R.mounted, mode: R.mode, tame: tm.state, derby: D.stateName, frames: 0, teleports: 0 };
    const ctx = () => ({ step: c.ch3.s.step, mounted: R.mounted, mode: R.mode, tame: tm.state, derby: D.stateName, tangle: D.state().tangle?.phase });
    W.chk = (src) => {
      const dd = P.pos.distanceTo(W.last);
      if (dd > 1.5) {
        const now = ctx();
        const why = W.mounted !== R.mounted ? 'hop' : W.tame !== tm.state ? 'tame' : W.mode !== R.mode ? 'ride-' + R.mode : (W.derby !== D.stateName || D.stateName === 'lineup') ? 'lineup' : (now.tangle === 'helping' || now.tangle === 'free') ? 'help' : null;
        W.jumps.push({ src, t: +B.t.toFixed(2), d: +dd.toFixed(2), why, ...now });
      }
      W.last.copy(P.pos); W.mounted = R.mounted; W.mode = R.mode; W.tame = tm.state; W.derby = D.stateName;
    };
    const t0 = B.tick; B.tick = (dt) => { t0(dt); W.chk('tick'); };
    const raf = () => { W.frames++; W.chk('frame'); requestAnimationFrame(raf); }; requestAnimationFrame(raf);
    // the thumbs (as part 6's e2e): after the real poll
    const T = window.__T = { on: false, lx: 0, ly: 0, mx: 0, my: 0 };
    const poll0 = d.input.poll;
    d.input.poll = (dt) => { poll0(dt); if (T.on) { st.lookX = T.lx; st.lookY = T.ly; st.moveX = T.mx; st.moveY = T.my; st.moving = T.my !== 0; st.lookDX = 0; st.lookDY = 0; st.lookIdle = (T.lx || T.ly) ? 0 : st.lookIdle + 0.05; } };
    B.t = 0; B.minAir = 1e9; B.warn = false; B.floats = 0;
  });
  await page.evaluate(() => {
    const d = window.__dive, P = d.P, B = window.__b, c = window.__ch3, p = c.parts, R = p.ride;
    const V = window.__V = { j: [], toasts: [], lowAir: 0, minAir: 1e9, deep: 0, maxYours: 0, steps: [c.ch3.s.step], outfits: new Set(), last: P.pos.clone(), n: 0, airAt: null, stalObjs: 0 };
    const la = d.audio.lowAir; d.audio.lowAir = (...a) => { V.lowAir++; return la?.apply(d.audio, a); };
    const to = d.hud.toast; d.hud.toast = (m, ...a) => { V.toasts.push(String(m).replace(/<[^>]+>/g, ' ')); return to.call(d.hud, m, ...a); };
    const chk = (src) => {
      V.n++;
      const dd = P.pos.distanceTo(V.last);
      if (dd > 0.6) V.j.push({ src, t: +B.t.toFixed(2), d: +dd.toFixed(2), step: c.ch3.s.step, mounted: R.mounted, mode: R.mode, tame: p.tame.state, derby: p.derby.stateName, tg: p.derby.state().tangle?.phase });
      V.last.copy(P.pos);
      if (P.air < V.minAir) { V.minAir = P.air; V.airAt = { step: c.ch3.s.step, y: +P.pos.y.toFixed(2) }; }
      V.deep = Math.max(V.deep, -P.pos.y);
      V.outfits.add(P.outfit);
      const s = c.ch3.s.step; if (V.steps[V.steps.length - 1] !== s) V.steps.push(s);
      const y = p.stallion.all.filter((x) => x.visible && (x.owner === 'ride' || x.kind === 'yours')).length; V.maxYours = Math.max(V.maxYours, y);
    };
    const t0 = B.tick; B.tick = (dt) => { t0(dt); chk('tick'); };
    const raf = () => { chk('frame'); requestAnimationFrame(raf); }; requestAnimationFrame(raf);
  });
  const steps = [await page.evaluate(() => window.__ch3.ch3.s.step)];
  const air = [];
  const airNow = () => page.evaluate(() => { const B = window.__b; return { warn: B.warn, floats: B.floats, minAir: +B.minAir.toFixed(1), t: +B.t.toFixed(1) }; });
  // ---- arrive: the hello at the pier, Dusty in the Wet Barn (as part 7's arc) ----
  const a = await page.evaluate(() => {
    const B = window.__b, c = window.__ch3, p = c.parts, C = c.C, V = B.V, cb = p.cowboys;
    const readOn = () => { let k = 0; while (p.story.open && k < 12) { B.press('b'); B.wait(0.4); k++; } return k; };
    const ha = cb.folk.hattie.at;
    B.swim(new V(ha.x, -0.5, ha.z - 10), 1, 2.5, 60, 0.35);
    let k = 0; while (!p.story.open && k < 90) { B.tick(); k++; }
    const o = { hello: p.story.open && document.getElementById('story-title').textContent };
    readOn();
    const wb = C.L.wetBarn;
    B.swim(new V(wb.door.x - 3, -0.5, wb.door.z - 2), 1, 2.5, 80, 0.35);
    B.swim(new V(wb.door.x - 2, -3.6, wb.door.z), 1, 1, 20, 0.45);
    B.swim(new V(wb.door.x + 3, -4.0, wb.door.z), 1, 1, 20, 0.45);
    const du = cb.folk.dusty.at;
    B.swim(new V(du.x, Math.min(-0.4, du.y + 0.6), du.z - 2.5), 0.8, 0.8, 30, 0.45);
    B.wait(0.3);
    o.word = C.act.word; B.press('b'); B.wait(0.3);
    o.dusty = p.story.open && document.getElementById('story-title').textContent;
    readOn();
    o.step = c.ch3.s.step;
    B.swim(new V(wb.door.x - 2, -3.6, wb.door.z), 1, 1, 20, 0.45);
    B.swim(new V(wb.door.x - 3, -0.5, wb.door.z - 2), 1, 0.8, 10, 0.45);
    return o;
  });
  air.push(await airNow());
  check('arrive: Ma Hattie\'s hello, Dusty by TALK -> grapes', a.hello === 'Ma Hattie Marlow' && a.word === 'TALK' && a.dusty === 'Dusty Reed' && a.step === 'grapes', JSON.stringify(a));
  steps.push(a.step);
  // ---- grapes: three ripe clusters at flat B, dived for (as part 5's careful) ----
  const g = await page.evaluate((SEED) => {
    const d = window.__dive, P = d.P, B = window.__b, c = window.__ch3, gr = c.parts.grapes, V = B.V;
    let s = SEED * 2654435761 >>> 0; c.C.rand = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const breathe = () => { B.swim(new V(P.pos.x, -0.3, P.pos.z), 1, 0.5, 8, 0.5); B.wait(1.2); };
    const flat = gr.clusters.filter((k) => k.flat === 1);
    const fB = { x: flat.reduce((a, k) => a + k.x, 0) / flat.length, z: flat.reduce((a, k) => a + k.z, 0) / flat.length };
    B.swim(new V(fB.x, -0.35, fB.z), 1, 5, 120, 0.25);
    for (let n = 0; n < 6 && gr.count < 3; n++) {
      const ripe = flat.filter((k) => k.ripe).sort((u, v) => Math.hypot(u.x - P.pos.x, u.z - P.pos.z) - Math.hypot(v.x - P.pos.x, v.z - P.pos.z));
      if (!ripe.length) { B.wait(3); continue; }
      const k = ripe[0], before = gr.count;
      if (P.air < 25) breathe();
      B.swim(new V(k.x, -0.35, k.z), 1, 1.5, 20, 0.3);
      let T = 0; B.bot = true; B.thr = 1;
      while (gr.count === before && T < 9 && P.air > 9) { B.aim(new V(k.x, k.y + 0.25, k.z), 0.35); B.tick(); T += 1 / 30; }
      B.bot = false;
      breathe();
    }
    return { count: gr.count, step: c.ch3.s.step };
  }, SEED);
  air.push(await airNow());
  check('grapes: three dived for -> catch', g.count === 3 && g.step === 'catch', JSON.stringify(g));
  steps.push(g.step);
  // ---- the catch: DROP at weed B, hide, it comes, creep, DASH ----
  const k = await page.evaluate(() => {
    const d = window.__dive, P = d.P, B = window.__b, c = window.__ch3, p = c.parts, C = c.C, V = B.V, w = d.world, g = p.grapes, sn = p.sneak;
    const o = {};
    const Wd = g.patches[1];
    let dx = P.pos.x - Wd.x, dz = P.pos.z - Wd.z; const n = Math.hypot(dx, dz); dx /= n; dz /= n;
    let e = 0; while (w.weedDensity(Wd.x + dx * e, Wd.z + dz * e) >= 0.5 && e < 15) e += 0.25;
    const Q = new V(Wd.x + dx * (e - 1), -0.35, Wd.z + dz * (e - 1));
    B.swim(new V(Q.x + dx * 8, -0.35, Q.z + dz * 8), 1, 2, 90, 0.3);
    B.swim(Q, 0.5, 0.8, 20, 0.3);
    o.word = C.act.word;
    for (let i = 0; i < 3 && g.count > 1; i++) { B.press('b'); B.wait(0.35); }
    const pile = g.piles[1]; o.pile = pile ? pile.n : 0;
    if (!pile) return o;
    let H = null, best = -1;
    for (let a = 0; a < 24; a++) for (let rr = 0.75; rr <= 2.5; rr += 0.25) { const x = pile.x + Math.cos(a / 24 * 6.283) * rr, z = pile.z + Math.sin(a / 24 * 6.283) * rr, dd = w.weedDensity(x, z); const sc = dd - rr * 0.08; if (dd >= 0.6 && sc > best) { best = sc; H = new V(x, -0.35, z); } }
    B.swim(H, 0.5, 0.4, 20, 0.3);
    let T = 0; B.bot = true; B.thr = 0;
    while (!(sn.visit && sn.visit.state === 'graze') && T < 150) { B.tick(); T += 1 / 30; }
    B.bot = false; o.waited = +T.toFixed(1); o.grazed = !!(sn.visit && sn.visit.state === 'graze');
    T = 0; B.bot = true;
    while (sn.visit && sn.visit.state === 'graze' && !sn.visit.inReach && T < 40) {
      const lp = sn.visit.h.s.mouthAnchor.getWorldPosition(new V());
      const sx = P.pos.x + (lp.x - P.pos.x) * 0.1, sz = P.pos.z + (lp.z - P.pos.z) * 0.1;
      B.thr = w.weedDensity(sx, sz) >= 0.55 ? 0.45 : 0.3; B.aim(new V(lp.x, -0.35, lp.z), 0.3); B.tick(); T += 1 / 30;
    }
    B.bot = false; o.inReach = !!(sn.visit && sn.visit.inReach);
    B.press('a'); B.wait(0.8);
    o.step = c.ch3.s.step; o.busy = p.tame.busy;
    return o;
  });
  air.push(await airNow());
  check('the catch: DROP, hide, it came by itself, creep, DASH -> tame', k.word === 'DROP' && k.grazed && k.inReach && k.step === 'tame' && k.busy, JSON.stringify(k));
  steps.push(k.step);
  // ---- the tame: a careful player (the right way 85%, react 0.3-0.6 s), FEED in a breather ----
  const t = await page.evaluate((SEED) => {
    const B = window.__b, c = window.__ch3, p = c.parts, C = c.C, tame = p.tame, g = p.grapes, T = window.__T;
    let s = SEED * 7 + 3; const rnd = () => { s = (s * 1103515245 + 12345) >>> 0; return s / 4294967296; };
    const LEAN = { left: [1, 0], right: [-1, 0], breach: [0, 1], dive: [0, -1] };
    T.on = true; T.mx = 0; T.my = 0;
    let last = null, at = 0, plan = null, fed = false;
    for (let t = 0; t < 300 && tame.state !== 'naming' && tame.busy; t += 1 / 30) {
      const ph = tame.state;
      if (ph !== last) { if (ph === 'tell') { at = B.t; const bk = tame.buck; plan = rnd() < 0.85 ? { dir: LEAN[bk], a: 0.3 + rnd() * 0.3, hold: 0.5 + rnd() * 0.4 } : null; } if (ph === 'breather' && !fed && g.count > 0) { T.lx = T.ly = 0; B.wait(0.5); B.press('b'); fed = true; } last = ph; }
      const el = B.t - at; if (plan && el >= plan.a && el < plan.a + plan.hold) { T.lx = plan.dir[0]; T.ly = plan.dir[1]; } else { T.lx = 0; T.ly = 0; }
      B.tick();
    }
    T.on = false; T.lx = T.ly = 0;
    return { state: tame.state, fed, names: document.querySelectorAll('#ch3-name-pick button').length };
  }, SEED);
  air.push(await airNow());
  check('the tame: tamed, the names card', t.state === 'naming' && t.names === 3, JSON.stringify(t));
  await page.waitForTimeout(300);
  await tap('#ch3-name-pick button:nth-child(1)');
  await page.waitForTimeout(400);
  steps.push(await page.evaluate(() => window.__ch3.ch3.s.step));
  // ---- ride home on the thumbs; the stall; FEED, BRUSH, BEDDING; the saddle card (as part 6's e2e) ----
  const r = await page.evaluate(() => {
    const d = window.__dive, B = window.__b, c = window.__ch3, p = c.parts, C = c.C, R = p.ride, st = d.input.state, V = B.V, wb = C.L.wetBarn, T = window.__T;
    const o = { riding0: R.riding };
    let n = 0; while (p.story.open && n < 8) { B.press('b'); B.wait(0.3); n++; }
    T.on = true; T.my = 1; let t = 0, wi = 0; const way = [[wb.door.x - 26, wb.door.z - 18], [wb.door.x - 3, wb.door.z]];
    while (R.riding && t < 150) {
      const [tx, tz] = way[wi]; if (wi === 0 && Math.hypot(tx - R.h.pos.x, tz - R.h.pos.z) < 8) wi = 1;
      const want = Math.atan2(tx - R.h.pos.x, tz - R.h.pos.z), df = Math.atan2(Math.sin(want - R.yaw), Math.cos(want - R.yaw));
      T.lx = Math.max(-1, Math.min(1, -df * 2));
      B.tick(); t += 1 / 30;
      let m = 0; while (p.story.open && m < 8) { B.press('b'); m++; }
    }
    T.on = false; T.lx = 0; T.my = 0;
    o.rideT = +t.toFixed(1); o.step1 = c.ch3.s.step;
    for (let i = 0; i < 30 * 20 && R.mode !== 'stall'; i++) B.tick();
    o.mode = R.mode;
    B.swim(new V(wb.door.x - 2, -3.6, wb.door.z), 0.8, 1, 20, 0.4); B.swim(new V(wb.door.x + 3, -4, wb.door.z), 0.8, 1, 20, 0.4); B.swim(p.care.jobPoint, 0.6, 0.5, 20, 0.4); B.wait(0.4);
    o.words = [C.act.word]; B.press('b'); B.wait(3.3); o.words.push(C.act.word);
    st.b.pressed = true; st.b.down = true; B.tick(); let k = 0; while (!p.care.done.brush && k < 150) { st.b.down = true; B.tick(); k++; } st.b.down = false; st.b.released = true; B.tick();
    o.words.push(C.act.word); B.press('b'); B.wait(0.6);
    o.card = p.story.open && document.getElementById('story-title').textContent;
    n = 0; while (p.story.open && n < 8) { B.press('b'); B.wait(0.4); n++; }
    o.step2 = c.ch3.s.step;
    return o;
  });
  air.push(await airNow());
  check('ridden home -> care; into the stall; FEED, BRUSH, BEDDING; the saddle card -> mend', r.riding0 && r.step1 === 'care' && r.mode === 'stall' && r.words.join() === 'FEED,BRUSH,BEDDING' && r.card === 'Saddle and bridle' && r.step2 === 'mend', JSON.stringify(r));
  steps.push(r.step1, r.step2);
  // ---- mending day (as part 7's arc) ----
  const m = await page.evaluate(() => {
    const d = window.__dive, P = d.P, B = window.__b, c = window.__ch3, p = c.parts, m = p.mend, C = c.C, V = B.V, wb = C.L.wetBarn;
    const swimTop = (x, z, r = 1.5, maxT = 60) => B.swim(new V(x, -0.55, z), 1, r, maxT, 0.35);
    const breathe = () => { B.swim(new V(P.pos.x, -0.4, P.pos.z), 1, 0.4, 6, 0.5); B.wait(0.6); };
    B.swim(new V(wb.door.x - 2, -3.6, wb.door.z), 1, 1, 20, 0.45);
    B.swim(new V(wb.door.x - 3, -0.5, wb.door.z - 2), 1, 0.8, 10, 0.45);
    for (const [x, z] of [[-34, -80], [18, -86]]) swimTop(x, z, 2.5);
    const words = [], mended = [];
    for (let i = 0; i < 5; i++) {
      const pc = m.pieces[i];
      swimTop(pc.x, pc.z, 1.6);
      B.swim(pc.at, 0.8, 0.6, 12, 0.45); B.wait(0.1);
      const st = m.state(); let best = -1, bd = 1e9;
      m.gaps.forEach((g, k) => { if (st.filled[k]) return; const dd = Math.hypot(g.x - P.pos.x, g.z - P.pos.z); if (dd < bd) { bd = dd; best = k; } });
      const g = m.gaps[best];
      B.swim(new V(g.x, g.y + 2.4, g.z), 0.8, 0.9, 12, 0.45); B.wait(0.2);
      words.push(C.act.word); B.press('b'); mended.push(c.ch3.s.mended);
      breathe();
    }
    const s = m.strandAt;
    swimTop(s.x - 2, s.z - 2, 1.5, 80);
    B.swim(new V(s.x, s.y + 1.2, s.z), 0.8, 0.8, 12, 0.45); B.wait(0.2);
    const held = m.state().holdStrand;
    breathe();
    const w = p.cowboys.where('sunny');
    swimTop(w.x, w.z, 2.5, 80); B.wait(0.3);
    let k = 0; while (!p.story.open && k < 120) { B.tick(); k++; }
    const o = { words, mended, held, card: p.story.open && document.getElementById('story-title').textContent };
    let n = 0; while (p.story.open && n < 8) { B.press('b'); B.wait(0.4); n++; }
    o.step = c.ch3.s.step;
    return o;
  });
  air.push(await airNow());
  check('mending day: five PLANTs, the strand, Sunny; supper -> derby', m.words.every((w) => w === 'PLANT') && m.mended.join() === '1,2,3,4,5' && m.held && m.card === 'Supper on the pier' && m.step === 'derby', JSON.stringify(m));
  steps.push(m.step);
  // ---- to corral #1, hop on by the pill ----
  const cr = await page.evaluate(() => {
    const d = window.__dive, P = d.P, B = window.__b, c = window.__ch3, p = c.parts, C = c.C, R = p.ride, V = B.V;
    for (let i = 0; i < 30 * 30 && R.mode !== 'corral'; i++) B.tick();
    const h = R.h, o = { mode0: R.mode, at: [+h.pos.x.toFixed(1), +h.pos.z.toFixed(1)] };
    B.swim(new V(h.pos.x, -0.45, h.pos.z), 1, 3.2, 90, 0.35); B.wait(0.4);
    o.d = +Math.hypot(P.pos.x - h.pos.x, P.pos.z - h.pos.z).toFixed(1);
    o.pill = !document.getElementById('ch3-mount').classList.contains('hidden');
    return o;
  });
  await page.waitForTimeout(300);
  const hopped = await tap('#ch3-mount');
  await page.waitForTimeout(1500);
  const cr2 = await page.evaluate(() => { const R = window.__ch3.parts.ride; for (let i = 0; i < 40; i++) window.__b.tick(); return { mode: R.mode, mounted: R.mounted }; });
  check('corral #1: swum to, hopped on by the pill', cr.pill && hopped && cr2.mounted, JSON.stringify({ ...cr, ...cr2 }));
  // ---- ride to the line, TALK to Ma Hattie ----
  const ln = await page.evaluate(() => {
    const d = window.__dive, B = window.__b, c = window.__ch3, p = c.parts, C = c.C, R = p.ride, D = p.derby, T = window.__T;
    const ls = D.lineSpot, hz = p.cowboys.where('hattie');
    const way = [[-55, -75], [-65, -50], [ls.x - 5, ls.z - 6], [hz.x - 2.5, hz.z - 2]];   // (round the west end of the pier and the barn)
    T.on = true; T.my = 1; let t = 0, wi = 0, path = [];
    while (t < 120) {
      const [tx, tz] = way[wi]; const dd = Math.hypot(tx - R.h.pos.x, tz - R.h.pos.z);
      if (dd < (wi === way.length - 1 ? 2.5 : 5)) { if (wi < way.length - 1) wi++; else break; }
      const want = Math.atan2(tx - R.h.pos.x, tz - R.h.pos.z), df = Math.atan2(Math.sin(want - R.yaw), Math.cos(want - R.yaw));
      T.lx = Math.max(-1, Math.min(1, -df * 2)); T.my = dd < 10 && wi === way.length - 1 ? 0.5 : 1;
      B.tick(); t += 1 / 30; if ((t * 30 | 0) % 60 === 0) path.push([+R.h.pos.x.toFixed(0), +R.h.pos.z.toFixed(0)]);
      let m = 0; while (p.story.open && m < 8) { B.press('b'); m++; }
    }
    T.my = 0; T.lx = 0; for (let i = 0; i < 45; i++) B.tick(); T.on = false;
    const o = { t: +t.toFixed(1), wi, path: path.join(' '), word: C.act.word, dH: +Math.hypot(R.h.pos.x - hz.x, R.h.pos.z - hz.z).toFixed(1) };
    if (C.act.word === 'TALK') { B.press('b'); B.wait(0.4); }
    o.card = p.story.open && document.getElementById('story-title').textContent;
    let n = 0; while (p.story.open && D.stateName !== 'lineup' && n < 8) { B.press('b'); B.wait(0.4); n++; }
    for (let i = 0; i < 30 * 3 && D.stateName === 'lineup'; i++) B.tick();
    o.state = D.stateName;
    return o;
  });
  check('ridden to the line on the thumbs; TALK to Ma Hattie lines you up', ln.state === 'lineup' || ln.state === 'count' || ln.state === 'race', JSON.stringify(ln));
  // ---- the Coral Derby, with HELP ----
  await page.evaluate(L.rbInPage);
  await page.evaluate(() => window.__rb.start({ seed: 2, help: true, rings: 0.8 }));
  for (let T = 0; T < 400; T += 5) { const dn = await page.evaluate(() => { window.__rb.ticks(150); return window.__ch3.parts.derby.me.done; }); if (dn) break; }
  const race = await page.evaluate(() => { const D = window.__ch3.parts.derby; window.__rb.stop(); return D.state(); });
  air.push(await airNow());
  check('the Coral Derby ridden, Abe helped', race.place >= 1 && race.tangle?.by === 'you', JSON.stringify({ place: race.place, time: race.time, tangle: race.tangle }));
  // ---- read on to the ending card (a lower place: the kind card, a rest, and the line again) ----
  let end = null;
  for (let tries = 0; tries < 4; tries++) {
    end = await page.evaluate(() => { const c = window.__ch3, B = window.__b, o = []; for (let i = 0; i < 4000; i++) { if (c.parts.end.open) break; if (c.parts.story.open) { o.push(document.getElementById('story-title').textContent); B.press('b'); for (let k = 0; k < 6; k++) B.tick(); } else B.tick(); if (c.parts.derby.stateName === 'line' && !c.parts.story.open && o.length) break; } return { o, up: c.parts.end.open, step: c.ch3.s.step, st: c.parts.derby.stateName }; });
    if (end.up) break;
    // not first: back at the line after the rest; TALK to Ma Hattie and race again
    await page.evaluate(() => { const c = window.__ch3, B = window.__b; if (c.C.act.word === 'TALK') B.press('b'); let n = 0; while (c.parts.story.open && c.parts.derby.stateName !== 'lineup' && n < 8) { B.press('b'); B.wait(0.4); n++; } for (let i = 0; i < 90 && c.parts.derby.stateName === 'lineup'; i++) B.tick(); });
    await page.evaluate((s) => window.__rb.start({ seed: 3 + s, help: true, rings: 0.9, gallop: true }), tries);
    for (let T = 0; T < 400; T += 5) { const dn = await page.evaluate(() => { window.__rb.ticks(150); return window.__ch3.parts.derby.me.done; }); if (dn) break; }
    await page.evaluate(() => window.__rb.stop());
  }
  air.push(await airNow());
  steps.push(end.step);
  check('the ribbon, Jinx, then the ending card; the chapter done', end.up && end.step === 'done' && end.o.some((x) => /Jinx/.test(x)), JSON.stringify(end));
  await page.screenshot({ path: __dirname + `/shots/strict-ending${MOB ? '-mobile' : ''}.png`, scale: 'css' });
  const sv = await L.read(page);
  check('the save: step done, completed.ch3, one stallion', sv.ch3.step === 'done' && sv.ch3.done && sv.completed?.ch3 && sv.ranch?.stallion && !Array.isArray(sv.ranch.stallion));
  check('every step in order', steps.join() === 'arrive,grapes,catch,tame,rideback,care,mend,derby,done', steps.join());
  const W = await page.evaluate(() => ({ jumps: window.__W.jumps, frames: window.__W.frames, outfit: window.__dive.P.outfit, yours: window.__ch3.parts.stallion.all.filter((x) => x.visible && (x.owner === 'ride' || x.kind === 'yours')).length }));
  const bad = W.jumps.filter((j) => !j.why);
  console.log('jumps', JSON.stringify(W.jumps));
  check('no teleports: every jump over 1.5 m is one the game made', bad.length === 0, JSON.stringify(bad.slice(0, 4)));
  check('on the snorkel all the way; the air never warned, never floated up', W.outfit === 'snorkel' && air.every((x) => !x.warn && x.floats === 0), JSON.stringify(air.map((x) => x.minAir)) + ` ${air[air.length - 1].t} s`);
  check('at most one stallion of yours', W.yours <= 1, String(W.yours));
  const V = await page.evaluate(() => { const V = window.__V; return { ...V, outfits: [...V.outfits], last: null, j: V.j }; });
  console.log('STRICT jumps', JSON.stringify(V.j));
  console.log('STRICT toasts', JSON.stringify(V.toasts));
  console.log('STRICT', JSON.stringify({ lowAir: V.lowAir, minAir: +V.minAir.toFixed(2), airAt: V.airAt, deep: +V.deep.toFixed(2), maxYours: V.maxYours, steps: V.steps, outfits: V.outfits, n: V.n }));
  check('STRICT: never a low-air beep (the game\'s own warning)', V.lowAir === 0, String(V.lowAir));
  check('STRICT: no "Out of air" toast', !V.toasts.some((x) => /out of air/i.test(x)));
  check('STRICT: snorkel only, the whole way', V.outfits.length === 1 && V.outfits[0] === 'snorkel', V.outfits.join());
  check('STRICT: nothing deeper than 6 m', V.deep <= 6.2, String(V.deep));
  check('STRICT: at most one stallion of yours on any tick', V.maxYours <= 1, String(V.maxYours));
  check('STRICT: the steps, in order', V.steps.join() === 'arrive,grapes,catch,tame,rideback,care,mend,derby,done', V.steps.join());
  // the ending card, against the doc itself
  const doc = fs.readFileSync('/home/user/pudgies-nautical-world/docs/CHAPTER3.md', 'utf8');
  const i9 = doc.indexOf('## 9. After the race'); const seg = doc.slice(i9, doc.indexOf('## Side quest', i9));
  const want = seg.split('\n').filter((l) => l.startsWith('> The blue ribbon'))[0].slice(2).trim();
  const card = await page.evaluate(() => { const e = document.getElementById('ch3-ending'); const r = e.querySelector('.panel').getBoundingClientRect(); return { lede: e.querySelector('.lede').textContent, h2: e.querySelector('h2').textContent, kicker: e.querySelector('.kicker').textContent, btn: e.querySelector('.go').textContent, vis: !e.classList.contains('hidden') && r.width > 0, fit: r.top >= 0 && r.bottom <= innerHeight + 1, focus: document.activeElement === e.querySelector('.go'), paused: window.__dive.G.paused ?? null, text: e.textContent }; });
  console.log('CARD', JSON.stringify(card));
  check('ending card: the lede is the doc\'s card, word for word', card.lede === want, card.lede);
  check('ending card: shown, fits, focused', card.vis && card.fit && card.focus);
  check('ending card: kind words (no fail/wrong/lost)', !/\b(fail|wrong|lost|bad)\b/i.test(card.text));
  // close it with a real tap; the board is on offer after
  await tap('#ch3-ending .go'); await page.waitForTimeout(600);
  const after = await page.evaluate(() => { const c = window.__ch3, D = c.parts.derby; return { up: c.parts.end.open, board: D.boardMesh.visible, talked: c.ch3.s.talked.includes('ending'), done: c.ch3.s.done }; });
  check('closed by a tap; remembered; the derby board shows', !after.up && after.board && after.talked && after.done, JSON.stringify(after));
  const sv2 = await L.read(page);
  check('saved: completed.ch3, ch3.done, the ribbon relic', sv2.completed?.ch3 === true && sv2.ch3.done === true && sv2.relics.ribbon === true && sv2.relics.hat && sv2.relics.saddle && sv2.relics.bridle && sv2.ch3.traded === true, JSON.stringify(sv2.relics));
  await page.screenshot({ path: __dirname + `/shots/strict-after${MOB ? '-mobile' : ''}.png`, scale: 'css' });
  L.summary(h);
};
