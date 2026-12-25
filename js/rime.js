// The Rime Coast: the second map. A cold sea along a snowy shore, not a cone: gravel flats with
// rust-red kelp near the shore, and a long winding trench cut right across the map, its floor falling
// from 33 m at the west wall to nearly 80 m at its far east end, its walls stepped in ledges of layered rock. Under the
// crowned berg it drops into the deepest black of all, a sinkhole to 100 m, with the pups' playground round its rim.
// Over it float icebergs with deep keels, and its east end lies under a frozen sea-ice ceiling with breathing holes.
// The map ends in walls: the shore to the south, an ice cliff to the north, rock to east and west.
// y = 0 is the surface; depth in metres is -y. x runs east, z runs north (out from the shore).
import * as THREE from '../vendor/three.module.min.js';
import { clamp, lerp, damp, smoothstep, fbm2, noise2, mulberry32, mergeColored, addCaustics, addNoise, useNoise, CAUSTIC_GLSL } from './util.js';
import { makeMass, meshMass, createSolids, gradient, noise3 } from './solid.js';
import { createReef, createShells, COLD_KINDS } from './reef.js';

export const RIME_WORLD = {
  radius: 290,        // (fish keep inside this; the walls below are the real edge)
  shallowDepth: 12,
  maxDepth: 100,
  west: -212, east: 212, north: 182,   // where the current turns you back (the south edge is the shore itself)
};
export const RIME_ZONES = [
  { id: 'sunlit', name: 'Icy shallows', at: 0 },
  { id: 'twilight', name: 'Twilight', at: 15 },
  { id: 'dark', name: 'The cold dark', at: 45 },
  { id: 'midnight', name: 'Midnight', at: 75 },
];
// The floor is one sheet of SEG x SEG cells over SIZE metres, as on the reef (fish.js lays flatfish on it).
export const RIME_SHEET = { SIZE: 480, SEG: 320 };

// ---------- the shape of the coast ----------
// The shoreline (south), as a z for each x.
export const shoreZ = (x) => -186 + 5 * Math.sin(x * 0.021 + 0.7) + 3.5 * Math.sin(x * 0.053 - 1.1);
// The trench: its middle line (z for each x), its half width, and how deep its floor lies.
export const trenchZ = (x) => 8 + 24 * Math.sin(x * 0.0125 + 0.45) + 9 * Math.sin(x * 0.031 - 1.3);
const trenchSlope = (x) => 24 * 0.0125 * Math.cos(x * 0.0125 + 0.45) + 9 * 0.031 * Math.cos(x * 0.031 - 1.3);
const PLAY_X = 40;     // the middle of the pups' playground, where the trench is widest (east of the middle: clue 1)
export const TRENCH_END = 188;   // its far (east) end
export const trenchHalf = (x) => 19 + 4.5 * Math.sin(x * 0.021 + 2) + 9 * Math.exp(-(((x - PLAY_X) / 34) ** 2));
export const trenchFloor = (x) => 33 + 44 * Math.pow(smoothstep(-205, TRENCH_END - 6, x), 2) + 2.2 * Math.sin(x * 0.05 + 1);
// The deepest black (clue 2): a round sinkhole in the trench floor, 100 m at the bottom. The crowned berg hangs over its
// west side (not over its middle: a diver out of air floats straight up the shaft and slides out from under the berg).
const PIT = { x: 58, off: 0, r: 13, floor: 99.5 };
// Distance from the trench's middle line (signed: < 0 on the shore side), and how far past its east end.
function trenchAcross(x, z) {
  const s = trenchSlope(Math.min(x, TRENCH_END));
  const dz = (z - trenchZ(Math.min(x, TRENCH_END))) / Math.sqrt(1 + s * s);
  return dz;
}
// The side gullies: short channels running off the trench. [x, side (1 north, -1 south), length, lean]
const GULLIES = [[-150, -1, 42, 0.35], [-96, 1, 46, -0.25], [-24, -1, 50, -0.3], [96, 1, 44, 0.3], [150, -1, 40, 0.2]];
// The flat ledge in the trench where the old clam will sit (step 4): kept clear, about 28 m down.
const CROWN_X = 46;
const clamAt = (() => { const x = CROWN_X - 4, w = trenchHalf(x), s = trenchSlope(x), k = 1 / Math.sqrt(1 + s * s); return { x: x + s * k * (w - 7), z: trenchZ(x) - k * (w - 7), d: 26 }; })();

// ---------- the rugged deep: under the sea ice the trench opens into a black basin of craggy ranges ----------
// Ridgelines tens of metres tall, scree and gullies between them, and one tall seamount whose summit vent breathes
// a column of bubbles up to the ice (the ground itself: the floor sheet, so it collides like any floor).
export const RIDGE_BASIN = { x: 158, z: 30, rx: 60, rz: 45 };
export const VENT_MOUNT = { x: 140, z: 30, top: 14.5, r: 40 };   // its summit is 14.5 m down, some 12 m under the ice
// Ridged noise in 0..1: sharp crests where plain noise is smooth, each octave strongest on the crests of the last.
function ridged(x, z, oct) {
  let sum = 0, amp = 0.5, norm = 0, prev = 1;
  for (let i = 0; i < oct; i++) {
    let v = 1 - Math.abs(2 * noise2(x, z) - 1);
    v *= v;
    sum += v * amp * (0.35 + 0.65 * prev); norm += amp; prev = v;
    x = x * 2.07 + 13.3; z = z * 2.07 - 7.1; amp *= 0.5;
  }
  return sum / norm;
}
// The main ridgelines across the basin: [x0, z0, x1, z1, height (m over the floor), half width (m)]. Their crests
// wander up and down in peaks and saddles; spurs run down their flanks with gullies between.
export const RIDGE_LINES = [[146, 66, 204, 46, 50, 17], [160, 2, 206, 20, 46, 15], [176, 30, 192, 58, 36, 11], [112, 58, 150, 64, 30, 12]];
function ridgeLines(x, z) {
  let best = 0;
  for (const [x0, z0, x1, z1, H, W] of RIDGE_LINES) {
    const bx = x1 - x0, bz = z1 - z0, L2 = bx * bx + bz * bz, t = clamp(((x - x0) * bx + (z - z0) * bz) / L2, 0, 1);
    const px = x0 + bx * t - x, pz = z0 + bz * t - z, q = Math.hypot(px, pz), L = Math.sqrt(L2), s = t * L;
    if (q > W * 1.6) continue;
    const along = noise2(s * 0.07 + x0, 3.3), spur = ridged(s * 0.11 + z0, q * 0.05 + 1.7, 2);
    const w = W * (0.75 + 0.5 * along) * (0.8 + 0.45 * spur), end = smoothstep(0, 0.12, t) * smoothstep(1, 0.88, t) * 0.6 + 0.4;
    const crest = H * (0.55 + 0.45 * ridged(s * 0.045 + x1, 7.7, 2)) * end;
    best = Math.max(best, crest * Math.pow(Math.max(0, 1 - q / w), 1.25));
  }
  return best;
}
// 0..1: how far into the basin a point is (0 outside its rim, 1 on its floor and ranges).
function basinK(x, z) {
  const B = RIDGE_BASIN;
  if (x < B.x - B.rx * 1.3 || z < B.z - B.rz * 1.3 || z > B.z + B.rz * 1.3) return 0;
  const q = Math.hypot((x - B.x) / B.rx, (z - B.z) / B.rz) + (fbm2(x * 0.025 + 61, z * 0.025 - 14, 2) - 0.5) * 0.36 + (ridged(x * 0.05 + 3, z * 0.05 - 2, 2) - 0.3) * 0.14;
  return smoothstep(1.04, 0.64, q);
}
// The ground of the basin at a point: its floor, the ranges rising from it, the seamount; and how rugged it is there.
const RD = { d: 0, k: 0, crag: 0, mount: 0 };
function ruggedDeep(x, z) {
  const B = basinK(x, z);
  RD.k = B; RD.crag = 0; RD.mount = 0;
  if (B <= 0) return RD;
  const floor = 72 + 5 * smoothstep(110, 190, x) + 5 * (fbm2(x * 0.04 - 9, z * 0.04 + 5, 2) - 0.5);
  // the ranges: ridged noise stretched along a slant, so the crests run in long broken lines across the basin
  const u = x * 0.8 + z * 0.6, v = -x * 0.6 + z * 0.8;
  const R = ridged(u * 0.011 + 4.1, v * 0.019 - 2.7, 4), peaks = noise2(x * 0.035 + 20, z * 0.035 - 6);
  const rise = Math.max((22 + 28 * peaks) * Math.pow(smoothstep(0.15, 0.85, R), 1.2), ridgeLines(x, z)) * smoothstep(0.15, 0.7, B);
  // the seamount: a steep cone with spurs down its flanks and a small crater at its top
  const mx = x - VENT_MOUNT.x, mz = z - VENT_MOUNT.z, mr = Math.hypot(mx, mz);
  let mount = 0;
  if (mr < VENT_MOUNT.r * 1.5) {
    const a = Math.atan2(mz, mx), spur = ridged(Math.cos(a) * 1.9 + 7 + mr * 0.025, Math.sin(a) * 1.9 - 3 + mr * 0.02, 3);
    const t = mr / (VENT_MOUNT.r * (0.78 + 0.6 * spur));
    mount = (floor - VENT_MOUNT.top) * Math.pow(Math.max(0, 1 - t), 1.2) - 2.2 * smoothstep(3.2, 1, mr);
  }
  // scree and crags: finer, sharper noise wherever the ground stands up
  const tall = clamp(Math.max(rise, mount) / 26, 0, 1);
  const crag = (ridged(x * 0.09 - 5, z * 0.09 + 8, 2) - 0.45) * 3.2 * tall + (noise2(x * 0.23 + 3, z * 0.23) - 0.5) * 2.2 * tall + (noise2(x * 0.5, z * 0.5) - 0.5) * 0.9 * tall;
  let target = floor - rise;
  if (target < 30) target = 30 - 11 * (1 - Math.exp(-(30 - target) / 11));   // (the highest crests ease toward 19 m, never flat-topped)
  target -= crag;
  target = Math.min(target, floor - mount - crag * 0.5);
  RD.d = target; RD.crag = tall; RD.mount = mount;
  return RD;
}

// Depth of the sea floor (metres, positive; negative above water, at the walls).
function rawDepth(x, z) {
  const sz = z - shoreZ(x);   // how far out from the shoreline
  // the shelf: a gravel beach, the flats (3 to 12 m), then deeper toward the trench
  let d = -2.5 + smoothstep(-6, 10, sz) * 4.5 + smoothstep(8, 70, sz) * 5.5 + smoothstep(55, 150, sz) * 4.5;
  // north of the trench: a colder plateau, deepening to the east
  const ac = trenchAcross(x, z), w = trenchHalf(x), past = Math.max(0, x - TRENCH_END);
  const north = smoothstep(-10, 40, ac);
  d = lerp(d, 19 + 7 * smoothstep(-120, 200, x) + 3 * fbm2(x * 0.02 + 3, z * 0.02 - 8, 2), north);
  // the trench: a lip at 15 to 19 m, a step at about 28 m, then the walls fall to its floor
  const dc = Math.hypot(ac, past), F = trenchFloor(x), lip = 15.5 + 3.5 * fbm2(x * 0.03 + 11, z * 0.03, 2);
  const nearLip = smoothstep(w + 26, w + 4, dc);
  d = lerp(d, Math.max(d, lip), nearLip);
  const step = Math.min(F, 28 + 2 * Math.sin(x * 0.07));
  d = Math.max(d, lerp(d, step, smoothstep(w + 4, w - 2, dc)));
  d = Math.max(d, lerp(d, F, smoothstep(w - 4, w - 15, dc)));
  // the sinkhole under the crown: steep walls, a small round floor
  const px = PIT.x - trenchSlope(PIT.x) * PIT.off, pz = trenchZ(PIT.x) + PIT.off, pq = Math.hypot(x - px, z - pz) * (1 + 0.08 * Math.sin(Math.atan2(z - pz, x - px) * 3 + 1));
  if (pq < PIT.r + 2) d = Math.max(d, lerp(d, PIT.floor, Math.pow(smoothstep(PIT.r + 2, 4.5, pq), 0.7)));
  // the walls fall in steps: flat ledges of harder rock and short steep drops between them (strata you can see from afar)
  const bottom = pq < PIT.r + 2 ? PIT.floor : F, wallK = smoothstep(lip + 1.5, lip + 5, d) * smoothstep(bottom - 0.6, bottom - 4.5, d);
  if (wallK > 0) {
    const H = 6.5, s = (d + 1.6 * Math.sin(x * 0.045 + z * 0.03)) / H, f = Math.floor(s), t = s - f;
    d = lerp(d, (f + smoothstep(0.42, 0.88, t)) * H - 1.6 * Math.sin(x * 0.045 + z * 0.03), wallK * 0.85);
  }
  // the side gullies: narrow, falling toward the trench
  for (let gi = 0; gi < GULLIES.length; gi++) {   // hfix: (was for (const [gx, side, len, lean] of GULLIES): an iterator and its results each call, many calls a frame)
    const gu = GULLIES[gi], gx = gu[0], side = gu[1], len = gu[2], lean = gu[3];
    const sx = gx, sz2 = trenchZ(gx) + side * (trenchHalf(gx) - 6), ex = gx + lean * len, ez = sz2 + side * len;
    const bx = ex - sx, bz = ez - sz2, t = clamp(((x - sx) * bx + (z - sz2) * bz) / (bx * bx + bz * bz), 0, 1);
    const q = Math.hypot(x - sx - bx * t, z - sz2 - bz * t), gw = 5 + 3 * (1 - t);
    const gd = lerp(Math.min(30, trenchFloor(gx) - 4), 14, t);
    d = Math.max(d, lerp(d, gd, smoothstep(gw + 4, gw - 2.5, q)));
  }
  // the rugged deep: the basin under the sea ice, its ranges and its seamount
  const rd = ruggedDeep(x, z);
  if (rd.k > 0) d = lerp(d, rd.d, rd.k);
  // bumps: gravel ripples on the shelf, scree on the trench floor
  d += (fbm2(x * 0.05, z * 0.05, 3) - 0.5) * (2.2 + 2 * north) * (1 - 0.7 * smoothstep(w + 2, w - 6, dc));
  d += (noise2(x * 0.23, z * 0.23) - 0.5) * 0.7;
  // the clam's ledge: a flat, round shelf in the wall under the crown, level all over (the clam and its four sockets go here)
  const cq = Math.hypot(x - clamAt.x, z - clamAt.z);
  if (cq < 15) d = lerp(d, clamAt.d + 0.3 * smoothstep(5, 10, cq), smoothstep(13.5, 8.5, cq));
  // the walls of the map: rock to east and west, the ice shelf's foot to the north
  const wall = Math.max(smoothstep(RIME_WORLD.west + 6, RIME_WORLD.west - 22, x), smoothstep(RIME_WORLD.east - 6, RIME_WORLD.east + 22, x), smoothstep(RIME_WORLD.north + 4, RIME_WORLD.north + 26, z));
  if (wall > 0) d = lerp(d, -3 + 4 * fbm2(x * 0.06, z * 0.06, 2), wall * wall * (3 - 2 * wall));
  return d;
}
export function rimeFloorDepth(x, z) { return clamp(rawDepth(x, z), -4, RIME_WORLD.maxDepth); }

// How far a point is inside the swimmable area (metres; < 0 past the edge), and which way is back in.
export function rimeEdge(x, z, out) {
  const dW = x - RIME_WORLD.west, dE = RIME_WORLD.east - x, dN = RIME_WORLD.north - z, dS = z - (shoreZ(x) + 9);
  let d = dW, nx = 1, nz = 0;
  if (dE < d) { d = dE; nx = -1; nz = 0; }
  if (dN < d) { d = dN; nx = 0; nz = -1; }
  if (dS < d) { d = dS; nx = 0; nz = 1; }
  if (out) { out.x = nx; out.z = nz; }
  return d;
}

const WATER_STOPS = [
  [0, new THREE.Color('#79a8b4')],
  [12, new THREE.Color('#4a87a2')],
  [28, new THREE.Color('#255f8a')],
  [45, new THREE.Color('#0c427a')],
  [60, new THREE.Color('#072955')],
  [75, new THREE.Color('#062050')],
  [100, new THREE.Color('#03123a')],
];
export function rimeWaterColor(depth, out) {
  for (let i = 1; i < WATER_STOPS.length; i++) {
    const [d1, c1] = WATER_STOPS[i];
    if (depth <= d1 || i === WATER_STOPS.length - 1) {
      const [d0, c0] = WATER_STOPS[i - 1];
      return out.copy(c0).lerp(c1, clamp((depth - d0) / (d1 - d0), 0, 1));
    }
  }
  return out;
}
const ramp = (depth, stops) => {
  for (let i = 1; i < stops.length; i++) if (depth <= stops[i][0]) return lerp(stops[i - 1][1], stops[i][1], clamp((depth - stops[i - 1][0]) / (stops[i][0] - stops[i - 1][0]), 0, 1));
  return stops[stops.length - 1][1];
};
export const RIME_INTERNAL = { clamAt, CROWN_X, PLAY_X, PIT, GULLIES, trenchAcross };

// ---------- painted surfaces (GLSL, for addNoise and useNoise; P: metres, N: the normal) ----------
// The slate.
// Broad patches, layers that wander and dip a little, a pit here and there; warm where it is light, blue where it is dark.
const SLATE = (P, N) => `{
    vec4 sa = nzTri(${P} * 0.12, ${N});
    vec4 sb = nz(vec2(${P}.x * 0.08 + ${P}.z * 0.06, ${P}.y * 0.62 + ${P}.x * 0.03) + 0.21);   // (one reading: long flat layers can stretch)
    float pit = smoothstep(0.3, 0.38, sb.b) * smoothstep(0.05, 0.25, sa.g);
    float up = (smoothstep(-0.2, 0.2, sb.g + sa.g * 0.3) - 0.5) * 0.2 + sa.g * 0.36 + sb.g * 0.16 + sb.r * 0.1 - pit * 0.16;
    up *= 1.0 - 0.6 * smoothstep(-0.1, 0.6, ${P}.y);   // (frosted white above the water)
    c *= (1.0 + up) * mix(vec3(1.0), up > 0.0 ? vec3(1.05, 1.0, 0.93) : vec3(0.94, 0.98, 1.06), min(1.0, abs(up) * 5.0));
  }`;

// ---------- geometry helpers (look only) ----------
// A grid of rings (each ring `seg` vertices, wrapping) with smooth normals.
function ringMesh(rings, seg, apex) {
  const pos = [], idx = [];
  for (const ring of rings) for (const v of ring) pos.push(v.x, v.y, v.z);
  for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < seg; j++) {
    const a = i * seg + j, b = i * seg + (j + 1) % seg, c2 = a + seg, d = b + seg;
    idx.push(a, b, c2, c2, b, d);
  }
  if (apex) {
    const k = pos.length / 3, base = (rings.length - 1) * seg;
    pos.push(apex.x, apex.y, apex.z);
    for (let j = 0; j < seg; j++) idx.push(base + j, base + (j + 1) % seg, k);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
// A floating floe: a rounded slab with a snowy lip and a scalloped underside (as on the reef, in colder colours).
function buildFloe(r, h, seed) {
  const seg = Math.round(clamp(r * 6, 30, 56));
  const top = h / 2, bot = -h / 2;
  const bt = Math.min(0.3, h * 0.2), bb = Math.min(0.75, h * 0.34, r * 0.25);
  const prof = [[0, 0, top, 0, 0], [0.4, 0, top, 0, 0], [0.75, 0, top, 0, 0]];
  for (let k = 0; k <= 4; k++) { const a = (k / 4) * Math.PI / 2; prof.push([1, -bt + bt * Math.sin(a), top - bt + bt * Math.cos(a), 1, 0]); }
  for (let k = 1; k <= 3; k++) { const t = k / 4; prof.push([lerp(1, 0.74, Math.pow(t, 1.25)), 0, lerp(top - bt, bot + bb, t), 2, 0]); }
  for (let k = 0; k <= 5; k++) { const a = (k / 5) * Math.PI / 2; prof.push([0.74, -bb + bb * Math.cos(a), bot + bb - bb * Math.sin(a), 3, k / 5]); }
  for (const f of [0.72, 0.45, 0.2, 0]) prof.push([0.74 * f, -bb * f, bot, 4, 1]);
  const p1 = seed * 1.7, p2 = seed * 2.9, p3 = seed * 4.3;
  const rings = [], cols = [];
  const white = new THREE.Color('#ffffff'), aqua = new THREE.Color('#c8eef8'), blue = new THREE.Color('#7ccbe6'), under = new THREE.Color('#a9e1f2'), cc = new THREE.Color();
  for (const [k, add, y0, zone, lumpK] of prof) {
    const ring = [];
    for (let j = 0; j < seg; j++) {
      const th = (j / seg) * Math.PI * 2;
      const wob = (Math.sin(th * 3 + p1) * 0.5 + Math.sin(th * 5 + p2) * 0.3 + Math.sin(th * 8 + p3) * 0.2);
      let rad = Math.max(0, k * r * (0.965 + 0.035 * wob) + add), y = y0;
      if (zone === 2) rad *= 1 + 0.035 * (noise2(Math.cos(th) * 2.6 + seed, Math.sin(th) * 2.6 + y * 1.3) - 0.5);
      const x = Math.cos(th) * rad, z = Math.sin(th) * rad;
      let lump = 0;
      if (lumpK > 0) { lump = noise2(x * 0.55 + seed * 3, z * 0.55 - seed) * 0.65 + noise2(x * 1.3 - seed, z * 1.3 + 7) * 0.35; y += lump * lump * Math.min(0.55, h * 0.3) * lumpK; }
      ring.push(new THREE.Vector3(x, y, z));
      const t = (top - y) / h;
      cc.copy(white).lerp(aqua, smoothstep(0.08, 0.4, t)).lerp(blue, smoothstep(0.4, 1, t));
      if (zone >= 3) cc.lerp(under, lumpK * (0.35 + lump * 0.65));
      cols.push(cc.r, cc.g, cc.b);
    }
    rings.push(ring);
  }
  const g = ringMesh(rings, seg);
  g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
  const nA = g.attributes.normal, lastRow = (prof.length - 1) * seg;
  let ax = 0, ay = 0, az = 0;
  for (let j = 0; j < seg; j++) { ax += nA.getX(lastRow + j); ay += nA.getY(lastRow + j); az += nA.getZ(lastRow + j); }
  const al = Math.hypot(ax, ay, az) || 1;
  for (let j = 0; j < seg; j++) { nA.setXYZ(j, 0, 1, 0); nA.setXYZ(lastRow + j, ax / al, ay / al, az / al); }
  return g;
}
// A soft-edged white ray of light, for the shafts.
function rayTexture() {
  const cv = document.createElement('canvas'); cv.width = 64; cv.height = 256;
  const g = cv.getContext('2d');
  const gy = g.createLinearGradient(0, 0, 0, 256);
  gy.addColorStop(0, 'rgba(255,255,255,0.95)'); gy.addColorStop(0.35, 'rgba(255,255,255,0.4)'); gy.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gy; g.fillRect(0, 0, 64, 256);
  g.globalCompositeOperation = 'destination-in';
  const gx = g.createLinearGradient(0, 0, 64, 0);
  gx.addColorStop(0, 'rgba(0,0,0,0)'); gx.addColorStop(0.5, 'rgba(0,0,0,1)'); gx.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gx; g.fillRect(0, 0, 64, 256);
  return new THREE.CanvasTexture(cv);
}
// The warning board: a seal pup, carved into old planks, with a red cross painted over it. No words.
function signTexture() {
  const W = 256, H = 192, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d');
  // planks
  for (let i = 0; i < 3; i++) {
    const y0 = (i * H) / 3, grd = g.createLinearGradient(0, y0, 0, y0 + H / 3);
    grd.addColorStop(0, ['#b98a55', '#a97a48', '#b28250'][i]); grd.addColorStop(1, ['#9c6d3e', '#8f6236', '#966a3b'][i]);
    g.fillStyle = grd; g.fillRect(0, y0, W, H / 3);
    g.strokeStyle = 'rgba(70,40,15,0.35)'; g.lineWidth = 2;
    for (let k = 0; k < 5; k++) { g.beginPath(); const yy = y0 + 8 + k * 11 + Math.sin(k * 3 + i) * 3; g.moveTo(0, yy); g.bezierCurveTo(W * 0.3, yy + 4, W * 0.6, yy - 4, W, yy + 2); g.stroke(); }
    g.fillStyle = 'rgba(50,28,10,0.55)'; g.fillRect(0, y0 + H / 3 - 3, W, 3);
  }
  // the carving: a round little seal pup, side on, flippers up (cut in, so darker, with a pale bevel)
  const pup = (dx, dy, col) => {
    g.save(); g.translate(W * 0.47 + dx, H * 0.55 + dy); g.fillStyle = col;
    g.beginPath(); g.ellipse(0, 0, 62, 34, -0.08, 0, Math.PI * 2); g.fill();                 // body
    g.beginPath(); g.ellipse(48, -24, 30, 27, 0, 0, Math.PI * 2); g.fill();                  // head
    g.beginPath(); g.moveTo(-58, -4); g.quadraticCurveTo(-92, -30, -96, -6); g.quadraticCurveTo(-84, 8, -58, 12); g.fill();   // tail flippers
    g.beginPath(); g.ellipse(10, 26, 20, 9, 0.6, 0, Math.PI * 2); g.fill();                  // front flipper
    g.restore();
  };
  pup(3, 4, 'rgba(40,20,6,0.55)');   // (a shadow, so it stands off the wood)
  pup(0, 0, '#f4ead6');
  g.fillStyle = '#1f1208'; g.beginPath(); g.arc(W * 0.47 + 58, H * 0.55 - 30, 6, 0, Math.PI * 2); g.fill();   // an eye
  g.fillStyle = '#1f1208'; g.beginPath(); g.arc(W * 0.47 + 79, H * 0.55 - 22, 4, 0, Math.PI * 2); g.fill();  // a nose
  // the red cross, painted on in two thick strokes, a little faded
  g.strokeStyle = 'rgba(214,40,32,0.92)'; g.lineCap = 'round'; g.lineWidth = 20;
  g.beginPath(); g.moveTo(40, 30); g.lineTo(W - 36, H - 26); g.stroke();
  g.beginPath(); g.moveTo(W - 40, 28); g.lineTo(38, H - 24); g.stroke();
  g.strokeStyle = 'rgba(255,255,255,0.18)'; g.lineWidth = 5;
  g.beginPath(); g.moveTo(46, 30); g.lineTo(W - 34, H - 32); g.stroke();
  // and somebody has had a go at it: two bites out of the top corner, with little tooth scallops, and a nibbled edge
  const bite = (cx, cy, R) => {
    g.globalCompositeOperation = 'destination-out';
    g.beginPath(); g.arc(cx, cy, R, 0, Math.PI * 2); g.fill();
    for (let k = 0; k < 7; k++) { const a = Math.PI * 0.5 + (k / 6) * Math.PI; g.beginPath(); g.arc(cx + Math.cos(a) * R, cy + Math.sin(a) * R, R * 0.2, 0, Math.PI * 2); g.fill(); }
    g.globalCompositeOperation = 'source-over';
  };
  bite(W - 4, 30, 26); bite(W - 46, 2, 22);
  for (let k = 0; k < 6; k++) bite(14 + k * 9, H + 1, 5 + (k % 2) * 2);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

// ---------- the kelp beds on the flats ----------
const KELP_BEDS = [
  { name: 'Rustweed Bed', x: -138, z: -118, r: 24 },
  { name: 'The Copper Stand', x: -58, z: -96, r: 22 },
  { name: 'Shore Tangle', x: 42, z: -128, r: 25 },
  { name: 'Olive Reach', x: 128, z: -92, r: 22 },
  { name: 'Far Kelp', x: 182, z: -142, r: 17 },
  { name: 'Northern Fringe', x: -122, z: 118, r: 19 },
];
function bedAt(x, z) {
  let k = 0;
  for (const f of KELP_BEDS) {
    const d = Math.hypot(x - f.x, z - f.z) / f.r + (noise2(x * 0.09 + 7, z * 0.09 - 3) - 0.5) * 0.35;
    if (d < 1) k = Math.max(k, 1 - smoothstep(0.7, 1, d));
  }
  return k;
}
// A point a set distance across the trench from its middle line (< 0 toward the shore).
function across(x, off) {
  const s = trenchSlope(x), k = 1 / Math.sqrt(1 + s * s);
  return { x: x - s * k * off, z: trenchZ(x) + k * off, nx: -s * k, nz: k, tx: k, tz: s * k };
}

// The shapes of the map: everything solid, placed (drawn further down, in createRimeWorld).
function rimeShapes(scene) {
  const floorDepth = rimeFloorDepth, fyAt = (x, z) => -rimeFloorDepth(x, z);
  const time = { value: 0 };
  const rand = mulberry32(20261215);
  const group = new THREE.Group();
  scene.add(group);

  // ---------- light: colder and whiter than the reef's ----------
  scene.fog = new THREE.FogExp2(0x79a8b4, 0.02);
  scene.background = new THREE.Color(0x79a8b4);
  const hemi = new THREE.HemisphereLight(0xe2f6ff, 0x24557a, 1.25);
  const sun = new THREE.DirectionalLight(0xf2fbff, 1.45);
  sun.position.set(-0.3, 1, 0.25);
  scene.add(hemi, sun);
  const domeMat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthTest: false, depthWrite: false, fog: false,
    uniforms: { uUp: { value: new THREE.Color() }, uMid: { value: new THREE.Color() }, uDown: { value: new THREE.Color() } },
    vertexShader: 'varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform vec3 uUp; uniform vec3 uMid; uniform vec3 uDown; varying vec3 vDir;
      void main() {
        float y = normalize(vDir).y;
        vec3 c = y > 0.0 ? mix(uMid, uUp, smoothstep(0.2, 0.95, y)) : mix(uMid, uDown, smoothstep(0.1, 0.9, -y));
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }`,
  });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(150, 20, 12), domeMat);
  dome.renderOrder = -10; dome.frustumCulled = false;
  group.add(dome);

  // ---------- rock and ice you can swim round, under and through (js/solid.js) ----------
  const solids = createSolids();
  const colliders = [], caves = [], ledges = [], V3 = (p) => new THREE.Vector3(p[0], p[1], p[2]);
  const look = new Map();   // mass -> how it is drawn: { icy (frost under it), crust (frost on top), tint }
  const rock = (def, how = {}) => { const m = solids.add(makeMass({ kind: 'rock', k: 1.6, noise: 1, nf: 0.3, cell: 0.75, ...def })); look.set(m, how); return m; };
  const ice = (def, how = {}) => { const m = solids.add(makeMass({ kind: 'ice', k: 2.4, noise: 1.0, nf: 0.2, cell: 0.95, ...def })); look.set(m, how); return m; };
  // where the floor reaches `D` metres, walking in across the trench from its lip (side 1 north, -1 south)
  function wallAt(x, side, D) {
    const w = trenchHalf(x);
    for (let off = w + 8; off > 0; off -= 0.25) { const p = across(x, side * off); if (floorDepth(p.x, p.z) >= D) return { ...p, off }; }
    return { ...across(x, side * (w - 2)), off: w - 2 };
  }

  // the trench walls: shelves that stand out from the rock, some with frost and icicles underneath
  {
    const r = mulberry32(31337);
    let i = 0;
    for (let x = -196; x < TRENCH_END - 4; x += 21 + r() * 12, i++) {
      if (Math.abs(x - CROWN_X + 4) < 12) continue;   // (the clam's ledge stays as it is)
      const side = i % 2 ? 1 : -1, high = i % 3 !== 2;
      const D = high ? 20 + r() * 4 : Math.min(trenchFloor(x) - 8, 31 + r() * 3);
      const at = wallAt(x, side, D), len = 5 + r() * 6, R = 2.2 + r() * 0.9, icy = i % 4 === 1;
      const out = 1.4 + r(), cx = at.x - side * at.nx * out, cz = at.z - side * at.nz * out, y = -D - 0.4;
      if (floorDepth(at.x, at.z) > D + 3 || basinK(at.x, at.z) > 0.05) continue;   // (none in the open basin: no wall to hang on)
      const solid = [['c', cx - at.tx * len, y - 0.3, cz - at.tz * len, cx + at.tx * len, y + 0.2, cz + at.tz * len, R, R * 0.8],
        ['s', cx + at.tx * len * 0.35 + side * at.nx * 1.5, y + 0.8, cz + at.tz * len * 0.35 + side * at.nz * 1.5, R * 1.15]];
      if (icy) for (let k = 0; k < 6; k++) {   // icicles under the frosted ones
        const t = (k / 5 - 0.5) * 1.6 * len, ix = cx + at.tx * t - side * at.nx * (0.4 + r() * 0.8), iz = cz + at.tz * t - side * at.nz * (0.4 + r() * 0.8);
        solid.push(['c', ix, y - R * 0.55, iz, ix, y - R * 0.55 - 1.1 - r() * 1.3, iz, 0.42, 0.12]);
      }
      const under = new THREE.Vector3(cx - side * at.nx * 1.2, y - R - 1.6, cz - side * at.nz * 1.2), clear2 = new THREE.Vector3(cx - side * at.nx * 9, y - R - 1, cz - side * at.nz * 9);
      ledges.push(rock({ name: 'ledge', solid, k: 1.3, noise: 0.8, nf: 0.35, cell: 0.6, routes: [[under, clear2]] }, { icy }));
    }
  }

  // lower down, where the walls get steep and dark: knuckles of rock sticking out of them, and a rubble cone at the very end
  {
    const r = mulberry32(4242);
    let i = 0;
    for (let x = -150; x < TRENCH_END - 14; x += 26 + r() * 14, i++) {
      if (Math.abs(x - PLAY_X) < 48) continue;   // (the playground has its own pillars)
      const F = trenchFloor(x); if (F < 52) continue;
      const side = i % 2 ? -1 : 1, D = F - 14 - r() * 18, at = wallAt(x, side, D), R = 3 + r() * 1.8, out = R * 0.5;
      const cx = at.x - side * at.nx * out, cz = at.z - side * at.nz * out, y = -D;
      if (floorDepth(at.x, at.z) > D + 3 || basinK(at.x, at.z) > 0.05) continue;
      rock({ name: 'outcrop', solid: [['s', cx, y, cz, R], ['s', cx + at.tx * R * 0.9, y - R * 0.6, cz + at.tz * R * 0.9, R * 0.75], ['s', cx - at.tx * R * 0.8 + side * at.nx * 1.5, y + R * 0.7, cz - at.tz * R * 0.8 + side * at.nz * 1.5, R * 0.7]], k: 1.6, noise: 1.2, nf: 0.3, cell: 0.9 }, {});
    }
    const ex = TRENCH_END - 2, ez = trenchZ(ex), yF = fyAt(ex, ez);
    rock({ name: 'rubble cone', solid: [['s', ex + 4, yF + 3, ez, 7], ['s', ex - 3, yF + 1, ez - 6, 4.5], ['s', ex - 1, yF + 1.5, ez + 7, 5], ['s', ex + 8, yF + 12, ez + 2, 5.5], ['s', ex - 7, yF, ez + 1, 2.6], ['c', ex + 6, yF + 14, ez - 3, ex + 3, yF + 26, ez - 4, 2.4, 1.2]], k: 2, noise: 1.6, nf: 0.25, cell: 0.9 }, {});
  }

  // the sinkhole's walls: craggy shelves of rock all the way round and down (the bare drop would be one smooth slab),
  // some frosted underneath, each with room under it and a way back out to the open middle
  {
    const r = mulberry32(7171), cx = PIT.x - trenchSlope(PIT.x) * PIT.off, cz = trenchZ(PIT.x) + PIT.off;
    for (let k = 0; k < 13; k++) {
      const a = (k / 13) * Math.PI * 2 + r() * 0.3, ca = Math.cos(a), sa = Math.sin(a);
      const D = 60 + ((k * 5) % 13) / 12 * 24 + r() * 2;
      let q = PIT.r + 3;
      while (q > 3 && floorDepth(cx + ca * q, cz + sa * q) < D) q -= 0.25;
      const out = 1.2 + r() * 0.8, x = cx + ca * (q - out), z = cz + sa * (q - out), y = -D, len = 3 + r() * 3.5, R = 1.9 + r() * 0.9, icy = k % 3 === 0;
      if (q - out - R * 1.3 - len * 0.35 < 5.5) continue;   // (the shaft down the middle stays open, all the way to the floor)
      const solid = [['c', x - sa * len, y - 0.3, z + ca * len, x + sa * len, y + 0.3, z - ca * len, R, R * 0.75],
        ['s', x + ca * 1.4, y + 1.2, z + sa * 1.4, R * 1.2], ['s', x - sa * len * 0.6 + ca * 0.8, y - 1.4, z + ca * len * 0.6 + sa * 0.8, R * 0.8]];
      if (icy) for (let j = 0; j < 4; j++) { const t = (j / 3 - 0.5) * 1.4 * len, ix = x - sa * t - ca * 0.6, iz = z + ca * t - sa * 0.6; solid.push(['c', ix, y - R * 0.5, iz, ix, y - R * 0.5 - 1 - r() * 1.2, iz, 0.38, 0.1]); }
      const under = new THREE.Vector3(x - ca * 1.2, y - R - 1.4, z - sa * 1.2), clear2 = new THREE.Vector3(cx, y - R - 0.5, cz);
      ledges.push(rock({ name: 'pit shelf', solid, k: 1.4, noise: 1, nf: 0.32, cell: 0.65, routes: [[under, clear2]] }, { icy }));
    }
  }

  // the pups' playground: a wide stretch of the trench, with ice pillars to dodge round and two ice grottos to hide in
  const pillars = [], grottos = [];
  {
    for (const [x, off, top, R] of [[24, -9, 27, 2.5], [27, 12, 31, 2.9], [38, 13, 25, 2.3], [35, -13, 33, 2.6], [14, -6, 36, 2]]) {
      const p = across(x, off), y0 = fyAt(p.x, p.z);
      const solid = [['c', p.x, y0 - 1.5, p.z, p.x + 0.8, -top, p.z - 0.6, R * 1.25, R * 0.75], ['s', p.x + 0.3, -top - 0.2, p.z - 0.2, R * 0.95],
        ['s', p.x + 0.2, lerp(y0, -top, 0.45), p.z, R * 1.2], ['s', p.x - 0.4, y0 + 1, p.z + 0.3, R * 1.6]];
      pillars.push({ x: p.x, z: p.z, top: -top, bottom: y0, r: R, mass: ice({ name: 'ice pillar', solid, k: 2.2, noise: 0.7, nf: 0.3, cell: 0.6, D: -y0 }, { glass: true }) });
    }
    for (const [x, side, name] of [[8, 1, 'Pup Hollow'], [82, 1, 'Blue Burrow']]) {
      const w = trenchHalf(x), c = across(x, side * Math.max(w - 14.5, 9.5)), y0 = fyAt(c.x, c.z), inx = -side * c.nx, inz = -side * c.nz;
      const solid = [['e', c.x, y0 + 3, c.z, 12, 9.5, 12], ['s', c.x + c.tx * 7, y0 + 6, c.z + c.tz * 7, 7]];
      const air = [['e', c.x, y0 + 4.6, c.z, 7.2, 4.8, 7.2], ['c', c.x, y0 + 4, c.z, c.x + inx * 15, y0 + 4, c.z + inz * 15, 3.4, 4.2],
        ['c', c.x - inx * 1.5, y0 + 6, c.z - inz * 1.5, c.x - inx * 2.5, y0 + 15, c.z - inz * 2.5, 2.6, 2.9]];
      const inside = new THREE.Vector3(c.x, y0 + 4.6, c.z), mouth = new THREE.Vector3(c.x + inx * 17, y0 + 4.5, c.z + inz * 17), chimney = new THREE.Vector3(c.x - inx * 2.6, y0 + 16, c.z - inz * 2.6);
      const mass = ice({ name, solid, air, k: 3, noise: 1.1, nf: 0.22, cell: 0.75, D: -y0, routes: [[inside, mouth], [inside, chimney]] }, { grotto: true });
      const cave = { name, kind: 'grotto', mouth, inside, exit: chimney, depth: -inside.y, radius: 7, mass };
      caves.push(cave); grottos.push(cave);
    }
  }

  // icebergs: white above the water, deepening to blue down the keel. `crown`: the one with three points.
  const bergs = [];
  function berg(x, z, R, D, opts = {}) {
    D = Math.min(D, floorDepth(x, z) - 3);
    const solid = [['e', x, 1.2, z, R, 4.2, R * 0.92], ['e', x + R * 0.1, -D * 0.45, z, R * 0.72, D * 0.52, R * 0.68], ['e', x - R * 0.12, -D * 0.78, z + R * 0.1, R * 0.42, D * 0.25, R * 0.45]];
    const r = mulberry32(Math.round(x * 13 + z * 7)), air = [], routes = [];
    for (let k = 0; k < 3; k++) { const a = r() * 6.28; solid.push(['s', x + Math.cos(a) * R * 0.6, 2 + r() * 2.5, z + Math.sin(a) * R * 0.6, R * (0.35 + r() * 0.2)]); }
    // ch2: the big bergs have peaks too (two or three, lopsided), so from afar, in the fog, any of them could be the crowned one
    for (const [a, f, tall, lean] of opts.peaks || []) solid.push(['c', x + Math.cos(a) * R * f, 1, z + Math.sin(a) * R * f, x + Math.cos(a) * R * (f + lean), tall, z + Math.sin(a) * R * (f + lean), 3.1, 0.35]);
    if (opts.notch === 'hole') {
      const h = opts.heading || 0, cs = Math.cos(h), sn = Math.sin(h), y = -D * 0.36, a = [x - sn * (R + 1.5), y, z - cs * (R + 1.5)], b = [x + sn * (R + 1.5), y, z + cs * (R + 1.5)];
      air.push(['c', ...a, ...b, 2.6, 2.6]);
      routes.push([new THREE.Vector3(x, y, z), new THREE.Vector3(x + sn * (R + 3), y, z + cs * (R + 3))]);
    }
    const m = ice({ name: 'iceberg', solid, air, routes, x, z, R, D, top: opts.peaks ? 18 : 6 }, { berg: true });   // ch2: (taller with peaks)
    colliders.push({ kind: 'berg', x, z, r: R, bottom: -D, notch: opts.notch || null, mass: m });
    bergs.push({ x, z, r: R, keel: D, mass: m });
    return m;
  }
  // The crowned berg: three ice points on top, and its keel hangs in three long prongs, an upside-down crown from below.
  const crown = (() => {
    const c = across(CROWN_X, -7), x = c.x, z = c.z, R = 12, D = 21;
    const solid = [['e', x, 0.6, z, R, 3.6, R], ['e', x, -D * 0.38, z, R * 0.62, D * 0.4, R * 0.62]];
    const points = [];
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * Math.PI * 2 + 0.5, lx = x + Math.cos(a) * R * 0.56, lz = z + Math.sin(a) * R * 0.56, tall = k === 0 ? 14.5 : 12;
      solid.push(['c', lx, 1, lz, x + Math.cos(a) * R * 0.52, tall, z + Math.sin(a) * R * 0.52, 3.3, 0.3]);                      // a point of the crown (tall and sharp: it must read from afar)
      solid.push(['c', lx, -2, lz, x + Math.cos(a) * R * 0.48, -D, z + Math.sin(a) * R * 0.48, 4.6, 0.9]);                       // and the prong under it
      solid.push(['s', x + Math.cos(a + 1.05) * R * 0.78, 1.6, z + Math.sin(a + 1.05) * R * 0.78, 2.4]);                         // the rim between
      points.push(new THREE.Vector3(x + Math.cos(a) * R * 0.5, tall, z + Math.sin(a) * R * 0.5));
    }
    const m = ice({ name: 'crowned iceberg', solid, k: 2.2, noise: 0.9, nf: 0.22, cell: 0.8, x, z, R, D, top: 15 }, { berg: true, crown: true });
    colliders.push({ kind: 'berg', x, z, r: R, bottom: -D, notch: null, mass: m });
    bergs.push({ x, z, r: R, keel: D, mass: m, crown: true });
    return { x, z, r: R, keel: D, top: 14.5, points, mass: m };
  })();
  { const a = across(-150, 3); berg(a.x, a.z, 9, 26, { peaks: [[0.4, 0.45, 15.5, 0.1], [2.6, 0.5, 12, -0.15]] }); }   // ch2: peaks
  { const a = across(-56, -2); berg(a.x, a.z, 10, 30, { notch: 'hole', heading: 1.2, peaks: [[1.1, 0.5, 16.5, 0.05], [3.3, 0.55, 14.5, 0.1], [5.0, 0.3, 11, 0.2]] }); }   // ch2: peaks
  { const a = across(-104, 4); berg(a.x, a.z, 9, 28, { peaks: [[2.0, 0.35, 17, -0.1], [4.4, 0.5, 13.5, 0.12]] }); }   // ch2: peaks
  berg(-98, -124, 7, 6); berg(84, -142, 6, 5); berg(152, -58, 8, 8);
  berg(-172, 112, 9, 15, { peaks: [[0.9, 0.45, 14.5, 0.1], [3.9, 0.4, 13, 0]] }); berg(46, 132, 10, 17, { notch: 'hole', heading: 0.3, peaks: [[0.2, 0.5, 16, 0.08], [2.3, 0.5, 15, 0.05], [4.4, 0.5, 12.5, -0.1]] }); berg(176, 124, 8, 15, { peaks: [[1.6, 0.4, 15, 0.1], [4.6, 0.45, 16, 0.05]] });   // ch2: peaks

  // the sea-ice ceiling: a stretch of the trench frozen over, with breathing holes, pressure ridges and pockets of trapped air
  const ceiling = (() => {
    const r = mulberry32(5150), solid = [], air = [], holes = [], pockets = [];
    for (let x = 106; x <= 176; x += 14) for (const o of [-30, -2, 26]) {
      const zc = trenchZ(x) + o + (r() - 0.5) * 8;
      solid.push(['e', x + (r() - 0.5) * 6, 0.15, zc, 15 + r() * 5, 2.1, 17 + r() * 5]);
    }
    for (const [x0, o0, x1, o1] of [[110, -20, 144, 8], [136, 30, 178, -6], [158, -34, 180, -10], [118, 16, 132, 40]]) {   // pressure ridges: long keels of broken ice
      solid.push(['c', x0, -2.4, trenchZ(x0) + o0, x1, -2.6, trenchZ(x1) + o1, 1.7, 1.4]);
    }
    for (const [x, o, R] of [[116, -8, 2.8], [132, 18, 3.4], [144, -22, 3], [158, 6, 3.8], [174, -16, 3], [184, 20, 2.8], [164, 34, 2.6]]) {
      const hx = x, hz = trenchZ(x) + o;
      air.push(['c', hx, -8, hz, hx, 4, hz, R, R]);
      holes.push({ x: hx, z: hz, r: R });
    }
    for (const [x, o] of [[126, -26], [152, 22], [178, 4]]) {
      const px = x, pz = trenchZ(x) + o;
      solid.push(['e', px, -1.6, pz, 8.5, 2.1, 8.5]);
      air.push(['e', px, -2.25, pz, 4.6, 2.25, 4.6], ['c', px, -2.6, pz, px, -9, pz, 3.4, 3.8]);   // (and a wide way in from below, so the dome is never sealed)
      pockets.push({ x: px, z: pz, y: -1.1, r: 3.9, name: 'Air pocket' });
    }
    const mass = ice({ name: 'sea ice', solid, air, k: 4.5, noise: 0.9, nf: 0.16, cell: 1.05, top: 0.55, D: 4, x: 142, z: trenchZ(142), R: 50 }, { sheet: true });
    return { mass, holes, pockets, x0: 86, x1: 198 };
  })();
  // ---------- the rugged deep's towers: dark columns and chimneys standing up out of the floor (solid: they collide) ----------
  const spires = [], iceUnder = (x, z) => { let y = -0.3; while (y > -12 && ceiling.mass.sdf(x, y, z) < 0) y -= 0.2; return y; };
  const nearAir = (x, z, m) => ceiling.holes.some((h) => Math.hypot(x - h.x, z - h.z) < h.r + m) || ceiling.pockets.some((p) => Math.hypot(x - p.x, z - p.z) < p.r + m);
  // cols: [dx, dz, top (depth, m), base radius, top radius, lean x, lean z]; a knuckle or two on each, so none is a plain tube
  function towers(name, cx, cz, cols, opts = {}) {
    const r = mulberry32(Math.round(cx * 31 + cz * 17)), solid = [];
    let top = 1e9, reach = 0;
    for (const [dx, dz, t, rb, rt, lx = 0, lz = 0] of cols) {
      const x = cx + dx, z = cz + dz, y0 = fyAt(x, z) - 2.5, y1 = -t;
      if (opts.hex) { solid.push(['h', x, y0, z, y1, rb, r() * 1.05]); top = Math.min(top, t); reach = Math.max(reach, Math.hypot(dx, dz) + rb); continue; }
      solid.push(['c', x, y0, z, x + lx, y1, z + lz, rb, rt]);
      for (let k = 0; k < (opts.knuckles ?? 2); k++) {
        const f = 0.25 + r() * 0.55, a = r() * 6.283, rr = lerp(rb, rt, f);
        solid.push(['s', x + lx * f + Math.cos(a) * rr * 0.55, lerp(y0, y1, f), z + lz * f + Math.sin(a) * rr * 0.55, rr * (0.75 + r() * 0.3)]);
      }
      top = Math.min(top, t); reach = Math.max(reach, Math.hypot(dx, dz) + rb);
    }
    const m = rock({ name, solid, k: opts.k ?? 1.1, noise: opts.noise ?? 1.0, nf: opts.nf ?? 0.3, cell: opts.cell ?? 0.8 }, { basalt: true, dark: !!opts.dark });
    spires.push({ name, x: cx, z: cz, r: reach, top: -top, bottom: fyAt(cx, cz), mass: m });
    return m;
  }
  // the Organ Pipes: a stand of columns in the west trench, the tallest reaching up to 7 m under the surface (seen from the flats)
  {
    const c = across(-128, 0), cols = [], r = mulberry32(1288);
    for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) {   // packed on a hex grid, tallest in the middle, ragged at the edges
      const dx = (i + (j & 1) * 0.5) * 3.2, dz = j * 2.8, q = Math.hypot(dx, dz);
      if (q > 8.6 || r() < 0.12 + q * 0.035) continue;
      cols.push([dx, dz, 4.5 + q * 1.9 + r() * 4 + (r() < 0.15 ? 7 : 0), 1.45 + r() * 0.2]);
    }
    towers('organ pipes', c.x, c.z, cols, { hex: true, k: 0.25, noise: 0.35, nf: 0.5, cell: 0.5, dark: true });
  }
  // the Smokestacks: black chimneys where the trench opens into the basin, the tallest 45 m from foot to top
  { const c = across(108, -1); towers('smokestacks', c.x, c.z, [[0, 0, 22, 4.2, 1.9, 0.8, 0.4], [5.4, 3, 29, 3.4, 1.7], [-4.4, 4.2, 33, 3.1, 1.5, -0.6, 0.5], [3, -5.2, 26, 3.5, 1.7, 0.5, -0.8],
    [-5.6, -3, 39, 2.9, 1.5], [8.4, -1.6, 43, 2.6, 1.3, 0.8, 0]], { cell: 0.75, noise: 1.7, nf: 0.38, knuckles: 4, dark: true }); }
  // pinnacles on the crests of the ranges: the highest points of the basin get a jagged spike (never closer than 15 m to the ice)
  {
    const B = RIDGE_BASIN, cand = [];
    for (let x = B.x - B.rx; x <= B.x + B.rx; x += 3) for (let z = B.z - B.rz; z <= B.z + B.rz; z += 3) {
      if (basinK(x, z) < 0.9 || Math.hypot(x - VENT_MOUNT.x, z - VENT_MOUNT.z) < 26 || x > RIME_WORLD.east - 14) continue;
      const d = floorDepth(x, z);
      if (d < 22 || d > 56) continue;
      let top = true;
      for (let a = 0; a < 8 && top; a++) if (floorDepth(x + Math.cos(a * 0.785) * 5, z + Math.sin(a * 0.785) * 5) < d - 0.2) top = false;
      if (top) cand.push({ x, z, d });
    }
    cand.sort((a, b) => a.d - b.d);
    const r = mulberry32(8080), picked = [];
    for (const p of cand) {
      if (picked.length >= 7 || picked.some((q) => Math.hypot(q.x - p.x, q.z - p.z) < 24)) continue;
      picked.push(p);
      const h = Math.min(7 + r() * 8, p.d - 16), lx = (r() - 0.5) * 2.4, lz = (r() - 0.5) * 2.4;
      towers('pinnacle', p.x, p.z, [[0, 0, p.d - h, 2.6 + r(), 0.7 + r() * 0.4, lx, lz], [2.2 * Math.cos(p.x), 2.2 * Math.sin(p.z), p.d - h * 0.55, 1.9, 0.6, -lx * 0.5, -lz * 0.5]], { noise: 1.2, cell: 0.7 });
    }
  }
  // the vent on the seamount's summit: a squat chimney in its crater, a ring of crags round it; its mouth well under the ice
  const ventTop = (() => {
    const x = VENT_MOUNT.x, z = VENT_MOUNT.z, y0 = fyAt(x, z), mouth = Math.min(y0 + 4.5, iceUnder(x, z) - 9.5), r = mulberry32(6262), solid = [['c', x, y0 - 2, z, x, mouth, z, 2.3, 1.25], ['s', x, y0 + 0.6, z, 3.2]];
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * 6.283 + r() * 0.5, q = 4.2 + r() * 1.8, cx = x + Math.cos(a) * q, cz = z + Math.sin(a) * q, g = fyAt(cx, cz);
      solid.push(['c', cx, g - 2, cz, cx + Math.cos(a) * 1.2, Math.min(g + 2.5 + r() * 3, mouth - 1), cz + Math.sin(a) * 1.2, 1.6 + r() * 0.6, 0.45]);
    }
    const m = rock({ name: 'vent summit', solid, k: 1.2, noise: 0.9, nf: 0.35, cell: 0.55, air: [['c', x, mouth - 2.2, z, x, mouth + 1.5, z, 0.75, 0.9]] }, { basalt: true, vent: true });
    spires.push({ name: 'vent summit', x, z, r: 7, top: mouth, bottom: y0, mass: m });
    return new THREE.Vector3(x, mouth - 0.3, z);
  })();
  // ice teeth: jagged blue stalactites hanging from the sea ice, clustered over the seamount and in a few drifts elsewhere
  // (drawn only: thin, they never close a hole, a pocket or its shaft, and the diver passes them as if they were not there)
  const iceTeeth = [];
  {
    const r = mulberry32(3131), clusters = [[VENT_MOUNT.x, VENT_MOUNT.z, 24, 70], [118, 46, 12, 16], [166, 4, 12, 18], [150, 60, 10, 12], [186, 40, 11, 14], [112, 12, 10, 12]];
    for (const [cx, cz, R, n] of clusters) for (let i = 0, k = 0; k < n && i < n * 8; i++) {
      const a = r() * 6.283, q = Math.sqrt(r()) * R, x = cx + Math.cos(a) * q, z = cz + Math.sin(a) * q;
      if (Math.hypot(x - ventTop.x, z - ventTop.z) < 6 || nearAir(x, z, 4.5) || ceiling.mass.sdf(x, -0.3, z) > -0.3) continue;
      const y = iceUnder(x, z) + 0.6;
      if (y > -1.2) continue;
      const len = (2.2 + r() * 5.5) * (q < R * 0.5 ? 1.15 : 0.85), w = 0.35 + r() * 0.5 + len * 0.06;
      if (y - len < fyAt(x, z) + 6) continue;
      iceTeeth.push({ x, y, z, len, w, ry: r() * 6.283, tilt: (r() - 0.5) * 0.18 });
      k++;
    }
  }

  // the shore ice: a shelf of old sea ice along the beach, its edge a low white cliff over the shallows
  for (let x = -236; x <= 236; x += 34) {
    const z0 = shoreZ(x), r = mulberry32(Math.round(x + 900));
    const solid = [['e', x, 0.3, z0 + 3, 21 + r() * 4, 1.9, 11 + r() * 1.5], ['s', x + (r() - 0.5) * 14, 0.9, z0 + 2, 4 + r() * 2]];
    ice({ name: 'shore ice', solid, k: 3, noise: 0.8, nf: 0.25, cell: 1.0, top: 1.1, D: 2, x, z: z0, R: 22 }, { shelf: true });
  }
  // the north wall: the foot of a glacier, a cliff of old blue ice from the surface to the sea floor
  const iceWall = [];
  for (let x = -244; x <= 244; x += 38) {
    const r = mulberry32(Math.round(x * 3 + 77));
    const solid = [['e', x, -6, RIME_WORLD.north + 19, 24 + r() * 5, 30, 12], ['e', x + (r() - 0.5) * 16, 0.5, RIME_WORLD.north + 14, 15, 6, 7 + r() * 2],
      ['s', x + (r() - 0.5) * 20, -13 - r() * 8, RIME_WORLD.north + 10.5, 4 + r() * 3]];
    iceWall.push(ice({ name: 'ice cliff', solid, k: 4, noise: 1.4, nf: 0.12, cell: 1.25, top: 4, D: 30, x, z: RIME_WORLD.north + 16, R: 26 }, { cliff: true }));
  }
  // the rock walls to east and west: big rounded buttresses at their feet
  for (const side of [-1, 1]) for (let z = -170; z <= 190; z += 44) {
    const r = mulberry32(Math.round(z * 5 + side * 1000)), x = side * (RIME_WORLD.east + 16 + r() * 4), zz = z + (r() - 0.5) * 16, y0 = fyAt(x - side * 10, zz);
    const solid = [['s', x, y0 + 2, zz, 11 + r() * 4], ['s', x - side * 6, y0 - 1, zz + 9 * (r() - 0.5), 8 + r() * 3], ['s', x + side * 3, y0 + 10, zz - 6, 9]];
    rock({ name: 'buttress', solid, k: 4, noise: 2.2, nf: 0.12, cell: 1.3 }, { wall: true });
  }
  // the three places the clues will go (a later step): a sunken floe, a spot in the ice wall, a standing stone
  const sunkenFloe = (() => {
    const x = -152, z = -78, y = fyAt(x, z);
    const m = ice({ name: 'sunken floe', solid: [['e', x, y + 0.2, z, 7.5, 1.1, 5.5], ['e', x + 3, y + 0.5, z - 1, 4, 1, 3.5]], k: 1.5, noise: 0.5, nf: 0.4, cell: 0.5, D: -y }, { sunken: true });
    return { x, y: y + 1.4, z, mass: m };
  })();
  const stone = (() => {
    const x = 150, z = 96, y = fyAt(x, z);
    const m = rock({ name: 'standing stone', solid: [['e', x, y + 2.6, z, 2.4, 3.8, 1.1], ['s', x + 0.6, y + 0.4, z + 0.2, 2]], k: 1, noise: 0.4, nf: 0.6, cell: 0.4 }, { stone: true });
    return { x, y: y + 2.6, z, mass: m };
  })();
  const inMass = (x, z, margin = 1) => solids.masses.some((m) => x > m.box.min.x - margin && x < m.box.max.x + margin && z > m.box.min.z - margin && z < m.box.max.z + margin && m.box.min.y < fyAt(x, z) + 6);

  return { floorDepth, fyAt, time, rand, group, hemi, sun, domeMat, dome, solids, colliders, caves, ledges, pillars, grottos, bergs, crown, ceiling, iceWall, sunkenFloe, stone, look, inMass, scene, spires, ventTop, iceTeeth };
}

export function createRimeWorld(scene) {
  const S = rimeShapes(scene);
  const { floorDepth, fyAt, time, rand, group, hemi, sun, domeMat, dome, solids, colliders, caves, ledges, pillars, grottos, bergs, crown, ceiling, sunkenFloe, stone, look, inMass, spires, ventTop, iceTeeth } = S;
  const chunks = [];   // { mesh, x, y, z, r, fogK, big, max, far }: hidden when the fog has swallowed them

  // ---------- sea floor: pale gravel near the shore, slate down the trench walls, dark silt at the bottom ----------
  const { SIZE, SEG } = RIME_SHEET, TILES = 8;
  const fgeo = new THREE.PlaneGeometry(SIZE, SIZE, SEG, SEG);
  fgeo.rotateX(-Math.PI / 2);
  const fp = fgeo.attributes.position;
  for (let i = 0; i < fp.count; i++) fp.setY(i, -floorDepth(fp.getX(i), fp.getZ(i)));
  fgeo.computeVertexNormals();
  const fnor = fgeo.attributes.normal, fcol = new Float32Array(fp.count * 3);
  const gravel = new THREE.Color('#a2a7aa'), gravel2 = new THREE.Color('#878e93'), warm = new THREE.Color('#9e9a93'), cool = new THREE.Color('#93a0a8');
  const slate = new THREE.Color('#7c8a99'), deepC = new THREE.Color('#465f84'), ooze = new THREE.Color('#33436a'), snow = new THREE.Color('#f7fbff'), wet = new THREE.Color('#6c757b');
  const bedFloor = new THREE.Color('#5d5f55'), rust = new THREE.Color('#857264'), c = new THREE.Color(), tmpC = new THREE.Color();
  const basaltA = new THREE.Color('#4a4f5c'), basaltB = new THREE.Color('#5a5350'), scree = new THREE.Color('#6c7079'), siltDeep = new THREE.Color('#82909e');
  const STRATA = ['#7f9cc8', '#c9a47c', '#6c7aa8', '#d6dade', '#b8785e', '#8fb0c0'].map((h) => new THREE.Color(h)), silt = new THREE.Color('#d7dcd6');
  for (let i = 0; i < fp.count; i++) {
    const x = fp.getX(i), z = fp.getZ(i), d = -fp.getY(i);
    const n = fbm2(x * 0.11 + 40, z * 0.11 - 12, 3), patch = fbm2(x * 0.028 - 7, z * 0.028 + 22, 2);
    c.copy(gravel).lerp(gravel2, n);
    c.lerp(patch > 0.5 ? warm : cool, Math.abs(patch - 0.5) * 0.9);
    c.multiplyScalar(0.94 + 0.12 * noise2(x * 0.5 + 3, z * 0.5 - 8));
    c.lerp(slate, smoothstep(0.08, 0.34, 1 - fnor.getY(i)) * 0.85);                // steep ground is bare rock
    c.lerp(slate, smoothstep(16, 34, d + (n - 0.5) * 8) * 0.8);
    c.lerp(deepC, smoothstep(34, 62, d));
    c.lerp(ooze, smoothstep(66, 96, d) * (0.6 + 0.4 * n));
    // the trench walls in strata: each step of the wall its own colour of rock, the flat ledges between dusted pale with silt
    if (d > 17) {
      const ny = fnor.getY(i), wob = 1.6 * Math.sin(x * 0.045 + z * 0.03), layer = Math.floor((d + wob) / 6.5), steepK = smoothstep(0.93, 0.7, ny);
      const band = STRATA[((layer % STRATA.length) + STRATA.length) % STRATA.length];
      tmpC.copy(band).lerp(deepC, smoothstep(40, 95, d) * 0.55).multiplyScalar(0.92 + 0.16 * n);
      c.lerp(tmpC, steepK);
      c.lerp(silt, smoothstep(0.86, 0.97, ny) * smoothstep(17, 22, d) * (1 - smoothstep(45, 90, d) * 0.6) * 0.55);
    }
    // the rugged deep: dark, near-black rock on the ranges and the seamount, grey scree and silt in the hollows between
    {
      const rk = ruggedDeep(x, z);
      if (rk.k > 0) {
        const ny = fnor.getY(i), steepK = smoothstep(0.9, 0.55, ny), hi = clamp(rk.crag * 1.4, 0, 1);
        tmpC.copy(basaltB).lerp(basaltA, smoothstep(0.35, 0.65, fbm2(x * 0.07 + 3, z * 0.07 - 1, 2)));
        tmpC.lerp(scree, (1 - steepK) * (1 - hi) * 0.7).lerp(siltDeep, smoothstep(0.88, 0.98, ny) * (1 - hi * 0.6) * 0.6);
        tmpC.multiplyScalar(0.8 + 0.4 * noise2(x * 0.4 - 7, z * 0.4 + 2) - 0.25 * steepK * hi);
        c.lerp(tmpC, rk.k * 0.92);
      }
    }
    if (d < 40) { const b = bedAt(x, z); if (b > 0) c.lerp(bedFloor, b * 0.5); }
    c.lerp(rust, smoothstep(0.62, 0.75, fbm2(x * 0.04 + 9, z * 0.04 - 5, 2)) * 0.12 * (1 - smoothstep(20, 40, d)));
    c.lerp(wet, smoothstep(1.2, 0.2, d) * 0.5);
    c.lerp(snow, smoothstep(-0.1, 0.6, -d));                                       // above the water: snow (only there)
    fcol[i * 3] = c.r; fcol[i * 3 + 1] = c.g; fcol[i * 3 + 2] = c.b;
  }
  fgeo.setAttribute('color', new THREE.BufferAttribute(fcol, 3));
  const floorMat = (() => {
    const mat = addCaustics(new THREE.MeshLambertMaterial({ vertexColors: true }), time, 0.7), caustics = mat.onBeforeCompile;
    mat.onBeforeCompile = (shader) => {
      caustics(shader);
      // gravel, drawn per pixel: small rounded stones in a few shades, fading out where they would shimmer
      shader.fragmentShader = shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
        {
          vec2 gp = vCausticPos.xz * 2.2;
          vec2 gi = floor(gp), gf = fract(gp) - 0.5;
          float h = fract(sin(dot(gi, vec2(127.1, 311.7))) * 43758.5453);
          vec2 off = vec2(fract(h * 7.13), fract(h * 3.71)) - 0.5;
          float stone = 1.0 - smoothstep(0.18, 0.34, length(gf - off * 0.3));
          float fade = 1.0 - smoothstep(0.25, 0.9, fwidth(gp.x) + fwidth(gp.y));
          diffuseColor.rgb *= 1.0 + (stone * (h - 0.45) * 0.3) * fade * smoothstep(-40.0, -2.0, vCausticPos.y) * (1.0 - smoothstep(-0.1, 0.5, vCausticPos.y));
          // the trench walls: layered slate, in bands that wander a little, darker in the cracks between them
          vec3 fn = normalize(cross(dFdx(vCausticPos), dFdy(vCausticPos)));
          float steep = smoothstep(0.3, 0.75, 1.0 - abs(fn.y));
          float wob = sin(vCausticPos.x * 0.13 + vCausticPos.z * 0.11) * 2.2 + sin(vCausticPos.x * 0.41 - vCausticPos.z * 0.37) * 0.6;
          float band = sin(vCausticPos.y * 1.35 + wob), crack = smoothstep(0.82, 0.97, sin(vCausticPos.y * 0.45 + wob * 0.5));
          diffuseColor.rgb *= 1.0 + steep * (band * 0.12 - 0.1 - crack * 0.3);
          // crags: broken faces and dark cracks in any steep rock, stronger in the deep
          vec3 cp3 = vCausticPos * vec3(0.55, 0.32, 0.55);
          float cr = steep > 0.0 && vCausticPos.y < -6.0 ? vn3(cp3) * 0.65 + vn3(cp3 * 2.3 + 7.1) * 0.35 : 0.0;   // (only where it shows)
          float facet = abs(fract(cr * 3.0) - 0.5);
          cragK = steep * smoothstep(-6.0, -22.0, vCausticPos.y) * (1.0 - smoothstep(0.08, 0.3, fwidth(cr) * 3.0));
          cragH = (cr + facet * 0.35) * cragK;
          diffuseColor.rgb *= 1.0 - cragK * (smoothstep(0.1, 0.02, facet) * 0.28 + (0.5 - cr) * 0.22);
        }`);
      // and over it all, drifts, faint ripples and grain, with rounded pebbles in warm and cool shades lying between; above the water, snow
      useNoise(shader, `float up = smoothstep(-46.0, -8.0, vCausticPos.y), air = smoothstep(-0.1, 0.5, vCausticPos.y);
        vec2 p = vCausticPos.xz;
        // (steep: slate instead, painted from the side)
        vec3 wn = normalize((vec4(vNormal, 0.0) * viewMatrix).xyz), c = diffuseColor.rgb, slate = c;
        float wall = smoothstep(0.4, 0.65, 1.0 - abs(wn.y)) * (1.0 - air);
        if (wall > 0.0) { ${SLATE('vCausticPos', 'wn')} slate = c; }
        c = diffuseColor.rgb * vec3(1.07, 1.05, 1.02);
        if (air < 1.0 && wall < 1.0) {
          c = nzSand(c, p, length(vViewPosition), vec3(0.95, 0.99, 1.05), up * 0.7, 0.0);
          float seen = 1.0 - smoothstep(6.0, 26.0, length(vViewPosition));
          if (nzBare > 0.12 && seen * up > 0.0) {
            vec4 a = nz(p * 0.21);
            float peb = smoothstep(0.02, 0.1, a.b) * smoothstep(0.3, 0.6, nzBare + a.g * 0.36) * up * seen;
            c = mix(c * (1.0 + a.r * 0.14 * seen), diffuseColor.rgb * mix(vec3(0.95, 1.0, 1.12), vec3(1.28, 1.14, 1.0), smoothstep(-0.16, 0.16, a.g + a.r * 0.15)) * (0.98 + a.b * 0.6), peb * 0.75);
          }
        }
        if (air > 0.0) c = mix(c, nzSnow(diffuseColor.rgb, p, 0.8), air);
        diffuseColor.rgb = mix(c, slate, wall);`);
      shader.fragmentShader = shader.fragmentShader.replace('void main() {', `float h3(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
        float vn3(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
          return mix(mix(mix(h3(i), h3(i + vec3(1, 0, 0)), f.x), mix(h3(i + vec3(0, 1, 0)), h3(i + vec3(1, 1, 0)), f.x), f.y),
                     mix(mix(h3(i + vec3(0, 0, 1)), h3(i + vec3(1, 0, 1)), f.x), mix(h3(i + vec3(0, 1, 1)), h3(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
        void main() { float cragH = 0.0, cragK = 0.0;`)
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        if (cragK > 0.01) {   // bump the shading normal with the crags (screen-space derivatives of their height)
          vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx);
          float det = dot(sx, r1);
          vec3 grad = sign(det) * (dFdx(cragH) * r1 + dFdy(cragH) * r2) * 1.4;
          normal = normalize(abs(det) * normal - grad);
        }`);
    };
    mat.customProgramCacheKey = () => 'rime-floor';
    return mat;
  })();
  floorMat.userData.inkSoft = true;   // ink: sand and gravel: no crease lines of its own
  {
    const src = fgeo.index.array, per = SEG / TILES, row = SEG * 6;
    for (let tz = 0; tz < TILES; tz++) for (let tx = 0; tx < TILES; tx++) {
      const idx = new Uint32Array(per * per * 6);
      let k = 0;
      for (let iz = tz * per; iz < (tz + 1) * per; iz++) { const from = iz * row + tx * per * 6; idx.set(src.subarray(from, from + per * 6), k); k += per * 6; }
      const tile = new THREE.BufferGeometry();
      tile.setAttribute('position', fp); tile.setAttribute('normal', fnor); tile.setAttribute('color', fgeo.attributes.color);
      tile.setIndex(new THREE.BufferAttribute(idx, 1));
      const span = SIZE / TILES, cx = -SIZE / 2 + (tx + 0.5) * span, cz = -SIZE / 2 + (tz + 0.5) * span;
      let lo = Infinity, hi = -Infinity;
      for (let iz = tz * per; iz <= (tz + 1) * per; iz += 2) for (let ix = tx * per; ix <= (tx + 1) * per; ix += 2) { const y = fp.getY(iz * (SEG + 1) + ix); lo = Math.min(lo, y); hi = Math.max(hi, y); }
      const mid = (lo + hi) / 2, rad = Math.hypot(span * 0.7072, (hi - lo) / 2 + 1);
      tile.boundingSphere = new THREE.Sphere(new THREE.Vector3(cx, mid, cz), rad);
      const m = new THREE.Mesh(tile, floorMat); m.renderOrder = 1;   // (after the other solid things: what they hide is never painted)
      group.add(m);
      chunks.push({ mesh: m, x: cx, y: mid, z: cz, r: rad, big: true });
    }
  }

  // ---------- the surface from below: a bright ripple, and straight up a window onto the snow and the sky ----------
  const surfMat = new THREE.ShaderMaterial({
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uTime: { value: 0 } }]),
    fog: true, side: THREE.DoubleSide, transparent: true,
    vertexShader: /* glsl */ `
      varying vec3 vW;
      #include <fog_pars_vertex>
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vW = wp.xyz;
        vec4 mvPosition = viewMatrix * wp;
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      varying vec3 vW;
      #include <fog_pars_fragment>
      ${CAUSTIC_GLSL}
      void main() {
        float c = causticPattern(vW.xz * 0.3, uTime * 1.0);
        float c2 = causticPattern(vW.zx * 0.11 + 9.0, uTime * 0.5);
        vec3 col = mix(vec3(0.5, 0.85, 0.93), vec3(1.0), clamp(c * 0.75 + c2 * 0.35, 0.0, 1.0));
        vec3 dir = normalize(vW - cameraPosition);
        float win = smoothstep(0.42, 0.7, dir.y);   // looking up steeply: through the water to the world above
        col = mix(col, vec3(0.9, 0.97, 1.0) + c * 0.08, win * 0.55);
        // bobbing at the top, eyes half out: the line between water and air thins, and the bergs stand up out of it
        float peek = smoothstep(-1.3, -0.35, cameraPosition.y) * smoothstep(-0.05, 0.12, dir.y);
        gl_FragColor = vec4(col, 1.0 - max(win * 0.5, peek * 0.72));
        #include <fog_fragment>
      }`,
  });
  const surface = new THREE.Mesh(new THREE.CircleGeometry(520, 48).rotateX(Math.PI / 2), surfMat);
  group.add(surface);

  // ---------- rock and ice, meshed ----------
  const iceMat = addCaustics(new THREE.MeshLambertMaterial({ color: 0xffffff, vertexColors: true }), time, 0.4, 0.34);
  iceMat.userData.inkFlat = true;   // ink: faceted
  const sheetMat = addCaustics(new THREE.MeshLambertMaterial({ color: 0xffffff, vertexColors: true }), time, 0.3, 0.78);   // sea ice glows blue from below
  const rockMat = addCaustics(new THREE.MeshLambertMaterial({ color: 0xffffff, vertexColors: true }), time, 0.5, 0.08);
  rockMat.userData.inkFlat = true;   // ink: faceted
  // the painted look of both, close by. Ice: tall streaks of cloudy and clear, the faint bands of old winters, tiny
  // bubbles; above the water, snow with blue in its hollows
  addNoise(rockMat, `vec3 c = diffuseColor.rgb;\n${SLATE('nzP', 'nzN')}\ndiffuseColor.rgb = c;`);
  addNoise(iceMat, `vec3 c = diffuseColor.rgb;
    vec3 an = abs(nzN);
    vec4 a = nzTri(nzP * vec3(0.12, 0.03, 0.12), nzN);
    vec4 b = nz((an.y > max(an.x, an.z) ? nzP.xz : an.x > an.z ? nzP.zy : nzP.xy) * 0.29 + 0.3);   // (one side only: it is faint)
    float air = smoothstep(-0.1, 0.5, nzP.y), cloud = a.g + b.g * 0.3, k = 1.0 - 0.45 * smoothstep(9.0, 28.0, length(vViewPosition));
    k *= smoothstep(2.5, 6.0, nzP.z > 150.0 ? distance(nzP.xy, vec2(58.0, -12.0)) : distance(nzP.xz, vec2(-152.0, -78.0)));   // (plain round the two ice carvings of js/ch2story.js: if one moves, move its point here)
    vec3 wet = c * (1.0 + (cloud * 0.4 + b.r * 0.05) * k);
    wet = mix(wet, vec3(0.74, 0.94, 1.0), smoothstep(-0.02, 0.4, cloud) * 0.4 * k);
    wet += vec3(0.05, 0.07, 0.07) * smoothstep(-0.1, 0.3, a.a) * (1.0 - nzN.y * nzN.y) * k;
    wet += vec3(0.2, 0.24, 0.26) * smoothstep(0.34, 0.4, b.b) * smoothstep(-0.05, 0.15, a.g) * k;
    vec3 dry = c * mix(vec3(0.72, 0.87, 1.03), vec3(1.05), smoothstep(-0.2, 0.14, cloud)) + vec3(0.12) * smoothstep(0.36, 0.42, b.b);
    diffuseColor.rgb = mix(wet, dry, air);`);
  // (the sheet, from below: only ever lighter, so it never looks dirty; the frost faint: it must not read as sky,
  // and bubbles caught under it)
  addNoise(sheetMat, `vec4 a = nz(nzP.xz * 0.05), b = nz(nzTurn(nzP.xz) * 0.23 + 0.4);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.5, 0.86, 1.0), smoothstep(-0.1, 0.35, a.g + b.g * 0.6) * 0.15);
    diffuseColor.rgb += vec3(0.11, 0.15, 0.15) * smoothstep(0.32, 0.38, b.b) * smoothstep(-0.12, 0.12, a.g);`);
  {
    const white = new THREE.Color('#f6fcff'), aqua = new THREE.Color('#a6e0f2'), blue = new THREE.Color('#3f9fd6'), deepIce = new THREE.Color('#2f78b8'), glass = new THREE.Color('#8fdcf4');
    const old = new THREE.Color('#d9eef0'), algae = new THREE.Color('#9fb88a');
    const shallow = new THREE.Color('#8f9aa6'), mid = new THREE.Color('#4d6079'), abyss = new THREE.Color('#2a3552'), frost = new THREE.Color('#e6f6ff');
    const basaltR = new THREE.Color('#4a4c55'), basaltW = new THREE.Color('#62564d'), siltR = new THREE.Color('#77808a'), ember = new THREE.Color('#b06a3a');
    const pink = new THREE.Color('#e9a0b4'), olive = new THREE.Color('#a3a46a'), lichen = new THREE.Color('#c9b88a');
    for (const m of solids.masses) {
      const how = look.get(m) || {};
      let colorFn, keep;
      if (m.kind === 'ice') {
        colorFn = (x, y, z, n, out) => {
          const facet = noise3(x * 0.5, y * 0.5, z * 0.5);
          if (how.sunken) { out.copy(old).lerp(algae, smoothstep(0.4, 0.7, noise3(x * 0.6, y, z * 0.6)) * 0.6); out.multiplyScalar(0.8 + 0.25 * facet + 0.1 * n.y); return; }
          const t = how.berg || how.cliff ? clamp(-y / (how.cliff ? 26 : m.D), 0, 1) : clamp(-y / 40, 0, 1);
          out.copy(white).lerp(aqua, smoothstep(0.0, 0.2, t)).lerp(blue, smoothstep(0.2, 0.85, t));
          const streak = noise3(x * 0.9, y * 0.06, z * 0.9);   // old ice: long vertical streaks of clearer and cloudier
          out.lerp(streak > 0.5 ? white : deepIce, Math.abs(streak - 0.5) * 0.5 * smoothstep(0.6, 0.0, n.y * n.y));
          if (how.glass) out.copy(glass).lerp(deepIce, smoothstep(30, 55, -y)).lerp(white, smoothstep(0.55, 0.9, n.y) * 0.5);
          if (how.sheet) {   // thin ice is bright, the ridges under it deep blue, in soft patches
            out.copy(glass).lerp(white, smoothstep(-1.6, 0.2, y) * 0.7).lerp(deepIce, smoothstep(-2.2, -5, y) * 0.7);
            out.lerp(blue, smoothstep(0.45, 0.75, noise3(x * 0.09, 0, z * 0.09)) * 0.35);
          }
          if (how.grotto) out.copy(glass).lerp(deepIce, 0.35);
          if (y > 0.2) out.copy(white).lerp(aqua, 0.12 * (1 - n.y));   // snow and white ice above the water
          out.multiplyScalar(0.84 + 0.22 * facet + 0.06 * n.y);
          if (m.air.length && m.airDist(x, y, z) < 0.8) out.lerp(glass, 0.5).multiplyScalar(0.85);   // carved hollows are glassier
        };
        keep = how.sheet ? (x, y) => y < 0.35 : how.berg || how.shelf || how.cliff ? (x, y, z) => y > fyAt(x, z) - 1.3 : (x, y, z) => y > fyAt(x, z) - 1.3;
      } else {
        colorFn = (x, y, z, n, out) => {
          const d = -y, n1 = noise3(x * 0.3, y * 0.3, z * 0.3), n2 = noise3(x * 1.1 + 7, y * 1.1, z * 1.1 - 3);
          out.copy(shallow).lerp(mid, smoothstep(14, 46, d)).lerp(abyss, smoothstep(55, 92, d));
          if (how.stone) out.copy(shallow).lerp(lichen, 0.35);
          if (how.basalt) {   // dark columnar rock: long vertical joints, a little warmer than the slate, silt on what faces up
            const joint = noise3(x * 1.3, y * 0.07, z * 1.3);
            out.copy(basaltR).lerp(how.dark ? basaltR : basaltW, smoothstep(0.3, 0.7, n1)).multiplyScalar(0.75 + 0.5 * joint);
            out.lerp(siltR, smoothstep(0.75, 0.95, n.y) * (how.dark ? 0.3 : 0.45));
            if (how.dark) out.lerp(abyss, 0.25);
            if (how.vent) { const k = smoothstep(ventTop.y - 4, ventTop.y, y) * smoothstep(4, 1, Math.hypot(x - ventTop.x, z - ventTop.z)); out.lerp(ember, k * 0.7); }
            out.multiplyScalar(0.85 + 0.2 * n2);
            return;
          }
          const crust = smoothstep(0.52, 0.7, noise3(x * 0.2 + 11, y * 0.2, z * 0.2 + 3)) * (1 - smoothstep(18, 40, d));
          out.lerp(n1 > 0.5 ? pink : olive, crust * 0.5 * Math.max(0, n.y));
          out.multiplyScalar(0.76 + 0.34 * n1 + 0.1 * n2 + 0.12 * n.y);
          if (how.icy && n.y < -0.2) out.lerp(frost, smoothstep(-0.2, -0.7, n.y) * 0.85);   // frost on the underside
          if (how.wall) out.multiplyScalar(0.78).lerp(n1 > 0.55 ? lichen : mid, 0.25);   // the map's walls: darker rock, so they read as rock through the fog
          if (how.wall && y > -0.2) out.lerp(frost, 0.7);
        };
        keep = (x, y, z) => y > fyAt(x, z) - 1.3;
      }
      const geo = meshMass(m, m.cell, colorFn, keep);
      if (!geo.index || geo.index.count === 0) continue;
      const mesh = new THREE.Mesh(geo, m.kind === 'ice' ? (how.sheet ? sheetMat : iceMat) : rockMat);
      group.add(mesh);
      m.mesh = mesh; m.triangles = geo.index.count / 3;
      const sp = geo.boundingSphere;
      chunks.push({ mesh, x: sp.center.x, y: sp.center.y, z: sp.center.z, r: sp.radius, big: true });
    }
  }

  // ---------- floes ----------
  const floes = [[14, -150, 4, 1.4], [-16, -138, 3.2, 1.2], [30, -132, 5.5, 1.6], [-34, -158, 2.6, 1.1], [-150, -150, 3.6, 1.3], [110, -160, 4.4, 1.4]];
  const flats = [[-62, -148, 12, 1], [72, -100, 14, 1], [-132, -58, 13, 1], [146, -150, 10, 0.9], [-192, -118, 12, 1], [-60, 104, 15, 1], [108, 70, 13, 1], [-190, 40, 14, 1]];
  for (const [list, kind] of [[floes, 'floe'], [flats, 'flat']]) for (const [x, z, r, h] of list) {
    const m = new THREE.Mesh(buildFloe(r, h, x * 0.37 + z * 0.11 + 1), iceMat);
    m.position.set(x, -h * 0.5 + 0.35, z);
    m.rotation.y = rand() * 6.28;
    group.add(m);
    colliders.push({ kind, x, z, r: r * 0.95, bottom: 0.35 - h });
    chunks.push({ mesh: m, x, y: 0, z, r: r + 1 });
  }

  // ---------- vents: chimneys on the trench floor (and two on the cold plateau) that breathe warm bubbles ----------
  const vents = [];
  const V2 = (x, y) => new THREE.Vector2(x, y);
  {
    const ventGeo = mergeColored([
      { geo: new THREE.LatheGeometry([V2(0.8, -0.72), V2(0.7, -0.4), V2(0.55, 0), V2(0.43, 0.42), V2(0.42, 0.6), V2(0.38, 0.69), V2(0.3, 0.7)], 16) },
      { geo: new THREE.LatheGeometry([V2(0.3, 0.7), V2(0.24, 0.5), V2(0, 0.3)], 16), color: '#55506a' },
    ]);
    const spots = [[-178, 0], [-118, 4], [-68, -14], [-6, 3], [52, -2], [108, 5], [138, -4], [160, 1], [182, 0]].map(([x, o]) => across(x, o));
    spots.push({ x: -112, z: 152 }, { x: 96, z: 156 }, { x: 10, z: 120 });
    const mesh = new THREE.InstancedMesh(ventGeo, rockMat, spots.length), o = new THREE.Object3D(), col = new THREE.Color('#4a4a68');
    spots.forEach((p, i) => {
      const d = floorDepth(p.x, p.z), s = 1.2 + (i % 3) * 0.35;
      o.position.set(p.x, -d + 0.5, p.z); o.scale.setScalar(s); o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix); mesh.setColorAt(i, col);
      vents.push(new THREE.Vector3(p.x, -d + 1.4, p.z));
    });
    mesh.computeBoundingSphere();
    group.add(mesh);
    chunks.push({ mesh, x: mesh.boundingSphere.center.x, y: mesh.boundingSphere.center.y, z: mesh.boundingSphere.center.z, r: mesh.boundingSphere.radius, big: true });
  }

  // ---------- the seamount's vent: a column of bubbles rising to the ice, a shimmer of warm water, a faint glow ----------
  vents.push(ventTop.clone());
  const column = (() => {
    let top = -0.3; while (top > -12 && ceiling.mass.sdf(ventTop.x, top, ventTop.z) < 0) top -= 0.2;
    const H = top - ventTop.y, N = 1300, info = new Float32Array(N * 4), pos = new Float32Array(N * 3), r = mulberry32(777);
    for (let i = 0; i < N; i++) { info[i * 4] = r(); info[i * 4 + 1] = r() * 6.283; info[i * 4 + 2] = Math.sqrt(r()); info[i * 4 + 3] = r(); }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aInfo', new THREE.BufferAttribute(info, 4));
    const U = { uTime: time, uBase: { value: ventTop.clone() }, uH: { value: H }, uScale: { value: 300 }, uFog: { value: 0.03 }, uFogCol: { value: new THREE.Color() } };
    const mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: U,
      vertexShader: /* glsl */ `
        uniform float uTime; uniform vec3 uBase; uniform float uH; uniform float uScale; uniform float uFog;
        attribute vec4 aInfo; varying float vA;
        void main() {
          float sp = 0.75 + 0.5 * aInfo.w;
          float t = fract(aInfo.x + uTime * 1.6 * sp / uH);
          float y = t * uH, spread = 0.35 + 3.6 * pow(t, 1.4), ang = aInfo.y + uTime * (aInfo.z - 0.5) * 0.9 + y * 0.08;
          vec3 p = uBase + vec3(cos(ang) * spread * aInfo.z, y, sin(ang) * spread * aInfo.z);
          p.x += sin(y * 0.23 + uTime * 0.6) * 0.9 * t; p.z += cos(y * 0.19 + uTime * 0.45) * 0.7 * t;
          vec4 mv = viewMatrix * vec4(p, 1.0);
          float dist = -mv.z, fogK = exp(-uFog * uFog * dist * dist);
          vA = smoothstep(0.0, 0.04, t) * (1.0 - smoothstep(0.88, 1.0, t)) * fogK * smoothstep(0.6, 2.5, dist);
          gl_PointSize = (0.16 + 0.3 * aInfo.w) * (0.75 + 0.9 * t) * uScale / max(dist, 0.5);
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: /* glsl */ `
        varying float vA;
        void main() {
          float d = length(gl_PointCoord - 0.5);
          float a = (1.0 - smoothstep(0.38, 0.5, d)) * (0.3 + 0.7 * smoothstep(0.15, 0.42, d)) * vA * 0.85;
          if (a < 0.01) discard;
          gl_FragColor = vec4(vec3(0.82, 0.95, 1.0) * a, a);
        }`,
    });
    const pts = new THREE.Points(geo, mat);
    pts.frustumCulled = false; pts.renderOrder = 6;
    group.add(pts);
    // the shimmer: two crossed ribbons of rippling, faintly warm water up the column
    const smat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: U,
      vertexShader: /* glsl */ `
        uniform float uTime; uniform float uFog; varying vec2 vUv; varying float vF;
        void main() {
          vUv = uv;
          vec3 p = position; p.x *= 0.6 + 2.2 * pow(uv.y, 1.3);
          p.x += sin(uv.y * 9.0 + uTime * 0.8) * 0.5 * uv.y;
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          vF = exp(-uFog * uFog * mv.z * mv.z);
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: /* glsl */ `
        uniform float uTime; varying vec2 vUv; varying float vF;
        void main() {
          float across = 1.0 - abs(vUv.x - 0.5) * 2.0;
          float ripple = 0.55 + 0.45 * sin(vUv.y * 46.0 - uTime * 3.1 + sin(vUv.x * 9.0 + uTime) * 1.5);
          float a = across * across * ripple * smoothstep(0.0, 0.06, vUv.y) * (1.0 - smoothstep(0.8, 1.0, vUv.y)) * vF * 0.22;
          vec3 c = mix(vec3(1.0, 0.72, 0.45), vec3(0.7, 0.9, 1.0), smoothstep(0.0, 0.35, vUv.y));
          gl_FragColor = vec4(c * a, a);
        }`,
    });
    const sgeo = new THREE.PlaneGeometry(2.6, H, 1, 24).translate(0, H / 2, 0);
    const shimmer = new THREE.Group();
    for (let k = 0; k < 2; k++) { const m = new THREE.Mesh(sgeo, smat); m.rotation.y = k * Math.PI / 2; m.renderOrder = 5; shimmer.add(m); }
    shimmer.position.copy(ventTop); group.add(shimmer);
    // a faint warm glow at the vent's mouth
    const cv = document.createElement('canvas'); cv.width = cv.height = 64;
    const g2 = cv.getContext('2d'), grd = g2.createRadialGradient(32, 32, 0, 32, 32, 32);
    grd.addColorStop(0, 'rgba(255,190,120,0.9)'); grd.addColorStop(0.35, 'rgba(255,140,70,0.35)'); grd.addColorStop(1, 'rgba(255,120,60,0)');
    g2.fillStyle = grd; g2.fillRect(0, 0, 64, 64);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.55 }));
    glow.position.copy(ventTop).add(new THREE.Vector3(0, 0.8, 0)); glow.scale.set(5, 5, 1); glow.renderOrder = 6;
    group.add(glow);
    const mid = ventTop.y + H / 2;
    for (const m of [pts, shimmer, glow]) chunks.push({ mesh: m, x: ventTop.x, y: mid, z: ventTop.z, r: H / 2 + 4, big: true });
    return { U, x: ventTop.x, z: ventTop.z, y0: ventTop.y, y1: top, r: 4 };
  })();
  // ---------- ice teeth under the sea ice ----------
  {
    const parts = [], r = mulberry32(4545);
    const spike = (ox, oz, len, rad, lean) => {
      const g = new THREE.CylinderGeometry(rad, 0.02, len, 6, 3).translate(ox, -len / 2, oz);
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {   // jagged: each ring pushed in and out (keyed on position, so the seam stays closed)
        const y = p.getY(i), h = noise2(p.getX(i) * 3.1 + y * 1.7 + 4, p.getZ(i) * 3.1 - y * 1.3);
        const k = 1 + (h - 0.5) * 0.7 * smoothstep(-len, -0.2 * len, y);
        p.setX(i, ox + (p.getX(i) - ox) * k + lean * -y / len); p.setZ(i, oz + (p.getZ(i) - oz) * k);
      }
      g.computeVertexNormals();
      return g;
    };
    parts.push({ geo: spike(0, 0, 1, 0.5, 0), color: '#bfe8f8' }, { geo: spike(0.32, 0.12, 0.55, 0.22, 0.08), color: '#a6dcf2' }, { geo: spike(-0.26, -0.2, 0.4, 0.18, -0.06), color: '#a6dcf2' });
    const geo = mergeColored(parts);
    const p = geo.attributes.position, col = geo.attributes.color, deep = new THREE.Color('#2f7cc0'), cc = new THREE.Color();
    for (let i = 0; i < p.count; i++) { cc.setRGB(col.getX(i), col.getY(i), col.getZ(i)).lerp(deep, smoothstep(-0.1, -0.9, p.getY(i))); col.setXYZ(i, cc.r, cc.g, cc.b); }
    const mat = addCaustics(new THREE.MeshLambertMaterial({ color: 0xffffff, vertexColors: true }), time, 0.3, 0.62);
    mat.userData.inkFlat = true;   // ink: faceted
    const mesh = new THREE.InstancedMesh(geo, mat, iceTeeth.length), o = new THREE.Object3D(), tint = new THREE.Color();
    iceTeeth.forEach((t, i) => {
      o.position.set(t.x, t.y, t.z); o.rotation.set(t.tilt, t.ry, 0); o.scale.set(t.w, t.len, t.w); o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix); mesh.setColorAt(i, tint.setRGB(1, 1, 1).offsetHSL(0, 0, (r() - 0.5) * 0.12));
    });
    mesh.computeBoundingSphere();
    group.add(mesh);
    const bs = mesh.boundingSphere;
    chunks.push({ mesh, x: bs.center.x, y: bs.center.y, z: bs.center.z, r: bs.radius, big: true });
    S.iceTeethMesh = mesh;
  }

  // ---------- the living floor: the reef's plants and creatures, in cold-water kinds and colours (js/reef.js) ----------
  const reef = createReef({ group, time, floorDepth, solids, colliders, vents, gradient, bare: true, forests: KELP_BEDS, forestAt: bedAt, extraKinds: COLD_KINDS });
  const blocked = reef.blocked, tc = new THREE.Color(), tn = new THREE.Vector3();
  const up = (x, z, k = 1) => tn.set((floorDepth(x + 1, z) - floorDepth(x - 1, z)) * 0.5 * k, 1, (floorDepth(x, z + 1) - floorDepth(x, z - 1)) * 0.5 * k).normalize().clone();
  const inside = (x, z, m = 4) => rimeEdge(x, z) > -m;
  const pick = (r, list) => list[(r() * list.length) | 0];
  const sample = (r) => ({ x: lerp(RIME_WORLD.west - 6, RIME_WORLD.east + 6, r()), z: lerp(-184, RIME_WORLD.north + 6, r()) });
  const kelpSpots = reef.kelpSpots, habitats = reef.habitats;
  const iceOver = (x, z) => { let b = 0; for (const cl of colliders) if ((cl.kind === 'floe' || cl.kind === 'flat' || cl.kind === 'berg') && Math.hypot(x - cl.x, z - cl.z) < cl.r + 1.5) b = Math.min(b, cl.bottom); return -b; };
  // nothing grows or lies on the clam's ledge: it stays clear and flat for the clam and its sockets (a later step)
  const pitC = { x: RIME_INTERNAL.PIT.x - trenchSlope(RIME_INTERNAL.PIT.x) * RIME_INTERNAL.PIT.off, z: trenchZ(RIME_INTERNAL.PIT.x) + RIME_INTERNAL.PIT.off };
  const inPit = (x, z, m = 0) => (x - pitC.x) ** 2 + (z - pitC.z) ** 2 < (RIME_INTERNAL.PIT.r + m) ** 2;
  const onClamLedge = (x, z) => (x - RIME_INTERNAL.clamAt.x) ** 2 + (z - RIME_INTERNAL.clamAt.z) ** 2 < 100;
  // boulders, scree and gravel
  {
    const r = mulberry32(1201), deepRock = new THREE.Color('#2e3a58'), bigRocks = [];
    const rockTint = (d) => tc.set(pick(r, ['#8e98a3', '#9aa2a6', '#a49686', '#7f8c99'])).lerp(deepRock, smoothstep(16, 60, d)).offsetHSL(0, 0, (r() - 0.5) * 0.08);
    for (let i = 0, n = 0; n < 520 && i < 20000; i++) {
      const { x, z } = sample(r), d = floorDepth(x, z);
      if (d < 1.6 || !inside(x, z, 10) || r() > 0.18 + 0.8 * smoothstep(0.55, 0.68, fbm2(x * 0.026 - 31, z * 0.026 + 17, 2)) || blocked(x, -d + 0.5, z) || Math.hypot(x, z + 160) < 14) continue;
      const big = r() < 0.24 && d > 3.5, s = big ? 1.8 + r() * 3 : 0.5 + r() * 1.3;
      if ((big && (iceOver(x, z) > d - s - 2.5 || up(x, z).y < 0.82 || inPit(x, z, 4))) || onClamLedge(x, z)) continue;   // (big ones only on fairly level ground, never in the sinkhole)
      const at = put(big ? 'rockL' : 'rockS', x, -d + s * 0.25, z, r() * 6.283, s * (0.8 + r() * 0.6), s * (0.55 + r() * 0.6), s * (0.8 + r() * 0.6), rockTint(d), new THREE.Vector3(r() - 0.5, 1.2, r() - 0.5).normalize());
      if (big) { colliders.push({ kind: 'rock', x, y: -d + s * 0.25, z, r: s * 0.82, boulder: true }); bigRocks.push(at); if (r() < 0.25) habitats.push({ kind: 'reef', x, y: -d + s + 1, z, r: s + 3 }); }
      n++;
    }
    reef.solidRocks(bigRocks);   // solid in the shape they are drawn (for the diver, the camera and the pups: js/solid.js)
    for (let i = 0, n = 0; n < 1100 && i < 30000; i++) {
      const { x, z } = sample(r), d = floorDepth(x, z);
      if (d < 0.8 || !inside(x, z, 8) || r() > 0.25 + 0.6 * smoothstep(0.5, 0.65, fbm2(x * 0.05 + 4, z * 0.05 - 9, 2)) || blocked(x, -d + 0.3, z)) continue;
      const s = 0.8 + r() * 1.6;
      put(r() < 0.7 ? 'pebbles' : 'rubble', x, -d, z, r() * 6.283, s, s * (0.7 + r() * 0.4), s, tc.set('#c9c6bc').lerp(deepRock, smoothstep(20, 60, d) * 0.8).offsetHSL(0, 0, (r() - 0.5) * 0.12), up(x, z));
      n++;
    }
  }
  function put(name, x, y, z, ry, sx, sy, sz, color, upv) { if (onClamLedge(x, z) && y > -RIME_INTERNAL.clamAt.d - 3) return -1; return reef.put(name, x, y, z, ry, sx, sy, sz, color, upv); }
  // kelp: rust-red and olive, in beds on the flats
  {
    const r = mulberry32(4404);
    const kelpAt = (x, z, d, hWant) => {
      const h = Math.min(d - 1.2 - iceOver(x, z), hWant);
      if (h < 2.6 || blocked(x, -d + 1, z) || blocked(x, -d + h * 0.6, z)) return false;
      const name = h < 8.5 ? 'kelpS' : h < 14 ? 'kelpM' : 'kelpL', unit = h < 8.5 ? 6 : h < 14 ? 11 : 17, w = 0.85 + r() * 0.4;
      put(name, x, -d - 0.1, z, r() * 6.283, w, h / unit, w, tc.set(pick(r, ['#6e5a2c', '#5c4a26', '#545c2c', '#6a6234', '#7a5c30'])).offsetHSL(0, (r() - 0.5) * 0.1, (r() - 0.5) * 0.08));
      kelpSpots.push({ x, z, top: -d + h });
      return true;
    };
    for (const f of KELP_BEDS) {
      const want = Math.round(Math.PI * f.r * f.r * 0.22);
      for (let i = 0, n = 0; n < want && i < want * 6; i++) {
        const a = r() * 6.283, q = Math.sqrt(r()) * f.r * 1.1, x = f.x + Math.cos(a) * q, z = f.z + Math.sin(a) * q, k = bedAt(x, z), d = floorDepth(x, z);
        if (k <= 0 || r() > 0.3 + k || d < 3.2 || noise2(x * 0.11 + 40, z * 0.11) > 0.78) continue;
        if (kelpAt(x, z, d, (5 + r() * 14) * (0.55 + 0.45 * k))) n++;
      }
      for (let i = 0; i < want * 0.8; i++) {
        const a = r() * 6.283, q = Math.sqrt(r()) * f.r * 1.15, x = f.x + Math.cos(a) * q, z = f.z + Math.sin(a) * q, d = floorDepth(x, z);
        if (d < 1.5 || blocked(x, -d + 0.5, z)) continue;
        const s = 0.7 + r() * 0.8, which = r();
        if (which < 0.45) put('feather', x, -d - 0.05, z, r() * 6.283, s * 1.2, s * 1.2, s * 1.2, tc.set('#7e4a40').lerp(new THREE.Color('#5e4250'), r()));
        else if (which < 0.8) put('ribbon', x, -d - 0.05, z, r() * 6.283, s, s, s, tc.set('#6e5c38').lerp(new THREE.Color('#4f5a3a'), r()));
        else if (which < 0.9) put('urchin', x, -d, z, 0, 0.45, 0.45, 0.45, pick(r, ['#8a4a3e', '#7a4644']));
        else put('star', x, -d + 0.02, z, r() * 6.283, s * 0.45, s * 0.45, s * 0.45, pick(r, ['#a8644a', '#9a5a48', '#b08a6a', '#8a7470']), up(x, z));
      }
      habitats.push({ kind: 'forest', x: f.x, y: -floorDepth(f.x, f.z) + 3, z: f.z, r: f.r * 0.8 });
    }
    // weed in drifts, and eelgrass in the shallows
    for (let i = 0, n = 0; n < 700 && i < 20000; i++) {
      const { x, z } = sample(r), d = floorDepth(x, z);
      if (d < 1.2 || d > 26 || !inside(x, z, 6) || r() > smoothstep(0.52, 0.66, fbm2(x * 0.045 - 20, z * 0.045 + 31, 2)) || blocked(x, -d + 0.5, z)) continue;
      const s = 0.6 + r() * 0.8;
      if (r() < 0.5) put('ribbon', x, -d - 0.05, z, r() * 6.283, s, s, s, tc.set('#6e5c38').lerp(new THREE.Color('#4f5a3a'), r()));
      else put('feather', x, -d - 0.05, z, r() * 6.283, s * 1.2, s * 1.2, s * 1.2, tc.set('#7e4a40').lerp(new THREE.Color('#5e4250'), r()));
      n++;
    }
    for (let i = 0, n = 0; n < 2400 && i < 40000; i++) {
      const { x, z } = sample(r), d = floorDepth(x, z);
      if (d < 1.4 || d > 9 || !inside(x, z, 6) || r() > smoothstep(0.5, 0.62, fbm2(x * 0.032 + 50, z * 0.032 - 4, 2)) * (1 - bedAt(x, z))) continue;
      put('grass', x, -d - 0.05, z, r() * 6.283, 1 + r(), 0.6 + r() * 1.1, 1 + r(), tc.set('#6a7652').lerp(new THREE.Color('#4c6258'), r())); n++;
    }
  }
  // cold-water life: plumose anemones, soft corals and sponges on the trench walls, sea pens and glass sponges in the deep
  {
    const r = mulberry32(6606);
    const ANEM = ['#e4ded4', '#d2b4a0', '#dccabc', '#c4988a', '#e8e0cc'], SOFT = ['#a8685c', '#b08a86', '#b89070', '#9c7078'], PEN = ['#e4d8c8', '#ccd0d8', '#d8ccd0', '#d0d8d0'];
    const life = (count, tries, ok, each) => { for (let i = 0, n = 0; n < count && i < tries; i++) { const { x, z } = sample(r), d = floorDepth(x, z); if (d < 1.5 || !inside(x, z, 6) || !ok(x, z, d) || blocked(x, -d + 0.4, z)) continue; each(x, z, d); n++; } };
    life(420, 40000, (x, z, d) => d > 14 && d < 64 && fbm2(x * 0.05 + 80, z * 0.05 + 11, 2) > 0.46, (x, z, d) => {
      const u = up(x, z, 0.75), k = r(), s = 0.7 + r() * 0.8;
      if (k < 0.4) put('anemone', x, -d, z, r() * 6.283, s, s * (1 + r() * 0.4), s, tc.set(pick(r, ANEM)).lerp(new THREE.Color('#b9a8e8'), smoothstep(30, 60, d) * 0.3), u);
      else if (k < 0.7) put('soft', x, -d, z, r() * 6.283, s * 0.7, s * 0.7, s * 0.7, tc.set(pick(r, SOFT)), u);
      else if (k < 0.85) put('encrust', x, -d, z, r() * 6.283, s * 0.7, s * 0.5, s * 0.7, tc.set('#9c8890').offsetHSL((r() - 0.5) * 0.05, 0, 0), u);
      else put('barrel', x, -d, z, r() * 6.283, s * 0.6, s * 0.6, s * 0.6, tc.set('#b8ac94'), u);
    });
    life(200, 30000, (x, z, d) => d > 3 && d < 30 && r() < 0.4, (x, z, d) => { const s = (0.6 + r() * 0.8) * 0.5; put(r() < 0.5 ? 'star' : 'urchin', x, -d + 0.02, z, r() * 6.283, s, s, s, r() < 0.5 ? pick(r, ['#ab6a50', '#94564a', '#b48460', '#86747a', '#a89470']) : pick(r, ['#8a4a3e', '#7a4a48', '#6e5a58']), up(x, z)); });
    life(160, 30000, (x, z, d) => d > 4 && d < 40 && r() < 0.35, (x, z, d) => { const s = (0.8 + r() * 0.9) * 0.7; put('anemone', x, -d, z, r() * 6.283, s, s * 1.3, s, tc.set(pick(r, ANEM)), up(x, z, 0.6)); });
    life(90, 30000, (x, z, d) => d > 16 && d < 34 && r() < 0.5, (x, z, d) => { const s = (0.8 + r() * 0.9) * 0.6; put('cucumber', x, -d, z, r() * 6.283, s, s, s, pick(r, ['#9c6a50', '#b8a088', '#7a5c4a']), up(x, z)); });
    life(170, 50000, (x, z, d) => d > 40 && fbm2(x * 0.035 - 40, z * 0.035 + 22, 2) > 0.46 && (!inPit(x, z, 2) || r() < 0.25) && up(x, z).y > 0.8, (x, z, d) => { const s = (0.7 + r() * 1.1) * 0.6; put('seapen', x, -d - 0.03, z, r() * 6.283, s, s, s, pick(r, PEN)); });
    life(60, 50000, (x, z, d) => d > 50 && fbm2(x * 0.04 + 70, z * 0.04 - 33, 2) > 0.5 && up(x, z).y > 0.7, (x, z, d) => { const s = (0.8 + r() * 0.9) * 0.6; put('glass', x, -d, z, r() * 6.283, s, s, s, tc.set(pick(r, ['#c4ccd2', '#c0c4d0', '#ccc6cc'])), up(x, z, 0.6)); });
    life(120, 50000, (x, z, d) => d > 70 && fbm2(x * 0.04 + 5, z * 0.04 + 60, 2) > 0.5 && up(x, z).y > 0.75, (x, z, d) => { const s = 0.8 + r(); put('worms', x, -d - 0.05, z, r() * 6.283, s, s, s, '#ffffff', up(x, z, 0.6)); });
    for (const v of vents) for (let k = 0; k < 8; k++) { const a = r() * 6.283, q = 1.5 + r() * 4, x = v.x + Math.cos(a) * q, z = v.z + Math.sin(a) * q, d = floorDepth(x, z); if (Math.abs(-d - v.y) > 4 || up(x, z).y < 0.75 || blocked(x, -d + 0.4, z)) continue; const s = 0.8 + r() * 1.1; put('worms', x, -d - 0.05, z, r() * 6.283, s, s, s, '#ffffff', up(x, z, 0.6)); }
    // frost-white anemones on the ledges and pillars
    const g = new THREE.Vector3();
    for (const m of solids.masses) {
      if (m.kind !== 'rock' || (look.get(m) || {}).wall) continue;
      for (let i = 0, n = 0; n < 10 && i < 60; i++) {
        const th = r() * 6.283, cy = 0.2 + r() * 0.8, sr = Math.sqrt(1 - cy * cy), s0 = m.sphere;
        const dir = new THREE.Vector3(-sr * Math.cos(th), -cy, -sr * Math.sin(th)), p = new THREE.Vector3(s0.center.x - dir.x * s0.radius, s0.center.y - dir.y * s0.radius, s0.center.z - dir.z * s0.radius);
        let hit = false;
        for (let k = 0; k < 90; k++) { const dd = m.sdf(p.x, p.y, p.z); if (dd < 0.06) { hit = true; break; } p.addScaledVector(dir, Math.max(0.1, dd * 0.8)); }
        if (!hit || p.y < fyAt(p.x, p.z) + 0.5 || p.y > -1.5) continue;
        gradient(m, p.x, p.y, p.z, g, 0.25);
        if (g.y < 0.1) continue;
        const s = 0.5 + r() * 0.6;
        put(r() < 0.6 ? 'anemone' : 'encrust', p.x, p.y, p.z, r() * 6.283, s, s, s, tc.set(pick(r, r() < 0.5 ? ANEM : ['#b08890', '#b89a8c'])), g.clone());
        n++;
      }
    }
  }

  // ---------- pearl shells: a few on the flats, more the deeper you go ----------
  const shellSys = createShells(group, time);
  {
    const sr = mulberry32(4410), placed = [];
    for (const [d0, d1, count, value] of [[2.5, 12, 10, 1], [12, 30, 30, 1], [12, 30, 2, 5], [30, 60, 30, 1], [30, 60, 5, 5], [60, 101, 26, 1], [60, 101, 8, 5]]) {
      for (let n = 0, tries = 0; n < count && tries < 20000; tries++) {
        const { x, z } = sample(sr), d = floorDepth(x, z);
        if (d < d0 || d >= d1 || !inside(x, z, 10) || blocked(x, -d + 0.5, z) || placed.some((q) => (q[0] - x) ** 2 + (q[1] - z) ** 2 < 120)) continue;
        if (colliders.some((cl) => cl.kind === 'rock' && Math.hypot(cl.x - x, cl.z - z) < cl.r + 0.8)) continue;
        if (Math.hypot(x - RIME_INTERNAL.clamAt.x, z - RIME_INTERNAL.clamAt.z) < 10) continue;
        placed.push([x, z]); shellSys.add(x, -d + 0.12, z, value); n++;
      }
    }
    for (const g of grottos) { const p = g.inside; shellSys.add(p.x + 1.5, fyAt(p.x + 1.5, p.z + 1) + 0.12, p.z + 1, 5, g.name); }
  }
  // ---------- cold-water life on the floor: fan worms, sponges, brittle stars, urchins, coralline crust and cobbles ----------
  // Muted and small (the colours of the photographs come from the camera's light): a light scatter all over, thicker in a
  // few garden patches past 8 m and in showcase spots along the ways a diver swims. Steep ground gets what clings, the deep
  // fewer, paler and a little bigger. Never in rock, on the clam's ledge, in the sinkhole's shaft or a grotto's mouth.
  {
    const r = mulberry32(7707), u0 = new THREE.Vector3();
    const homes = shellSys.list.map((s) => s.home), rocks = colliders.filter((c) => c.kind === 'rock');
    const keepOut = grottos.flatMap((g) => [g.mouth, g.inside, g.exit]);
    const postX = PLAY_X - 46, postW = trenchHalf(postX), posts = [across(postX, -(postW + 4.5)), across(postX, postW + 4.5)];
    const C = {
      fanworm: [0.6, 1.1, ['#c2bac6', '#d0c8c4', '#b4a9b6', '#cac2b8']],
      fingerSponge: [0.6, 1, ['#ac9762', '#a08c66', '#b4a276']],
      tubeSponge: [0.6, 1, ['#d4ccbe', '#c6beb0', '#bab0a2']],
      ballSponge: [0.55, 1.05, ['#c09a84', '#b48a7a', '#bc9e88', '#a88a7c']],
      brittle: [0.7, 1.15, ['#a46a54', '#966050', '#ac846c', '#9a8a7e']],
      crust: [0.35, 0.75, ['#9a7e88', '#907884', '#a28a90', '#968088']],
      cobble: [0.8, 1.4, ['#d8d0d0', '#c8c0c4', '#e0d8d4']],
      hydroid: [0.7, 1.25, ['#d0ccc4', '#c4c0b8', '#d6d0c6']],
      urchin: [0.32, 0.5, ['#8a4a3e', '#7a4644', '#8c5a4e']],
      anemone: [0.4, 0.7, ['#e0d8cc', '#d0b8a8', '#c8c0c8']],
      glass: [0.45, 0.75, ['#c0c6cc', '#c8c4be', '#bcbcc4']],
      seapen: [0.45, 0.75, ['#d4c8b8', '#bcc0c8', '#c8bcc0']],
    };
    // what grows here: shallow scour, the middle depths, the deep; steep ground apart
    const ZONES = {
      steep: [['crust', 34], ['ballSponge', 20], ['fanworm', 16], ['tubeSponge', 8], ['hydroid', 10], ['anemone', 12]],
      shallow: [['brittle', 26], ['urchin', 18], ['cobble', 24], ['ballSponge', 10], ['fanworm', 14], ['crust', 8]],
      mid: [['fanworm', 20], ['fingerSponge', 11], ['tubeSponge', 11], ['ballSponge', 13], ['brittle', 12], ['cobble', 10], ['crust', 8], ['urchin', 7], ['hydroid', 8]],
      deep: [['fanworm', 20], ['tubeSponge', 15], ['hydroid', 16], ['ballSponge', 9], ['brittle', 10], ['crust', 7], ['glass', 4], ['cobble', 6], ['fingerSponge', 8]],
      abyss: [['glass', 12], ['seapen', 12], ['hydroid', 22], ['fanworm', 20], ['tubeSponge', 13], ['brittle', 9], ['crust', 6]],
    };
    const choose = (list) => { let t = 0; for (const e of list) t += e[1]; let q = r() * t; for (const e of list) if ((q -= e[1]) <= 0) return e[0]; return list[0][0]; };
    const grey = new THREE.Color('#aeb0b4');
    function grow(x, z, d, crowd = 0) {
      const u = up(x, z, 0.9), steep = u.y < 0.74;
      const zone = steep ? 'steep' : d < 5.5 ? 'shallow' : d < 40 ? 'mid' : d < 62 ? 'deep' : 'abyss';
      const name = choose(ZONES[zone]), c = C[name];
      const deep = smoothstep(55, 82, d), s = lerp(c[0], c[1], r()) * (1 + 0.4 * deep) * (d < 5.5 ? 0.8 : 1) * (1 + crowd * 0.15 * r());
      tc.set(pick(r, c[2])).offsetHSL((r() - 0.5) * 0.03, (r() - 0.5) * 0.06, (r() - 0.5) * 0.08).lerp(grey, 0.3 * deep);
      const lean = name === 'seapen' || name === 'glass' || name === 'hydroid' ? up(x, z, 0.4) : name === 'fanworm' || name === 'fingerSponge' || name === 'tubeSponge' ? up(x, z, 0.65) : u;
      const sink = name === 'crust' || name === 'brittle' ? 0.03 : name === 'cobble' ? 0.04 : 0.06;
      if (name === 'seapen' || name === 'glass') { if (steep) return false; }
      put(name, x, -d - sink * s, z, r() * 6.283, s, s * (name === 'crust' || name === 'brittle' ? 1 : 0.9 + r() * 0.25), s, tc, lean.clone());
      return true;
    }
    function ok(x, z, d, m = 0.6) {
      if (d < 1.3 || !inside(x, z, 6) || onClamLedge(x, z)) return false;
      if (inPit(x, z, 1.5) && d < RIME_INTERNAL.PIT.floor - 3) return false;   // (the sinkhole's shaft stays open; its floor may grow)
      if (iceOver(x, z) > d - 1.5) return false;
      for (const p of keepOut) if (Math.hypot(p.x - x, p.y + d, p.z - z) < 8) return false;
      for (const p of posts) if (Math.hypot(p.x - x, p.z - z) < 3) return false;
      for (const h of homes) if (Math.abs(h.x - x) < 0.9 && Math.abs(h.z - z) < 0.9) return false;
      for (const c of rocks) if (Math.abs(c.x - x) < c.r + 0.5 && Math.hypot(c.x - x, c.z - z) < c.r * 0.92 && c.y + c.r * 0.5 > -d) return false;
      return !blocked(x, -d + m, z) && !blocked(x, -d + 0.15, z);
    }
    // 1. the light scatter: everywhere, thinner in the scoured shallows
    for (let i = 0, n = 0; n < 11000 && i < 150000; i++) {
      const { x, z } = sample(r), d = floorDepth(x, z);
      if (r() > (d < 5 ? 0.45 : 1) || !ok(x, z, d)) continue;
      if (grow(x, z, d)) n++;
    }
    // 2. what clings to the steep walls of the trench and the ranges, set square to the slope
    for (let i = 0, n = 0; n < 1400 && i < 60000; i++) {
      const { x, z } = sample(r), d = floorDepth(x, z);
      if (d < 8 || up(x, z, 0.9).y > 0.74 || !ok(x, z, d, 0.4)) continue;
      if (grow(x, z, d)) n++;
    }
    // 3. patches: gardens where a slow noise is high (past 8 m), and the showcase spots by the routes
    const patch = (cx, cz, R, want, crowd = 1) => {
      for (let i = 0, n = 0; n < want && i < want * 12; i++) {
        const a = r() * 6.283, q = Math.sqrt(r()) * R, x = cx + Math.cos(a) * q, z = cz + Math.sin(a) * q;
        if (r() > (1 - smoothstep(0.35, 1, q / R)) * (0.3 + 0.7 * smoothstep(0.4, 0.62, fbm2(x * 0.3 + 9, z * 0.3 - 4, 2)))) continue;
        const d = floorDepth(x, z);
        if (!ok(x, z, d)) continue;
        if (grow(x, z, d, crowd)) n++;
      }
    };
    const gardens = [];
    for (let i = 0; i < 6000 && gardens.length < 22; i++) {
      const { x, z } = sample(r), d = floorDepth(x, z);
      if (d < 9 || !inside(x, z, 14) || fbm2(x * 0.035 + 13, z * 0.035 - 7, 2) < 0.6 || gardens.some((g) => Math.hypot(g[0] - x, g[1] - z) < 40)) continue;
      gardens.push([x, z]);
    }
    for (const [x, z] of gardens) patch(x, z, 6 + r() * 4, 50 + ((r() * 40) | 0));
    const lip = (x, side, out = 3) => { const a = across(x, side * (trenchHalf(x) + out)); return [a.x, a.z]; };
    const SHOW = [
      [[4, -118], 7, 34], [[-6, -78], 8, 50], [[6, -40], 8, 60], [lip(2, -1, 2), 9, 80],   // spawn to the trench
      [lip(postX, -1, 9), 8, 70], [lip(postX, 1, 9), 7, 50],                                  // round the warning post (the sign stays clear)
      [lip(-96, -1), 9, 80], [lip(-40, 1), 9, 70], [lip(30, -1), 8, 70], [lip(92, 1), 9, 70],   // the trench lips
      [[crown.x + 4, crown.z - 6], 10, 55], [[-100, trenchZ(-100)], 9, 60],                                                  // on the floor under the crowned berg's keel
      [lip(-128, -1, -6), 10, 70], [lip(-128, 1, -6), 10, 60],                                // round the foot of the Organ Pipes
      [[107.8, 26], 9, 60], [[96, 44], 8, 50],                                                 // round the Smokestacks
      [[122, 18], 9, 60], [[156, 46], 9, 60], [[138, 6], 8, 45],                              // the seamount's lower flanks
      [[188, 31], 10, 80], [[170, 40], 8, 50], [[170, 58], 9, 50],                            // the valley floor and a saddle
    ];
    for (const [[x, z], R, want] of SHOW) patch(x, z, R, want, 1.5);
    for (const v of vents) if (Math.hypot(v.x - ventTop.x, v.z - ventTop.z) > 1) patch(v.x, v.z, 7, 14);
    // 4. a skirt of life round some of the big boulders
    for (const c of rocks) {
      if (r() > 0.4 || c.y < -95) continue;
      for (let k = 0, n = 3 + ((r() * 5) | 0); k < n; k++) {
        const a = r() * 6.283, q = c.r * (1 + r() * 0.6), x = c.x + Math.cos(a) * q, z = c.z + Math.sin(a) * q, d = floorDepth(x, z);
        if (ok(x, z, d)) grow(x, z, d, 1);
      }
    }
    // 5. on the tops of the ledges and the towers: crust, sponges and fan worms
    const g = new THREE.Vector3();
    for (const m of solids.masses) {
      if (m.kind !== 'rock' || (look.get(m) || {}).wall) continue;
      const s0 = m.sphere;
      for (let i = 0, n = 0; n < 9 && i < 50; i++) {
        const th = r() * 6.283, cy = 0.55 + r() * 0.45, sr = Math.sqrt(1 - cy * cy);
        const dir = u0.set(-sr * Math.cos(th), -cy, -sr * Math.sin(th)), p = new THREE.Vector3(s0.center.x - dir.x * s0.radius, s0.center.y - dir.y * s0.radius, s0.center.z - dir.z * s0.radius);
        let hit = false;
        for (let k = 0; k < 90; k++) { const dd = m.sdf(p.x, p.y, p.z); if (dd < 0.05) { hit = true; break; } p.addScaledVector(dir, Math.max(0.1, dd * 0.8)); }
        if (!hit || p.y < fyAt(p.x, p.z) + 0.5 || p.y > -3 || p.y < -96 || onClamLedge(p.x, p.z)) continue;
        if (Math.hypot(p.x - ventTop.x, p.z - ventTop.z) < 7 && p.y > ventTop.y - 3) continue;   // (the vent's mouth stays clear)
        gradient(m, p.x, p.y, p.z, g, 0.25);
        if (g.y < 0.35) continue;
        const name = pick(r, ['crust', 'crust', 'ballSponge', 'fanworm', 'tubeSponge', 'hydroid']), c = C[name], s = lerp(c[0], c[1], r()) * (name === 'crust' ? 0.6 : 0.85);
        tc.set(pick(r, c[2])).offsetHSL(0, 0, (r() - 0.5) * 0.08);
        put(name, p.x, p.y - 0.03, p.z, r() * 6.283, s, s, s, tc, g.clone());
        n++;
      }
    }
  }
  for (const s of shellSys.list) reef.keepClear(s.home.x, s.home.y, s.home.z);
  for (const ch of reef.build()) { ch.max = 84; chunks.push(ch); }


  // ---------- the warning post: an old wooden post on the trench lip, a float, and a rope across the trench (chewed through) ----------
  const post = (() => {
    const x0 = PLAY_X - 46, w = trenchHalf(x0), a = across(x0, -(w + 4.5)), b = across(x0, w + 4.5);
    const ya = fyAt(a.x, a.z), yb = fyAt(b.x, b.z), H = 4.4, lean = 0.12, SY = 2.95;
    const wood = '#8a6238', dark = '#6a4626', rope = '#d8c89a';
    const parts = [];
    const postParts = (p, y0, ry) => {
      parts.push({ geo: new THREE.CylinderGeometry(0.21, 0.26, H, 9), color: wood, pos: [p.x, y0 + H / 2 - 0.3, p.z], rot: [lean * Math.cos(ry), 0, lean * Math.sin(ry)] });
      parts.push({ geo: new THREE.SphereGeometry(0.19, 9, 6), color: dark, pos: [p.x + Math.sin(lean) * H * 0.5 * Math.sin(ry), y0 + H - 0.3, p.z], scale: [1, 0.5, 1] });
      for (const k of [0.62, 0.72]) parts.push({ geo: new THREE.TorusGeometry(0.2, 0.05, 6, 12), color: rope, pos: [p.x, y0 + H * k, p.z], rot: [Math.PI / 2, 0, 0] });
    };
    postParts(a, ya, 0.4); postParts(b, yb, -2.2);
    // the rope: from each post out over the trench, held up by cork floats, until it stops: chewed through, frayed, dangling
    const floats = [], tubes = [];
    const ropeFrom = (p, y0, toward, len, seed) => {
      const pts = [], dx = toward.x - p.x, dz = toward.z - p.z, L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L, top = y0 + H * 0.7;
      for (let i = 0; i <= 14; i++) {
        const t = i / 14, s = t * len, droop = smoothstep(0.72, 1, t) * 4.2;
        pts.push(new THREE.Vector3(p.x + ux * s, top + 0.25 - Math.sin(t * Math.PI * 3 + seed) * 0.2 - droop + Math.sin(s * 0.9) * 0.08, p.z + uz * s + Math.sin(s * 0.4 + seed) * 0.4));
      }
      const curve = new THREE.CatmullRomCurve3(pts);
      tubes.push({ geo: new THREE.TubeGeometry(curve, 48, 0.06, 5), color: rope });
      for (let s = 2.5; s < len * 0.76; s += 3.2) { const q = curve.getPointAt(s / len); floats.push({ geo: new THREE.CylinderGeometry(0.22, 0.22, 0.34, 10), color: (s | 0) % 2 ? '#f07a3a' : '#f6e8d0', pos: [q.x, q.y + 0.02, q.z], rot: [0, 0, Math.PI / 2 + 0.2 * Math.sin(s)], scale: [1, 1, 1] }); }
      const end = curve.getPointAt(1), tip = curve.getTangentAt(1);
      for (let k = 0; k < 6; k++) {   // the frayed end
        const sp = new THREE.Vector3(Math.sin(k * 2.1 + seed), -1.2 - (k % 3) * 0.25, Math.cos(k * 2.1 + seed)).multiplyScalar(0.28).add(tip.clone().multiplyScalar(0.3));
        tubes.push({ geo: new THREE.TubeGeometry(new THREE.CatmullRomCurve3([end.clone(), end.clone().addScaledVector(sp, 0.5), end.clone().add(sp)]), 4, 0.018, 3), color: '#efe2b8' });
      }
      return end;
    };
    const mid = { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 }, span = Math.hypot(b.x - a.x, b.z - a.z);
    const endA = ropeFrom(a, ya, mid, span * 0.44, 0.3), endB = ropeFrom(b, yb, mid, span * 0.36, 2.1);
    // the sign: three planks on the shore-side post, facing the shore
    const face = Math.atan2(-a.nx, -a.nz);
    parts.push({ geo: new THREE.BoxGeometry(1.7, 1.0, 0.1), color: dark, pos: [a.x - a.nx * 0.25, ya + SY - 0.2, a.z - a.nz * 0.25], rot: [0, face, 0.06] });
    for (const p of [...tubes, ...floats, ...parts.filter((q) => q.color === rope)]) p.grain = false;   // (rope and floats stay smooth)
    const geo = mergeColored([...parts, ...tubes, ...floats], true);
    const mesh = new THREE.Mesh(geo, addNoise(new THREE.MeshLambertMaterial({ vertexColors: true }), 'diffuseColor.rgb = nzWood(diffuseColor.rgb, nzP, nzG, 0.9);', 'world', true));
    group.add(mesh);
    const board = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 1.86), new THREE.MeshLambertMaterial({ map: signTexture(), emissive: 0x3a2a1a, emissiveIntensity: 0.6, alphaTest: 0.5, side: THREE.DoubleSide }));
    board.position.set(a.x - a.nx * 0.31, ya + SY, a.z - a.nz * 0.31); board.rotation.set(0, face, 0.06, 'YXZ');
    group.add(board);
    // the float on its line above the post, bobbing
    const bob = new THREE.Mesh(mergeColored([{ geo: new THREE.SphereGeometry(0.42, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), color: '#e8452e', grain: false }, { geo: new THREE.SphereGeometry(0.42, 14, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), color: '#fbf3e6', grain: false }, { geo: new THREE.CylinderGeometry(0.05, 0.05, 0.25, 6), pos: [0, -0.5, 0], color: '#9a9a9a', grain: false }], true), mesh.material);
    group.add(bob);
    const line = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1, 4).translate(0, 0.5, 0), new THREE.MeshLambertMaterial({ color: rope }));
    group.add(line);
    for (const [p, y0] of [[a, ya], [b, yb]]) for (const k of [0.9, 2.4]) colliders.push({ kind: 'rock', x: p.x, y: y0 + k, z: p.z, r: 0.45 });
    const sp = geo.boundingSphere;
    chunks.push({ mesh, x: sp.center.x, y: sp.center.y, z: sp.center.z, r: sp.radius });
    chunks.push({ mesh: board, x: board.position.x, y: board.position.y, z: board.position.z, r: 1.6 });
    const top = new THREE.Vector3(a.x, ya + H - 0.3, a.z);
    return { x: a.x, y: ya, z: a.z, far: { x: b.x, y: yb, z: b.z }, ends: [endA, endB], sign: board.position.clone(), top, bob, line, ry: face };
  })();

  // ---------- air pockets under the ice: still water, silver from below ----------
  const poolMat = new THREE.ShaderMaterial({
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uTime: { value: 0 } }]), fog: true, side: THREE.DoubleSide,
    vertexShader: surfMat.vertexShader,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      varying vec3 vW;
      #include <fog_pars_fragment>
      ${CAUSTIC_GLSL}
      void main() {
        float c = causticPattern(vW.xz * 0.55, uTime * 0.8);
        gl_FragColor = vec4(mix(vec3(0.62, 0.86, 0.94), vec3(1.0), clamp(c, 0.0, 1.0)), 1.0);
        #include <fog_fragment>
      }`,
  });
  poolMat.uniforms.uTime = time;
  for (const p of ceiling.pockets) {
    const mesh = new THREE.Mesh(new THREE.CircleGeometry(p.r + 0.9, 28).rotateX(Math.PI / 2), poolMat);
    mesh.position.set(p.x, p.y, p.z);
    group.add(mesh);
    chunks.push({ mesh, x: p.x, y: p.y, z: p.z, r: p.r + 1 });
  }

  // ---------- light: shafts through the breathing holes, and the sun's rays in open water ----------
  const rayTex = rayTexture(), rayGeo = new THREE.PlaneGeometry(1, 1).translate(0, -0.5, 0);
  const holeMat = new THREE.MeshBasicMaterial({ map: rayTex, transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false, color: 0xe6fbff, forceSinglePass: true });   // hfix: (one quad, additive: one pass draws it the same, without three re-checking its program on every draw)
  const shafts = [];
  for (const h of ceiling.holes) {
    for (let k = 0; k < 3; k++) {
      const m = new THREE.Mesh(rayGeo, holeMat);
      m.position.set(h.x, -0.6, h.z); m.scale.set(h.r * 2.1, 58, 1); m.rotation.set(0, (k / 3) * Math.PI, 0.05 * (k - 1));
      m.renderOrder = 5; group.add(m); shafts.push(m);
    }
  }
  const rayMat = new THREE.MeshBasicMaterial({ map: rayTex, transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false, color: 0xe8fbff, forceSinglePass: true });   // hfix: (one quad, additive: one pass draws it the same, without three re-checking its program on every draw)
  const rays = [], RAY_CELL = 13;
  for (let i = 0; i < 22; i++) {
    const m = new THREE.Mesh(rayGeo, rayMat);
    m.userData = { ox: (i % 5) * RAY_CELL + rand() * 8, oz: ((i / 5) | 0) * RAY_CELL + rand() * 8, w: 1.6 + rand() * 3.2, len: 22 + rand() * 20, ph: rand() * 6.28 };
    m.renderOrder = 5; group.add(m); rays.push(m);
  }

  // ---------- under the sea ice: for every spot under it, the nearest way up (a hole, a pocket, or its edge) ----------
  const iceGrid = (() => {
    const m = ceiling.mass, b = m.box, C = 2.5, x0 = b.min.x - 4, z0 = b.min.z - 4, nx = Math.ceil((b.max.x - x0 + 4) / C), nz = Math.ceil((b.max.z - z0 + 4) / C);
    const roof = new Uint8Array(nx * nz), tx = new Float32Array(nx * nz), tz = new Float32Array(nx * nz), far = new Float32Array(nx * nz), open = [];
    for (let k = 0; k < nz; k++) for (let i = 0; i < nx; i++) {
      const x = x0 + (i + 0.5) * C, z = z0 + (k + 0.5) * C;
      if (m.sdf(x, -0.3, z) < 0.25) roof[i + k * nx] = 1; else open.push(x, z);
    }
    for (let k = 0; k < nz; k++) for (let i = 0; i < nx; i++) {
      const n = i + k * nx;
      if (!roof[n]) continue;
      const x = x0 + (i + 0.5) * C, z = z0 + (k + 0.5) * C;
      let bd = Infinity, bx = x, bz = z;
      for (let q = 0; q < open.length; q += 2) { const d = (open[q] - x) ** 2 + (open[q + 1] - z) ** 2; if (d < bd) { bd = d; bx = open[q]; bz = open[q + 1]; } }
      tx[n] = bx; tz[n] = bz; far[n] = Math.sqrt(bd);
    }
    const cell = (x, z) => { const i = Math.floor((x - x0) / C), k = Math.floor((z - z0) / C); return i < 0 || k < 0 || i >= nx || k >= nz ? -1 : i + k * nx; };
    const centre = (n, out) => out.set(x0 + ((n % nx) + 0.5) * C, 0, z0 + (Math.floor(n / nx) + 0.5) * C);
    // is there ice overhead right here? (the grid is coarse; this is exact, so a hole's rim counts as open water)
    const above = (x, z) => x > b.min.x && x < b.max.x && z > b.min.z && z < b.max.z && m.sdf(x, -0.3, z) < 0.1;
    return { cell, centre, above, roof, tx, tz, far };
  })();
  const pocketAt = (p, below = 4) => { for (const k of ceiling.pockets) if ((p.x - k.x) ** 2 + (p.z - k.z) ** 2 < k.r * k.r && p.y > k.y - below && p.y < k.y + 1.5) return k; return null; };
  const underIce = (p) => { if (p.y > 0.5 || !iceGrid.above(p.x, p.z)) return 0; const n = iceGrid.cell(p.x, p.z); return n >= 0 && iceGrid.roof[n] ? iceGrid.far[n] + 0.5 : 1; };

  // ---------- drifting specks, marine snow, and a few living sparks in the deep ----------
  const SPECKS = 520, BOX = 56;
  const spk = new Float32Array(SPECKS * 3), ss = new Float32Array(SPECKS);
  for (let i = 0; i < SPECKS; i++) { spk[i * 3] = rand() * BOX; spk[i * 3 + 1] = rand() * BOX; spk[i * 3 + 2] = rand() * BOX; ss[i] = 0.5 + rand(); }
  const sgeo = new THREE.BufferGeometry();
  sgeo.setAttribute('position', new THREE.BufferAttribute(spk, 3));
  sgeo.setAttribute('aSize', new THREE.BufferAttribute(ss, 1));
  const speckMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { uCam: { value: new THREE.Vector3() }, uTime: time, uScale: { value: 300 }, uTint: { value: new THREE.Color(0xffffff) } },
    vertexShader: /* glsl */ `
      uniform vec3 uCam; uniform float uTime; uniform float uScale;
      attribute float aSize; varying float vA;
      void main() {
        vec3 p = position + vec3(sin(uTime * 0.3 + position.y) * 0.6, -uTime * 0.25 * aSize, cos(uTime * 0.25 + position.x) * 0.6);
        p = mod(p - uCam + ${(BOX / 2).toFixed(1)}, ${BOX.toFixed(1)}) - ${(BOX / 2).toFixed(1)} + uCam;
        p.y = min(p.y, -0.2);
        vec4 mv = viewMatrix * vec4(p, 1.0);
        float dist = -mv.z;
        vA = (1.0 - smoothstep(8.0, ${(BOX / 2).toFixed(1)}, dist)) * smoothstep(0.4, 2.5, dist);
        gl_PointSize = aSize * uScale * 0.05 / max(dist, 0.5);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uTint; varying float vA;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        float a = (1.0 - smoothstep(0.1, 0.5, d)) * vA * 0.55;
        if (a < 0.01) discard;
        gl_FragColor = vec4(uTint, a);
      }`,
  });
  const specks = new THREE.Points(sgeo, speckMat);
  specks.frustumCulled = false; specks.renderOrder = 6;
  group.add(specks);
  const lampU = { pos: { value: new THREE.Vector3() }, dir: { value: new THREE.Vector3(0, 0, 1) }, k: { value: 0 } };
  function drift(count, box, { size, fall, sway, additive, tints }) {
    const p = new Float32Array(count * 3), a = new Float32Array(count * 3), cA = new Float32Array(count * 3), cc = new THREE.Color();
    for (let i = 0; i < count; i++) {
      p[i * 3] = rand() * box; p[i * 3 + 1] = rand() * box; p[i * 3 + 2] = rand() * box;
      a[i * 3] = 0.5 + rand(); a[i * 3 + 1] = rand(); a[i * 3 + 2] = rand() * 6.28;
      cc.set(tints ? tints[i % tints.length] : '#e8f4ff'); cA[i * 3] = cc.r; cA[i * 3 + 1] = cc.g; cA[i * 3 + 2] = cc.b;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(p, 3));
    geo.setAttribute('aInfo', new THREE.BufferAttribute(a, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(cA, 3));
    const half = (box / 2).toFixed(1), full = box.toFixed(1);
    const mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
      uniforms: { uCam: { value: new THREE.Vector3() }, uTime: time, uScale: { value: 300 }, uAmount: { value: 0 }, uAmbient: { value: 1 }, uLampPos: lampU.pos, uLampDir: lampU.dir, uLampK: lampU.k },
      vertexShader: /* glsl */ `
        uniform vec3 uCam; uniform float uTime; uniform float uScale; uniform float uAmount; uniform float uAmbient;
        uniform vec3 uLampPos; uniform vec3 uLampDir; uniform float uLampK;
        attribute vec3 aInfo; attribute vec3 color; varying float vA; varying vec3 vC;
        void main() {
          vec3 p = position + vec3(sin(uTime * 0.21 + aInfo.z + position.y) * ${sway.toFixed(2)}, -uTime * ${fall.toFixed(2)} * aInfo.x, cos(uTime * 0.17 + aInfo.z * 1.7 + position.x) * ${sway.toFixed(2)});
          p = mod(p - uCam + ${half}, ${full}) - ${half} + uCam;
          p.y = min(p.y, -0.3);
          vec4 mv = viewMatrix * vec4(p, 1.0);
          float dist = -mv.z;
          float fade = (1.0 - smoothstep(${(box * 0.3).toFixed(1)}, ${half}, dist)) * smoothstep(0.5, 2.5, dist) * step(aInfo.y, uAmount);
          ${additive
            ? 'vA = fade * (0.3 + 0.7 * pow(0.5 + 0.5 * sin(uTime * (0.6 + aInfo.x) + aInfo.z * 3.0), 2.0)); vC = color;'
            : `vec3 toP = p - uLampPos; float ld = length(toP);
          float beam = smoothstep(0.78, 0.96, dot(toP / max(ld, 0.001), uLampDir)) * (1.0 - smoothstep(6.0, 30.0, ld)) * uLampK;
          vA = fade * (0.16 + 0.5 * uAmbient + beam * 0.9); vC = mix(color, vec3(1.0, 0.97, 0.86), beam);`}
          gl_PointSize = aInfo.x * uScale * ${size.toFixed(3)} / max(dist, 0.5);
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: /* glsl */ `
        varying float vA; varying vec3 vC;
        void main() {
          float d = length(gl_PointCoord - 0.5);
          float a = ${additive ? 'pow(1.0 - smoothstep(0.0, 0.5, d), 2.2) * 1.5' : '(1.0 - smoothstep(0.15, 0.5, d))'} * vA;
          if (a < 0.01) discard;
          gl_FragColor = vec4(vC, a);
          #include <colorspace_fragment>
        }`,
    });
    const pts = new THREE.Points(geo, mat);
    pts.frustumCulled = false; pts.renderOrder = 6;
    group.add(pts);
    return mat.uniforms;
  }
  const snowU = drift(1000, 44, { size: 0.05, fall: 0.45, sway: 0.5 });
  const sparkU = drift(220, 56, { size: 0.28, fall: -0.05, sway: 1.3, additive: true, tints: ['#8fe8ff', '#b8f4ff', '#a0b8ff', '#c8ffe8'] });

  // ---------- light and fog ----------
  const fogCol = new THREE.Color(), tmp = new THREE.Vector3(), edgeN = { x: 0, z: 0 };
  const curtain = new THREE.Color('#8aa6b0');
  let shade01 = 0, edge01 = 0, forest01 = 0, basin01 = 0;
  const DENSITY = [[0, 0.018], [15, 0.022], [45, 0.031], [75, 0.039], [100, 0.045]];
  const HEMI = [[0, 1.25], [4, 1.25], [15, 0.95], [45, 0.4], [60, 0.26], [75, 0.18], [100, 0.14]];
  const SUN = [[0, 1.45], [4, 1.45], [15, 1.0], [45, 0.13], [62, 0], [100, 0]];
  const forestTint = new THREE.Color('#4a6a3a');
  // 0..1: how much of the daylight at a point is cut off by the sea ice, floes, bergs and overhangs
  function shadeAt(p) {
    let k = 0;
    const far = underIce(p);
    if (far > 0) k = (0.5 + 0.38 * smoothstep(1, 9, far)) * (1 - 0.55 * smoothstep(12, 45, -p.y));   // (deep down the water is dark anyway)
    for (const cl of colliders) {
      if (cl.kind !== 'flat' && cl.kind !== 'floe') continue;
      const d = Math.hypot(p.x - cl.x, p.z - cl.z);
      if (d < cl.r + 4) k = Math.max(k, (1 - smoothstep(cl.r - 5, cl.r + 4, d)) * (cl.kind === 'flat' ? 0.55 : 0.2) * (1 - smoothstep(4, 26, -p.y)));
    }
    for (const bg of bergs) {
      const d = Math.hypot(p.x - bg.x, p.z - bg.z);
      if (d < bg.r + 3 && -p.y < bg.keel + 14) k = Math.max(k, 0.4 * (1 - smoothstep(bg.r * 0.5, bg.r + 3, d)) * (1 - smoothstep(bg.keel, bg.keel + 14, -p.y)));
    }
    for (const m of solids.masses) {
      if (m.kind !== 'rock' && !m.air.length) continue;
      const b = m.box;
      if (p.x < b.min.x || p.x > b.max.x || p.z < b.min.z || p.z > b.max.z || p.y > b.max.y || m === ceiling.mass) continue;
      if (m.air.length) { const a = m.airDist(p.x, p.y, p.z); if (a < 1.5) k = Math.max(k, 0.7 * (1 - smoothstep(-2.5, 1.5, a))); }
      else if (solids.roofOver(p) === m) k = Math.max(k, 0.35);
    }
    return k;
  }

  // the places later chapters build on (positions only; nothing is built there yet but the post and the ice)
  const iceWallSpot = (() => { const x = 58, y = -12; let z = 170; while (z < 215 && solids.dist(x, y, z) > 0.4) z += 0.25; return { x, y, z: z - 0.8, face: new THREE.Vector3(0, 0, -1) }; })();
  const play = across(PLAY_X, 0);
  const spawnZ = shoreZ(0) + 30;
  const landmarks = {
    spawn: { x: 0, y: -0.6, z: spawnZ, yaw: 0 },
    crownBerg: { x: crown.x, y: 0, z: crown.z, r: crown.r, keel: -crown.keel, top: crown.top, points: crown.points.map((p) => p.clone()) },
    pupsPlayground: {
      x: play.x, y: -40, z: play.z, r: 38, x0: PLAY_X - 44, x1: PLAY_X + 50, depth: [26, 100], floor: -trenchFloor(PLAY_X),
      // the deepest black: the sinkhole under the crown (Glimmer's hiding place), its rim and its 100 m floor
      pit: (() => { const x = PIT.x - trenchSlope(PIT.x) * PIT.off, z = trenchZ(PIT.x) + PIT.off; return { x, z, r: PIT.r, rim: -trenchFloor(PIT.x), floor: fyAt(x, z) }; })(),
      pillars: pillars.map((p) => ({ x: p.x, z: p.z, top: p.top, bottom: p.bottom, r: p.r })),
      grottos: grottos.map((g) => ({ name: g.name, inside: g.inside.clone(), mouth: g.mouth.clone(), exit: g.exit.clone() })),
    },
    clam: { x: RIME_INTERNAL.clamAt.x, y: fyAt(RIME_INTERNAL.clamAt.x, RIME_INTERNAL.clamAt.z), z: RIME_INTERNAL.clamAt.z, r: 6 },
    clues: [
      { id: 'floe', kind: 'sunkenFloe', x: sunkenFloe.x, y: sunkenFloe.y, z: sunkenFloe.z },
      { id: 'wall', kind: 'iceWall', x: iceWallSpot.x, y: iceWallSpot.y, z: iceWallSpot.z },
      { id: 'stone', kind: 'stone', x: stone.x, y: stone.y, z: stone.z },
    ],
    warningPost: { x: post.x, y: post.y, z: post.z, sign: post.sign.clone(), far: post.far, ropeEnds: post.ends.map((e) => e.clone()) },
    seaIce: { x0: ceiling.x0, x1: ceiling.x1, holes: ceiling.holes.map((h) => ({ ...h })), pockets: ceiling.pockets.map((p) => ({ ...p })) },
    trenchEnd: { x: TRENCH_END, y: -floorDepth(TRENCH_END, trenchZ(TRENCH_END)), z: trenchZ(TRENCH_END) },
    // the rugged deep under the sea ice: its basin (an ellipse; its floor 70 to 80 m, ranges rising to 19 m), the vent
    // seamount and the bubble column off its summit (keep that clear), the towers (solid), and where the ice teeth hang
    rugged: {
      basin: { ...RIDGE_BASIN, floor: [70, 80], peaks: 19 },
      ventMount: { x: VENT_MOUNT.x, z: VENT_MOUNT.z, r: VENT_MOUNT.r, summit: fyAt(VENT_MOUNT.x, VENT_MOUNT.z), vent: ventTop.clone() },
      bubbleColumn: { x: column.x, z: column.z, y0: column.y0, y1: column.y1, r: column.r },
      spires: spires.map((t) => ({ name: t.name, x: +t.x.toFixed(1), z: +t.z.toFixed(1), r: +t.r.toFixed(1), top: +t.top.toFixed(1), bottom: +t.bottom.toFixed(1) })),
      iceTeeth: iceTeeth.length,
    },
  };
  // where jellyfish drift (chapter2.js hangs them here): strung along the trench, in the middle of the water
  const jellySpots = [];
  {
    const r = mulberry32(919);
    for (let x = -120; x < TRENCH_END; x += 17 + r() * 10) {
      if (x > PLAY_X - 40 && x < PLAY_X + 30) continue;   // (the playground is the pups')
      const a = across(x, (r() - 0.5) * trenchHalf(x)), F = floorDepth(a.x, a.z);
      if (F < 40) continue;
      const y = -lerp(24, F - 8, 0.35 + r() * 0.4);
      if (solids.dist(a.x, y, a.z) < 6) continue;
      jellySpots.push({ x: a.x, y, z: a.z, s: 1 + r() * 1.6 });
    }
    // and a few over the basin's valleys, drifting between the ranges (clear of the rock and of the vent's bubbles)
    for (const [x, y, z] of [[150, -38, 52], [188, -40, 8], [196, -46, 42], [166, -50, 16]]) {
      if (floorDepth(x, z) < -y + 8 || solids.dist(x, y, z) < 6 || Math.hypot(x - column.x, z - column.z) < 10 || jellySpots.some((j) => Math.hypot(j.x - x, j.z - z) < 12)) continue;
      jellySpots.push({ x, y, z, s: 1.2 + r() * 1.4 });
    }
  }

  // lamp: { pos, dir, k } for the diver's headlamp
  function update(dt, camera, viewHeight, lamp, diver, ring) {
    time.value += dt;
    reef.update(dt, camera, diver, ring);
    surfMat.uniforms.uTime.value = time.value;
    const cp = camera.position, depth = clamp(-cp.y, 0, RIME_WORLD.maxDepth);
    rimeWaterColor(depth, fogCol);
    shade01 = lerp(shade01, shadeAt(cp), damp(4, dt));
    edge01 = lerp(edge01, 1 - smoothstep(-6, 46, rimeEdge(cp.x, cp.z, edgeN)), damp(2, dt));
    forest01 = lerp(forest01, bedAt(cp.x, cp.z) * (1 - smoothstep(7, 14, cp.y + floorDepth(cp.x, cp.z))), damp(2, dt));
    fogCol.lerp(forestTint, forest01 * 0.25).lerp(curtain, edge01 * 0.28 * (1 - smoothstep(10, 40, depth)));   // a pale fog curtain at the edges of the map
    fogCol.multiplyScalar(1 - shade01 * 0.35);
    scene.fog.color.copy(fogCol);
    scene.background.copy(fogCol);
    basin01 = lerp(basin01, basinK(cp.x, cp.z), damp(1.5, dt));
    scene.fog.density = ramp(depth, DENSITY) * (1 + forest01 * 0.3) * (1 + edge01 * 1.1) * (1 - 0.36 * basin01);   // (clearer water over the basin: the ranges show from afar)
    const dim = 1 - shade01;
    hemi.intensity = ramp(depth, HEMI) * dim;
    sun.intensity = ramp(depth, SUN) * dim * dim;
    dome.position.copy(cp);
    domeMat.uniforms.uMid.value.copy(fogCol);
    rimeWaterColor(Math.max(0, depth - 20), domeMat.uniforms.uUp.value).multiplyScalar(1 - shade01 * 0.6);
    rimeWaterColor(depth + 26, domeMat.uniforms.uDown.value);
    // the sun's rays follow the camera on a grid and fade with depth; none under ice
    const rayFade = 1 - smoothstep(10, 34, depth);
    rayMat.opacity = 0.16 * rayFade;
    const span = RAY_CELL * 5;
    for (const m of rays) {
      const u = m.userData;
      m.visible = rayFade > 0.01;
      if (!m.visible) continue;
      const x = cp.x + ((((u.ox - cp.x) % span) + span) % span) - span / 2;
      const z = cp.z + ((((u.oz - cp.z) % span) + span) % span) - span / 2;
      tmp.set(x, -0.5, z);
      if (underIce(tmp) > 0) { m.visible = false; continue; }
      for (const cl of colliders) if ((cl.kind === 'flat' || cl.kind === 'berg') && (x - cl.x) ** 2 + (z - cl.z) ** 2 < cl.r * cl.r) { m.visible = false; break; }
      if (!m.visible) continue;
      m.position.set(x, 0, z);
      m.scale.set(u.w * (1 + 0.25 * Math.sin(time.value * 0.7 + u.ph)), u.len, 1);
      tmp.set(cp.x - x, 0, cp.z - z);
      m.rotation.set(0, Math.atan2(tmp.x, tmp.z), 0.18 + 0.05 * Math.sin(time.value * 0.3 + u.ph));
    }
    holeMat.opacity = 0.26 + 0.05 * Math.sin(time.value * 0.8);
    for (const m of shafts) m.visible = Math.hypot(m.position.x - cp.x, m.position.z - cp.z) < 150;
    // the float on the warning post bobs on its line
    {
      const b = post.bob, t = time.value, lx = Math.sin(t * 0.7) * 0.35, lz = Math.cos(t * 0.55) * 0.3;
      b.position.set(post.top.x + lx, post.top.y + 2.1 + Math.sin(t * 1.1) * 0.12, post.top.z + lz);
      b.rotation.set(lz * 0.4, 0, -lx * 0.4);
      post.line.position.copy(post.top);
      tmp.subVectors(b.position, post.top); const L = tmp.length();
      post.line.scale.set(1, L - 0.42, 1); post.line.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tmp.normalize());
    }
    // scenery the fog has swallowed is not drawn
    const reach = 2.7 / scene.fog.density, small = 2.15 / scene.fog.density;
    for (const ch of chunks) {
      const gap = Math.hypot(ch.x - cp.x, ch.y - cp.y, ch.z - cp.z) - ch.r;
      const limit = Math.min(ch.max || Infinity, ch.big ? reach : small);
      ch.mesh.visible = gap < limit;
    }
    speckMat.uniforms.uCam.value.copy(cp);
    speckMat.uniforms.uScale.value = viewHeight;
    speckMat.uniforms.uTint.value.setRGB(1, 1, 1).lerp(fogCol, 0.25);
    if (lamp) { lampU.pos.value.copy(lamp.pos); lampU.dir.value.copy(lamp.dir); lampU.k.value = lamp.k; }
    snowU.uCam.value.copy(cp); snowU.uScale.value = viewHeight;
    snowU.uAmount.value = 0.3 + 0.7 * smoothstep(6, 60, depth);
    snowU.uAmbient.value = clamp(hemi.intensity / 1.25, 0, 1);
    sparkU.uCam.value.copy(cp); sparkU.uScale.value = viewHeight;
    sparkU.uAmount.value = smoothstep(45, 85, depth) * 0.8;
    column.U.uScale.value = viewHeight; column.U.uFog.value = scene.fog.density;
  }

  const solidAt = (p, margin = 0) => solids.isSolid(p, margin);
  return {
    mapId: 'rime', landmarks, jellySpots, spawn: landmarks.spawn,
    underside: { surface, dome },   // (js/surface.js hides these while the camera is above the water)
    trenchAt: (x) => ({ z: trenchZ(x), half: trenchHalf(x), floor: trenchFloor(x) }),   // the trench's middle, half width and floor depth at x
    update, time, kelpSpots, colliders, vents, group, caves, solids, reef, systems: [],
    shells: shellSys.list, shellSystem: shellSys, forests: KELP_BEDS, habitats, seeps: reef.seeps,
    kelpAround: (p) => reef.kelpAround(p),
    inCave: () => null,
    // the water's surface over `p`: the sea's (0), a trapped air pocket's, or null under the sea ice
    surfaceAt(p) {
      const k = pocketAt(p, 5); if (k) return k.y;
      if (underIce(p) <= 0) return 0;
      // (a diver pressed against a hole's rim, half in it, or come up through the ice itself after the long
      // wait lets them pass it, can breathe)
      return p.y > -1.2 && (ceiling.mass.sdf(p.x, -0.3, p.z) > -0.45 || solids.dist(p.x, p.y, p.z) < 0) ? 0 : null;
    },
    get caveDark() { return 0; },
    get deepInCave() { return false; },
    isSolid: solidAt,
    solidDist: (p) => solids.dist(p.x, p.y, p.z),
    get shade() { return shade01; },
    // the edges of the map: how far inside them a point is, and which way is back in (out.x, out.z)
    edge: (x, z, out) => rimeEdge(x, z, out),
    edgeToast: 'The cold current <small>It turns you back</small>',
    // out of air under the sea ice: the way to the nearest breathing hole, air pocket or open water (null: not under it)
    wayOut(p, out) {
      if (pocketAt(p, 120)) return out.set(0, 1, 0);   // right under a pocket, however deep: straight up into it
      if (p.y > 0.5 || !iceGrid.above(p.x, p.z)) return null;
      const n = iceGrid.cell(p.x, p.z);
      if (n < 0) return null;
      if (iceGrid.roof[n]) out.set(iceGrid.tx[n] - p.x, 0, iceGrid.tz[n] - p.z);
      else {   // (on the rim of a hole: its open middle is right here; aim for the middle itself, not the coarse cell's)
        let best = null, bd = 100;
        for (const k of ceiling.holes) { const q = (k.x - p.x) ** 2 + (k.z - p.z) ** 2; if (q < bd) { bd = q; best = k; } }
        for (const k of ceiling.pockets) { const q = (k.x - p.x) ** 2 + (k.z - p.z) ** 2; if (q < bd) { bd = q; best = k; } }
        if (best) out.set(best.x - p.x, 0, best.z - p.z); else iceGrid.centre(n, out).sub(p).setY(0);
      }
      if (out.lengthSq() < 0.25) return out.set(0, 1, 0);
      // deep down, rise as well on the way: over the ranges and towers in the basin, not into them (level from 9 m up, under the keels)
      const hl = Math.hypot(out.x, out.z);
      out.y = hl * 0.85 * smoothstep(-9, -16, p.y);
      return out.normalize();
    },
    triangles() { let t = 0; for (const m of solids.masses) t += m.triangles || 0; return t; },
    // the highest the floor rises within `rad` of (x, z): on the steep crags the camera keeps clear of the slope beside it
    groundTop(x, z, rad) {
      let y = fyAt(x, z);
      for (let a = 0; a < 6; a++) y = Math.max(y, fyAt(x + Math.cos(a * 1.047) * rad, z + Math.sin(a * 1.047) * rad) - rad * 0.35);
      return y;
    },
  };
}
