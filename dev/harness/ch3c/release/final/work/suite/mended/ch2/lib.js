// Chapter two playthrough bot: shared helpers for ch2/full.js and ch2/resume.js.
//
// The bot plays like a player: each frame it points the view (P.yaw / P.pitch, what the right thumb or the mouse does),
// pushes the swim stick forward or lets go (input.state.moveY), taps or holds DASH (input.state.a) and BUBBLE
// (input.state.b), exactly as t4.js and vfy/snorkel.js do. It never moves the penguin, a pup or an object, and never
// calls a ch2 / pups / clam / story method that changes anything: it only READS them. Cards and the clam's tray are
// tapped through the page (Playwright taps / clicks on the real buttons).
//
// What it expects of the build (tolerant: each piece is looked up in several places, see mods() below):
//   ch2    the shared state (js/ch2state.js): .s {step, clues, met, held, placed, wrong, key, done}, .on(ev, f), .withPups()
//          found at window.__dive.ch2, window.__dive.story.ch2 (chapter2.js's object on the Rime) or window.__ch2.ch2
//   pups   js/pups.js: .list [{id, pos, holds}], .objects [{id, state, pos}], optional .stats {hits, fumbles, catches, passes, wins}
//          at window.__dive.pups, window.__dive.story.pups or window.__ch2.pups
//   clam   js/clam.js: .trayOpen, .open, optional .pos/.face/.keyPos/.phase; at __dive.clam, __dive.story.clam, __ch2.clam
//   story2 js/ch2story.js: optional .carvings [{id, at}] (else rime.js landmarks.clues), .mode
//          at __dive.ch2story, __dive.story2, __dive.story.story2 / .ch2story / .story, __ch2.story
// DOM it taps: the story card #story (#ch2-nav button[data-go="1"] pages, else #story-x), the tray #clam-tray
// (.ct-tile[data-obj=<id>]; falls back to keys 1-4 on the tile's index), the key card #clam-keycard .go and the ending
// #ch2-ending (.go). Selectors are in SEL below: change them there if the integrated build renames anything.
const fs = require('fs');
const { gotoMap } = require('/tmp/claude-0/s/926375762468/scratchpad/unlock-helper.js');
const OUT = '/tmp/claude-0/s/926375762468/scratchpad/ch3c/release/final/work/suite/mended/shots/ch2-' + (process.env.TAG || 'x') + '/'; require('fs').mkdirSync(OUT, { recursive: true });
const SEL = {
  card: '#story', cardTitle: '#story-title', cardText: '#story-text', cardNext: '#ch2-nav button[data-go="1"]', cardX: '#story-x',
  tray: '#clam-tray', trayOpenClass: 'open', tile: (id) => `#clam-tray .ct-tile[data-obj="${id}"]`, tiles: '#clam-tray .ct-tile',
  keyCard: '#clam-keycard', keyGo: '#clam-keycard .go', ending: '#ch2-ending', endingGo: '#ch2-ending .go',
};

// ---------------- in the page ----------------
function c2lib(cfg) {
  const d = window.__dive, P = d.P, w = d.world, st = d.input.state, V = P.pos.constructor, TUNE = d.TUNE, G = d.G;
  const C = window.__c2 = { cfg, t: 0, minAir: 1e9, minAirAt: '', floats: 0, outfitBad: 0, inRock: 0, stings: 0, notes: [], events: [], legs: [], bot: false, thr: 0,
    dashes: 0, rings: 0, cards: [], gap: 0, legMin: 1e9, from: 'surface', task: '', obs: {}, watch: { flyToDrift: 0, fumblesSeen: 0, interceptTries: 0, releases: 0, wins: [] } };
  const R1 = (v) => +(+v).toFixed(1);
  C.here = () => [R1(P.pos.x), R1(P.pos.y), R1(P.pos.z)];
  // ---- the chapter-two modules, wherever this build keeps them ----
  C.mods = () => {
    const s = d.story || {}, x = window.__ch2 || {};
    return {
      ch2: d.ch2 || s.ch2 || x.ch2 || null,
      pups: d.pups || s.pups || x.pups || null,
      clam: d.clam || s.clam || x.clam || null,
      story2: d.ch2story || d.story2 || s.story2 || s.ch2story || (s.story && s.story.carvings ? s.story : null) || x.story2 || x.story || null,
    };
  };
  C.state = () => { const m = C.mods(); return m.ch2 ? JSON.parse(JSON.stringify(m.ch2.s)) : null; };
  C.hooked = false;
  C.hook = () => {   // listen to ch2's events (read only)
    const m = C.mods(); if (!m.ch2 || C.hooked) return !!m.ch2;
    C.hooked = true;
    for (const ev of ['clue', 'met', 'win', 'scatter', 'key', 'reset']) m.ch2.on(ev, (a) => {
      const e = { ev, arg: Array.isArray(a) ? a.slice() : a, t: R1(G.time), at: C.here(), air: R1(P.air) };
      if (ev === 'win') {   // how it was won: by what the object was doing the frame before
        // how it was won, by what the object was doing the frame before: flying = an intercept; held = the second dash
        // made the holder let go and the beak took it in the same frame (a two-dash catch); drifting = picked up loose
        // (after two dashes, a fumble, or a scatter)
        const o = C.obs[a]; e.how = o ? (o.state === 'flying' ? 'intercept' : o.state === 'held' ? 'two-dash' : o.state === 'drifting' ? (o.fumbled ? 'grab-fumble' : o.released ? 'two-dash' : 'grab') : o.state) : '?';
        const ps = C.mods().pups, pw = ps && ps.stats && ps.stats.wins; if (pw && pw.length && pw[pw.length - 1].id === a) e.pupsHow = pw[pw.length - 1].how;   // what pups.js itself says
        C.watch.wins.push(e);
      }
      C.events.push(e);
    });
    return true;
  };
  // ---- the bot's thumbs ----
  const poll0 = d.input.poll;
  // every frame the game runs (the bot's own, and the page's own frames in between) passes here: the lowest air seen
  d.input.poll = (dt) => { poll0(dt); if (P.air < C.minAir) { C.minAir = P.air; C.minAirAt = C.task + ' @' + C.here() + (C.inTick ? '' : ' (page frame)'); } if (C.bot) { st.moveY = C.thr; st.moving = C.thr > 0; st.moveX = 0; st.lookDX = 0; st.lookDY = 0; st.lookX = 0; st.lookY = 0; st.lookIdle = 0; } };
  C.release = () => { C.bot = false; C.thr = 0; st.a.down = false; };
  // ---- one frame, and what we keep an eye on ----
  let prevAir = P.air, prevStun = 0;
  const airMax = () => TUNE.AIR[P.outfit];
  C.source = () => {
    if (P.surf !== null && P.surf - P.pos.y < 1) return P.surf < -1 ? 'air pocket' : 'surface';
    const sp = d.airStops && d.airStops.over && d.airStops.over(P.pos); if (sp) return sp.name;
    return 'vent (' + R1(-P.pos.y) + ' m)';
  };
  C.observe = () => {   // the objects' states, frame to frame (fumbles, releases, how each win happened)
    const m = C.mods(); if (!m.pups) return;
    let objs; try { objs = m.pups.objects; } catch (_) { return; }
    const list = m.pups.list || [];
    for (const o of objs) {
      const q = C.obs[o.id];
      if (q && o.pos) {
        const vel = o.pos.clone().sub(q.pos).multiplyScalar(1 / Math.max(1e-3, C.lastDt || 1 / 30));
        if (q.state === 'flying' && o.state === 'drifting') {
          C.watch.flyToDrift++;
          const pud = list.find((p) => p.id === 'puddle');
          if (pud && pud.pos.distanceTo(o.pos) < 2.5) { C.watch.fumblesSeen++; o.fumbled = true; }
        }
        if (q.state === 'held' && o.state === 'drifting' && (P.dashing || (C.t - (C.lastDashT || -9)) < 1.2) && P.pos.distanceTo(o.pos) < 4) { C.watch.releases++; o.released = true; }
        C.obs[o.id] = { state: o.state, pos: o.pos.clone(), vel, fumbled: o.state === 'drifting' && (q.fumbled || o.fumbled), released: o.state === 'drifting' && (q.released || o.released) };
      } else if (o.pos) C.obs[o.id] = { state: o.state, pos: o.pos.clone(), vel: new V() };
    }
  };
  C.tick = (dt) => {
    C.lastDt = dt;
    if (P.dashing && !C.wasDashing) C.lastDashT = C.t;
    C.wasDashing = P.dashing;
    C.inTick = true; d.step(dt); C.inTick = false; C.t += dt;
    const a = P.air;
    if (P.outfit !== cfg.outfit) C.outfitBad++;
    if (a < prevAir - 1e-6) { C.gap += dt; C.legMin = Math.min(C.legMin, a); }
    else if (a > prevAir + 1e-6) {
      const to = C.source();
      if (C.gap > 0.4) C.legs.push({ task: C.task, leg: C.from + ' -> ' + to, secs: R1(C.gap), minAir: R1(C.legMin) });
      C.gap = 0; C.legMin = 1e9; C.from = to;
    }
    if (a < C.minAir) { C.minAir = a; C.minAirAt = C.task + ' @' + C.here(); }
    if (P.floatUp) C.floats++;
    if (P.stunT > 0 && prevStun <= 0) { C.stings++; C.notes.push('stung at ' + C.here() + ' (' + C.task + ')'); }
    prevStun = P.stunT; prevAir = a;
    if (w.solids.dist(P.pos.x, P.pos.y, P.pos.z) < -0.3 && !P.phase) C.inRock++;
    C.observe();
    if (C.trace && (C.traceN = (C.traceN || 0) + 1) % 15 === 0) C.trace.push(`${C.task}|${C.here()}|air ${R1(P.air)}|surf ${P.surf}|thr ${C.thr}|${C.source()}`);
    if ((C.cardN = (C.cardN || 0) + 1) % 10 === 0) {   // cards that come up on their own (clue, met, win, crown...)
      const el = document.getElementById('story');
      const title = el && !el.classList.contains('hidden') ? (document.getElementById('story-title') || {}).textContent : null;
      if (title && title !== C.lastCard) C.cards.push({ t: R1(G.time), task: C.task, title });
      C.lastCard = title;
    }
  };
  C.wait = (secs, thr = 0) => { C.bot = true; C.thr = thr; for (let T = 0; T < secs; T += 1 / 30) C.tick(1 / 30); C.bot = false; };
  // ---- pointing the view ----
  const dir = new V();
  C.aim = (t, w = 1) => {
    dir.subVectors(t, P.pos); const dist = dir.length(); if (dist < 1e-4) return 0;
    if (!Number.isFinite(dist)) { C.notes.push('aim at a non-finite point (' + C.task + ')'); return 1e9; }   // (never point the view at NaN)
    dir.multiplyScalar(1 / dist);
    const yw = Math.atan2(dir.x, dir.z), pt = Math.max(-1.04, Math.min(1.04, Math.atan2(dir.y, Math.hypot(dir.x, dir.z))));
    const da = Math.atan2(Math.sin(yw - P.yaw), Math.cos(yw - P.yaw));
    P.yaw += da * w; P.pitch += (pt - P.pitch) * w;
    return dist;
  };
  // ---- the sky: where the surface is open (no ice, berg, floe, flat overhead, inside the map) ----
  const openAt = (x, z) => w.surfaceAt(new V(x, -0.6, z)) === 0 && w.solids.dist(x, -0.8, z) > 1.5 && !w.colliders.some((c) => (c.kind === 'floe' || c.kind === 'flat' || c.kind === 'berg') && Math.hypot(x - c.x, z - c.z) < c.r + 1.5) && (!w.edge || w.edge(x, z) > 3);
  const GS = 4, GX0 = -240, GN = 121;   // a 4 m grid over x, z in [-240, 240]
  const grid = new Uint8Array(GN * GN);
  for (let i = 0; i < GN; i++) for (let k = 0; k < GN; k++) grid[i * GN + k] = openAt(GX0 + i * GS, GX0 + k * GS) ? 1 : 0;
  const cellOf = (x, z) => [Math.max(0, Math.min(GN - 1, Math.round((x - GX0) / GS))), Math.max(0, Math.min(GN - 1, Math.round((z - GX0) / GS)))];
  const cxz = (i, k) => [GX0 + i * GS, GX0 + k * GS];
  C.openCells = grid.reduce((a, b) => a + b, 0);
  C.nearestOpen = (x, z) => {   // the open cell nearest (x, z)
    const [i0, k0] = cellOf(x, z);
    if (grid[i0 * GN + k0]) return cxz(i0, k0);
    for (let r = 1; r < GN; r++) {
      let best = null, bd = 1e9;
      for (let i = i0 - r; i <= i0 + r; i++) for (let k = k0 - r; k <= k0 + r; k++) {
        if (i < 0 || k < 0 || i >= GN || k >= GN || (Math.abs(i - i0) !== r && Math.abs(k - k0) !== r) || !grid[i * GN + k]) continue;
        const [X, Z] = cxz(i, k), q = (X - x) ** 2 + (Z - z) ** 2; if (q < bd) { bd = q; best = [X, Z]; }
      }
      if (best) return best;
    }
    return [x, z];
  };
  const clear = (x0, z0, x1, z1) => { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(L / 1.5); for (let j = 1; j < n; j++) if (!openAt(x0 + (x1 - x0) * j / n, z0 + (z1 - z0) * j / n)) return false; return true; };
  C.surfacePath = (x0, z0, x1, z1) => {   // A* over the open sky, smoothed by line of sight
    const [si, sk] = cellOf(...C.nearestOpen(x0, z0)), [ti, tk] = cellOf(...C.nearestOpen(x1, z1));
    const N = GN * GN, g = new Float32Array(N).fill(1e9), prev = new Int32Array(N).fill(-1), closed = new Uint8Array(N);
    const s = si * GN + sk, t = ti * GN + tk, open = [s]; g[s] = 0;
    const hcost = (n) => Math.hypot(Math.floor(n / GN) - ti, (n % GN) - tk);
    while (open.length) {
      let bi = 0; for (let j = 1; j < open.length; j++) if (g[open[j]] + hcost(open[j]) < g[open[bi]] + hcost(open[bi])) bi = j;
      const u = open[bi]; open[bi] = open[open.length - 1]; open.pop();
      if (u === t) break; if (closed[u]) continue; closed[u] = 1;
      const ui = Math.floor(u / GN), uk = u % GN;
      for (let di = -1; di <= 1; di++) for (let dk = -1; dk <= 1; dk++) {
        if (!di && !dk) continue; const vi = ui + di, vk = uk + dk; if (vi < 0 || vk < 0 || vi >= GN || vk >= GN) continue;
        const v = vi * GN + vk; if (!grid[v] || closed[v]) continue;
        const ng = g[u] + Math.hypot(di, dk); if (ng < g[v]) { g[v] = ng; prev[v] = u; open.push(v); }
      }
    }
    if (prev[t] < 0 && s !== t) return null;
    const cells = []; for (let n = t; n >= 0; n = prev[n]) { cells.unshift(cxz(Math.floor(n / GN), n % GN)); if (n === s) break; }
    cells.push(C.nearestOpen(x1, z1));
    const out = []; let a = [x0, z0];
    for (let j = 0; j < cells.length; j++) {
      let far = j; while (far + 1 < cells.length && clear(a[0], a[1], cells[far + 1][0], cells[far + 1][1])) far++;
      out.push(cells[far]); a = cells[far]; j = far;
    }
    return out;
  };
  // ---- where to breathe from here: the open sky, a bubble spring, a vent, an air pocket (whichever is the shortest swim) ----
  C.breathPlan = (from = P.pos) => {
    const cr = TUNE.CRUISE[P.outfit] * 0.85, opts = [];
    const [ox, oz] = C.nearestOpen(from.x, from.z);
    opts.push({ kind: 'surface', pts: [[ox, Math.min(from.y, -3), oz], [ox, -0.3, oz]], fill: TUNE.REFILL[P.outfit] });
    for (const sp of (d.airStops && d.airStops.list) || []) { const y = Math.min(sp.breathe - 1.5, sp.y + 3); opts.push({ kind: sp.name, pts: [[sp.x, y, sp.z]], fill: TUNE.VENT_FILL[P.outfit] }); }
    for (const v of w.vents || []) opts.push({ kind: 'vent', pts: [[v.x, v.y + 2.5, v.z]], fill: TUNE.VENT_FILL[P.outfit] });
    for (const k of (w.landmarks && w.landmarks.seaIce && w.landmarks.seaIce.pockets) || []) opts.push({ kind: 'air pocket', pts: [[k.x, Math.min(from.y, -6), k.z], [k.x, k.y - 0.4, k.z]], fill: TUNE.REFILL[P.outfit] });
    for (const o of opts) { let L = 0, a = [from.x, from.y, from.z]; for (const p of o.pts) { L += Math.hypot(p[0] - a[0], p[1] - a[1], p[2] - a[2]); a = p; } o.secs = L / cr; }
    opts.sort((a, b) => a.secs - b.secs);
    return opts[0];
  };
  C.needAir = (from) => C.breathPlan(from).secs * 1.35 + 5;   // seconds of air the way to the nearest breath takes, with a margin
  // ---- swimming ----
  // swim to a point. guard: give up ('air') when the air left only just gets back to a breath. false: stuck / timeout.
  C.swim = (x, y, z, { tol = 1.5, maxT = 90, guard = true, label = '' } = {}) => {
    const t = new V(x, y, z); C.bot = true; C.thr = 1;
    let T = 0, best = 1e9, lastBest = 1e9, lastT = 0, chk = 0, need = 0;
    while (T < maxT) {
      const dist = C.aim(t);
      if (dist < tol) { C.bot = false; return true; }
      if (P.floatUp) { C.notes.push('floating up during ' + C.task + ' ' + label); C.bot = false; return false; }
      if (guard && P.air < airMax() - 0.5 && P.pos.y < -1.2) { if ((chk -= 1 / 30) <= 0) { need = C.needAir(P.pos); chk = 0.4; } if (P.air < need) { C.bot = false; return 'air'; } }
      C.tick(1 / 30); T += 1 / 30;
      best = Math.min(best, dist);
      if (T - lastT > 5) { if (lastBest - best < 0.8) { C.notes.push(`stuck going to ${label || [x, y, z].map(R1)} at ${C.here()} (${C.task})`); C.bot = false; return false; } lastBest = best; lastT = T; }
    }
    C.notes.push(`timeout going to ${label || [x, y, z].map(R1)} at ${C.here()}`); C.bot = false; return false;
  };
  // hold still until the air is full; if it is not filling (just under the breathing band), a little push up
  C.fill = (maxT = 25) => {
    C.bot = true; C.thr = 0; let T = 0, prev = P.air, still = 0;
    const up = new V(P.pos.x, P.pos.y + 3, P.pos.z);
    while (P.air < airMax() - 0.01 && T < maxT) {
      C.tick(1 / 30); T += 1 / 30;
      if (P.air > prev + 1e-6) { still = 0; C.thr = 0; } else if ((still += 1 / 30) > 0.25) { up.set(P.pos.x, P.pos.y + 3, P.pos.z); C.aim(up, 0.5); C.thr = 0.6; }
      prev = P.air;
    }
    C.bot = false; return P.air >= airMax() - 0.01;
  };
  C.breathe = () => {
    for (let k = 0; k < 3; k++) {
      const plan = C.breathPlan(); let ok = true;
      for (const p of plan.pts) { const r = C.swim(p[0], p[1], p[2], { tol: plan.kind === 'surface' ? 0.8 : 1.2, guard: false, label: 'breath: ' + plan.kind }); if (r !== true) { ok = false; break; } }
      if (ok && C.fill()) return plan.kind;
      if (P.floatUp) { C.wait(8); if (C.fill()) return 'float'; }
    }
    return null;
  };
  // across the top, breathing all the way, round the ice; then down to (x, y, z) on one breath (or as many as it takes)
  C.surfaceTo = (x, z, label = '') => {
    if (P.pos.y < -1.2) C.breathe();
    const path = C.surfacePath(P.pos.x, P.pos.z, x, z);
    if (!path) { C.notes.push('no open-sky path to ' + label); return false; }
    for (const [X, Z] of path) if (C.swim(X, -0.45, Z, { tol: 2.5, maxT: 120, guard: false, label: 'surface -> ' + label }) !== true) return false;
    return true;
  };
  C.go = (x, y, z, { tol = 1.5, label = '', tries = 4 } = {}) => {
    for (let k = 0; k < tries; k++) {
      const [ox, oz] = C.nearestOpen(x, z);
      if (Math.hypot(P.pos.x - ox, P.pos.z - oz) > 6 || P.pos.y < -1.2 && C.needAir(P.pos) > P.air - Math.hypot(P.pos.x - x, P.pos.y - y, P.pos.z - z) / 5.5) { if (!C.surfaceTo(ox, oz, label)) return false; C.fill(); }
      const r = C.swim(x, y, z, { tol, label });
      if (r === true) return true;
      if (r === 'air') { C.breathe(); continue; }
      return false;
    }
    return false;
  };
  // a free spot near p (out of rock and ice, off the floor)
  C.free = (x, y, z, m = 1.3) => { for (let r = 0; r < 7; r += 0.5) for (let k = 0; k < 26; k++) { const a = k * 2.4, b = (k % 5 - 2) * 0.5; const X = x + Math.cos(a) * r, Y = y + Math.sin(b) * r + (r ? 0.5 : 0), Z = z + Math.sin(a) * r; if (w.solids.dist(X, Y, Z) > m && (!w.groundTop || Y > w.groundTop(X, Z, 0) + 1)) return [X, Y, Z]; } return [x, y + 2, z]; };
  // ---- the buttons ----
  C.dashTap = () => { st.a.pressed = true; st.a.down = false; st.a.released = true; C.dashes++; };
  C.ring = (t) => { C.aim(t); P.bubbleCd = 0; st.b.pressed = true; C.rings++; C.wait(1.5); };
  return { openCells: C.openCells, mods: Object.fromEntries(Object.entries(C.mods()).map(([k, v]) => [k, !!v])) };
}

// the pups' game: chase until `until` (in-page JS expression over m = mods(), s = ch2.s) or maxT seconds.
// Goes for loose objects first (a flying one: where it will be, dash to meet it: an intercept try), else the nearest
// holder, two dashes. Breathes by plan (the nearest open sky, spring, vent or pocket) when the air left only gets there.
function chaseInit(opts) {
  const d = window.__dive, P = d.P, C = window.__c2, st = d.input.state, V = P.pos.constructor;
  C.task = opts.task || 'chase';
  const B = C.B = { t: 0, up: false, upPlan: null, upI: 0, charge: 0, wantCharge: 0, jit: new V(), log: [], goalKind: '', aimAt: null, opts, startT: C.t, startWins: C.watch.wins.length };
  const cruise = d.TUNE.CRUISE[P.outfit];
  const predict = (o, n) => { const p = o.pos.clone(), v = (C.obs[o.id] && C.obs[o.id].vel || new V()).clone(), out = []; for (let i = 0; i < n; i++) { const sp = v.length(); v.multiplyScalar(Math.max(0, 1 - 0.085 * sp / 30)); v.y -= 1.5 / 30; p.addScaledVector(v, 1 / 30); out.push(p.clone()); } return out; };
  let needT = 0, need = 5;
  B.tick = (dt) => {
    B.t += dt;
    const m = C.mods(), air = P.air, max = d.TUNE.AIR[P.outfit];
    if ((needT -= dt) <= 0) { need = C.needAir(P.pos); needT = 0.5; }
    if (!B.up && air < need && P.pos.y < -1.2) { B.up = true; B.upPlan = C.breathPlan(); B.upI = 0; st.a.down = false; B.log.push(`${B.t.toFixed(0)}s up for air (${B.upPlan.kind}) air ${air.toFixed(1)} depth ${(-P.pos.y).toFixed(1)}`); }
    if (B.up) {
      C.thr = 1;
      const p = B.upPlan.pts[Math.min(B.upI, B.upPlan.pts.length - 1)], tgt = new V(p[0], p[1], p[2]);
      const dist = C.aim(tgt);
      if (dist < (B.upI < B.upPlan.pts.length - 1 ? 1.5 : 0.8)) B.upI++;
      if (air > max - 0.05 || (P.floatUp)) { if (air > max - 0.05) { B.up = false; } }
      else if (air > max * 0.5 && P.air > (B.prevAir ?? 0) + 1e-6) C.thr = 0;   // breathing: hold still until full
      B.prevAir = air;
      return;
    }
    B.prevAir = air;
    let goal = null, dashAt = 0, best = 1e9, kind = '';
    let objs = []; try { objs = m.pups.objects; } catch (_) {}
    for (const o of objs) {
      if (opts.only && !opts.only.includes(o.id)) continue;
      if (o.state === 'flying') {
        const path = predict(o, 60);
        for (let i = 0; i < path.length; i += 2) { const tk = (i + 1) / 30, dd = path[i].distanceTo(P.pos); if (dd / (dd < 7 ? 13 : cruise) <= tk) { const s = dd + tk * 2; if (s < best) { best = s; goal = path[i]; dashAt = 7; kind = 'flying'; } break; } }
      } else if (o.state === 'drifting') {
        const dd = o.pos.distanceTo(P.pos); if (dd * 0.8 < best) { best = dd * 0.8; goal = o.pos.clone(); dashAt = 6; kind = 'drifting'; }
      }
    }
    // no intercept tried yet and two objects won: for up to 90 s, crowd the holders without dashing at them, so they
    // throw (a holder passes when the diver comes close), and go for the throw
    const holdOff = C.watch.interceptTries === 0 && m.ch2.s.held.length >= 2 && (B.holdOffT = (B.holdOffT || 0) + dt) < 90;
    if (!goal) for (const p of m.pups.list) {
      if (!p.holds || (opts.only && !opts.only.includes(p.holds))) continue;
      const q = C.obs['pup:' + p.id], vel = q ? p.pos.clone().sub(q).multiplyScalar(30) : new V();
      const dd = p.pos.distanceTo(P.pos) + Math.max(0, -p.pos.y - 14) * 2;
      if (dd < best) { best = dd; goal = p.pos.clone().addScaledVector(vel, Math.min(0.6, p.pos.distanceTo(P.pos) / 14)); dashAt = holdOff ? 0 : 8.5; kind = 'holder:' + p.id; }
    }
    for (const p of m.pups.list) C.obs['pup:' + p.id] = p.pos.clone();
    B.goalKind = kind;
    if (!goal) { C.thr = 0; B.noGoal = (B.noGoal || 0) + dt; return; }
    B.noGoal = 0;
    // never deeper than the air allows
    const room = air - (C.needAir(goal) + Math.abs(goal.y - P.pos.y) / cruise);
    const clamped = room < 1.5 && goal.y < P.pos.y; if (clamped) goal.y = P.pos.y;
    if (Math.random() < 0.05) B.jit.set(Math.random() - 0.5, (Math.random() - 0.5) * 0.5, Math.random() - 0.5).multiplyScalar(0.12 * goal.distanceTo(P.pos));
    C.aim(goal.clone().add(B.jit), 0.5);
    C.thr = 1;
    const dist = goal.distanceTo(P.pos);
    if (B.t - (B.lastLog || 0) > 20) { B.lastLog = B.t; B.log.push(`${B.t.toFixed(0)}s ${kind} dist ${dist.toFixed(1)} air ${air.toFixed(0)} depth ${(-P.pos.y).toFixed(0)}${clamped ? ' (clamped)' : ''}`); }
    // dash: hold to charge for a long one, tap for a short one
    if (!P.dashing && P.cool <= 0 && air - 3 > need + 0.5 && !clamped) {
      if (st.a.down) {
        if (P.charge >= B.wantCharge || dist < 3.5) { st.a.down = false; st.a.released = true; C.dashes++; if (kind === 'flying') C.watch.interceptTries++; }
      } else if (dist < dashAt) {
        B.wantCharge = dist < 4 ? 0 : Math.min(1, (dist - 4) / 5);
        st.a.down = true; st.a.pressed = true;
        if (B.wantCharge === 0) { st.a.down = false; st.a.released = true; C.dashes++; if (kind === 'flying') C.watch.interceptTries++; }
      }
    } else if (st.a.down && !P.charging) st.a.down = false;
  };
  C.bot = true;
}
function chaseChunk([chunk, until, maxT]) {
  const d = window.__dive, C = window.__c2, B = C.B, f = new Function('m', 's', 'return (' + until + ')');
  C.bot = true;
  for (let T = 0; T < chunk; T += 1 / 30) {
    B.tick(1 / 30); C.tick(1 / 30);
    const m = C.mods();
    if (f(m, m.ch2.s)) return 'done';
    if (B.t > maxT) return 'timeout';
    if (B.noGoal > 30) return 'nothing to chase for 30 s (no holder, no loose object)';
  }
  return null;
}

// ---------------- node side ----------------
async function openRime(page, h, { outfit = process.env.OUTFIT || 'snorkel', w = 844, hgt = 390, fresh = true } = {}) {
  await page.setViewportSize({ width: w, height: hgt });
  if (fresh) {   // a fresh save: chapter one done, nothing of chapter two, the outfit picked
    const origin = new URL(h.url).origin;
    await page.goto(origin + '/style.css');
    await page.evaluate((o) => { localStorage.clear(); localStorage.setItem('deep-breath-v1', JSON.stringify({ outfit: o })); }, outfit);
  }
  await gotoMap(page, h, 'rime');
  await page.waitForFunction(() => window.__dive, null, { timeout: 90000 });
  await page.waitForTimeout(800);
}
async function startDive(page, outfit) {
  // pick the outfit on the title screen if the game offers it, then Dive in
  const picked = await page.evaluate((o) => { const b = document.querySelector(`[data-outfit="${o}"]`); if (b) { b.click(); return true; } return false; }, outfit);
  await tapSel(page, '#start');
  await page.waitForTimeout(500);
  return picked;
}
async function tapSel(page, sel) {
  const el = await page.$(sel); if (!el) return false;
  const hasTouch = await page.evaluate(() => 'ontouchstart' in window || navigator.maxTouchPoints > 0);
  // review: a tap can reach the page and still time out in the driver (the bot drives the frames): note whether a real
  // pointerdown arrived, and fall back to a synthetic one only if none did (else a Next button moved on twice)
  await page.evaluate(() => { window.__tapGot = false; document.addEventListener('pointerdown', (e) => { if (e.isTrusted) window.__tapGot = true; }, { capture: true, once: true }); });
  try { if (hasTouch) await el.tap({ timeout: 3000 }); else await el.click({ timeout: 3000 }); return true; }
  catch (_) { await page.waitForTimeout(2500);   // prep: a real tap already on its way (slow frames) is let land first: pressing too made two presses of one, and a page of the card was skipped
    await page.evaluate((s) => { const e = document.querySelector(s); if (!e || window.__tapGot) return; e.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true })); e.click(); }, sel); return true; }
}
async function install(page, outfit) {
  return page.evaluate(([c2lib, outfit]) => { const f = new Function('cfg', 'return (' + c2lib + ')(cfg)'); return f({ outfit }); }, [c2lib.toString(), outfit]);
}
// run a function in the page with C (= window.__c2) and d (= window.__dive)
function runner(page) {
  return (task, fn, arg) => page.evaluate(([task, src, arg]) => { const C = window.__c2; C.task = task; const f = new Function('C', 'd', 'arg', src); return f(C, window.__dive, arg); }, [task, 'return (' + fn.toString() + ')(C, d, arg)', arg]);
}
async function chase(page, { until, maxT = 900, only = null, chunk = 10, task = "chase" }) {
  await page.evaluate(([src, opts]) => { new Function('opts', 'return (' + src + ')(opts)')(opts); }, [chaseInit.toString(), { only, task }]);
  let r = null; const t0 = Date.now();
  while (!r) r = await page.evaluate(([src, a]) => new Function('a', 'return (' + src + ')(a)')(a), [chaseChunk.toString(), [chunk, until, maxT]]);
  return page.evaluate(([r, wall]) => { const C = window.__c2, B = C.B; C.release(); return { result: r, secs: +B.t.toFixed(1), wall, log: B.log.slice(-10) }; }, [r, ((Date.now() - t0) / 1000).toFixed(0)]);
}
// read whatever card is up: every page of a paged one (tapping Next), then close it
const SELJ = Object.fromEntries(Object.entries(SEL).filter(([, v]) => typeof v === 'string'));
async function readCard(page, { maxPages = 8 } = {}) {
  const pages = [];
  for (let i = 0; i < maxPages; i++) {
    const c = await page.evaluate((S) => { const el = document.querySelector(S.card); if (!el || el.classList.contains('hidden')) return null; const nb = document.querySelector(S.cardNext); const nav = nb && nb.offsetParent !== null; return { title: document.querySelector(S.cardTitle)?.textContent || '', text: (document.querySelector(S.cardText)?.textContent || '').replace(/\s+/g, ' ').trim(), nav, next: nav ? nb.textContent.trim() : null }; }, SELJ);
    if (!c) break;
    pages.push(c);
    // tap Next (or the X), and wait for the page to change; a tap during the card's slide-in can miss: tap again
    let moved = false;
    for (let k = 0; k < 4 && !moved; k++) {
      await page.waitForTimeout(250);
      await tapSel(page, c.nav ? SEL.cardNext : SEL.cardX);
      for (let j = 0; j < 30 && !moved; j++) {   // review: (up to 3 s: under swiftshader a tap can land late, and a second tap skipped a page)
        await page.waitForTimeout(100);
        moved = await page.evaluate(([S, t]) => { const el = document.querySelector(S.card); return !el || el.classList.contains('hidden') || (document.querySelector(S.cardText)?.textContent || '').replace(/\s+/g, ' ').trim() !== t; }, [SELJ, c.text]);
      }
    }
    if (!moved) { pages.push({ title: 'STUCK', text: 'the card did not move on', nav: false }); break; }
    if (!c.nav) break;
  }
  return pages;
}
async function shot(page, name) {
  fs.mkdirSync(OUT, { recursive: true });
  await page.evaluate(() => { const d = window.__dive; d.step(1 / 60); });
  await page.waitForTimeout(250);
  await page.screenshot({ path: OUT + name + '.png' });
  return OUT + name + '.png';
}
module.exports = { SELJ, SEL, OUT, c2lib, openRime, startDive, tapSel, install, runner, chase, readCard, shot };
