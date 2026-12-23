// Waterville's fish tricks (js/fish.js loads this on Waterville and nowhere else): the Kite Skippers' flights over the
// waves, the Sweetheart Flutters' pairs, where the lagoon's fish may not swim (the coral corrals, the Wet Barn, the ranch
// folk), and the little shoals that fill the water between them (js/wvshoals.js).
//   createWvFish({ scene, world, fx, groups, rng, emit, settle }) ->
//     floor(x, z)      the sea floor's depth, remembered on a 1 m grid (the real sum costs about 3 us; this is a lookup)
//     clear(x, y, z, r)     may a school be put here?
//     home(g)          a school's middle, kept out of the places above
//     push(f, r)       one fish, kept out of them
//     think(f, ...)    the two new kinds' own ways to swim: null (as any fish) or { speed, rate, face }
//     fly(f, dt)       a Kite Skipper in the air: it is moved along its glide, nothing else moves it
//     school(g, ...)   leaps for the fun of it
// Nothing here allocates once a school is made, bar a glide's start.
import * as THREE from '../vendor/three.module.min.js';
import { clamp, lerp, damp, smoothstep } from './util.js';
import { WV } from './waterville.js';
import { createShoals } from './wvshoals.js';

export const ROOM = { first: [8, 36], next: [17, 38], unseen: 30, tidy: 54 };   // metres from the diver: schools at the start, a new one (nearer than `unseen`, only behind the camera), and when one is let go (a speck by then)

export const FAR = { kinds: ['sergeant', 'boxfish', 'parrot'], off: 15, near: 13 };   // these are drawn with a simpler model past `off` metres, till they are back within `near`

const FLY = {
  V: 8.4,              // m/s along the glide (a snorkeller swims 6.5)
  LEN: [17, 13, 9],    // startled: how far, the longest that has room
  FUN: [13, 10],       // for the fun of it
  TURN: [0, 0.35, -0.35, 0.7, -0.7, 1.1, -1.1, 1.6, -1.6, 2.2, -2.2],   // tried in turn, off the way it would like to go
  LAND_T: 2.8,         // seconds out of breath after a splash: the time to catch one
};
const PAIR = { ROUND: 1.9, AWAY: 9, WIDE: 4.2, MEET_T: 2.8, SEEK_T: 16 };

export function createWvFish({ scene, world, fx, groups, rng, emit, settle }) {
  const calmQ = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  const solids = world.solids.withRocks || world.solids, L = world.landmarks;
  const tA = new THREE.Vector3(), tB = new THREE.Vector3(), out = { speed: 0, rate: 5, face: null }, face = new THREE.Vector3();

  // ---------- the floor, remembered ----------
  const N = 401, HALF = 200, grid = new Float32Array(N * N).fill(-1);
  const cell = (i, j) => { const k = j * N + i; return grid[k] >= 0 ? grid[k] : (grid[k] = world.floorDepth(i - HALF, j - HALF)); };
  function floor(x, z) {
    const gx = clamp(x + HALF, 0, N - 1.001), gz = clamp(z + HALF, 0, N - 1.001), i = gx | 0, j = gz | 0, u = gx - i, v = gz - j;
    return lerp(lerp(cell(i, j), cell(i + 1, j), u), lerp(cell(i, j + 1), cell(i + 1, j + 1), u), v);
  }

  // ---------- where fish may not swim ----------
  const pens = WV.corrals.map((c) => ({ x: c.x, z: c.z, r: c.r + 1.1 })), B = WV.barn, PIER = WV.pier;
  let folk = [];   // the ranch folk out in the water (js/cowboys.js list): { on, pos, rider, driven } (merge: driven: in a derby saddle, so on a stallion too, though Barnaby and Jinx are no riders otherwise)
  const folkR = (f) => (f.rider || f.driven ? 1.9 : 1.15);
  const inPen = (x, z, r) => { for (const p of pens) if ((x - p.x) ** 2 + (z - p.z) ** 2 < (p.r + r) ** 2) return true; return false; };
  const inBarn = (x, z, r) => x > B.x0 - r && x < B.x1 + r && z > B.z0 - r && z < B.z1 + r;
  function clear(x, y, z, r) {
    if (inPen(x, z, r + 0.5) || inBarn(x, z, r + 1)) return false;
    for (const f of folk) if (f.on && f.pos.distanceToSquared(tA.set(x, y, z)) < (r + 3) ** 2) return false;
    return true;
  }
  // a point out of the pens and the barn (the nearest way); true if it moved
  function evict(p, r) {
    let moved = false;
    for (const c of pens) {
      const dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz), R = c.r + r;
      if (d < R) { const k = d > 1e-3 ? R / d : 0; p.x = c.x + (k ? dx * k : R); p.z = c.z + dz * k; moved = true; }
    }
    if (p.y < B.ridge && inBarn(p.x, p.z, r)) {
      const w = p.x - (B.x0 - r), e = B.x1 + r - p.x, s = p.z - (B.z0 - r), n = B.z1 + r - p.z, m = Math.min(w, e, s, n);
      if (m === w) p.x = B.x0 - r; else if (m === e) p.x = B.x1 + r; else if (m === s) p.z = B.z0 - r; else p.z = B.z1 + r;
      moved = true;
    }
    return moved;
  }
  // a school's middle: round the pens and the barn, turning away as it meets them
  function home(g) {
    if (floor(g.home.x, g.home.z) < 1.7) { g.home.x += (g.anchor.x - g.home.x) * 0.06; g.home.z += (g.anchor.z - g.home.z) * 0.06; g.dir += 0.05; }   // (not up a beach)
    if (evict(g.home, 1.2 + g.sp.size * 0.5)) { g.dir += 0.9; if (evict(g.anchor, 1.5 + g.sp.size * 0.5)) g.anchor.y = g.home.y; }
  }
  function push(f, r) {
    const p = f.pos;
    evict(p, r);
    const deep = floor(p.x, p.z);
    if (deep < 1.3) {   // off the beaches, back down to where there is water to swim in
      const gx = floor(p.x + 0.7, p.z) - floor(p.x - 0.7, p.z), gz = floor(p.x, p.z + 0.7) - floor(p.x, p.z - 0.7), gl = Math.hypot(gx, gz) || 1, k = Math.min(0.12, (1.3 - deep) * 0.3);
      p.x += gx / gl * k; p.z += gz / gl * k;
    }
    for (const k of folk) {   // swimming folk, and the riders on their stallions: fish part round them
      if (!k.on) continue;
      const dx = p.x - k.pos.x, dy = p.y - k.pos.y + (k.rider || k.driven ? 0.5 : 0), dz = p.z - k.pos.z, R = folkR(k) + r, d2 = dx * dx + dy * dy + dz * dz;
      if (d2 >= R * R) continue;
      const d = Math.sqrt(d2) || 1e-3, h = Math.hypot(dx, dz);
      if (h > 0.2) { const want = Math.sqrt(Math.max(0, R * R - dy * dy)) / h; p.x = k.pos.x + dx * want; p.z = k.pos.z + dz * want; }   // (sideways: never up through the top or down into the sand)
      else { p.x += R - d; }
    }
    if (p.y > -0.16) { p.y = -0.16; if (f.vel.y > 0) f.vel.y = 0; }   // (only a Kite Skipper in flight is ever above the water)
  }

  // ---------- Kite Skippers: over the waves ----------
  // Is there open water all along this glide? No island, pier, barn, corral, buoy, weed or folk under it, and room to land.
  const buoys = L.derby.buoys, arch = L.derby.arch;
  const ell = (x, z, c, m) => ((x - c.x) / (c.rx + m)) ** 2 + ((z - c.z) / (c.rz + m)) ** 2 < 1;
  function openAt(x, z, landing) {
    if (world.edge(x, z) < 7 || floor(x, z) < (landing ? 1.7 : 1.2)) return false;
    if (ell(x, z, WV.marlow, 3) || ell(x, z, WV.saddle, 3)) return false;
    if (x > PIER.x1 - 4 && x < PIER.x0 + 4 && z > B.z0 - 2 && z < B.z1 + 2) return false;   // the pier, and the barn under its end
    if ((x - arch.x) ** 2 + (z - arch.z) ** 2 < 11 * 11) return false;                     // the derby arch
    if (world.weedDensity(x, z) > 0.12) return false;
    if (landing && inPen(x, z, 1)) return false;
    if (solids.dist(x, -0.5, z) < 0.9 || solids.dist(x, 0.5, z) < 1.1) return false;
    for (const b of buoys) if ((x - b.x) ** 2 + (z - b.z) ** 2 < 1.3 * 1.3) return false;
    for (const f of folk) if (f.on && (x - f.pos.x) ** 2 + (z - f.pos.z) ** 2 < (f.driven ? 324 : f.rider ? 30 : 6.3)) return false;   // (merge: a racer comes 16 m on while a glide lasts)
    return true;
  }
  function openGlide(x, z, dx, dz, len) {
    const n = Math.ceil(len + 2);
    for (let i = 0; i <= n; i++) if (!openAt(x + dx * i, z + dz * i, i > len - 3)) return false;
    return true;
  }
  // Send one off: the way it would like to go (dx, dz), or the nearest to it that has open water. False: no room here.
  function launch(f, dx, dz, lens, fun) {
    if (world.surfaceAt(f.pos) !== 0) return false;
    for (const len of lens) for (const a of FLY.TURN) {
      if (fun && Math.abs(a) > 1.2) break;
      const c = Math.cos(a), s = Math.sin(a), x = dx * c - dz * s, z = dx * s + dz * c;
      if (!openGlide(f.pos.x, f.pos.z, x, z, len)) continue;
      const w = f.air || (f.air = { x0: 0, y0: 0, z0: 0, dx: 0, dz: 0, len: 0, u: 0, h: 0, side: 0, fun: false });
      w.x0 = f.pos.x; w.y0 = f.pos.y; w.z0 = f.pos.z; w.dx = x; w.dz = z; w.len = len; w.u = 0; w.fun = fun;
      w.h = (fun ? 0.95 : 0.75) + rng() * 0.45; w.side = (rng() - 0.5) * 0.6;
      f.state = 'fly'; f.t = len / FLY.V;
      return true;
    }
    return false;
  }
  // Along the glide: up through the surface, a long flat sail that sinks a little, and nose first back in.
  const lift = (w, u) => lerp(lerp(w.y0, -0.42, u), w.h * (1 - 0.42 * u), smoothstep(0, 0.17, u) * (1 - smoothstep(0.86, 1, u)));
  function fly(f, dt) {
    const w = f.air, was = f.pos.y, T = w.len / FLY.V;
    w.u = Math.min(1, w.u + dt / T);
    const along = w.u * w.len, sway = Math.sin(w.u * Math.PI) * w.side;
    tA.set(w.x0 + w.dx * along - w.dz * sway, lift(w, w.u), w.z0 + w.dz * along + w.dx * sway);
    if (dt > 0) f.vel.subVectors(tA, f.pos).multiplyScalar(1 / dt);
    f.pos.copy(tA);
    const out0 = was > 0, out1 = tA.y > 0;
    if (out0 !== out1 && (out0 || f.slot % 2 === 0)) emit('splash', f);
    if (out0 && !out1) fx.bubbles(f.pos, 5, 0.12, 0.3);
    f.wing = lerp(f.wing || 0, w.u > 0.05 && w.u < 0.9 ? 1 : 0, damp(w.u < 0.9 ? 11 : 16, dt));
    f.roll = Math.sin(w.u * Math.PI) * (Math.sin(w.u * 9 + f.slot) * 0.22);
    if (w.u >= 1) {
      f.roll = 0;
      f.vel.multiplyScalar(0.4); f.vel.y = -0.6;
      if (w.fun) { f.state = 'calm'; f.t = 0; } else { f.state = 'land'; f.t = FLY.LAND_T; fx.puff(f.pos, 3, 0.6); }
      const g = f.group;
      if (!g.members.some((m) => m.state === 'fly' || m.state === 'run')) { settle(f); g.anchor.y = g.home.y = -0.9; g.band0 = 0; }
    }
  }
  // now and then, left in peace, a gang goes for the fun of it, one after another
  function school(g, dt, player) {
    if (g.sp.quirk !== 'flier') return;
    if (g.funT === undefined) g.funT = 8 + rng() * 25;
    g.funT -= dt;
    if (g.funT > 0) return;
    g.funT = 35 + rng() * 35;
    if (g.scattered || (calmQ && calmQ.matches) || g.members.length < 2) return;
    for (const m of g.members) if (m.state !== 'calm') return;
    // (across the diver's view rather than straight at them or away, when there is a diver near)
    let a = g.dir;
    const px = player.pos.x - g.home.x, pz = player.pos.z - g.home.z, near = Math.hypot(px, pz);
    if (!player.ghost && near < 34 && near > 2) a = Math.atan2(pz, px) + (rng() < 0.5 ? 1 : -1) * (1.2 + rng() * 0.5);
    for (const m of g.members) { m.state = 'run'; m.t = 0.35 + m.slot * 0.2; m.fun = true; m.goX = Math.cos(a); m.goZ = Math.sin(a); }
    g.scattered = true;
  }

  // ---------- the two new kinds' own ways ----------
  const steer = (speed, rate, fc = null) => { out.speed = speed; out.rate = rate; out.face = fc; return out; };
  const mate = (f) => { for (const m of f.group.members) if (m !== f && !m.dead) return m; return null; };

  // Where a startled pair meets again: the far side of a round trip, away from the diver, with room all the way.
  function part(g, player) {
    let n = 0; tB.set(0, 0, 0);
    for (const m of g.members) { tB.add(m.pos); n++; }
    tB.multiplyScalar(1 / n);
    const M = g.meet || (g.meet = { c: new THREE.Vector3(), x: 0, z: 0, away: 0, wide: 0, t: 0, y1: 0, T: 0, at: new THREE.Vector3(), turn: 0 });
    let ax = tB.x - player.pos.x, az = tB.z - player.pos.z; const al = Math.hypot(ax, az) || 1; ax /= al; az /= al;
    for (const [away, wide] of [[PAIR.AWAY, PAIR.WIDE], [6.5, 3], [4.5, 1.6]]) for (const a of [0, 0.5, -0.5, 1, -1, 1.6, -1.6]) {
      const c = Math.cos(a), s = Math.sin(a), x = ax * c - az * s, z = ax * s + az * c;
      const y1 = clamp(tB.y, -floor(tB.x + x * away, tB.z + z * away) + 0.9, -1);
      let ok = true;
      for (let i = 1; i <= 6 && ok; i++) for (const sd of [-1, 1]) {
        const u = i / 6, b = Math.sin(Math.PI * u) * wide * sd, qx = tB.x + x * away * u - z * b, qz = tB.z + z * away * u + x * b, qy = lerp(tB.y, y1, u);
        if (floor(qx, qz) < 1.7 || world.edge(qx, qz) < 7 || solids.dist(qx, qy, qz) < 0.7 || inPen(qx, qz, 0.4) || inBarn(qx, qz, 1)) { ok = false; break; }
      }
      if (!ok) continue;
      M.c.copy(tB); M.x = x; M.z = z; M.away = away; M.wide = wide; M.y1 = y1; M.t = 0; M.T = PAIR.ROUND * (0.45 + 0.55 * away / PAIR.AWAY);
      M.at.set(tB.x + x * away, y1, tB.z + z * away);
      return true;
    }
    return false;
  }
  function pairSchool(g, dt) {   // (once a frame for each pair: their clocks)
    if (g.phase === 'part') { g.meet.t += dt; if (g.meet.t >= g.meet.T) { g.phase = 'meet'; g.meet.t = 0; g.home.copy(g.meet.at); g.anchor.copy(g.meet.at); } }
    else if (g.phase === 'meet') { g.meet.t += dt; if (g.meet.t >= PAIR.MEET_T) { g.phase = null; g.scattered = false; } }
  }

  function think(f, g, dt, time, player, dist, want) {
    const q = f.sp.quirk;
    if (q === 'flier') {
      if (f.wing) f.wing = f.state === 'fly' ? f.wing : lerp(f.wing, 0, damp(9, dt));
      if (f.state === 'flee' && !(f.noHide > 0)) {   // startled: the whole gang, one just after another, for the open air
        f.state = 'run'; f.t = 0.12 + f.slot * 0.09; f.fun = false;
        const l = Math.hypot(f.pos.x - player.pos.x, f.pos.z - player.pos.z) || 1;
        f.goX = (f.pos.x - player.pos.x) / l; f.goZ = (f.pos.z - player.pos.z) / l;
      }
      if (f.state === 'run') {
        f.t -= dt;
        want.set(f.goX, clamp((-0.5 - f.pos.y) * 1.2, -0.3, 0.6), f.goZ).normalize();
        if (f.t <= 0 && !launch(f, f.goX, f.goZ, f.fun ? FLY.FUN : FLY.LEN, f.fun)) {
          if (f.fun) { f.state = 'calm'; if (!g.members.some((m) => m.state === 'run' || m.state === 'fly')) g.scattered = false; }
          else { f.state = 'flee'; f.t = f.sp.sprintT; f.fleeT = 0; f.noHide = 3; f.origin.copy(f.pos); }   // (no room to fly: it runs under the water, as any fish)
        }
        return steer(f.fun ? 4 : f.sp.sprint, 9);
      }
      if (f.state === 'fly') return steer(0, 9);
      if (f.state === 'land') {   // splashed down, fins folded, out of breath: it drifts on a little way
        f.t -= dt;
        want.set(f.air.dx, clamp((-0.9 - f.pos.y) * 0.8, -0.4, 0.4), f.air.dz).normalize();
        if (f.t <= 0) {
          if (!player.ghost && dist < f.sp.aware * 0.9) { f.state = 'flee'; f.t = 1; }
          else { f.state = 'calm'; if (!g.members.some((m) => m.state !== 'calm')) settle(f); }
        }
        return steer(1.5, 3);
      }
      return null;
    }
    // ---- a pair of Sweetheart Flutters ----
    const other = mate(f), side = f.slot % 2 ? 1 : -1;
    if (f.state === 'dizzy' || f.state === 'stare' || f.state === 'bolt') return null;
    if (!other) {   // its sweetheart has been caught: it comes to look for it, right up to the diver
      if (f.state !== 'seek') { f.state = 'seek'; f.t = PAIR.SEEK_T; f.alarmT = 0; g.scattered = true; g.phase = null; }
      f.t -= dt;
      tA.subVectors(player.pos, f.pos); const d = tA.length() || 1;
      if (f.t <= 0 || player.ghost || d > 30) { g.keep = false; if (d > 22) g.gone = true; tA.multiplyScalar(-1); }   // (left behind: it swims off home)
      want.copy(tA).multiplyScalar(1 / d);
      face.copy(want);
      return steer(f.t <= 0 ? 1.8 : clamp((d - 1.7) * 1.4, 0, 5.2), 4, d < 4 && f.t > 0 ? face : null);
    }
    if (f.state === 'seek') f.state = 'calm';
    if (f.state === 'flee' && !g.phase) {
      if (f.noHide > 0) return null;                                       // (no room to go round: it runs as any fish)
      if (part(g, player)) g.phase = 'part'; else { f.noHide = 1.5; return null; }
    }
    if (f.state === 'tired' && !g.phase) return null;
    if (g.phase === 'part') {
      f.state = 'part';
      const M = g.meet, u = clamp(M.t / M.T + 0.06, 0, 1), b = Math.sin(Math.PI * u) * M.wide * side;
      want.set(M.c.x + M.x * M.away * u - M.z * b, lerp(M.c.y, M.y1, u), M.c.z + M.z * M.away * u + M.x * b).sub(f.pos);
      const d = want.length() || 1; want.multiplyScalar(1 / d);
      return steer(clamp(d * 6, 1, f.sp.sprint * 1.35), 12);
    }
    if (g.phase === 'meet') {   // nose to nose, turning slowly round each other: now
      f.state = 'meet';
      const M = g.meet, a = M.t * 1.7 + (side > 0 ? 0 : Math.PI);
      want.set(M.at.x + Math.cos(a) * 0.34, M.at.y + Math.sin(time * 2) * 0.05, M.at.z + Math.sin(a) * 0.34).sub(f.pos);
      const d = want.length() || 1; want.multiplyScalar(1 / d);
      face.subVectors(other.pos, f.pos).normalize();
      return steer(clamp(d * 5, 0, 5), 9, face);
    }
    if (f.state === 'part' || f.state === 'meet') f.state = 'calm';
    if (f.state !== 'calm') return null;
    // left in peace: side by side round their coral, now and then a turn about each other
    const a = time * 0.55 + g.turn * 9, tw = Math.max(0, Math.sin(time * 0.31 + g.turn * 20)) ** 6 * 3, cs = Math.cos(a + tw), sn = Math.sin(a + tw);
    want.set(g.home.x + Math.cos(a * 0.37) * 1.3 + cs * 0.36 * side, g.home.y + Math.sin(a * 1.3) * 0.16 + side * 0.07, g.home.z + Math.sin(a * 0.37) * 1.3 + sn * 0.36 * side).sub(f.pos);
    const d = want.length() || 1; want.multiplyScalar(1 / d);
    if (!player.ghost && dist < f.sp.aware * (player.dashing ? 1.25 : 1) && f.immune <= 0) { f.state = 'flee'; f.t = f.sp.sprintT; f.fleeT = 0; f.origin.copy(f.pos); g.scattered = true; emit('burst', f); }
    return steer(clamp(d * 2, 0.15, f.sp.cruise * 2.4), 4);
  }

  const shoals = createShoals({ scene, world, floor, solids, clear, folkR, calm: () => !!(calmQ && calmQ.matches) });

  return {
    ROOM, floor, clear, home, push, think, fly, openAt, shoals,
    school(g, dt, player) { if (g.sp.quirk === 'pair') pairSchool(g, dt); else school(g, dt, player); },
    // what the aim ring says while they are at it
    label(f) {
      const s = f.state;
      if (f.sp.quirk === 'flier') return s === 'land' ? 'Splashed down: now!' : s === 'run' ? 'Off it goes!' : null;
      return s === 'meet' ? 'Together again: now!' : s === 'part' ? 'Round to meet its sweetheart' : s === 'seek' ? 'Looking for its sweetheart' : null;
    },
    // a coral head for a pair, with no other pair at it
    coral(sp, px, pz, minD, maxD) {
      const list = world.habitats, k0 = (rng() * list.length) | 0;
      for (let i = 0; i < list.length; i++) {
        const hb = list[(k0 + i) % list.length];
        if (hb.kind === 'forest' || (hb.x - px) ** 2 + (hb.z - pz) ** 2 > (maxD + hb.r) ** 2) continue;
        for (let t = 0; t < 4; t++) {
          const a = rng() * 6.283, q = hb.r * (0.4 + rng() * 0.6), x = hb.x + Math.cos(a) * q, z = hb.z + Math.sin(a) * q, d = Math.hypot(x - px, z - pz);
          if (d < minD || d > maxD || floor(x, z) < sp.band[0] + 1.2) continue;
          if (groups.some((g) => g.sp === sp && (g.home.x - x) ** 2 + (g.home.z - z) ** 2 < 12 * 12)) continue;
          tB.set(x, 0, z); return tB;
        }
      }
      return null;
    },
    setFolk(list) { folk = list || []; shoals.setFolk(folk); },
    get folk() { return folk; },
    get calm() { return !!(calmQ && calmQ.matches); },   // (reduced motion: no spray, no leaps for the fun of it)
    update(dt, player, time, camera) { shoals.update(dt, player, time, camera); },
  };
}
