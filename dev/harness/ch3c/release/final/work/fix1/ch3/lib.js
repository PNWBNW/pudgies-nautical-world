// The chapter 3 play audit: a player's hands only. In the page, R drives the game through its real input listeners:
// keyboard events (desktop) or touch pointer events on the view and the BUBBLE / DASH buttons (--mobile). No poll()
// override, no write to the diver's place or heading, no game API called to make things happen; the page's guard
// (ch3c/part10/verify3/v3lib.js) checks that independently. R's legs are generators: each `yield name` is a picture.
const V = require('../../../../../part10/verify3/v3lib.js');
const L = require('../../../../../part10/lib.js');
const MOB = process.argv.includes('--mobile');
const TAG = process.env.TAG || (MOB ? 'm' : 'd');
const DIR = __dirname + '/shots/';

function inPage() {
  const start = () => {
    const d = window.__dive, c = window.__ch3; if (!d || !d.P || window.R) return;
    const P = d.P, st = d.input.state, V3 = P.pos.constructor, canvas = d.renderer.domElement;
    const COARSE = matchMedia('(pointer: coarse)').matches;
    const R = window.R = { t: 0, texts: [], toasts: [], notes: [], pops: [], seen: {}, warnAt: [], minAir: 99, minY: 0, words: {}, marks: 0 };
    const p = () => window.__ch3.parts, C = () => window.__ch3.C;
    const ang = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
    // ----- hands -----
    const held = new Set();
    const key = (code, on) => { if (on === held.has(code)) return; if (on) held.add(code); else held.delete(code); window.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code, key: code.replace(/^Key|^Digit/, '').toLowerCase(), bubbles: true, cancelable: true })); };
    const thumb = { l: null, r: null };
    const pe = (type, id, x, y) => canvas.dispatchEvent(new PointerEvent(type, { pointerId: id, pointerType: 'touch', clientX: x, clientY: y, bubbles: true, cancelable: true, isPrimary: id === 101 }));
    const stick = (k, x, y) => {   // k 'l' | 'r'; x, y -1..1 (y up +); null: lift
      const id = k === 'l' ? 101 : 102, bx = innerWidth * (k === 'l' ? 0.18 : 0.8), by = innerHeight * 0.6;
      if (x === null || (Math.abs(x) < 0.13 && Math.abs(y) < 0.13)) { if (thumb[k]) { pe('pointerup', id, bx, by); thumb[k] = null; } return; }
      if (!thumb[k]) { pe('pointerdown', id, bx, by); thumb[k] = true; }
      // (the pad's base follows the thumb only past 58 px: stay within)
      pe('pointermove', id, bx + x * 57, by - y * 57);
    };
    const hands = R.hands = (thr, turn, tilt, creep = false) => {   // thr 0..1 (or -1), turn right +, tilt up +
      if (COARSE) { stick('l', 0, thr); stick('r', Math.max(-1, Math.min(1, turn)), Math.max(-1, Math.min(1, tilt))); }
      else { key('KeyW', thr > 0.2); key('KeyS', thr < -0.2); key('KeyC', creep); key('KeyD', turn > 0.3); key('KeyA', turn < -0.3); key('ArrowUp', tilt > 0.3); key('ArrowDown', tilt < -0.3); }
    };
    R.free = () => { if (COARSE) { stick('l', null); stick('r', null); } else for (const k of [...held]) key(k, false); };
    const btnEl = { a: () => document.getElementById('btnA') || d.hud.el.btnA, b: () => document.getElementById('btnB') || d.hud.el.btnB };
    const btn = (k, on) => { if (COARSE) btnEl[k]().dispatchEvent(new PointerEvent(on ? 'pointerdown' : 'pointerup', { pointerId: k === 'a' ? 103 : 104, pointerType: 'touch', bubbles: true, cancelable: true })); else key(k === 'a' ? 'Space' : 'KeyE', on); };
    R.press = (k = 'b', n = 2) => { btn(k, true); for (let i = 0; i < n; i++) R.tick(); btn(k, false); R.tick(); };
    R.keyTap = (code) => { key(code, true); R.tick(); key(code, false); R.tick(); };
    // ----- each tick: watched -----
    let lastFolk = {}; const cam = d.camera, fr = new V3();
    R.tick = (dt = 1 / 30) => {
      d.step(dt); R.t += dt;
      if (P.air < R.minAir) R.minAir = P.air;
      if (P.pos.y < R.minY) R.minY = P.pos.y;
      if (P.air < (P.outfit === 'snorkel' ? 6 : 30) && P.pos.y < -1 && !R.airTest) { if (!R.warn) { R.warn = true; R.warnAt.push([+R.t.toFixed(1), window.__ch3?.ch3.s.step, +P.pos.y.toFixed(1)]); } } else R.warn = false;
      const w = window.__ch3?.C.act.word; if (w) R.words[w] = (R.words[w] || 0) + 1;
      const F = window.__ch3?.parts.cowboys?.folk; if (F) for (const [id, f] of Object.entries(F)) {
        const o = lastFolk[id], vis = !!(f.on && f.mesh?.visible);
        if (o && o.vis && vis) { const m = Math.hypot(f.pos.x - o.x, f.pos.z - o.z, f.pos.y - o.y); if (m > 1.5) { const D = Math.hypot(o.x - cam.position.x, o.z - cam.position.z), D2 = Math.hypot(f.pos.x - cam.position.x, f.pos.z - cam.position.z); fr.set(o.x, o.y, o.z).project(cam); const on = fr.z < 1 && Math.abs(fr.x) < 1 && Math.abs(fr.y) < 1; fr.set(f.pos.x, f.pos.y, f.pos.z).project(cam); const on2 = fr.z < 1 && Math.abs(fr.x) < 1 && Math.abs(fr.y) < 1; if ((on && D < 60) || (on2 && D2 < 60)) R.pops.push({ id, m: +m.toFixed(1), from: +D.toFixed(0), on, to: +D2.toFixed(0), on2, step: window.__ch3.ch3.s.step, derby: p().derby?.stateName, card: p().story.open, t: +R.t.toFixed(1) }); } }
        lastFolk[id] = { x: f.pos.x, y: f.pos.y, z: f.pos.z, vis };
      }
    };
    R.wait = (s, thr = 0) => { hands(thr, 0, 0); for (let T = 0; T < s; T += 1 / 30) R.tick(); if (!thr) R.free(); };
    // steer at a point: what the thumbs / keys do. returns the distance
    const D2 = (x, z) => Math.hypot(P.pos.x - x, P.pos.z - z);
    R.aim = (t, thr, creep = false) => {
      const dx = t.x - P.pos.x, dy = t.y - P.pos.y, dz = t.z - P.pos.z, h = Math.hypot(dx, dz), dist = Math.hypot(h, dy);
      const da = h > 0.25 ? ang(Math.atan2(dx, dz), P.yaw) : 0, wantP = Math.max(-1, Math.min(1, Math.atan2(dy, Math.max(h, 0.3)))), dp = wantP - P.pitch;
      // near it: turn first, then go (a swimmer who keeps pushing only circles); and ease off for the last metres
      const off = dist < 7 && (Math.abs(da) > 0.3 || Math.abs(dp) > 0.4), near = dist < 3.2;
      if (COARSE) hands(off ? 0 : near ? Math.min(thr, 0.5) : thr * (Math.abs(da) > 1 ? 0.25 : 1), -da * 2.2, dp * 2.5);
      else hands(off || (near && !creep && (R.duty = (R.duty || 0) + 1) % 4 > 1) || (Math.abs(da) > 1.2 && dist < 12) ? 0 : thr, Math.abs(da) < 0.06 ? 0 : -da * 99, Math.abs(dp) < 0.07 ? 0 : dp * 99, creep);
      return dist;
    };
    R.swim = (x, y, z, r = 0.9, maxT = 60, thr = 1, creep = false) => { let T = 0, dd = 1e9; while (T < maxT) { dd = R.aim({ x, y, z }, thr, creep); if (dd < r) break; R.tick(); T += 1 / 30; if (R.stop && R.stop()) break; } R.free(); R.last = { T: +T.toFixed(1), dd: +dd.toFixed(2) }; if (dd >= r && !(R.stop && R.stop())) R.notes.push(`swim to ${x.toFixed(1)},${y.toFixed(1)},${z.toFixed(1)} not reached in ${maxT}s: ${dd.toFixed(1)} m off, at ${P.pos.x.toFixed(1)},${P.pos.y.toFixed(1)},${P.pos.z.toFixed(1)}`); return dd < r; };
    R.top = (x, z, r = 1.5, maxT = 90) => R.swim(x, -0.45, z, r, maxT);
    R.breathe = () => { R.swim(P.pos.x + Math.sin(P.yaw), -0.4, P.pos.z + Math.cos(P.yaw), 0.9, 8); R.wait(1.6); };
    // the card that is up: its words kept; read on with BUBBLE / E to its end
    const cardNow = () => ({ title: document.getElementById('story-title').textContent, text: document.getElementById('story-text').innerText.trim(), step: window.__ch3.ch3.s.step });
    R.keep = () => { if (!p().story.open) return null; const k = cardNow(); const l = R.texts[R.texts.length - 1]; if (!l || l.text !== k.text || l.title !== k.title) R.texts.push(k); return k; };
    R.read = function* (shots = null, max = 14) { let n = 0; while (p().story.open && n < max) { const k = R.keep(); if (shots) yield `${shots}-${n + 1}`; if (!p().story.open) break; R.press('b'); for (let i = 0; i < 12; i++) R.tick(); n++; } return n; };
    R.until = (f, s) => { let T = 0; while (!f() && T < s) { R.tick(); T += 1 / 30; } return f() ? +T.toFixed(1) : -1; };
    new MutationObserver((ms) => { for (const m of ms) for (const n of m.addedNodes) if (n.textContent) R.toasts.push({ t: +R.t.toFixed(1), s: n.textContent }); }).observe(document.getElementById('toasts'), { childList: true });
    const step = () => window.__ch3.ch3.s.step;
    const barnIn = () => { const wb = C().L.wetBarn; R.top(wb.door.x - 6, wb.door.z - 2, 1.5); R.wait(0.8); R.swim(wb.door.x - 2.5, wb.door.y, wb.door.z, 1, 20); R.swim(wb.door.x + 3, wb.door.y + 0.3, wb.door.z, 1, 20); };
    const barnOut = () => { const wb = C().L.wetBarn; R.swim(wb.door.x + 2.5, wb.door.y + 0.2, wb.door.z, 1, 20); R.swim(wb.door.x - 2.5, wb.door.y, wb.door.z, 1, 20); R.top(wb.door.x - 6, wb.door.z - 1, 1.5); };
    // round Marlow Island / the pier when crossing the map at the top: go by way points if the straight line crosses the barn or land
    R.go = (x, z, r = 1.6, maxT = 140) => R.top(x, z, r, maxT);
    // ===== the legs =====
    R.arrive = function* () {
      const o = {}; yield 'arrive-start';
      const ha = p().cowboys.folk.hattie.at; R.stop = () => p().story.open; R.top(ha.x, ha.z - 3, 1.5, 120); R.stop = null; R.until(() => p().story.open, 4);
      o.hello = p().story.open && cardNow().title; yield 'hello'; yield* R.read();
      barnIn(); yield 'barn-in';
      const du = p().cowboys.folk.dusty.at; R.swim(du.x - 1.5, Math.min(-0.4, du.y + 0.4), du.z - 1.8, 0.9, 25); R.until(() => C().act.word === 'TALK', 4); o.word = C().act.word; yield 'dusty-near'; R.press('b'); R.wait(0.3); o.dusty = p().story.open && cardNow().title; yield 'dusty'; yield* R.read(); o.step = step(); barnOut(); return o;
    };
    R.grapes = function* (flatN = 1) {
      const gr = p().grapes, o = {}; const flat = gr.clusters.filter((k) => k.flat === flatN);
      const fx = flat.reduce((a, k) => a + k.x, 0) / flat.length, fz = flat.reduce((a, k) => a + k.z, 0) / flat.length;
      R.go(fx, fz, 5, 160); yield 'grapes-flat'; let shot = false;
      for (let n = 0; n < 9 && gr.count < (R.want || 3); n++) {
        const ripe = flat.filter((k) => k.ripe).sort((u, v) => D2(u.x, u.z) - D2(v.x, v.z)); if (!ripe.length) { R.wait(3); continue; }
        const k = ripe[0], before = gr.count; if (P.air < 25) R.breathe();
        R.top(k.x - 1.5, k.z, 1.3, 25); R.stop = () => gr.count > before; R.swim(k.x, k.y + 0.3, k.z, 0.5, 8); R.stop = null; if (!shot) { shot = true; yield 'grapes-pick'; } R.breathe();
      }
      o.count = gr.count; o.step = step(); return o;
    };
    R.catchIt = function* () {
      const g = p().grapes, sn = p().sneak, w = d.world, o = {}; const Wd = g.patches[R.weed ?? 1];
      let dx = P.pos.x - Wd.x, dz = P.pos.z - Wd.z; const n = Math.hypot(dx, dz) || 1; dx /= n; dz /= n; let e = 0; while (w.weedDensity(Wd.x + dx * e, Wd.z + dz * e) >= 0.5 && e < 15) e += 0.25;
      R.go(Wd.x + dx * (e + 7), Wd.z + dz * (e + 7), 2, 120); yield 'weed-from-outside'; R.top(Wd.x + dx * (e - 1), Wd.z + dz * (e - 1), 0.9, 20); R.wait(0.6); o.word = C().act.word; yield 'weed-drop';
      let pile = null; for (let i = 0; i < 3 && g.count > (R.keepOne ? 1 : 0); i++) { R.press('b'); R.wait(0.4); } pile = Object.values(g.piles).filter(Boolean)[0]; o.pile = pile ? pile.n : 0; if (!pile) return o;
      let H = null, best = -1; for (let a = 0; a < 24; a++) for (let rr = 0.75; rr <= 2.5; rr += 0.25) { const x = pile.x + Math.cos(a / 24 * 6.283) * rr, z = pile.z + Math.sin(a / 24 * 6.283) * rr, dd = w.weedDensity(x, z), sc = dd - rr * 0.08; if (dd >= 0.6 && sc > best) { best = sc; H = { x, z }; } }
      R.swim(H.x, -0.35, H.z, 0.6, 15, COARSE ? 0.45 : 1, !COARSE); yield 'weed-hidden';
      o.waited = R.until(() => sn.visit && sn.visit.state === 'graze', 150); R.wait(0.8); yield 'stallion-grazes';
      let T = 0; while (sn.visit && sn.visit.state === 'graze' && !sn.visit.inReach && T < 40) { const lp = sn.visit.h.s.mouthAnchor.getWorldPosition(new V3()); R.aim({ x: lp.x, y: -0.35, z: lp.z }, COARSE ? 0.45 : 1, true); R.tick(); T += 1 / 30; } R.free();
      o.creepT = +T.toFixed(1); o.inReach = !!(sn.visit && sn.visit.inReach); o.state = sn.visit && sn.visit.state; if (o.inReach) yield 'stallion-reach';
      R.press('a'); R.wait(0.9); o.step = step(); o.busy = p().tame.busy; o.coat = sn.last?.coat; return o;
    };
    R.tame = function* (skill = 0.85, seed = 5) {
      const tame = p().tame, g = p().grapes, o = { slid: false }; let s = seed * 7 + 3; const rnd = () => { s = (s * 1103515245 + 12345) >>> 0; return s / 4294967296; };
      const LEAN = { left: [1, 0], right: [-1, 0], breach: [0, 1], dive: [0, -1] };
      if (p().story.open) { R.keep(); yield 'tame-card'; R.press('b'); }
      let last = null, at = 0, plan = null, fed = false, shots = {}; const t0 = R.t;
      for (let t = 0; t < 300 && tame.busy && tame.state !== 'naming'; t += 1 / 30) {
        const ph = tame.state; if (ph !== last) { if (ph === 'tell') { at = R.t; plan = rnd() < skill ? { dir: LEAN[tame.buck], a: 0.3 + rnd() * 0.3, hold: 0.5 + rnd() * 0.4 } : null; } if (ph === 'breather' && !fed && g.count > 0) { R.free(); R.wait(0.5); if (C().act.word === 'FEED') { yield 'tame-feed'; R.press('b'); fed = true; } } if (ph === 'tamed') { R.free(); yield 'tame-tamed'; } last = ph; }
        const el = R.t - at; if (plan && el >= plan.a && el < plan.a + plan.hold) { const [x, y] = plan.dir; if (COARSE) hands(0, x, y); else { key('KeyD', x > 0); key('KeyA', x < 0); key('ArrowUp', y > 0); key('ArrowDown', y < 0); } if (!shots[tame.buck] && ph === 'strike') { shots[tame.buck] = 1; yield 'tame-' + tame.buck; } } else R.free();
        R.tick();
      }
      R.free(); o.t = +(R.t - t0).toFixed(1); o.state = tame.state; o.fed = fed; o.step = step(); o.names = [...document.querySelectorAll('#ch3-name-pick button')].map((b) => b.textContent); if (o.state === 'naming') { R.until(() => document.querySelectorAll('#ch3-name-pick button').length > 0, 2); o.names = [...document.querySelectorAll('#ch3-name-pick button')].map((b) => b.textContent); R.keep(); } return o;
    };
    // ride to a point: speed and steering as a rider's
    R.rideTo = (x, z, r = 4, maxT = 120, o = {}) => { const rd = p().ride; let T = 0, dd = 1e9; while (T < maxT && rd.mounted) { dd = Math.hypot(x - rd.h.pos.x, z - rd.h.pos.z); if (dd < r) break; const df = ang(Math.atan2(x - rd.h.pos.x, z - rd.h.pos.z), rd.yaw); if (COARSE) hands(o.thr ?? 1, -df * 2, 0); else hands((o.slow && dd < 9 && (T * 30 | 0) % 3) ? 0 : 1, Math.abs(df) < 0.05 ? 0 : -df * 99, 0); if (o.gallop && Math.abs(df) < 0.1 && rd.pips > 1 && (T * 30 | 0) % 90 === 0) { btn('a', true); R.tick(); btn('a', false); } if (p().story.open && !o.keepCard) { R.keep(); R.press('b'); } R.tick(); T += 1 / 30; } R.free(); if (dd >= r && rd.mounted) R.notes.push(`ride to ${x.toFixed(0)},${z.toFixed(0)} not reached: ${dd.toFixed(1)} m off at ${rd.h.pos.x.toFixed(1)},${rd.h.pos.z.toFixed(1)}`); return dd < r; };
    R.hopOn = function* (sayAs = 'hop') { const rd = p().ride; const h = rd.h; R.until(() => ['near', 'wait', 'corral'].includes(rd.mode) || rd.mounted, 40); if (rd.mounted) return true; R.go(h.pos.x, h.pos.z, 3.4, 120); R.wait(0.4); const pill = document.getElementById('ch3-mount'); const vis = !pill.classList.contains('hidden'); yield sayAs + '-pill'; if (!vis) return false; yield { tap: '#ch3-mount' }; R.until(() => rd.mode === 'ridden', 3); return rd.mounted; };
    R.rideback = function* () {
      const rd = p().ride, wb = C().L.wetBarn, o = {}; yield* R.read(); o.mode0 = rd.mode; o.mounted0 = rd.mounted; if (!rd.mounted) o.hop = yield* R.hopOn('rideback'); yield 'ride-start';
      R.rideTo(wb.door.x - 26, wb.door.z - 18, 8, 150, { gallop: true }); yield 'ride-barn-ahead'; let T = 0; while (rd.mounted && T < 40) { R.rideTo(wb.door.x - 3, wb.door.z, 1.5, 3); T += 3; } if (rd.mounted) { o.still = true; }
      o.step = step(); o.toasts = R.toasts.slice(-3).map((x) => x.s); yield 'ride-into-barn'; o.stall = R.until(() => rd.mode === 'stall', 25); o.mode = rd.mode; return o;
    };
    // after a reload at 'rideback' you may be on foot: hop off by the door is the other way in (Q / the pill)
    R.care = function* () {
      const o = { words: [], mode: p().ride.mode }; R.until(() => p().ride.mode === 'stall', 30); o.mode1 = p().ride.mode; barnIn(); const j = p().care.jobPoint; R.swim(j.x, j.y, j.z, 0.6, 20); R.wait(0.5); o.words.push(C().act.word); yield 'care-feed'; R.press('b'); R.wait(0.9); yield 'care-fed'; if (P.air < 14) R.pocket(); R.wait(2.6); o.words.push(C().act.word);
      btn('b', true); let k = 0; while (!p().care.done.brush && k < 150) { R.tick(); if (++k === 30) yield 'care-brush'; } btn('b', false); R.tick(); if (P.air < 14) { R.pocket(); R.swim(j.x, j.y, j.z, 0.6, 20); R.wait(0.4); } o.words.push(C().act.word); R.press('b'); R.wait(0.7); o.card = p().story.open && cardNow().title; yield 'care-saddle'; yield* R.read(); o.step = step(); barnOut(); return o;
    };
    R.pocket = () => { const q = C().L.wetBarn.pocket; R.swim(q.x, q.y - 0.2, q.z, 0.7, 20); R.wait(1.5); };
    R.piece = (pi) => { const m = p().mend, pc = m.pieces[pi]; R.top(pc.x, pc.z, 1.4); R.wait(0.5); R.swim(pc.at.x, pc.at.y, pc.at.z, 0.6, 12); R.wait(0.1); return m.state().held; };
    R.plant = () => { const m = p().mend, s = m.state(); let best = -1, bd = 1e9; m.gaps.forEach((g, k) => { if (s.filled[k]) return; const dd = D2(g.x, g.z); if (dd < bd) { bd = dd; best = k; } }); const g = m.gaps[best]; R.swim(g.x, g.y + 2.4, g.z, 1, 14); R.wait(0.25); const w = C().act.word; R.press('b'); return w; };
    R.mend = function* () {
      const m = p().mend, o = { words: [], mended: [] }; R.go(-34, -80, 4, 120); R.go(18, -86, 4, 120); yield 'mend-arrive';
      for (let i = window.__ch3.ch3.s.mended; i < 5; i++) { const pi = m.pieces.findIndex((q) => q.where === 'sand' && D2(q.x, q.z) === Math.min(...m.pieces.filter((u) => u.where === 'sand').map((u) => D2(u.x, u.z)))); const h = R.piece(pi); if (i === 0) yield 'mend-held'; o.words.push(R.plant()); o.mended.push(window.__ch3.ch3.s.mended); if (i === 0 || i === 4) yield 'mend-planted' + (i + 1); R.breathe(); }
      if (!m.state().rope) { const s = m.strandAt; R.go(s.x - 2, s.z - 2, 1.5, 100); R.swim(s.x, s.y + 1.2, s.z, 0.8, 14); R.wait(0.25); o.strand = m.state().holdStrand; yield 'mend-strand'; R.breathe(); const w = p().cowboys.where('sunny'); R.stop = () => p().story.open; R.go(w.x, w.z, 2.4, 100); R.until(() => p().story.open, 5); R.stop = null; }
      o.card = p().story.open && cardNow().title; yield 'supper'; yield* R.read('supper'); o.step = step(); yield 'after-supper'; return o;
    };
    R.toLine = function* () {
      const D = p().derby, rd = p().ride, o = {}; R.until(() => rd.mode === 'corral' || rd.mounted, 40); o.mode = rd.mode; if (!rd.mounted) o.hop = yield* R.hopOn('derby'); const ls = D.lineSpot, hz = p().cowboys.where('hattie');
      for (const [x, z] of [[-55, -75], [-65, -50], [ls.x - 5, ls.z - 6]]) if (D2(x, z) > 8 && !(D2(ls.x, ls.z) < 40)) R.rideTo(x, z, 5, 60); R.rideTo(hz.x - 2.5, hz.z - 2, 2.6, 60, { slow: true }); R.wait(1.2); o.word = C().act.word; o.dH = +Math.hypot(rd.h.pos.x - hz.x, rd.h.pos.z - hz.z).toFixed(1); yield 'line'; return o;
    };
    // the race as a player rides it. o: { gallop: seconds between bursts (0 none), help, rings: 0..1, items }
    R.race = function* (o = {}) {
      const D = p().derby, rd = p().ride, me = D.me; const q = { gallop: 0, help: true, rings: 0.7, items: true, look: 9, seed: 1, shots: true, ...o }; let s = q.seed * 7919 + 13; const rnd = () => { s = (s * 1103515245 + 12345) >>> 0; return s / 4294967296; };
      const take = new Map(); let gal = 1, T = 0, last = '', helpT = -1, shotAt = {}, r = {};
      while (T < 420) {
        const sn = D.stateName; if (sn !== last) { if (q.shots && (sn === 'count')) yield 'race-count'; last = sn; }
        if (me.done || sn === 'after' || sn === 'line') break;
        const mz = me.s; let lat = 0; for (const rg of D.RINGS) { let dd = rg.s - mz; if (dd < -300) dd += D.LEN; if (dd > -1 && dd < 22) { if (!take.has(rg)) take.set(rg, rnd() < q.rings); if (take.get(rg)) { lat = rg.lat; break; } } }
        for (const j of D.JELLIES) { let dd = j.s - mz; if (dd < -300) dd += D.LEN; if (dd > -1 && dd < 10 && Math.abs(lat - j.lat) < 2.4) lat = j.lat + (lat >= j.lat ? 2.6 : -2.6); } lat = Math.max(-5, Math.min(5, lat));
        const Q = D.posAt(mz + q.look, lat), df = ang(Math.atan2(Q.x - rd.h.pos.x, Q.z - rd.h.pos.z), rd.yaw);
        const go = !(q.park && me.prog > q.park); hands(go ? 1 : 0, COARSE ? -df * 3 : Math.abs(df) < 0.05 ? 0 : -df * 99, 0);
        if (q.gallop && sn === 'race' && rd.pips > 0 && Math.abs(df) < 0.2 && (gal -= 1 / 30) <= 0) { btn('a', true); R.tick(); btn('a', false); gal = q.gallop; }
        const w = C().act.word; if (w === 'HELP') { if (helpT < 0) { helpT = 0.8; if (q.shots) yield 'race-help'; } helpT -= 1 / 30; if (q.help && helpT <= 0 && helpT > -0.05) { R.press('b'); if (q.shots) { R.until(() => D.state().tangle?.phase === 'helping', 1); R.wait(1, 0); yield 'race-helping'; } } } else if (w && q.items && rnd() < 0.02) { R.words['used ' + w] = (R.words['used ' + w] || 0) + 1; R.press('b'); }
        if (q.shots) for (const [k, at] of [['race-a', 60], ['race-b', D.LEN * 0.55], ['race-c', D.LEN * 1.02]]) if (!shotAt[k] && me.prog > at) { shotAt[k] = 1; yield k; }
        R.tick(); T += 1 / 30;
      }
      R.free(); const S = D.state(); return { place: S.place, time: S.time, tangle: S.tangle, rings: me.rings, brushes: me.brushes, bumps: me.bumps, T: +T.toFixed(0), st: D.stateName };
    };
    R.afterRace = function* () {   // read on till the ending card, or back at the line
      const D = p().derby, o = { cards: [] }; for (let i = 0; i < 6000; i++) { if (p().end.open) break; if (p().story.open) { const k = R.keep(); o.cards.push(k.title); yield 'card-' + k.title.replace(/[^a-z]+/gi, '-').toLowerCase() + '-' + o.cards.length; if (o.cards.length > 12) break; if (!['talk', 'hello', 'board'].includes(p().story.kind)) yield { tap: '#story-x' }; else R.press('b'); for (let j = 0; j < 8; j++) R.tick(); } else { R.tick(); if ((D.stateName === 'line' || (D.stateName === 'done' && step() === 'done' && !D.after)) && o.cards.length) break; } } o.up = p().end.open; o.step = step(); o.state = D.stateName; return o;
    };
    R.st = () => ({ step: step(), pos: [P.pos.x, P.pos.y, P.pos.z].map((v) => +v.toFixed(1)), ride: p().ride.mode, energy: +p().ride.energy.toFixed(2), derby: p().derby.stateName, word: C().act.word, open: p().story.open, grapes: p().grapes.count, mend: p().mend.state(), talked: [...window.__ch3.ch3.s.talked], stal: window.__ch3.ch3.ranch.stallion });
    R.sum = () => ({ t: +R.t.toFixed(0), minAir: +R.minAir.toFixed(1), minY: +R.minY.toFixed(1), warnAt: R.warnAt, notes: R.notes, pops: R.pops, words: R.words });
  };
  const iv = setInterval(() => { try { if (window.__dive?.G && window.__ch3?.parts?.story) { start(); clearInterval(iv); } } catch (e) { window.__Rerr = String(e.stack); } }, 100);
}
let fails = 0, passes = 0; const out = [];
const check = (n, ok, info = '') => { const l = (ok ? 'PASS ' : 'FAIL ') + n + (info ? '  ' + (typeof info === 'string' ? info : JSON.stringify(info)) : ''); console.log(l); out.push(l); if (ok) passes++; else fails++; return ok; };
let shotN = 0; const all = { texts: [], toasts: [], pops: [], notes: [], warnAt: [] };
const tapSel = async (page, sel) => { const b = await page.evaluate((sel) => { const e = document.querySelector(sel); if (!e) return null; const r = e.getBoundingClientRect(); return r.width ? { x: r.x + r.width / 2, y: r.y + r.height / 2, hit: (() => { const q = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return !!q && (q === e || e.contains(q)); })() } : null; }, sel); if (!b) return false; if (!b.hit) console.log('NOTE covered button', sel); if (MOB) await page.touchscreen.tap(b.x, b.y); else await page.mouse.click(b.x, b.y); return true; };
const shot = async (page, name) => { await page.waitForTimeout(process.env.FASTSHOT ? 120 : 350); await page.screenshot({ path: `${DIR}${TAG}-${String(++shotN).padStart(2, '0')}-${name}.jpg`, type: 'jpeg', quality: 82, scale: 'css' }).catch((e) => console.log('shot failed', e.message)); };
// run a leg: R[name](...args), a picture at each yield (names in SHOTS=0 mode are skipped)
async function leg(page, name, ...args) {
  const quiet = process.env.SHOTS === '0';
  await page.evaluate(([n, a]) => { window.__it = window.R[n](...a); }, [name, args]);
  let r; const t0 = Date.now();
  do { r = await page.evaluate(() => { const r = window.__it.next(); return { done: !!r.done, v: r.value ?? null }; }); if (!r.done && r.v) { if (r.v.tap) { await page.waitForTimeout(150); if (!(await tapSel(page, r.v.tap))) console.log('NOTE nothing to tap', r.v.tap); await page.waitForTimeout(200); } else if (!quiet) await shot(page, r.v); } } while (!r.done);
  console.log(`  [${name}] ${((Date.now() - t0) / 1000).toFixed(0)}s`, JSON.stringify(r.v)); return r.v;
}
const collect = async (page) => { const r = await page.evaluate(() => ({ texts: R.texts.splice(0), toasts: R.toasts.splice(0), pops: R.pops.splice(0), notes: R.notes.splice(0), warnAt: R.warnAt.splice(0), minAir: R.minAir, t: R.t })).catch(() => null); if (r) { for (const k of Object.keys(all)) all[k].push(...r[k]); } return r; };
const boot = async (page, h, save) => { await V.guard(page); await page.addInitScript(inPage); await page.setViewportSize(MOB ? { width: 844, height: 390 } : { width: 1280, height: 720 }); await L.goto(page, h, save, 'waterville'); };
const ready = async (page) => { await L.ready(page); await page.waitForFunction(() => window.R || window.__Rerr, null, { timeout: 60000 }); const e = await page.evaluate(() => window.__Rerr); if (e) throw new Error(e); };
// Dive in with a real tap (after a reload); past no opening
const dive = async (page) => { await ready(page); await page.waitForTimeout(400); await tapSel(page, '.outfit-card[data-outfit="snorkel"]'); await tapSel(page, '#start'); await page.waitForFunction(() => window.__dive.G.mode === 'play', null, { timeout: 30000 }); await page.waitForTimeout(300); };
const reload = async (page) => { await collect(page); await page.reload(); await dive(page); };
const opening = async (page, shots = true) => { await ready(page); await tapSel(page, '.outfit-card[data-outfit="snorkel"]'); if (shots) await shot(page, 'title'); await tapSel(page, '#start'); await L.waitStills(page); let last = -1, n = 0; const texts = [];
  for (let i = 0; i < 160; i++) { const s = await page.evaluate(() => { const s = window.__dive.stills(); return { p: !!(s && s.playing), i: s ? s.index : -1, tx: document.getElementById('stills')?.innerText || '' }; }); if (!s.p) break; if (s.i !== last) { last = s.i; n++; await page.waitForTimeout(700); } if (s.tx && texts[texts.length - 1] !== s.tx) texts.push(s.tx); if (MOB) await page.touchscreen.tap(300, 200); else await page.mouse.click(500, 300); await page.waitForTimeout(300); }
  await page.waitForFunction(() => window.__dive.G.mode === 'play', null, { timeout: 30000 }); await page.waitForTimeout(400); return { n, texts }; };
const summary = async (page, h, name) => { const e = h.log.filter((l) => /pageerror|\[error\]/.test(l)), w = [...new Set(h.log.filter((l) => /\[warning\]/.test(l) && !/GL Driver|GPU stall|swiftshader/i.test(l)))]; check('no console errors', e.length === 0, e.slice(0, 5)); console.log('WARNINGS', JSON.stringify(w.slice(0, 6))); const c = await collect(page); console.log('POPS', JSON.stringify(all.pops)); console.log('NOTES', JSON.stringify(all.notes)); console.log('AIRWARN', JSON.stringify(all.warnAt)); require('fs').writeFileSync(`${__dirname}/logs-${name}-${TAG}.json`, JSON.stringify({ out, ...all }, null, 1)); console.log(`RESULT ${fails ? 'FAIL' : 'PASS'} (${passes} passed, ${fails} failed)`); if (fails) process.exitCode = 1; };
const fresh = () => { const s = L.seed7(); delete s.ch3; delete s.ranch; delete s.look; s.outfit = 'snorkel'; s.relics = { compass: true, tooth: true, horn: true, lens: true, key: true }; return s; };
module.exports = { V, L, MOB, TAG, check, shot, leg, collect, boot, ready, dive, reload, opening, summary, tapSel, fresh, all };
