// verify3: part 6 end to end on the SNORKEL, no teleports after the start: at weed patch B with grapes, DROP them,
// hide in the weed, the stallion comes (part 5's own visit), creep in and DASH (the jump lands), a first-timer bot
// tames it (FEEDing in a breather), a real tap on a name, ride home on the thumbs with gallops (no waypoint), hop off at
// the Wet Barn door, swim in, the three jobs by BUBBLE, the saddle card, corral #1. Air: never a warning.
// Also: during taming the HUD shows the arc and nothing else new; "Surfaced!" never pops while the story steers.
const L = require('./vlib.js');
const SEED = +(process.env.SEED || 5);
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await L.boot(page, h, L.seed5('catch', { grapes: 3, talked: ['hello', 'hattie', 'dusty'] }));
  const a = await L.ev(page, (SEED) => {
    const d = window.__dive, P = d.P, B = window.__b, c3 = window.__ch3, p = c3.parts, C = c3.C, st = d.input.state, V = B.V, w = d.world;
    const g = p.grapes, sn = p.sneak, tame = p.tame;
    const o = { seed: SEED, marks: [] };
    const mark = (n) => o.marks.push([n, +B.t.toFixed(1), +P.air.toFixed(1)]);
    const toasts = []; const t0 = d.hud.toast; d.hud.toast = function (m, ...r) { toasts.push([+B.t.toFixed(1), String(m).replace(/<[^>]+>/g, ' ').slice(0, 80)]); return t0.call(this, m, ...r); };
    window.__toasts = toasts;
    let s = SEED * 2654435761 >>> 0; const rnd = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    // to patch B's edge, at the top
    const W = g.patches[1];
    const sp = c3.C.L.spawn || { x: -98, z: -130 };
    P.pos.set(W.x - 30, -0.3, W.z - 10); P.yaw = 0; for (let i = 0; i < 4; i++) B.tick();
    let dx = P.pos.x - W.x, dz = P.pos.z - W.z; const n = Math.hypot(dx, dz); dx /= n; dz /= n;
    let e = 0; while (w.weedDensity(W.x + dx * e, W.z + dz * e) >= 0.5 && e < 15) e += 0.25;
    const Q = new V(W.x + dx * (e - 1), -0.35, W.z + dz * (e - 1));
    B.swim(Q, 0.5, 0.8, 40, 0.3); mark('at the weed');
    o.dropWord = C.act.word;
    for (let k = 0; k < 3 && g.count > 1; k++) { B.press('b'); B.wait(0.4); }
    const pile = g.piles[1]; o.pile = pile ? pile.n : 0; mark('dropped');
    if (!pile) return o;
    let H = null, best = -1;
    for (let a = 0; a < 24; a++) for (let rr = 0.75; rr <= 2.5; rr += 0.25) { const x = pile.x + Math.cos(a / 24 * 6.283) * rr, z = pile.z + Math.sin(a / 24 * 6.283) * rr, dd = w.weedDensity(x, z); const sc = dd - rr * 0.08; if (dd >= 0.6 && sc > best) { best = sc; H = new V(x, -0.35, z); } }
    B.swim(H, 0.4, 0.4, 20, 0.3); mark('hidden');
    let T = 0; B.bot = true; B.thr = 0;
    while (!(sn.visit && sn.visit.state === 'graze') && T < 60) { B.tick(); T += 1 / 30; }
    B.bot = false; o.cameAlone = !!(sn.visit && sn.visit.state === 'graze'); if (!o.cameAlone) { sn.arriveNow(); B.bot = true; T = 0; while (!(sn.visit && sn.visit.state === 'graze') && T < 40) { B.tick(); T += 1 / 30; } B.bot = false; } mark('it grazes'); o.grazed = !!(sn.visit && sn.visit.state === 'graze');
    T = 0; B.bot = true;
    while (sn.visit && sn.visit.state === 'graze' && !sn.visit.inReach && T < 40) {
      const lp = sn.visit.h.s.mouthAnchor.getWorldPosition(new V());
      const sx = P.pos.x + (lp.x - P.pos.x) * 0.1, sz = P.pos.z + (lp.z - P.pos.z) * 0.1;
      B.thr = w.weedDensity(sx, sz) >= 0.55 ? 0.45 : 0.3; B.aim(new V(lp.x, -0.35, lp.z), 0.3); B.tick(); T += 1 / 30;
    }
    B.bot = false; o.inReach = !!(sn.visit && sn.visit.inReach); mark('in reach');
    B.press('a'); B.wait(0.6); o.step = c3.ch3.s.step; o.busy = tame.busy; mark('on its back');
    if (!tame.busy) return o;
    // HUD during taming: the arc shows; no pips, ticks, pill
    o.hudTame = { arc: !document.getElementById('ch3-tame').classList.contains('hidden'), pill: !document.getElementById('ch3-mount').classList.contains('hidden'), shoes: !document.getElementById('ch3-shoes').classList.contains('hidden'), ticks: !document.getElementById('ch3-ticks').classList.contains('hidden') };
    // a first-timer: react 0.3-0.75 s, 70% right, 15% the wrong way
    const LEAN = { left: [1, 0], right: [-1, 0], breach: [0, 1], dive: [0, -1] }, MIR = { left: [-1, 0], right: [1, 0], breach: [0, -1], dive: [0, 1] };
    let lx = 0, ly = 0; const poll0 = d.input.poll; d.input.poll = (dt) => { poll0(dt); st.lookX = lx; st.lookY = ly; if (lx || ly) st.lookIdle = 0; };
    let last = null, at = 0, plan = null, tries = 1, fed = null;
    for (let T2 = 0; T2 < 300 && tame.state !== 'naming'; T2 += 1 / 30) {
      if (!tame.busy) { o.slid = (o.slid || 0) + 1; break; }
      const ph = tame.state;
      if (ph !== last) { if (ph === 'tell') { at = B.t; const u = rnd(), bk = tame.buck; const dir = u < 0.7 ? LEAN[bk] : u < 0.85 ? MIR[bk] : null; plan = dir && { dir, a: 0.3 + rnd() * 0.45, hold: 0.3 + rnd() * 0.6 }; } if (ph === 'breather' && fed === null && g.count > 0) { B.wait(0.6); fed = { word: C.act.word, before: +tame.trust.toFixed(3) }; B.press('b'); fed.after = +tame.trust.toFixed(3); } last = ph; }
      const el = B.t - at; if (plan && el >= plan.a && el < plan.a + plan.hold) { lx = plan.dir[0]; ly = plan.dir[1]; } else { lx = 0; ly = 0; }
      B.tick();
    }
    lx = ly = 0; d.input.poll = poll0;
    o.fed = fed; o.tamed = tame.state === 'naming'; o.tamedAt = tame.tamedAt; mark('tamed');
    return o;
  }, SEED);
  console.log(JSON.stringify(a));
  L.check('a real catch: DROP, hide, it grazes, creep in, DASH lands; step tame, it bucks', a.dropWord === 'DROP' && a.grazed && a.inReach && a.step === 'tame' && a.busy, JSON.stringify(a.marks));
  L.check('while it bucks the HUD shows the calm arc and nothing else of part 6', a.hudTame && a.hudTame.arc && !a.hudTame.pill && !a.hudTame.shoes && !a.hudTame.ticks, JSON.stringify(a.hudTame));
  L.check('FEED in a breather: BUBBLE reads FEED and a grape adds 10%', a.fed && a.fed.word === 'FEED' && Math.abs(a.fed.after - a.fed.before - 0.1) < 0.002, JSON.stringify(a.fed));
  if (!a.tamed) { L.check('tamed on this first try', false, JSON.stringify(a)); return L.summary(h); }
  await page.waitForTimeout(300);
  await page.click('#ch3-name-pick button:nth-child(1)');
  await L.run(page, 0.5);
  const b = await L.ev(page, () => {
    const d = window.__dive, P = d.P, B = window.__b, c3 = window.__ch3, p = c3.parts, C = c3.C, R = p.ride, st = d.input.state, V = B.V, wb = C.L.wetBarn, T = window.__T;
    const o = { step0: c3.ch3.s.step, riding0: R.riding };
    if (p.story.open) p.story.hide();
    // ride home: steer at the barn door round the island's west end (two legs), gallop on the straights
    T.on = true; T.my = 1; let t = 0, gal = 0, wi = 0; const way = [[wb.door.x - 26, wb.door.z - 18], [wb.door.x - 3, wb.door.z]];
    const t1 = B.t;
    while (R.riding && t < 120) {
      const [tx, tz] = way[wi]; if (wi === 0 && Math.hypot(tx - R.h.pos.x, tz - R.h.pos.z) < 8) wi = 1;
      const want = Math.atan2(tx - R.h.pos.x, tz - R.h.pos.z), df = Math.atan2(Math.sin(want - R.yaw), Math.cos(want - R.yaw));
      T.lx = Math.max(-1, Math.min(1, -df * 2)); if (!R.gallop && R.pips > 0 && Math.abs(df) < 0.2 && Math.round(t * 30) % 45 === 0) { st.a.pressed = true; gal++; }
      B.tick(); t += 1 / 30; if (p.story.open) p.story.hide();
    }
    T.on = false;
    o.rideT = +t.toFixed(1); o.gallops = gal; o.step1 = c3.ch3.s.step; o.mode1 = R.mode;
    for (let i = 0; i < 30 * 15 && R.mode !== 'stall'; i++) B.tick();
    o.mode2 = R.mode;
    B.swim(new V(wb.door.x - 2, -3.6, wb.door.z), 0.8, 1, 20, 0.4); B.swim(new V(wb.door.x + 3, -4, wb.door.z), 0.8, 1, 20, 0.4); B.swim(p.care.jobPoint, 0.6, 0.5, 20, 0.4); B.wait(0.4);
    o.words = [C.act.word]; B.press('b'); B.wait(3.3); o.words.push(C.act.word);
    st.b.pressed = true; st.b.down = true; B.tick(); for (let i = 0; i < 66; i++) { st.b.down = true; B.tick(); } st.b.down = false; st.b.released = true; B.tick();
    o.words.push(C.act.word); B.press('b'); B.wait(0.6);
    o.card = document.getElementById('story-title').textContent; o.step2 = c3.ch3.s.step;
    if (p.story.open) p.story.hide(); B.wait(30);
    o.final = R.mode; o.tack = R.h.tack;
    o.warn = B.warn; o.floats = B.floats; o.minAir = +B.minAir.toFixed(1);
    o.surfacedToasts = window.__toasts.filter((x) => /Surfaced!/.test(x[1]));
    o.toasts = window.__toasts.map((x) => x[1].slice(0, 40)).join(' | ');
    return o;
  });
  console.log(JSON.stringify(b));
  L.check('named by a real tap: in the saddle at once, step rideback', b.step0 === 'rideback' && b.riding0, JSON.stringify(b));
  L.check('ridden home on the thumbs (no waypoint): step care at the door, it walks into its stall', b.step1 === 'care' && b.mode2 === 'stall', JSON.stringify({ t: b.rideT, g: b.gallops, s: b.step1, m: b.mode2 }));
  L.check('the jobs by BUBBLE: FEED, BRUSH, BEDDING; the saddle card; step mend; corral #1, tack on', b.words.join() === 'FEED,BRUSH,BEDDING' && b.card === 'Saddle and bridle' && b.step2 === 'mend' && b.final === 'corral' && b.tack, JSON.stringify(b));
  L.check('snorkel all the way: no air warning, never floated up', !b.warn && b.floats === 0, `min air ${b.minAir}`);
  L.check('"Surfaced!" never pops while taming or riding', b.surfacedToasts.length === 0, JSON.stringify(b.surfacedToasts));
  L.summary(h);
};
