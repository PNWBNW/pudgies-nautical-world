// verify2: the whole of part 6 on the snorkel, from a REAL catch (part 5's careful creep and the DASH that lands) through
// taming (a human-ish bot, FEEDing its one kept grape in a breather), a real click on a name, riding home on the thumbs,
// the stall jobs by BUBBLE, the saddle card, corral #1. The air never warns, never floats up. One seed per run (SEED=n).
const L = require('./vlib.js');
const SEED = +(process.env.SEED || 3);
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await L.boot(page, h, L.seed5('grapes'));
  const r = await page.evaluate((seed) => {
    const d = window.__dive, P = d.P, B = window.__b, parts = B.parts, g = parts.grapes, sn = parts.sneak, w = d.world, V = B.V;
    const C = window.__ch3.C;
    let s = seed * 2654435761 >>> 0; C.rand = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    parts.stallion.reroll(seed * 7919);
    const out = { seed, phases: [], coat: null };
    const mark = (n) => out.phases.push([n, +B.t.toFixed(1), +P.air.toFixed(1)]);
    const surfaceBreath = () => { B.swim(new V(P.pos.x, -0.3, P.pos.z), 1, 0.5, 8, 0.5); B.wait(1.2); };
      const flat = g.clusters.filter((c) => c.flat === 1);
      const fB = { x: flat.reduce((a, c) => a + c.x, 0) / flat.length, z: flat.reduce((a, c) => a + c.z, 0) / flat.length };
      mark('start');
      B.swim(new V(fB.x, -0.35, fB.z), 1, 5, 90, 0.25);
      mark('at flat');
      for (let k = 0; k < 4 && B.t < 170; k++) {
        const ripe = flat.filter((c) => c.ripe).sort((a, b) => Math.hypot(a.x - P.pos.x, a.z - P.pos.z) - Math.hypot(b.x - P.pos.x, b.z - P.pos.z));
        if (!ripe.length) break;
        const c = ripe[0], before = g.count;
        if (P.air < 25) surfaceBreath();
        B.swim(new V(c.x, -0.35, c.z), 1, 1.5, 20, 0.3);   // over it at the top
        let T = 0; B.bot = true; B.thr = 1;
        while (g.count === before && T < 9 && P.air > 9) { B.aim(new V(c.x, c.y + 0.25, c.z), 0.35); B.tick(); T += 1 / 30; }
        B.bot = false;
        surfaceBreath();
      }
      out.picked = g.count; mark('picked');
      // the patch: in on the side facing us, a metre inside its thick edge
      const W = g.patches[1];
      let dx = P.pos.x - W.x, dz = P.pos.z - W.z; const n = Math.hypot(dx, dz); dx /= n; dz /= n;
      let e = 0; while (w.weedDensity(W.x + dx * e, W.z + dz * e) >= 0.5 && e < 15) e += 0.25;
      const Q = new V(W.x + dx * (e - 1), -0.35, W.z + dz * (e - 1));
      B.swim(new V(Q.x + dx * 8, -0.35, Q.z + dz * 8), 1, 2, 60, 0.3);
      B.swim(Q, 0.5, 0.8, 20, 0.3);
      mark('at the weed');
      out.word = C.act.word;
      for (let k = 0; k < 3 && g.count > 1; k++) { B.press('b'); B.wait(0.35); }
      const pile = g.piles[1]; out.pile = pile ? pile.n : 0;
      mark('dropped');
      // hide: the thickest weed within 2.5 m of the pile (on the inside)
      let H = null, best = -1;
      for (let a = 0; a < 24; a++) for (let rr = 0.75; rr <= 2.5; rr += 0.25) {
        const x = pile.x + Math.cos(a / 24 * 6.283) * rr, z = pile.z + Math.sin(a / 24 * 6.283) * rr, dd = w.weedDensity(x, z);
        const sc = dd - rr * 0.08; if (dd >= 0.6 && sc > best) { best = sc; H = new V(x, -0.35, z); }
      }
      out.hideDensity = +w.weedDensity(H.x, H.z).toFixed(2);
      B.swim(H, 0.5, 0.4, 20, 0.3);
      mark('hidden');
      let T = 0; B.bot = true; B.thr = 0;
      while (!(sn.visit && sn.visit.state === 'graze') && T < 40) { B.tick(); T += 1 / 30; if (P.air < 20 && P.pos.y < -1) { /* (at the top all along: breathing) */ } }
      B.bot = false;
      mark('it grazes');
      out.coat = sn.visit && sn.visit.h.coat;
      // creep in, staying in the thick weed, until the lock ring is on it
      T = 0; let maxAlarm = 0, maxSpeedCreep = 0; B.bot = true; B.thr = 0.45;
      while (sn.visit && sn.visit.state === 'graze' && !sn.visit.inReach && T < 30) {
        const lk = sn.look(P);
        const lp = sn.visit.h.s.mouthAnchor.getWorldPosition(new V());
        // the next step toward it, only if that step is still in thick weed
        const sx = P.pos.x + (lp.x - P.pos.x) * 0.1, sz = P.pos.z + (lp.z - P.pos.z) * 0.1;
        B.thr = w.weedDensity(sx, sz) >= 0.55 ? 0.45 : 0;
        B.aim(new V(lp.x, -0.35, lp.z), 0.3);
        B.tick(); T += 1 / 30; maxAlarm = Math.max(maxAlarm, sn.alarm); maxSpeedCreep = Math.max(maxSpeedCreep, P.vel.length());
        if (B.thr === 0 && T > 3) break;
      }
      B.bot = false;
      out.inReach = !!(sn.visit && sn.visit.inReach); out.maxAlarm = +maxAlarm.toFixed(2); out.creepSpeed = +maxSpeedCreep.toFixed(2);
      out.look = sn.look(P);
      mark('in reach');
      const c0 = sn.caught;
      B.press('a'); B.wait(0.8);
      out.caught = sn.caught > c0; out.caughtAt = sn.last && sn.last.t; out.offBalance = sn.last && sn.last.offBalance;
      mark('on its back');
      out.caughtStep = window.__ch3.ch3.s.step; out.tameBusy = parts.tame.busy; out.kept = g.count;
      // tame it: a human-ish bot (reaction 0.35-0.75 s, 78% right, thumb off after 0.3-0.8 s); FEED its grape in a breather
      const tame = parts.tame, st = d.input.state;
      const LEAN = { left: [1, 0], right: [-1, 0], breach: [0, 1], dive: [0, -1] }, DIRS = Object.keys(LEAN);
      let q = seed * 99991 >>> 0; const rnd = () => { q = (q * 1664525 + 1013904223) >>> 0; return q / 4294967296; };
      let lx = 0, ly = 0; const poll0 = d.input.poll; d.input.poll = (dt) => { poll0(dt); st.lookX = lx; st.lookY = ly; };
      let last = null, at = 0, plan = null, fedTried = false, tries = 1; out.feed = null;
      for (let T = 0; T < 240 && tame.state !== 'naming'; T += 1 / 30) {
        if (!tame.busy) {   // slid off: the real retry would need another pile; count it and stop
          out.slid = (out.slid || 0) + 1; break;
        }
        const ph = tame.state;
        if (ph !== last) { if (ph === 'tell') { at = B.t; const bk = tame.buck; const dir = rnd() < 0.1 ? null : rnd() < 0.78 ? bk : DIRS.filter((x) => x !== bk)[Math.floor(rnd() * 3)]; plan = dir && { dir, a: 0.35 + rnd() * 0.4, hold: 0.3 + rnd() * 0.5 }; } last = ph; }
        if (ph === 'breather' && !fedTried && tame.phaseT > 0.6) { fedTried = true; const t0 = tame.trust, w0 = C.act.word; B.press('b'); out.feed = { word: w0, before: +t0.toFixed(3), after: +tame.trust.toFixed(3), left: g.count }; }
        const e = B.t - at; if (plan && e >= plan.a && e < plan.a + plan.hold) { lx = LEAN[plan.dir][0]; ly = LEAN[plan.dir][1]; } else { lx = 0; ly = 0; }
        B.tick();
        if (tame.busy && (tame.state === 'tell' || tame.state === 'strike') && out.dbg === undefined) out.dbg = [];
        if (out.dbg && out.dbg.length < 60 && (tame.state === 'tell' || tame.state === 'strike')) out.dbg.push([tame.state[0], tame.buck[0], +tame.phaseT.toFixed(2), lx, ly, +tame.lean.x.toFixed(2), +tame.lean.y.toFixed(2), +st.moveX.toFixed(2), +st.moveY.toFixed(2), +st.lookDY.toFixed(1)].join(','));
      }
      lx = ly = 0; d.input.poll = poll0;
      out.tameState = tame.state; out.tamedAt = tame.tamedAt; out.tlog = tame.log.map((l) => l.ev + (l.buck ? ':' + l.buck[0] : '') + (l.good !== undefined ? (l.good ? 'G' : l.wrong ? 'W' : '-') : '') + (l.needle !== undefined ? '@' + l.needle : '') + (l.offBalance !== undefined ? ' off=' + l.offBalance : '') + '/' + l.t).join(' ');
      mark('tamed');
      out.t = +B.t.toFixed(1); out.minAir = +B.minAir.toFixed(1); out.warn = B.warn; out.floats = B.floats; out.outfit = P.outfit;
    return out;
  }, SEED);
  console.log(JSON.stringify(r));
  L.check('a real catch on the snorkel: the landed jump hands it to taming (step tame, bucking)', r.caught && r.caughtStep === 'tame' && r.tameBusy !== false, JSON.stringify(r.phases));
  L.check('FEED shows in a breather and a grape adds 10% trust', r.feed && r.feed.word === 'FEED' && Math.abs(r.feed.after - r.feed.before - 0.1) < 0.002, JSON.stringify(r.feed));
  L.check('tamed on the first try (this run)', r.tameState === 'naming', JSON.stringify({ s: r.tameState, at: r.tamedAt, slid: r.slid }));
  if (r.tameState !== 'naming') return L.summary(h);
  await page.click('#ch3-name-pick button:nth-child(1)');
  await L.run(page, 0.3);
  const home = await L.ev(page, () => {
    const d = window.__dive, P = d.P, B = window.__b, c = window.__ch3, p = c.parts, C = c.C, R = p.ride, T = window.__T || null, wb = C.L.wetBarn, st = d.input.state;
    if (p.story.open) p.story.hide();
    let lx = 0, my = 1; const poll0 = d.input.poll; d.input.poll = (dt) => { poll0(dt); st.lookX = lx; st.moveY = my; st.lookY = 0; st.lookIdle = lx ? 0 : 2; };
    const way = [[wb.door.x - 30, wb.door.z - 25], [wb.door.x - 8, wb.door.z]]; let wi = 0, t = 0;
    while (R.mounted && t < 150) {
      const [tx, tz] = way[wi]; if (wi === 0 && Math.hypot(tx - R.h.pos.x, tz - R.h.pos.z) < 8) wi = 1;
      const want = Math.atan2(tx - R.h.pos.x, tz - R.h.pos.z), df = Math.atan2(Math.sin(want - R.yaw), Math.cos(want - R.yaw));
      lx = Math.max(-1, Math.min(1, -df * 2)); if (!R.gallop && R.pips > 0 && Math.abs(df) < 0.2 && Math.round(t * 30) % 90 === 0) st.a.pressed = true;
      B.tick(); t += 1 / 30; if (p.story.open) p.story.hide();
    }
    d.input.poll = poll0;
    const o = { t: +t.toFixed(1), step: c.ch3.s.step, mode: R.mode, warn: B.warn };
    for (let i = 0; i < 30 * 15 && R.mode !== 'stall'; i++) B.tick();
    o.mode2 = R.mode;
    // in, and the jobs by BUBBLE
    const V = B.V, J = p.care.jobPoint;
    B.swim(new V(wb.door.x - 2, -3.6, wb.door.z), 1, 1.0, 20, 0.4); B.swim(new V(wb.door.x + 3, -4.0, wb.door.z), 1, 1.0, 20, 0.4); B.swim(J, 0.6, 0.5, 20, 0.4); B.wait(0.3);
    o.words = [C.act.word]; B.press('b'); B.wait(3.2); o.words.push(C.act.word);
    st.b.pressed = true; st.b.down = true; B.tick(); for (let i = 0; i < 64; i++) { st.b.down = true; B.tick(); } st.b.down = false; st.b.released = true; B.tick();
    o.words.push(C.act.word); B.press('b'); B.wait(0.5);
    o.title = document.getElementById('story-title').textContent; o.step2 = c.ch3.s.step;
    p.story.hide(); B.wait(25);
    o.final = R.mode; o.tack = R.h.tack; o.warn2 = B.warn; o.floats = B.floats; o.minAir = +B.minAir.toFixed(1);
    return o;
  });
  console.log('home', JSON.stringify(home));
  L.check('ridden home: step care, it walks into its stall', home.step === 'care' && home.mode2 === 'stall', JSON.stringify(home));
  L.check('jobs: FEED, BRUSH, BEDDING; the saddle card; step mend; corral #1 with the tack on', home.words.join() === 'FEED,BRUSH,BEDDING' && home.title === 'Saddle and bridle' && home.step2 === 'mend' && home.final === 'corral' && home.tack, JSON.stringify(home));
  L.check('the snorkel all the way: no air warning, never floated up', !r.warn && !home.warn2 && home.floats === 0, `min air ${home.minAir}`);
  L.summary(h);
};
