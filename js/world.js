// The reef: sea floor, surface, light, plants, rocks and drifting particles.
// y = 0 is the surface; depth in metres is -y.
import * as THREE from '../vendor/three.module.min.js';
import { clamp, lerp, damp, smoothstep, fbm2, noise2, mulberry32, mergeColored, addCaustics, CAUSTIC_GLSL } from './util.js';
import { makeMass, meshMass, createSolids, gradient, noise3 } from './solid.js';
import { buildCave, caveDefs, meshCave, castToWall } from './cave.js';
import { dressMaze } from './maze.js';
import { createReef, createShells, forestAt, meadowAt, gardenAt, rubbleAt } from './reef.js';
import { RIME_WORLD, RIME_ZONES, RIME_SHEET, rimeFloorDepth, rimeWaterColor, createRimeWorld } from './rime.js';
import { WV_WORLD, WV_ZONES, WV_SHEET, wvFloorDepth, wvWaterColor, createWatervilleWorld } from './waterville.js';   // ch3: Waterville (its module does nothing as it loads)

// Which sea this page shows, decided once as it loads: the one picked on the title screen last time (saved under
// MAP_KEY), else the reef. The Rime Coast is chapter two: it opens only once chapter one is finished in the save
// (SAVE_KEY), and nothing in the address can open it. Everything below is that map's: the reef's code is as it was.
export const MAP_KEY = 'deep-breath-map';
export const SAVE_KEY = 'deep-breath-v1';
export const MAPS = ['reef', 'rime', 'waterville'];   // ch3: (was ['reef', 'rime'])
// Chapter one is finished (the reef's story saved as done): the Rime Coast is open.
export const chapterOneDone = (st) => !!st && typeof st === 'object' && (st.done === true || (Number.isInteger(st.step) && st.step >= 5));
// replay: the Rime Coast stays open once chapter one has been finished, even while it is being played again (saved.completed.ch1)
export const chapterOneOpen = (s) => !!s && typeof s === 'object' && (chapterOneDone(s.story) || !!(s.completed && typeof s.completed === 'object' && s.completed.ch1));
export const savedChapterOne = () => { try { const s = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); return chapterOneOpen(s); } catch (_) { return false; } };   // replay: (was chapterOneDone(s.story))
// ch3: chapter two is finished (or has been, and is being played again): Waterville is open
export const chapterTwoOpen = (s) => chapterOneOpen(s) && ((!!s.ch2 && typeof s.ch2 === 'object' && s.ch2.done === true) || !!(s.completed && typeof s.completed === 'object' && s.completed.ch2));
export const savedChapterTwo = () => { try { const s = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); return chapterTwoOpen(s); } catch (_) { return false; } };
export const MAP_ID = (() => {
  try {
    const m = localStorage.getItem(MAP_KEY);
    return m === 'rime' ? (savedChapterOne() ? 'rime' : 'reef') : m === 'waterville' ? (savedChapterTwo() ? 'waterville' : 'reef') : 'reef';   // ch3: (+ waterville)
  } catch (_) { return 'reef'; }
})();
const RIME = MAP_ID === 'rime';
const WV = MAP_ID === 'waterville';   // ch3

export const WORLD = RIME ? RIME_WORLD : WV ? WV_WORLD : {   // ch3: (+ WV)
  radius: 240,        // soft edge: a current turns you back
  shallowDepth: 12,   // the snorkel zone ends here
  maxDepth: 100,      // the bottom of the trench
};
// The water in four layers. `at` is the depth (metres) where each begins.
export const ZONES = RIME ? RIME_ZONES : WV ? WV_ZONES : [   // ch3: (+ WV)
  { id: 'sunlit', name: 'Sunlit shallows', at: 0 },
  { id: 'twilight', name: 'Twilight', at: 15 },
  { id: 'dark', name: 'The dark', at: 45 },
  { id: 'midnight', name: 'Midnight', at: 75 },
];
export const zoneAt = WV ? (depth) => (depth >= 15 ? 2 : depth >= 6 ? 1 : 0) : (depth) => (depth >= 75 ? 3 : depth >= 45 ? 2 : depth >= 15 ? 1 : 0);   // ch3: (Waterville's three)

// Depth of the sea floor (metres, positive) at a point: a sunny shelf, the reef slope, a wall that
// falls to a dark terrace, a second drop to the abyssal plain, and a trench cut through it all.
function reefFloorDepth(x, z) {
  const r = Math.hypot(x, z);
  const ang = Math.atan2(z, x);
  // wobble the rings so the reef isn't a perfect circle
  const wob = 1 + 0.16 * Math.sin(ang * 3 + 1.3) + 0.09 * Math.sin(ang * 5 - 0.7);
  const rr = r / wob;
  let d = 8.5;
  d += smoothstep(34, 100, rr) * 21;      // the slope: 8.5 m -> ~30 m
  d += smoothstep(102, 124, rr) * 31;     // the wall: -> ~60 m
  d += smoothstep(120, 160, rr) * 6;      // the dark terrace: ~60 to 66 m
  d += smoothstep(158, 184, rr) * 23;     // the second drop: -> ~89 m
  d += smoothstep(182, 240, rr) * 5;      // the abyssal plain
  // a canyon that cuts in toward the lagoon, a short cut to the deep; past the wall it widens into the trench
  const cz = z - 20, cx = x - Math.sin(z * 0.035) * 14;
  const canyon = Math.exp(-(cx * cx) / (260 + smoothstep(125, 190, z) * 500)) * smoothstep(20, 80, cz);
  d += canyon * (58 + smoothstep(128, 188, z) * 44 - d) * 0.85;
  // bumps and dunes (the plain is smoother)
  d += (fbm2(x * 0.045, z * 0.045, 4) - 0.5) * (3.5 + smoothstep(30, 110, rr) * 7 - smoothstep(170, 195, rr) * 4);
  d += (noise2(x * 0.21, z * 0.21) - 0.5) * 0.9;
  return clamp(d, 3.5, WORLD.maxDepth);
}
export const floorDepth = RIME ? rimeFloorDepth : WV ? wvFloorDepth : reefFloorDepth;   // ch3: (+ WV)
export const floorY = (x, z) => -floorDepth(x, z);
// The sea floor is drawn as one sheet of SEG x SEG cells over SIZE metres (fish.js lays the buried flatfish on it exactly).
export const FLOOR_SHEET = RIME ? RIME_SHEET : WV ? WV_SHEET : { SIZE: 600, SEG: 272 };   // ch3: (+ WV)

const WATER_STOPS = [
  [0, new THREE.Color('#3cc6e4')],
  [12, new THREE.Color('#1f93cb')],
  [28, new THREE.Color('#0e539c')],
  [45, new THREE.Color('#082c6a')],
  [60, new THREE.Color('#04163f')],
  [75, new THREE.Color('#020a22')],
  [100, new THREE.Color('#00030b')],
];
export function waterColor(depth, out) {
  if (RIME) return rimeWaterColor(depth, out);
  if (WV) return wvWaterColor(depth, out);   // ch3
  for (let i = 1; i < WATER_STOPS.length; i++) {
    const [d1, c1] = WATER_STOPS[i];
    if (depth <= d1 || i === WATER_STOPS.length - 1) {
      const [d0, c0] = WATER_STOPS[i - 1];
      return out.copy(c0).lerp(c1, clamp((depth - d0) / (d1 - d0), 0, 1));
    }
  }
  return out;
}
// A value that follows straight lines between [depth, value] stops.
function ramp(depth, stops) {
  for (let i = 1; i < stops.length; i++) if (depth <= stops[i][0]) return lerp(stops[i - 1][1], stops[i][1], clamp((depth - stops[i - 1][0]) / (stops[i][0] - stops[i - 1][0]), 0, 1));
  return stops[stops.length - 1][1];
}

export function createWorld(scene) {
  if (RIME) return createRimeWorld(scene);
  if (WV) return createWatervilleWorld(scene);   // ch3
  const time = { value: 0 };
  const rand = mulberry32(20261213);
  const group = new THREE.Group();
  scene.add(group);

  // ---------- light ----------
  scene.fog = new THREE.FogExp2(0x3cc6e4, 0.02);
  scene.background = new THREE.Color(0x3cc6e4);
  const hemi = new THREE.HemisphereLight(0xcdf4ff, 0x1b4f86, 1.25);
  const sun = new THREE.DirectionalLight(0xfff6d8, 1.5);
  sun.position.set(0.35, 1, 0.2);
  scene.add(hemi, sun);
  // the open water behind everything: lighter overhead, darker below, so "up" always reads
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

  // ---------- geometry helpers (look only; they never draw from `rand`) ----------
  // Join coincident vertices and smooth the normals across them.
  function weld(geo) {
    const g = geo.index ? geo.toNonIndexed() : geo;
    const p = g.attributes.position, seen = new Map(), pos = [], idx = [];
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const k = Math.round(x * 1e4) + ',' + Math.round(y * 1e4) + ',' + Math.round(z * 1e4);
      let j = seen.get(k);
      if (j === undefined) { j = pos.length / 3; pos.push(x, y, z); seen.set(k, j); }
      idx.push(j);
    }
    const out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    out.setIndex(idx);
    out.computeVertexNormals();
    return out;
  }
  // Multiply the baked colour of every vertex by fn(x, y, z) -> [r, g, b].
  function shade(geo, fn) {
    const p = geo.attributes.position, cA = geo.attributes.color;
    for (let i = 0; i < p.count; i++) {
      const k = fn(p.getX(i), p.getY(i), p.getZ(i));
      cA.setXYZ(i, cA.getX(i) * k[0], cA.getY(i) * k[1], cA.getZ(i) * k[2]);
    }
    return geo;
  }
  const soft = (lo, hi, y0, y1) => (x, y) => { const k = lerp(lo, hi, smoothstep(y0, y1, y)); return [k, k, k]; };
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
  // A round limb that follows `pts` with radius `radii`, closed by a rounded tip.
  function limb(pts, radii, side, radial, tip = 0.75) {
    const rings = [], T = new THREE.Vector3(), V = new THREE.Vector3();
    for (let i = 0; i < pts.length; i++) {
      T.copy(pts[Math.min(i + 1, pts.length - 1)]).sub(pts[Math.max(i - 1, 0)]).normalize();
      V.crossVectors(T, side).normalize();
      const ring = [];
      for (let j = 0; j < radial; j++) {
        const a = (j / radial) * Math.PI * 2;
        ring.push(pts[i].clone().addScaledVector(side, Math.cos(a) * radii[i]).addScaledVector(V, Math.sin(a) * radii[i]));
      }
      rings.push(ring);
    }
    const last = pts.length - 1;
    return ringMesh(rings, radial, pts[last].clone().addScaledVector(T, radii[last] * tip));
  }

  // ---------- caves, arches and icebergs: the shapes (meshed further down) ----------
  // Each is a rounded mass with air carved out of it (js/solid.js). `caves` is the list other code uses.
  const solids = createSolids();
  const caves = [];
  const colliders = [];   // things the diver can't swim through (floes, flats and boulders; the masses are in `solids`)
  const V3 = (p) => new THREE.Vector3(p[0], p[1], p[2]), g0 = new THREE.Vector3();
  const fyAt = (x, z) => -floorDepth(x, z);
  // A rock arch standing on the floor; you swim through it along `heading` (0 = +z).
  function arch(name, x, z, heading, w = 5, h = 5.6, thick = 1.7) {
    const y0 = fyAt(x, z), cs = Math.cos(heading), sn = Math.sin(heading);
    const pt = (a, drop = 0) => [x + cs * Math.cos(a) * w, y0 + Math.sin(a) * h - drop, z - sn * Math.cos(a) * w];
    const rad = (a) => thick * (1.3 - 0.45 * Math.sin(a));
    const solid = [], N = 7;
    for (let i = 0; i < N; i++) { const a0 = (i / N) * Math.PI, a1 = ((i + 1) / N) * Math.PI; solid.push(['c', ...pt(a0), ...pt(a1), rad(a0), rad(a1)]); }
    solid.push(['c', ...pt(0), ...pt(0, 4), rad(0)], ['c', ...pt(Math.PI), ...pt(Math.PI, 4), rad(0)]);
    solid.push(['s', ...pt(Math.PI * 0.62, -0.4), thick * 1.15]);   // a lump on one shoulder, so no two look alike
    const inside = new THREE.Vector3(x, y0 + 2.1, z), mouth = new THREE.Vector3(x - sn * 6.5, y0 + 2.1, z - cs * 6.5), exit = new THREE.Vector3(x + sn * 6.5, y0 + 2.1, z + cs * 6.5);
    const mass = solids.add(makeMass({ name, kind: 'rock', solid, k: 1.1, noise: 0.9, nf: 0.36, cell: 0.6, routes: [[inside, exit]] }));
    caves.push({ name, kind: 'arch', mouth, inside, exit, depth: -inside.y, radius: w, heading, mass });
  }
  // A great boulder with a bent hole right through it.
  function swimThrough(name, x, z, heading, R = 6.4) {
    const y0 = fyAt(x, z), cs = Math.cos(heading), sn = Math.sin(heading);
    const L = (t, side, up) => [x + sn * t + cs * side, y0 + up, z + cs * t - sn * side];
    const solid = [['s', ...L(0, 0, 2.4), R], ['s', ...L(1, 4.6, 1.2), R * 0.66], ['s', ...L(-1.5, -4.8, 0.8), R * 0.6], ['s', ...L(0, 1, 6), R * 0.55]];
    const a = L(-R - 2.5, -1.2, 2.2), b = L(0, 1, 2.9), c2 = L(R + 2.5, -0.8, 2.2);
    const air = [['c', ...a, ...b, 2.7, 2.3], ['c', ...b, ...c2, 2.3, 2.7]];
    const inside = V3(b), mouth = V3(L(-R - 4, -1.4, 2.2)), exit = V3(L(R + 4, -1, 2.2));
    const mass = solids.add(makeMass({ name, kind: 'rock', solid, air, k: 2.2, noise: 1.2, nf: 0.3, cell: 0.75, routes: [[inside, exit]] }));
    caves.push({ name, kind: 'arch', mouth, inside, exit, depth: -inside.y, radius: R, heading, mass });
  }
  // A tube down the face of the wall: in at the lip of the reef slope, out at the wall's foot.
  function wallTunnel(name, bearing) {
    const dx = Math.cos(bearing), dz = Math.sin(bearing);
    let r1 = 60, r0;
    while (floorDepth(dx * r1, dz * r1) < 57 && r1 < 230) r1++;       // the wall's foot
    for (r0 = r1; floorDepth(dx * r0, dz * r0) > 31.5 && r0 > 40;) r0--;   // back up to its lip
    r0 -= 5; r1 += 1;
    const N = 10, path = [];
    for (let i = 0; i <= N; i++) {
      const t = i / N, r = lerp(r0, r1, t), lat = Math.sin(t * Math.PI * 2) * 4.5;
      const px = dx * r - dz * lat, pz = dz * r + dx * lat;
      path.push(new THREE.Vector3(px, fyAt(px, pz) + 2.5, pz));
    }
    for (let pass = 0; pass < 2; pass++) for (let i = 1; i < N; i++) path[i].y = (path[i - 1].y + path[i].y * 2 + path[i + 1].y) / 4;
    const solid = [], air = [];
    for (let i = 0; i < N; i++) {
      const a = path[i], b = path[i + 1], flare = (j) => (j === 0 || j === N ? 3.3 : 2.7);
      air.push(['c', a.x, a.y, a.z, b.x, b.y, b.z, flare(i), flare(i + 1)]);
      if (i >= 1 && i < N - 1) solid.push(['c', a.x, a.y - 0.8, a.z, b.x, b.y - 0.8, b.z, 6.6, 6.6]);
    }
    // a window half way down, looking out over the drop
    const m = path[5], win = new THREE.Vector3(m.x + dx * 6, m.y + 7, m.z + dz * 6);
    air.push(['c', m.x, m.y, m.z, win.x, win.y, win.z, 1.9, 2.2]);
    const top = new THREE.Vector3(path[0].x - dx * 5, path[0].y + 1.5, path[0].z - dz * 5), foot = new THREE.Vector3(path[N].x + dx * 5, path[N].y + 1, path[N].z + dz * 5);
    // both mouths are carved right out through the skin of the rock, so neither can silt shut
    air.push(['c', top.x, top.y, top.z, path[0].x, path[0].y, path[0].z, 3.4, 3.2], ['c', path[N].x, path[N].y, path[N].z, foot.x, foot.y, foot.z, 3.2, 3.6]);
    const up = [...path.slice(0, 6).reverse(), top], down = [...path.slice(5), foot];
    const mass = solids.add(makeMass({ name, kind: 'rock', solid, air, k: 2.5, noise: 1.6, nf: 0.2, cell: 0.9, routes: [up, down] }));
    caves.push({ name, kind: 'tunnel', mouth: top, inside: path[4].clone(), exit: foot, window: win, path, depth: -path[4].y, radius: 2.7, bearing, mass });
  }
  // A hollow dome on the deep floor. `face` is the way its mouth looks (a bearing); `rooms` 1 or 2.
  function cavern(name, x, z, want, rooms) {
    // the mouth looks along the bearing nearest `want` where the ground outside is no higher than the floor inside
    const y0 = fyAt(x, z);
    let face = want;
    for (const off of [0, 0.2, -0.2, 0.4, -0.4, 0.6, -0.6, 0.9, -0.9, 1.2, -1.2]) {
      const a = want + off;
      if ([18, 24, 30, 36].every((r) => fyAt(x + Math.cos(a) * r, z + Math.sin(a) * r) < y0 + 1.6)) { face = a; break; }
    }
    const ux = Math.cos(face), uz = Math.sin(face);
    const L = (a, b, h) => [x + ux * a - uz * b, y0 + h, z + uz * a + ux * b];
    let solid, air, route, vent, heart, pockets;
    if (rooms === 1) {
      solid = [['e', x, y0 + 2, z, 20, 14, 20], ['s', ...L(-10, 9, 1), 12], ['s', ...L(4, -12, 0), 11]];
      air = [['e', x, y0 + 5, z, 12.5, 7, 12.5], ['c', ...L(8, 0, 4.2), ...L(27, 0, 3.6), 3.3, 3.9],
        ['c', ...L(-6, 8, 5), ...L(-16, 22, 7), 2.5, 2.5], ['c', ...L(-3, -3, 9), ...L(-4, -4, 23), 2.1, 2.4]];
      route = [L(0, 0, 5), L(8, 0, 4.2), L(30, 0, 4.5)];
      vent = L(-5, 3, 0); heart = L(0, 0, 5); pockets = [[...L(0, 0, 5), 12.5, 7, 12.5]];
    } else {
      solid = [['e', x, y0 + 3, z, 23, 15, 23], ['s', ...L(-20, 6, 1), 15], ['s', ...L(8, -16, 0), 12]];
      air = [['e', x, y0 + 6, z, 12, 8, 12], ['e', ...L(-20, 6, 4.5), 8.5, 5.5, 8.5], ['c', ...L(-8, 2, 4.5), ...L(-15, 5, 4.5), 3, 3],
        ['c', ...L(8, 0, 5), ...L(30, 0, 4.5), 3.6, 4.2], ['c', ...L(-22, 8, 7), ...L(-31, 15, 21), 2.2, 2.6]];
      route = [L(-20, 6, 4.5), L(-12, 3.5, 4.5), L(0, 0, 5.5), L(8, 0, 5), L(33, 0, 5.5)];
      vent = L(-21, 7, 0); heart = L(0, 0, 6); pockets = [[...L(0, 0, 6), 12, 8, 12], [...L(-20, 6, 4.5), 8.5, 5.5, 8.5]];
    }
    const mass = solids.add(makeMass({ name, kind: 'rock', solid, air, k: 4, noise: 1.8, nf: 0.17, cell: 0.9, routes: [route.map(V3)] }));
    const ventAt = new THREE.Vector3(vent[0], fyAt(vent[0], vent[2]) + 1.4, vent[2]);
    caves.push({ name, kind: 'cavern', mouth: V3(route[route.length - 1]), inside: V3(heart), depth: -heart[1], radius: 12, face, vent: ventAt, pockets, crystals: [], mass });
  }
  // which way the floor falls away at a point (a heading: 0 = +z)
  const downhill = (x, z) => Math.atan2(floorDepth(x + 3, z) - floorDepth(x - 3, z), floorDepth(x, z + 3) - floorDepth(x, z - 3));
  arch('Sunny Arch', -22, 42, downhill(-22, 42));
  arch('Coral Gate', 36, -28, downhill(36, -28), 5.6, 6.2, 1.9);
  arch('Old Bridge', -28, -46, downhill(-28, -46), 6.2, 5.2, 1.8);
  swimThrough('Keyhole Rock', 62, 34, downhill(62, 34) + Math.PI / 2);
  swimThrough('Hollow Stone', 20, -72, downhill(20, -72) + Math.PI / 2, 7);
  wallTunnel('The Chute', 2.62);
  cavern('Lantern Hollow', -74, 142, 4.33, 1);   // its mouth looks back along the terrace toward the foot of the Chute
  cavern('Trench Grotto', 60, 190, Math.PI, 2);

  // Icebergs: nearly all keel. `notch` 'hole' is a way straight through, 'hollow' a pocket to duck into.
  function berg(x, z, R, D, notch, heading = 0) {
    D = Math.min(D, floorDepth(x, z) - 3);
    const cs = Math.cos(heading), sn = Math.sin(heading);
    const solid = [['e', x, -1.6, z, R, 3.4, R * 0.92], ['e', x + R * 0.1, -D * 0.45, z, R * 0.72, D * 0.52, R * 0.68], ['e', x - R * 0.12, -D * 0.78, z + R * 0.1, R * 0.42, D * 0.25, R * 0.45]];
    const air = [], routes = [];
    if (notch === 'hole') {
      const y = -D * 0.36, a = [x - sn * (R + 1.5), y, z - cs * (R + 1.5)], b = [x + sn * (R + 1.5), y, z + cs * (R + 1.5)];
      air.push(['c', ...a, ...b, 2.3, 2.3]);
      routes.push([new THREE.Vector3(x, y, z), new THREE.Vector3(x + sn * (R + 3), y, z + cs * (R + 3))]);
    } else if (notch === 'hollow') {
      const y = -D * 0.3, a = [x + sn * R * 0.3, y, z + cs * R * 0.3], b = [x + sn * (R + 2), y - 0.6, z + cs * (R + 2)];
      air.push(['s', ...a, 3.1], ['c', ...a, ...b, 2.5, 3]);
      routes.push([V3(a), new THREE.Vector3(x + sn * (R + 3.5), y - 0.6, z + cs * (R + 3.5))]);
    }
    const mass = solids.add(makeMass({ name: 'iceberg', kind: 'ice', solid, air, k: 2.4, noise: 1.2, nf: 0.2, cell: 0.95, top: 0.3, routes, x, z, R, D }));
    colliders.push({ kind: 'berg', x, z, r: R, bottom: -D, notch: notch || null, mass });
  }
  berg(42, 76, 7, 14, 'hole', 0.6);
  berg(-64, 6, 6, 11);
  berg(78, -54, 8, 16, 'hollow', 2.4);
  berg(-30, -98, 7, 13);
  berg(-124, 72, 9, 18, 'hole', 1.9);
  berg(132, 58, 7, 12);
  berg(22, 152, 8, 15, 'hollow', 4.4);
  berg(-150, -112, 9, 17);
  berg(152, -128, 7.5, 13, 'hole', 0.3);
  // true when (x, z) is under or inside one of the masses (so nothing tall or solid is scattered there)
  const inMass = (x, z, margin = 1) => solids.masses.some((m) => m.kind === 'rock' && x > m.box.min.x - margin && x < m.box.max.x + margin && z > m.box.min.z - margin && z < m.box.max.z + margin);

  // ---------- the cave systems (js/cave.js): long tunnels and rooms under the reef ----------
  const GLOW_TINTS = ['#59f2ff', '#8dffb0', '#ff7de9', '#b28dff', '#ffe27a'];
  const systems = caveDefs().map((def) => solids.add(buildCave(def, floorDepth)));
  const caveLights = [];   // { x, y, z, r, g, b, k }: what glows inside, baked onto the walls around it
  let mazeArt = null;      // the Knotted Halls' landmarks (js/maze.js): placed here, drawn further down
  const mazeTrail = [];    // the lantern trail's lanterns inside the Knotted Halls: placed here (their light baked on the walls), drawn with the trail
  const ROOM_TINT = { glow: '#3fd6a6', crystal: '#8a7bff', vent: '#ff9a6a', hoard: '#d9a8ff', pool: '#8fe8ff', nook: '#ffd27a' };
  {
    const cr = mulberry32(5150), dir = new THREE.Vector3(), hit = new THREE.Vector3(), nrm = new THREE.Vector3();
    const light = (p, color, k) => caveLights.push({ x: p.x, y: p.y, z: p.z, r: color.r, g: color.g, b: color.b, k });
    const ROOM_GLOW = { crystal: ['#59f2ff', '#b28dff', '#ff7de9'], glow: ['#8dffb0', '#59f2ff', '#ffe27a'], hoard: ['#d9a8ff', '#ff9ad8'], vent: ['#ffb070', '#ff7de9'], pool: ['#8fe8ff', '#cfffff'], nook: ['#ffe27a', '#8dffb0'] };
    for (const m of systems) {
      const entry = {
        name: m.name, kind: 'system', mouth: m.mouths[0].pos.clone(), inside: m.rooms[0].pos.clone(), exit: m.mouths[m.mouths.length - 1].pos.clone(),
        depth: -m.rooms[0].pos.y, radius: m.rooms[0].radius, mass: m, length: m.length,
        rooms: m.rooms.map((r) => ({ name: r.name, kind: r.kind, pos: r.pos.clone(), radius: r.radius, floor: null })),
        airPockets: m.pockets.map((p) => ({ name: p.name, pos: p.pos.clone(), y: p.y, r: p.r })),
        exits: m.mouths.map((o) => ({ name: o.name, kind: o.kind, pos: o.pos.clone(), depth: o.depth })),
        crystals: [], glowPlants: [], vents: [], motes: [], worms: [], shellSpots: [], triangles: 0,
      };
      caves.push(entry);
      // a point on the wall, floor or roof, looking out from `c`
      const onWall = (c, dx, dy, dz, max = 30) => { dir.set(dx, dy, dz).normalize(); if (!castToWall(m, c, dir, max, hit)) return null; m.normalAt(hit.x, hit.y, hit.z, 0.3, nrm); return { pos: hit.clone(), nrm: nrm.clone() }; };
      // a point on the floor of a room, somewhere within `spread` of the way across it
      const onFloor = (room, spread) => {
        for (let tries = 0; tries < 40; tries++) {
          const a = cr() * 6.283, q = Math.sqrt(cr()) * spread, from = new THREE.Vector3(room.pos.x + Math.cos(a) * room.radii[0] * q, room.pos.y, room.pos.z + Math.sin(a) * room.radii[2] * q);
          if (m.airDist(from.x, from.y, from.z) > -0.6) continue;
          const w = onWall(from, 0, -1, 0, 14);
          if (w && w.nrm.y > 0.45) return w;
        }
        return null;
      };
      m.rooms.forEach((room, ri) => {
        const c = room.pos, tints = ROOM_GLOW[room.kind], deep = -c.y > 70;
        const f = onWall(c, 0.05, -1, 0.05);
        entry.rooms[ri].floor = f ? f.pos.clone() : c.clone();
        for (let i = 0, tries = 0, want = room.crystals ?? (room.kind === 'crystal' ? 34 : room.kind === 'hoard' ? 10 : 6); i < want && tries < 200; tries++) {
          const a = cr() * 6.283, w = onWall(c, Math.cos(a), cr() * 1.7 - 0.75, Math.sin(a), room.radius + 6);
          if (!w || w.pos.distanceTo(c) > room.radius + 5) continue;
          const col = new THREE.Color(tints[(cr() * tints.length) | 0]), size = (room.kind === 'crystal' ? 0.9 : 0.6) + cr() * 1.3;
          entry.crystals.push({ pos: w.pos, nrm: w.nrm, size, color: col });
          light(w.pos.clone().addScaledVector(w.nrm, 0.5), col, size * 1.2);
          i++;
        }
        for (let i = 0, want = room.plants ?? (room.kind === 'glow' ? 46 : room.kind === 'vent' ? 12 : room.kind === 'pool' ? 0 : 6); i < want; i++) {
          const w = onFloor(room, 0.9);
          if (!w) continue;
          const col = new THREE.Color(GLOW_TINTS[(cr() * GLOW_TINTS.length) | 0]), size = 0.6 + cr() * 1.2;
          entry.glowPlants.push({ pos: w.pos, size, color: col });
          light(w.pos.clone().setY(w.pos.y + size), col, size * 0.9);
        }
        if (room.kind === 'vent' && f) { const v = new THREE.Vector3(f.pos.x, f.pos.y + 1.4, f.pos.z); entry.vents.push(v); entry.rooms[ri].vent = v; }
        if (room.kind === 'vent' && deep) for (let i = 0; i < 14; i++) { const w = onFloor(room, 0.85); if (w) entry.worms.push(w); }
        // pearl shells: a hoard in one room, a prize at each dead end, a few along the way
        const [ones, fives] = { hoard: deep ? [6, 2] : [12, 2], nook: [0, 1], crystal: [3, 0], glow: [2, 0], vent: [2, 0], pool: [0, 0] }[room.kind];
        for (let i = 0; i < ones + fives; i++) { const w = onFloor(room, room.kind === 'hoard' ? 0.55 : 0.7); if (w) entry.shellSpots.push({ x: w.pos.x, y: w.pos.y + 0.1, z: w.pos.z, value: i < fives ? 5 : 1 }); }
      });
      // glowing specks along the passages: gold on the way to air, sea-green where air is far
      const gold = new THREE.Color('#ffd27a'), green = new THREE.Color('#4ff0d0');
      for (const n of m.nodes) {
        if (n.goal === 'exit') continue;
        for (let k = 0; k < 2; k++) {
          const a = cr() * 6.283, w = onWall(n.p, Math.cos(a), cr() * 1.6 - 0.8, Math.sin(a), 14);
          if (!w) continue;
          const col = gold.clone().lerp(green, smoothstep(12, 60, n.cost));
          entry.motes.push({ pos: w.pos.addScaledVector(w.nrm, 0.04), size: 0.5 + cr() * 0.9, color: col });
          light(w.pos, col, 0.3);
        }
      }
      for (const p of m.pockets) for (let k = 0; k < 6; k++) light(new THREE.Vector3(p.pos.x + Math.cos(k) * p.r * 0.6, p.y - 0.6, p.pos.z + Math.sin(k) * p.r * 0.6), new THREE.Color('#9fe8ff'), 2.2);
    }
    const maze = systems.find((m) => m.name === 'Knotted Halls');
    if (maze) mazeArt = { m: maze, ...dressMaze(maze, light) };
    // the lantern trail goes on inside (drawn with the trail further down): at each fork on the way to the shard, a gold
    // lantern a few metres into the right tunnel, on the floor to one side. The dead ends and the long way get none.
    if (maze) {
      const gold = new THREE.Color('#ffd27a'), down = new THREE.Vector3(0, -1, 0), side = new THREE.Vector3();
      for (const [id, to, along] of [['AH', [-36.5, -36, 94], 4.5], ['J1', [-39, -39.5, 103], 3], ['HF', [-40, -43, 111.5], 5], ['M1', [-34, -46, 115.5], 3.2]]) {
        const c = maze.named[id].p, d = new THREE.Vector3(to[0] - c.x, to[1] - c.y, to[2] - c.z).normalize();
        side.set(d.z, 0, -d.x).normalize();
        const from = c.clone().addScaledVector(d, along).addScaledVector(side, 0.9);
        if (maze.airDist(from.x, from.y, from.z) > -0.4) from.addScaledVector(side, -0.9);
        if (!castToWall(maze, from, down, 8, hit)) continue;
        mazeTrail.push({ pos: hit.clone(), scale: 0.85 });
        light(hit.clone().setY(hit.y + 1.3), gold, 1.8);
      }
    }
  }
  const caveAir = (x, y, z, margin = 0) => { for (const m of systems) if (m.inAir(x, y, z, margin)) return m; return null; };
  // ledges that stand out from the face of the wall: a flat top to rest things on, an overhang beneath
  const ledges = [];
  for (const [deg, D, len] of [[20, 36, 7], [48, 44, 6], [130, 38, 8], [172, 46, 6], [215, 35, 7], [240, 42, 8], [262, 37, 6], [322, 47, 7], [345, 39, 8], [118, 50, 6]]) {
    const a = (deg * Math.PI) / 180, dx = Math.cos(a), dz = Math.sin(a);
    let r = 60;
    while (floorDepth(dx * r, dz * r) < D && r < 200) r += 0.25;
    const x = dx * (r + 0.8), z = dz * (r + 0.8), tx = -dz, tz = dx, R = 2.6 + (deg % 7) * 0.12;
    if (systems.some((m) => m.inAir(x, -D, z, 9)) || inMass(x, z, 6)) continue;
    ledges.push(solids.add(makeMass({ name: 'ledge', kind: 'rock', solid: [['c', x - tx * len, -D - 0.6, z - tz * len, x + tx * len, -D - 0.2, z + tz * len, R, R * 0.8], ['s', x + tx * len * 0.3 + dx * 0.8, -D - 0.8, z + tz * len * 0.3 + dz * 0.8, R * 0.9]], k: 1.5, noise: 0.9, nf: 0.3, cell: 0.7, top: -D + 0.5 })));
  }

  // ---------- sea floor ----------
  // One smooth-shaded sheet, drawn as tiles so the tiles behind the camera are skipped.
  const { SIZE, SEG } = FLOOR_SHEET, TILES = 8;
  const fgeo = new THREE.PlaneGeometry(SIZE, SIZE, SEG, SEG);
  fgeo.rotateX(-Math.PI / 2);
  const fp = fgeo.attributes.position;
  for (let i = 0; i < fp.count; i++) fp.setY(i, -floorDepth(fp.getX(i), fp.getZ(i)));
  fgeo.computeVertexNormals();
  const fnor = fgeo.attributes.normal;
  const fcol = new Float32Array(fp.count * 3);
  const sand = new THREE.Color('#f3e3b4'), sand2 = new THREE.Color('#dcc890'), warm = new THREE.Color('#f6d9b0'), cool = new THREE.Color('#e3e6c2');
  const stone = new THREE.Color('#7f8ea3'), deep = new THREE.Color('#3a4868'), ooze = new THREE.Color('#2a2f4c'), c = new THREE.Color();
  const forestFloor = new THREE.Color('#6f8f5e'), meadowFloor = new THREE.Color('#b9d68f'), coralSand = new THREE.Color('#fff0d8');
  for (let i = 0; i < fp.count; i++) {
    const x = fp.getX(i), z = fp.getZ(i), d = -fp.getY(i);
    const n = fbm2(x * 0.11 + 40, z * 0.11 - 12, 3);
    const patch = fbm2(x * 0.028 - 7, z * 0.028 + 22, 2);
    c.copy(sand).lerp(sand2, n);
    c.lerp(patch > 0.5 ? warm : cool, Math.abs(patch - 0.5) * 0.9);          // broad warm and cool drifts
    c.multiplyScalar(0.95 + 0.1 * noise2(x * 0.5 + 3, z * 0.5 - 8));           // fine grain
    c.lerp(stone, smoothstep(0.06, 0.3, 1 - fnor.getY(i)) * 0.45);            // steeper ground shows more stone
    c.lerp(stone, smoothstep(13, 30, d + (n - 0.5) * 8));
    c.lerp(deep, smoothstep(30, 56, d));
    c.lerp(ooze, smoothstep(62, 92, d) * (0.6 + 0.4 * n));                   // the fine silt of the abyss
    // each kind of ground shows what grows on it: dim green under kelp, pale green in the grass, grey rubble, coral sand
    if (d < 80) {
      const fo = forestAt(x, z), me = meadowAt(x, z, d), ru = rubbleAt(x, z, d), ga = gardenAt(x, z, d);
      if (fo > 0) c.lerp(forestFloor, fo * 0.55).multiplyScalar(1 - fo * 0.2 * (0.5 + noise2(x * 0.35, z * 0.35)));
      if (me > 0) c.lerp(meadowFloor, me * 0.42);
      if (ru > 0) c.lerp(stone, ru * 0.4).multiplyScalar(1 - ru * 0.12 * noise2(x * 0.8, z * 0.8));
      if (ga > 0) c.lerp(coralSand, ga * 0.3);
    }
    fcol[i * 3] = c.r; fcol[i * 3 + 1] = c.g; fcol[i * 3 + 2] = c.b;
  }
  fgeo.setAttribute('color', new THREE.BufferAttribute(fcol, 3));
  // where a cave breaks out through the ground, the ground itself is not drawn (the cave's own rock rings the opening)
  const holes = systems.flatMap((m) => m.mouths).slice(0, 6);
  function makeFloorMat(holed) {
    const mat = addCaustics(new THREE.MeshLambertMaterial({ vertexColors: true }), time, 0.75), caustics = mat.onBeforeCompile;
    mat.onBeforeCompile = (shader) => {
      caustics(shader);
      if (holed) Object.assign(shader.uniforms, { uHoleA: { value: holes.map((h) => h.a) }, uHoleB: { value: holes.map((h) => h.b) }, uHoleR: { value: holes.map((h) => h.r + 0.4) } });
      // soft sand ripples, drawn per pixel so they stay smooth; they fade with distance and depth
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', `#include <common>\n${holed ? `uniform vec3 uHoleA[${holes.length}]; uniform vec3 uHoleB[${holes.length}]; uniform float uHoleR[${holes.length}];` : ''}`)
        .replace('#include <color_fragment>', `#include <color_fragment>
        ${holed ? `for (int i = 0; i < ${holes.length}; i++) {
          vec3 pa = vCausticPos - uHoleA[i], ba = uHoleB[i] - uHoleA[i];
          if (length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0)) < uHoleR[i]) discard;
        }` : ''}
        {
          vec2 rp = vCausticPos.xz;
          float rWarp = sin(rp.x * 0.23 + rp.y * 0.11) * 1.7 + sin(rp.y * 0.31 - rp.x * 0.17) * 1.3;
          float rPh = (rp.x * 0.62 + rp.y * 0.78) * 3.6 + rWarp * 2.2;
          float rip = sin(rPh) * (1.0 - smoothstep(0.35, 1.3, fwidth(rPh)));
          diffuseColor.rgb *= 1.0 + rip * 0.06 * smoothstep(-34.0, -14.0, vCausticPos.y);
        }`);
    };
    mat.customProgramCacheKey = () => 'floor-ripples' + (holed ? '-holes' : '');
    return mat;
  }
  const floorMat = makeFloorMat(false), floorMatHoled = makeFloorMat(true);
  floorMat.userData.inkSoft = floorMatHoled.userData.inkSoft = true;   // ink: sand: no crease lines of its own
  const chunks = [];   // { mesh, x, y, z, r, fogK (glowing things: their thinner fog), big, max, far }: hidden when the fog has swallowed them
  {
    const src = fgeo.index.array, per = SEG / TILES, row = SEG * 6;
    for (let tz = 0; tz < TILES; tz++) for (let tx = 0; tx < TILES; tx++) {
      const idx = new Uint32Array(per * per * 6);
      let k = 0;
      for (let iz = tz * per; iz < (tz + 1) * per; iz++) {
        const from = iz * row + tx * per * 6;
        idx.set(src.subarray(from, from + per * 6), k); k += per * 6;
      }
      const tile = new THREE.BufferGeometry();
      tile.setAttribute('position', fp);
      tile.setAttribute('normal', fnor);
      tile.setAttribute('color', fgeo.attributes.color);
      tile.setIndex(new THREE.BufferAttribute(idx, 1));
      const span = SIZE / TILES, cx = -SIZE / 2 + (tx + 0.5) * span, cz = -SIZE / 2 + (tz + 0.5) * span;
      let lo = Infinity, hi = -Infinity;   // the tile's own highest and lowest ground, for a tight bound
      for (let iz = tz * per; iz <= (tz + 1) * per; iz += 2) for (let ix = tx * per; ix <= (tx + 1) * per; ix += 2) { const y = fp.getY(iz * (SEG + 1) + ix); lo = Math.min(lo, y); hi = Math.max(hi, y); }
      const mid = (lo + hi) / 2, rad = Math.hypot(span * 0.7072, (hi - lo) / 2 + 1);
      tile.boundingSphere = new THREE.Sphere(new THREE.Vector3(cx, mid, cz), rad);
      const holed = holes.some((h) => Math.hypot(h.at.x - cx, h.at.z - cz) < span * 0.7072 + 9);
      const m = new THREE.Mesh(tile, holed ? floorMatHoled : floorMat);
      group.add(m);
      chunks.push({ mesh: m, x: cx, y: mid, z: cz, r: rad, big: true });
    }
  }

  // ---------- surface, seen from below ----------
  const surfMat = new THREE.ShaderMaterial({
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uTime: { value: 0 } }]),
    fog: true,
    side: THREE.DoubleSide,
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
        float c = causticPattern(vW.xz * 0.3, uTime * 1.2);
        float c2 = causticPattern(vW.zx * 0.11 + 9.0, uTime * 0.6);
        vec3 col = mix(vec3(0.42, 0.86, 0.96), vec3(1.0), clamp(c * 0.8 + c2 * 0.35, 0.0, 1.0));
        gl_FragColor = vec4(col, 1.0);
        #include <fog_fragment>
      }`,
  });
  const surface = new THREE.Mesh(new THREE.CircleGeometry(520, 48).rotateX(Math.PI / 2), surfMat);
  surface.position.y = 0;
  group.add(surface);

  // ---------- ice floes: home ----------
  // Each floe is its own rounded slab: a soft snowy lip, sides that thin toward the bottom and
  // a scalloped underside. It stays inside the old slab (radius r, top +h/2, bottom -h/2).
  const iceMat = addCaustics(new THREE.MeshLambertMaterial({ color: 0xffffff, vertexColors: true }), time, 0.4, 0.58);
  iceMat.userData.inkFlat = true;   // ink: faceted
  function buildFloe(r, h, seed, dim = 1) {
    const seg = Math.round(clamp(r * 6, 30, 56));
    const top = h / 2, bot = -h / 2;
    const bt = Math.min(0.3, h * 0.2), bb = Math.min(0.75, h * 0.34, r * 0.25);
    const prof = [[0, 0, top, 0, 0], [0.4, 0, top, 0, 0], [0.75, 0, top, 0, 0]];      // [k, add, y, zone, lump]: radius = k * R + add
    for (let k = 0; k <= 4; k++) { const a = (k / 4) * Math.PI / 2; prof.push([1, -bt + bt * Math.sin(a), top - bt + bt * Math.cos(a), 1, 0]); }
    for (let k = 1; k <= 3; k++) { const t = k / 4; prof.push([lerp(1, 0.74, Math.pow(t, 1.25)), 0, lerp(top - bt, bot + bb, t), 2, 0]); }
    for (let k = 0; k <= 5; k++) { const a = (k / 5) * Math.PI / 2; prof.push([0.74, -bb + bb * Math.cos(a), bot + bb - bb * Math.sin(a), 3, k / 5]); }
    for (const f of [0.72, 0.45, 0.2, 0]) prof.push([0.74 * f, -bb * f, bot, 4, 1]);
    const p1 = seed * 1.7, p2 = seed * 2.9, p3 = seed * 4.3;
    const rings = [], cols = [];
    const white = new THREE.Color('#ffffff'), aqua = new THREE.Color('#c4ecf9'), blue = new THREE.Color('#84d2ee'), under = new THREE.Color('#aee6f7'), cc = new THREE.Color();
    for (const [k, add, y0, zone, lumpK] of prof) {
      const ring = [];
      for (let j = 0; j < seg; j++) {
        const th = (j / seg) * Math.PI * 2;
        const wob = (Math.sin(th * 3 + p1) * 0.5 + Math.sin(th * 5 + p2) * 0.3 + Math.sin(th * 8 + p3) * 0.2);
        let rad = Math.max(0, k * r * (0.965 + 0.035 * wob) + add), y = y0;
        if (zone === 2) rad *= 1 + 0.035 * (noise2(Math.cos(th) * 2.6 + seed, Math.sin(th) * 2.6 + y * 1.3) - 0.5);
        const x = Math.cos(th) * rad, z = Math.sin(th) * rad;
        let lump = 0;
        if (lumpK > 0) {   // scallops: only ever upward, so nothing hangs below the old flat bottom
          lump = noise2(x * 0.55 + seed * 3, z * 0.55 - seed) * 0.65 + noise2(x * 1.3 - seed, z * 1.3 + 7) * 0.35;
          y += lump * lump * Math.min(0.55, h * 0.3) * lumpK;
        }
        ring.push(new THREE.Vector3(x, y, z));
        const t = (top - y) / h;
        cc.copy(white).lerp(aqua, smoothstep(0.08, 0.4, t)).lerp(blue, smoothstep(0.4, 1, t));
        if (zone >= 3) cc.lerp(under, lumpK * (0.35 + lump * 0.65));
        const dk = zone >= 3 ? lerp(1, dim, lumpK) * (dim < 1 ? 0.86 + 0.28 * noise2(x * 0.16 + seed, z * 0.16 - seed) : 1) : 1;   // a wide flat lets less light through
        cols.push(cc.r * dk, cc.g * dk, cc.b * dk);
      }
      rings.push(ring);
    }
    const g = ringMesh(rings, seg);
    g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
    // the centre rings collapse to a point: give those vertices one shared normal
    const nA = g.attributes.normal, lastRow = (prof.length - 1) * seg;
    let ax = 0, ay = 0, az = 0;
    for (let j = 0; j < seg; j++) { ax += nA.getX(lastRow + j); ay += nA.getY(lastRow + j); az += nA.getZ(lastRow + j); }
    const al = Math.hypot(ax, ay, az) || 1;
    for (let j = 0; j < seg; j++) { nA.setXYZ(j, 0, 1, 0); nA.setXYZ(lastRow + j, ax / al, ay / al, az / al); }
    return g;
  }
  const floes = [[0, 0, 9, 2.6], [15, -9, 3.6, 1.4], [-13, 11, 4.4, 1.6], [-19, -14, 2.6, 1.1], [22, 13, 3, 1.2], [4, 24, 2.2, 1]];
  // wide, thin ice flats further out: dim water under them, and no way up through them
  const flats = [[-42, 62, 14, 0.9], [72, 8, 17, 1], [-8, -74, 19, 1], [-98, -38, 15, 0.9], [112, -72, 20, 1.1], [64, 124, 16, 0.9], [-150, 40, 18, 1], [10, 205, 15, 0.9]];
  const iceChunks = [];
  for (const [list, kind] of [[floes, 'floe'], [flats, 'flat']]) for (const [x, z, r, h] of list) {
    const m = new THREE.Mesh(buildFloe(r, h, x * 0.37 + z * 0.11 + 1, kind === 'flat' ? 0.5 : 1), iceMat);
    m.position.set(x, -h * 0.5 + 0.35, z);
    m.rotation.y = rand() * 6.28;
    group.add(m);
    colliders.push({ kind, x, z, r: r * 0.95, bottom: 0.35 - h });
    iceChunks.push({ mesh: m, x, y: 0, z, r: r + 1 });
  }
  // icebergs: white at the waterline, deepening to blue down the keel
  {
    const white = new THREE.Color('#f4fcff'), aqua = new THREE.Color('#b4e6f6'), blue = new THREE.Color('#5fb9e2'), cut = new THREE.Color('#8fd8f2');
    for (const m of solids.masses) {
      if (m.kind !== 'ice') continue;
      const geo = meshMass(m, m.cell, (x, y, z, n, out) => {
        const t = clamp(-y / m.D, 0, 1), facet = noise3(x * 0.5, y * 0.5, z * 0.5);
        out.copy(white).lerp(aqua, smoothstep(0.04, 0.4, t)).lerp(blue, smoothstep(0.35, 1, t));
        out.multiplyScalar(0.86 + 0.2 * facet + 0.06 * n.y);
        if (m.airDist(x, y, z) < 0.8) out.lerp(cut, 0.6).multiplyScalar(0.8);   // the hollow is a deeper, glassier blue
      }, (x, y) => y < 0.28);
      const mesh = new THREE.Mesh(geo, iceMat);
      group.add(mesh);
      const sp = geo.boundingSphere;
      iceChunks.push({ mesh, x: sp.center.x, y: sp.center.y, z: sp.center.z, r: sp.radius, big: true });
    }
  }
  chunks.push(...iceChunks);

  // ---------- scatter helpers ----------
  // Same draws from `rand` as ever, so everything lands where it always has. The instances are
  // then split into a 5 x 5 grid of meshes (the home lagoon is the middle cell), so those out of
  // view are not drawn. A shape given as [near, far] swaps to its lighter `far` copy with distance.
  const dummy = new THREE.Object3D();
  const col = new THREE.Color();
  const CELL = 80, GRID = 7, LOD_NEAR = 22;
  const cellOf = (v) => clamp(Math.floor(v / CELL + GRID / 2), 0, GRID - 1);
  function scatter(geos, mat, count, place, fogK = 0, fixed = null) {
    const made = [];
    const list = Array.isArray(geos) ? geos : [geos];
    const buckets = new Map();
    let n = 0, tries = 0;
    const put = (x, z, which) => {
      dummy.updateMatrix();
      const gi = which === true ? 0 : which - 1;
      const key = (gi * GRID + cellOf(x)) * GRID + cellOf(z);
      let b = buckets.get(key);
      if (!b) buckets.set(key, b = { gi, mats: [], cols: [] });
      b.mats.push(dummy.matrix.clone()); b.cols.push(col.clone());
    };
    while (n < count && tries < count * 30) {
      tries++;
      const a = rand() * Math.PI * 2, r = Math.sqrt(rand()) * (WORLD.radius + 15);
      const x = Math.cos(a) * r, z = Math.sin(a) * r;
      const d = floorDepth(x, z);
      const which = place(x, z, d, dummy, col);   // true, or the 1-based index into `geos`
      if (!which) continue;
      put(x, z, which);
      n++;
    }
    if (fixed) fixed(put, dummy, col);   // extra ones placed by hand: set `dummy` and `col`, then put(x, z, which)
    for (const b of buckets.values()) {
      const [nearGeo, farGeo] = Array.isArray(list[b.gi]) ? list[b.gi] : [list[b.gi]];
      const mesh = new THREE.InstancedMesh(nearGeo, mat, b.mats.length);
      for (let i = 0; i < b.mats.length; i++) { mesh.setMatrixAt(i, b.mats[i]); mesh.setColorAt(i, b.cols[i]); }
      mesh.instanceMatrix.needsUpdate = true;
      mesh.instanceColor.needsUpdate = true;
      mesh.computeBoundingSphere();
      mesh.boundingSphere.radius += 1.5;   // room for the sway
      group.add(mesh);
      const s = mesh.boundingSphere, chunk = { mesh, x: s.center.x, y: s.center.y, z: s.center.z, r: s.radius, fogK };
      if (farGeo) {
        const far = chunk.far = new THREE.InstancedMesh(farGeo, mat, b.mats.length);
        far.instanceMatrix = mesh.instanceMatrix; far.instanceColor = mesh.instanceColor;   // one copy of the placements
        far.boundingSphere = s.clone();
        far.visible = false;
        group.add(far);
      }
      chunks.push(chunk); made.push(chunk);
    }
    return made;
  }

  const rockMat = addCaustics(new THREE.MeshLambertMaterial({ color: 0xffffff, vertexColors: true }), time, 0.5, 0.07);
  rockMat.userData.inkFlat = true;   // ink: faceted

  // ---------- the caves themselves ----------
  // Glowing crystals for the two caverns: found by walking out from the middle of each room to its wall or floor.
  {
    const cr = mulberry32(909), g = new THREE.Vector3();
    for (const cave of caves) {
      if (cave.kind !== 'cavern') continue;
      const tints = cave.depth > 75 ? ['#59f2ff', '#b28dff', '#ff7de9'] : ['#8dffb0', '#59f2ff', '#ffe27a'];
      for (const [cx, cy, cz, rx, ry, rz] of cave.pockets) {
        const want = Math.round(rx * 2.6);
        for (let i = 0, tries = 0; i < want && tries < 200; tries++) {
          const a = cr() * 6.283, up = cr() * 1.5 - 0.55, dx = Math.cos(a), dz = Math.sin(a);
          let x = cx, y = cy, z = cz, hit = 0;
          for (let s = 0; s < 60 && !hit; s++) {
            x += dx * 0.4; y += up * 0.4; z += dz * 0.4;
            if (y < fyAt(x, z) + 0.1) hit = 1; else if (cave.mass.sdf(x, y, z) < 0.05) hit = 2;
          }
          if (!hit || cave.mass.airDist(x, y, z) > 1.2) continue;   // ran out through a doorway
          const nrm = hit === 1 ? new THREE.Vector3(0, 1, 0) : gradient(cave.mass, x, y, z, g, 0.3).clone();
          if (hit === 1) y = fyAt(x, z);
          cave.crystals.push({ pos: new THREE.Vector3(x, y, z), nrm, size: 0.7 + cr() * 1.3, color: new THREE.Color(tints[(cr() * tints.length) | 0]) });
          i++;
        }
      }
    }
  }
  {
    const shallow = new THREE.Color('#93a0b0'), mid = new THREE.Color('#35415f'), abyss = new THREE.Color('#272c47');
    const blush = new THREE.Color('#d08fae'), moss = new THREE.Color('#7fc0a0');
    // tunnels and caverns carry a little more of their own light, so the crystals' glow shows on the rock around them
    const caveMat = addCaustics(new THREE.MeshLambertMaterial({ color: 0xffffff, vertexColors: true }), time, 0.5, 0.11);
    caveMat.userData.inkFlat = true;   // ink: faceted
    for (const cave of [...caves.filter((cv) => cv.kind !== 'system'), ...ledges.map((mass) => ({ mass, kind: 'arch' }))]) {
      const m = cave.mass, lit = cave.crystals || [];
      const geo = meshMass(m, m.cell, (x, y, z, n, out) => {
        const d = -y, n1 = noise3(x * 0.3, y * 0.3, z * 0.3), n2 = noise3(x * 1.1 + 7, y * 1.1, z * 1.1 - 3);
        out.copy(shallow).lerp(mid, smoothstep(14, 50, d)).lerp(abyss, smoothstep(55, 90, d));
        // warm coralline crust and green fuzz on sunlit rock
        const crust = smoothstep(0.5, 0.7, noise3(x * 0.2 + 11, y * 0.2, z * 0.2 + 3)) * (1 - smoothstep(16, 30, d));
        out.lerp(n1 > 0.5 ? blush : moss, crust * 0.55);
        out.multiplyScalar(0.76 + 0.34 * n1 + 0.1 * n2 + 0.12 * n.y);
        const a = m.airDist(x, y, z);
        if (a < 2.5) out.multiplyScalar(lerp(0.42, 1, smoothstep(-0.6, 2.5, a)));   // dark inside
        for (const c of lit) {                                                       // and lit by its crystals
          const dd = c.pos.distanceToSquared(g0.set(x, y, z));
          if (dd < 40) { const k = (c.size * 1.3) / (1 + dd * 0.55) * (1 - dd / 40); out.r += c.color.r * k; out.g += c.color.g * k; out.b += c.color.b * k; }
        }
        const peak = Math.max(out.r, out.g, out.b);
        if (peak > 1.5) out.multiplyScalar(1.5 / peak);
      }, (x, y, z) => y > fyAt(x, z) - 1.3);
      const mesh = new THREE.Mesh(geo, cave.kind === 'arch' ? rockMat : caveMat);
      group.add(mesh);
      const sp = geo.boundingSphere;
      chunks.push({ mesh, x: sp.center.x, y: sp.center.y, z: sp.center.z, r: sp.radius, big: true });
      cave.triangles = geo.index.count / 3;
    }
  }

  // (what lies inside a cave system is drawn only from inside it, or from near one of its mouths)
  const caveSeen = new Map();
  let deepIn = false;
  function lookForCaves(cp) {
    deepIn = false;
    let any = false;
    for (const m of systems) {
      let dm = 1e9;
      for (const o of m.mouths) dm = Math.min(dm, Math.hypot(cp.x - o.at.x, cp.y - o.at.y, cp.z - o.at.z));
      const inside = m.inAir(cp.x, cp.y, cp.z, 2.5);
      caveSeen.set(m, inside || dm < 36);
      any = any || inside || dm < 36;
      if (inside && dm > 30) deepIn = true;
    }
    caveSeen.set('any', any);
  }
  // the cave systems: their walls in blocks, so only the stretch around the diver is drawn
  {
    const caveWallMat = new THREE.MeshLambertMaterial({ color: 0xffffff, vertexColors: true });
    caveWallMat.userData.inkFlat = true;   // ink: faceted
    caveWallMat.onBeforeCompile = (sh) => {
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aGlow; varying vec3 vGlowC;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlowC = aGlow;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vGlowC;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vGlowC + diffuseColor.rgb * 0.06;');
    };
    caveWallMat.customProgramCacheKey = () => 'cave-wall';
    const LC = 7, lk = (i, j, k) => (i + 200) + (j + 200) * 400 + (k + 200) * 160000, grid = new Map();
    for (const l of caveLights) { const key = lk(Math.floor(l.x / LC), Math.floor(l.y / LC), Math.floor(l.z / LC)); let cell = grid.get(key); if (!cell) grid.set(key, cell = []); cell.push(l); }
    const inner = new THREE.Color('#6b7088'), innerDeep = new THREE.Color('#474a66'), outer = new THREE.Color('#5a6680'), outerDeep = new THREE.Color('#272c47');
    for (const cave of caves) {
      if (cave.kind !== 'system') continue;
      const m = cave.mass, roomTints = m.rooms.map((r) => new THREE.Color(ROOM_TINT[r.kind]));
      const geos = meshCave(m, 0.7, 22.4, (x, y, z, n, out, glow) => {
        const d = -y, n1 = noise3(x * 0.3, y * 0.3, z * 0.3), n2 = noise3(x * 1.1 + 7, y * 1.1, z * 1.1 - 3);
        if (y > fyAt(x, z) - 0.6) { out.copy(outer).lerp(outerDeep, smoothstep(40, 90, d)).multiplyScalar(0.76 + 0.34 * n1 + 0.1 * n2 + 0.12 * n.y); return; }   // the boulders round a mouth
        out.copy(inner).lerp(innerDeep, smoothstep(30, 85, d));
        out.multiplyScalar(0.66 + 0.3 * n1 + 0.12 * n2 + 0.07 * Math.sin(y * 2.4 + n1 * 7) + 0.1 * n.y);   // bands, like old layers of silt
        for (let i = 0; i < m.rooms.length; i++) { const r = m.rooms[i], q = Math.hypot(x - r.pos.x, y - r.pos.y, z - r.pos.z) / (r.radius + 4); if (q < 1) out.lerp(roomTints[i], 0.24 * (1 - q)); }
        const ci = Math.floor(x / LC), cj = Math.floor(y / LC), ck = Math.floor(z / LC);
        for (let i = ci - 1; i <= ci + 1; i++) for (let j = cj - 1; j <= cj + 1; j++) for (let k = ck - 1; k <= ck + 1; k++) {
          const cell = grid.get(lk(i, j, k));
          if (!cell) continue;
          for (const l of cell) {
            const lx = l.x - x, ly = l.y - y, lz = l.z - z, dd = lx * lx + ly * ly + lz * lz;
            if (dd >= 49) continue;
            const s = 0.5 * (l.k / (1 + dd * 0.45)) * (1 - dd / 49) * (0.4 + 0.6 * Math.max(0, (lx * n.x + ly * n.y + lz * n.z) / Math.sqrt(dd + 0.01)));
            glow.r += l.r * s; glow.g += l.g * s; glow.b += l.b * s;
          }
        }
        const peak = Math.max(glow.r, glow.g, glow.b);
        if (peak > 0.6) glow.multiplyScalar(0.6 / peak);
      }, (x, y, z) => {
        const t = y - fyAt(x, z), a = Math.abs(m.airDist(x, y, z)), pd = m.portalDist(x, y, z);
        return (a < 0.45 && (t < 0.7 || pd < 0.6)) || (Math.abs(pd) < 0.45 && t > -1);
      });
      for (const geo of geos) {
        const mesh = new THREE.Mesh(geo, caveWallMat), sp = geo.boundingSphere;
        group.add(mesh);
        const atMouth = m.mouths.some((o) => o.at.distanceTo(sp.center) < sp.radius + 12);
        chunks.push({ mesh, x: sp.center.x, y: sp.center.y, z: sp.center.z, r: sp.radius, big: true, max: atMouth ? 0 : 75, cave: atMouth ? null : m, inside: true });
        cave.triangles += geo.index.count / 3;
      }
    }
    // the still water at the top of each air pocket, seen from below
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
          gl_FragColor = vec4(mix(vec3(0.2, 0.55, 0.66), vec3(0.85, 1.0, 1.0), clamp(c, 0.0, 1.0)), 1.0);
          #include <fog_fragment>
        }`,
    });
    poolMat.uniforms.uTime = time;
    for (const m of systems) for (const p of m.pockets) {
      const mesh = new THREE.Mesh(new THREE.CircleGeometry(p.disc, 28).rotateX(Math.PI / 2), poolMat);
      mesh.position.set(p.pos.x, p.y, p.pos.z);
      group.add(mesh);
      chunks.push({ mesh, x: p.pos.x, y: p.y, z: p.pos.z, r: p.disc, big: true, max: 75, cave: m, inside: true });
    }
  }

  const V2 = (x, y) => new THREE.Vector2(x, y);
  // Leaves are lit the same from both sides (no dark back face), and may sway.
  function leafy(mat, name, sway) {
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = time;
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nuniform float uTime;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
        #ifdef USE_INSTANCING
          ${sway}
        #endif`);
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <normal_fragment_maps>', 'normal = normalize(vNormal);\n#include <normal_fragment_maps>');
    };
    mat.customProgramCacheKey = () => 'leafy-' + name;
    return mat;
  }

  // a frond: two crossed blades that twist as they rise, ruffled at the edges (the ghost kelp of the deep is made of these)
  function frond(turn, ROWS) {
    const pos = [], idx = [];
    for (let k = 0; k <= ROWS; k++) {
      const t = k / ROWS;
      const w = 0.375 * lerp(0.3, 1, smoothstep(0, 0.1, t)) * (1 - 0.9 * smoothstep(0.84, 1, t));
      const tw = turn + t * 1.5, ct = Math.cos(tw), st = Math.sin(tw);
      for (let cI = -1; cI <= 1; cI++) {
        const lx = cI * w * (1 + 0.1 * Math.sin(t * 8.5 + cI * 1.3 + turn)), lz = cI === 0 ? w * 0.28 : 0;   // ruffle, and a cupped midrib
        pos.push(lx * ct + lz * st, t, -lx * st + lz * ct);
      }
      if (k < ROWS) for (let q = 0; q < 2; q++) { const a = k * 3 + q, b = a + 1, c2 = a + 3, d = a + 4; idx.push(a, b, c2, c2, b, d); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  }
  // vents in the deep that breathe bubbles: rounded chimneys with a dark mouth
  const vents = [];
  const ventGeo = mergeColored([
    { geo: new THREE.LatheGeometry([V2(0.8, -0.72), V2(0.7, -0.4), V2(0.55, 0), V2(0.43, 0.42), V2(0.42, 0.6), V2(0.38, 0.69), V2(0.3, 0.7)], 16) },
    { geo: new THREE.LatheGeometry([V2(0.3, 0.7), V2(0.24, 0.5), V2(0, 0.3)], 16), color: '#55506a' },
  ]);
  // sixteen out in the open, spread down the depths, and one inside each cavern
  const ventQuota = [[30, 58, 5], [58, 84, 5], [84, 101, 6]];
  scatter(ventGeo, rockMat, 16, (x, z, d, o, cl) => {
    const q = ventQuota.find((v) => d >= v[0] && d < v[1]);
    if (!q || !q[2] || inMass(x, z, 3) || caveAir(x, -d + 1, z, 9) || Math.hypot(x, z) > WORLD.radius - 20 || vents.some((v) => Math.hypot(v.x - x, v.z - z) < 35)) return false;
    q[2]--;
    o.position.set(x, -d + 0.5, z); o.scale.setScalar(1 + rand()); o.rotation.set(0, 0, 0);
    cl.set('#4a4466'); vents.push(new THREE.Vector3(x, -d + 1.4, z));
    return true;
  }, 0, (put, o, cl) => {
    for (const cave of caves) {
      if (!cave.vent) continue;
      const v = cave.vent;
      o.position.set(v.x, v.y - 0.9, v.z); o.scale.setScalar(1.5); o.rotation.set(0, 0, 0);
      cl.set('#5a5480'); vents.push(v); put(v.x, v.z, true);
    }
    for (const cave of caves) for (const v of cave.vents || []) {
      o.position.set(v.x, v.y - 0.9, v.z); o.scale.setScalar(1.5); o.rotation.set(0, 0, 0);
      cl.set('#5a5480'); vents.push(v); put(v.x, v.z, true);
    }
  });

  // glowing things for the deep. They show through the dark further than anything else, but not for ever:
  // their own, thinner fog.
  const glowFog = (mat, key) => {
    const before = mat.onBeforeCompile;
    mat.onBeforeCompile = (shader, r) => {
      before?.(shader, r);
      shader.fragmentShader = shader.fragmentShader.replace('#include <fog_fragment>', `#ifdef USE_FOG
        gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, 1.0 - exp(-fogDensity * fogDensity * 0.14 * vFogDepth * vFogDepth));
      #endif`);
    };
    mat.customProgramCacheKey = () => 'glowfog-' + key;
    return mat;
  };
  const GLOW_FOG = 0.38;
  const glowGeo = (w, hgt, stalkSeg) => {
    const stalk = (r0, r1, len) => new THREE.CylinderGeometry(r0, r1, len, stalkSeg, 1, true);
    return shade(mergeColored([
      { geo: stalk(0.05, 0.08, 1.2), pos: [0, 0.6, 0], color: '#8f8f8f' },
      { geo: new THREE.SphereGeometry(0.2, w + 2, hgt + 1), pos: [0, 1.3, 0] },
      { geo: stalk(0.04, 0.06, 0.8), pos: [0.3, 0.4, 0.1], rot: [0, 0, -0.3], color: '#8f8f8f' },
      { geo: new THREE.SphereGeometry(0.14, w, hgt), pos: [0.43, 0.85, 0.1] },
      { geo: stalk(0.04, 0.06, 0.6), pos: [-0.25, 0.3, -0.2], rot: [0.3, 0, 0.3], color: '#8f8f8f' },
      { geo: new THREE.SphereGeometry(0.12, w, hgt), pos: [-0.35, 0.65, -0.3] },
    ]), soft(0.55, 1, 0, 1.1));
  };
  const glowMat = glowFog(new THREE.MeshBasicMaterial({ color: 0xffffff, vertexColors: true }), 'plant');
  scatter([[glowGeo(12, 8, 6), glowGeo(6, 4, 4)]], glowMat, 620, (x, z, d, o, cl) => {
    if (d < 34) return false;
    // groves with dark ground between them; thicker the deeper it gets
    if (fbm2(x * 0.03 + 9, z * 0.03 - 14, 2) < 0.56 - smoothstep(40, 90, d) * 0.1 && rand() < 0.86) return false;
    const s = 0.7 + rand() * 1.8;
    o.position.set(x, -d - 0.05, z);
    o.scale.setScalar(s);
    o.rotation.set(0, rand() * 6.28, 0);
    cl.set(GLOW_TINTS[(rand() * GLOW_TINTS.length) | 0]);
    return true;
  }, GLOW_FOG, (put, o, cl) => {
    // a garden of them on the floor of each cavern
    const cr = mulberry32(4242);
    for (const cave of caves) {
      if (cave.kind !== 'cavern') continue;
      for (const [cx, cy, cz, rx, , rz] of cave.pockets) for (let i = 0; i < rx * 2.2; i++) {
        const a = cr() * 6.283, r = Math.sqrt(cr()) * 0.85, x = cx + Math.cos(a) * rx * r, z = cz + Math.sin(a) * rz * r, y = fyAt(x, z);
        if (cave.mass.sdf(x, y + 1.2, z) < 0.6) continue;
        o.position.set(x, y - 0.05, z); o.scale.setScalar(0.6 + cr() * 1.3); o.rotation.set(0, cr() * 6.28, 0);
        cl.set(GLOW_TINTS[(cr() * GLOW_TINTS.length) | 0]); put(x, z, true);
      }
    }
    // gold lanterns round every mouth of a cave system, to find it by in the dark
    for (const m of systems) for (const mo of m.mouths) for (let i = 0; i < 9; i++) {
      const a = (i / 9) * 6.283 + cr(), rad = mo.r + 3.2 + cr() * 2.5;
      const x = mo.at.x + Math.cos(a) * rad, z = mo.at.z + Math.sin(a) * rad;
      let y = fyAt(x, z);
      for (let k = 0; k < 12 && m.sdf(x, y + 0.3, z) < 0.1; k++) y += 0.5;   // up onto the boulders that ring it
      if (m.inAir(x, y, z, 0.5)) continue;
      o.position.set(x, y - 0.1, z); o.scale.setScalar(1.3 + cr() * 0.9); o.rotation.set(0, cr() * 6.28, 0);
      cl.set(i % 3 ? '#ffd27a' : '#ffe9a8'); put(x, z, true);
    }
  });
  // ghost kelp: pale ribbons of light that sway in the dark and the midnight water
  const ghostMat = glowFog(leafy(new THREE.MeshBasicMaterial({ color: 0xffffff, vertexColors: true, side: THREE.DoubleSide, transparent: true, opacity: 0.8, depthWrite: false }), 'ghost', `
          float kPhase = instanceMatrix[3].x * 0.7 + instanceMatrix[3].z * 0.5;
          float kH = position.y;
          transformed.x += sin(uTime * 0.7 + kPhase + kH * 3.0) * kH * kH * 0.3;
          transformed.z += cos(uTime * 0.5 + kPhase * 1.3 + kH * 2.4) * kH * kH * 0.24;
          transformed.x *= 1.0 - kH * 0.5;
          transformed.z *= 1.0 - kH * 0.5;`), 'ghost');
  const ghostGeo = (rows) => shade(mergeColored([{ geo: frond(0, rows) }, { geo: frond(Math.PI / 2, rows) }]), (x, y) => { const k = lerp(0.28, 1.15, smoothstep(0, 1, y)); return [k, k, k]; });
  scatter([[ghostGeo(14), ghostGeo(6)]], ghostMat, 300, (x, z, d, o, cl) => {
    if (d < 47 || inMass(x, z, 1)) return false;
    if (fbm2(x * 0.026 + 60, z * 0.026 + 5, 2) < 0.54) return false;
    o.position.set(x, -d - 0.1, z);
    o.scale.set(0.8 + rand() * 0.5, 2.5 + rand() * 5.5, 0.8 + rand() * 0.5);
    o.rotation.set(0, rand() * 6.28, 0);
    cl.set(rand() < 0.5 ? '#59f2ff' : '#b28dff').lerp(new THREE.Color('#8dffb0'), rand() * 0.6);
    return true;
  }, GLOW_FOG);
  // the caverns' crystals: clusters of blunt six-sided points
  const crystalGeo = (() => {
    const spike = (len, r) => new THREE.LatheGeometry([V2(r * 0.8, 0), V2(r, len * 0.55), V2(r * 0.55, len * 0.9), V2(0, len)], 6);
    const g = mergeColored([
      { geo: spike(1.5, 0.2), flat: true },
      { geo: spike(1, 0.16), flat: true, pos: [0.2, 0, 0.05], rot: [0.1, 0.5, -0.55] },
      { geo: spike(0.85, 0.14), flat: true, pos: [-0.15, 0, 0.12], rot: [0.5, 1.4, 0.4] },
      { geo: spike(0.6, 0.12), flat: true, pos: [0, 0, -0.2], rot: [-0.6, 2.1, 0.1] },
    ]);
    // lit by the angle of each face, so the facets read without any light
    const nA = g.attributes.normal, cA = g.attributes.color, pA = g.attributes.position;
    for (let i = 0; i < nA.count; i++) { const k = 0.62 + 0.3 * nA.getX(i) + 0.25 * nA.getZ(i) + 0.3 * smoothstep(0, 1.4, pA.getY(i)); cA.setXYZ(i, k, k, k); }
    return g;
  })();
  {
    const cr2 = mulberry32(8080);
    const inCaves = scatter([[glowGeo(12, 8, 6), glowGeo(6, 4, 4)]], glowMat, 0, () => false, GLOW_FOG, (put, o, cl) => {
      for (const cave of caves) for (const gp of cave.glowPlants || []) {
        o.position.copy(gp.pos); o.position.y -= 0.05; o.scale.setScalar(gp.size); o.rotation.set(0, cr2() * 6.28, 0);
        cl.copy(gp.color); put(gp.pos.x, gp.pos.z, true);
      }
    });
    for (const ch of inCaves) { ch.max = 70; ch.cave = 'any'; ch.inside = true; }
  }
  const crystalChunks = scatter(crystalGeo, glowFog(new THREE.MeshBasicMaterial({ color: 0xffffff, vertexColors: true }), 'crystal'), 0, () => false, GLOW_FOG, (put, o, cl) => {
    const up = new THREE.Vector3(0, 1, 0);
    for (const cave of caves) for (const c of cave.crystals || []) {
      o.position.copy(c.pos).addScaledVector(c.nrm, -0.15); o.scale.setScalar(c.size);
      o.quaternion.setFromUnitVectors(up, c.nrm);
      cl.copy(c.color); put(c.pos.x, c.pos.z, true);
    }
    o.rotation.set(0, 0, 0);
  });
  for (const ch of crystalChunks) { ch.max = 85; ch.inside = true; }  // they are inside the caverns: nothing to see from far off
  // specks of living light on the walls of the cave passages
  const moteChunks = scatter(new THREE.SphereGeometry(0.07, 6, 4), glowFog(new THREE.MeshBasicMaterial({ color: 0xffffff }), 'mote'), 0, () => false, GLOW_FOG, (put, o, cl) => {
    for (const cave of caves) for (const mt of cave.motes || []) {
      o.position.copy(mt.pos); o.scale.setScalar(mt.size); o.rotation.set(0, 0, 0);
      cl.copy(mt.color); put(mt.pos.x, mt.pos.z, true);
    }
  });
  for (const ch of moteChunks) { ch.max = 60; ch.cave = 'any'; ch.inside = true; }
  // the Knotted Halls' landmarks: an anchor, stone faces, the shard's dais, a keepsake in each dead end (js/maze.js)
  if (mazeArt) {
    const stoneMat = new THREE.MeshLambertMaterial({ vertexColors: true });
    stoneMat.userData.inkFlat = true;   // ink: faceted
    stoneMat.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * 0.3;'); };
    stoneMat.customProgramCacheKey = () => 'maze-stone';
    for (const [geo, mat] of [[mazeArt.solid, stoneMat], [mazeArt.glow, glowFog(new THREE.MeshBasicMaterial({ vertexColors: true }), 'maze')]]) {
      if (!geo) continue;
      const mesh = new THREE.Mesh(geo, mat), sp = geo.boundingSphere;
      mesh.name = 'maze landmarks'; group.add(mesh);
      chunks.push({ mesh, x: sp.center.x, y: sp.center.y, z: sp.center.z, r: sp.radius, big: true, max: 75, cave: mazeArt.m, inside: true });
    }
  }

  // ---------- the living reef (js/reef.js) and the pearl shells ----------
  const reef = createReef({ group, time, floorDepth, solids, colliders, vents, gradient });
  for (const cave of caves) for (const w of cave.worms || []) { const s = 0.8 + rand() * 1.1; reef.put('worms', w.pos.x, w.pos.y - 0.05, w.pos.z, rand() * 6.28, s, s, s, '#ffffff', w.nrm); }
  const shellSys = createShells(group, time);
  {
    // [shallowest, deepest, how many, worth, how far out]: a few in the snorkel shallows, most of them deeper, the big ones in the dark
    const sr = mulberry32(4410), placed = [];
    for (const [d0, d1, count, value, rMax] of [[4, 11, 12, 1, 46], [15, 45, 40, 1, 200], [15, 45, 2, 5, 200], [45, 75, 30, 1, 230], [45, 75, 6, 5, 230], [75, 101, 22, 1, 232], [75, 101, 7, 5, 232]]) {
      for (let n = 0, tries = 0; n < count && tries < 8000; tries++) {
        const a = sr() * 6.283, r = Math.sqrt(sr()) * rMax, x = Math.cos(a) * r, z = Math.sin(a) * r, d = floorDepth(x, z);
        if (d < d0 || d >= d1 || r < 7 || reef.blocked(x, -d + 0.5, z) || placed.some((q) => (q[0] - x) ** 2 + (q[1] - z) ** 2 < 100)) continue;
        if (colliders.some((cl) => cl.kind === 'rock' && Math.hypot(cl.x - x, cl.z - z) < cl.r + 0.8)) continue;
        placed.push([x, z]); shellSys.add(x, -d + 0.12, z, value); n++;
      }
    }
    for (const cave of caves) {
      if (cave.kind === 'system') for (const sp of cave.shellSpots) shellSys.add(sp.x, sp.y, sp.z, sp.value, cave.name);
      else if (cave.kind === 'cavern') {
        const p = cave.inside;
        shellSys.add(p.x + 2.5, fyAt(p.x + 2.5, p.z + 1) + 0.12, p.z + 1, 5, cave.name);
        shellSys.add(p.x - 3, fyAt(p.x - 3, p.z - 2) + 0.12, p.z - 2, 1, cave.name);
      }
    }
  }
  for (const s of shellSys.list) reef.keepClear(s.home.x, s.home.y, s.home.z);
  // every shell can be picked up: one that landed in a crack too tight for the diver moves out toward the middle of its passage
  {
    const q = new THREE.Vector3();
    const reach = (s) => {
      for (let i = 0; i < 160; i++) {
        const a = i * 2.39996, e = Math.acos(1 - 2 * ((i * 0.618) % 1)) - Math.PI / 2, R = 0.3 + (i % 5) * 0.2;
        q.set(s.home.x + Math.cos(a) * Math.cos(e) * R, s.home.y + 0.3 + Math.sin(e) * R, s.home.z + Math.sin(a) * Math.cos(e) * R);
        if (solids.dist(q.x, q.y, q.z) < 0.6) continue;
        if (q.y < -floorDepth(q.x, q.z) + 0.6 && !systems.some((m) => m.inAir(q.x, q.y, q.z, 0.7))) continue;
        return true;
      }
      return false;
    };
    for (const s of shellSys.list) {
      if (reach(s)) continue;
      const m = systems.find((c) => c.inAir(s.home.x, s.home.y, s.home.z, 0.6));
      if (!m) continue;
      let node = m.nodes[0], bd = Infinity;
      for (const n of m.nodes) { const d = n.p.distanceToSquared(s.home); if (d < bd) { bd = d; node = n; } }
      for (let k = 0; k < 16 && !reach(s); k++) {
        s.home.addScaledVector(q.subVectors(node.p, s.home).normalize(), 0.25);
        for (let j = 0; j < 40 && m.airDist(s.home.x, s.home.y - 0.1, s.home.z) < -0.1; j++) s.home.y -= 0.1;   // and back down onto the floor
      }
      s.pos.copy(s.home);
    }
  }
  for (const ch of reef.build()) { ch.max = 84; chunks.push(ch); }   // by then the fog has all but taken them
  const kelpSpots = reef.kelpSpots;

  // ---------- the lantern trail: the way to the last echo ----------
  // A gold-ringed stone on the sand under the Berg, a little way out from where a dive starts; from it a gold lantern
  // on the floor every eight metres or so, out over the high sand to the Lantern Throat (the Knotted Halls' way in,
  // ringed with the same lanterns), and on inside, one at each fork on the way to the shard (placed with the maze above).
  // Unlit and bright, a gold mote rising off each, so they read from far off in the water. Three draw calls (the
  // lanterns, the motes, the stone); nothing to bump into.
  const trail = { start: null, lanterns: [] };
  {
    const throat = systems.find((m) => m.name === 'Knotted Halls')?.mouths.find((q) => q.name === 'Lantern Throat');
    if (throat) {
      const rocks = colliders.filter((c) => c.kind === 'rock');
      // on the floor, clear of the reef's boulders and up onto anything solid
      const seat = (x, z) => {
        for (const c of rocks) { const dx = x - c.x, dz = z - c.z, d = Math.hypot(dx, dz); if (d < c.r + 0.8) { const k = (c.r + 0.8) / (d || 1); x = c.x + dx * k; z = c.z + dz * k; } }
        let y = fyAt(x, z);
        for (let k = 0; k < 14 && solids.dist(x, y + 0.3, z) < 0.1; k++) y += 0.4;
        return new THREE.Vector3(x, y, z);
      };
      const A = new THREE.Vector3(-4, 0, 24), B = throat.at, N = 8, dx = B.x - A.x, dz = B.z - A.z, len = Math.hypot(dx, dz);
      trail.start = seat(A.x, A.z);
      for (let i = 1; i < N; i++) {
        const t = i / N, wob = Math.sin(t * Math.PI * 2) * 2.2;   // a gentle S, not a ruler line
        trail.lanterns.push({ pos: seat(A.x + dx * t + (dz / len) * wob, A.z + dz * t - (dx / len) * wob), scale: 1.6 });
      }
      for (const l of mazeTrail) trail.lanterns.push(l);
      const lanternGeo = mergeColored([
        { geo: new THREE.SphereGeometry(0.5, 9, 4), pos: [0, 0.02, 0], scale: [1, 0.4, 1], color: '#6b6690' },   // a pebble it stands in
        { geo: new THREE.CylinderGeometry(0.05, 0.08, 1.15, 5, 1, true), pos: [0, 0.6, 0], color: '#b07d22' },
        { geo: new THREE.SphereGeometry(0.34, 10, 7), pos: [0, 1.4, 0], color: '#ffbf2e' },
        { geo: new THREE.ConeGeometry(0.22, 0.26, 8), pos: [0, 1.81, 0], color: '#ffe680' },
        { geo: new THREE.TorusGeometry(0.48, 0.045, 4, 16), pos: [0, 1.4, 0], rot: [Math.PI / 2, 0, 0], color: '#ffd54a' },
      ]);
      const glowMat = (key) => glowFog(new THREE.MeshBasicMaterial({ color: 0xffffff, vertexColors: true }), key);
      // each lantern's head bobs and brightens slowly, out of step with its neighbours: a beacon, not a plant
      const lanternMat = new THREE.MeshBasicMaterial({ color: 0xffffff, vertexColors: true });
      lanternMat.onBeforeCompile = (sh) => {
        sh.uniforms.uTime = time;
        // (the colour chunk comes before the position one in the shader)
        sh.vertexShader = 'uniform float uTime;\n' + sh.vertexShader.replace('#include <color_vertex>', `#include <color_vertex>
          float lPh = fract(instanceMatrix[3].x * 0.23 + instanceMatrix[3].z * 0.41) * 6.2832;
          float lHead = step(1.0, position.y);
          float lBeat = sin(uTime * 1.9 + lPh);
          vColor.rgb *= 1.0 + lHead * (0.1 + 0.18 * lBeat);`).replace('#include <begin_vertex>', `#include <begin_vertex>
          transformed.y += lHead * lBeat * 0.1;`);
      };
      const lanterns = new THREE.InstancedMesh(lanternGeo, glowFog(lanternMat, 'trail'), trail.lanterns.length);
      const moteMat = new THREE.MeshBasicMaterial({ color: 0xfff0b8 });
      moteMat.userData.inkKind = 0;   // ink: a glow, never outlined
      moteMat.onBeforeCompile = (sh) => {
        sh.uniforms.uTime = time;
        sh.vertexShader = 'uniform float uTime;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
          float tPh = fract(instanceMatrix[3].x * 0.37 + instanceMatrix[3].z * 0.61);
          float tF = fract(uTime * 0.28 + tPh);
          transformed *= 1.0 - tF * tF;
          transformed.y += tF * 3.2;
          transformed.x += sin(tF * 7.0 + tPh * 6.28) * 0.18;`);
      };
      const motes = new THREE.InstancedMesh(new THREE.SphereGeometry(0.11, 6, 4), glowFog(moteMat, 'trailmote'), trail.lanterns.length + 1);
      const m4 = new THREE.Matrix4(), s4 = new THREE.Vector3(), q4 = new THREE.Quaternion(), p4 = new THREE.Vector3();
      trail.lanterns.forEach((l, i) => {
        lanterns.setMatrixAt(i, m4.compose(l.pos, q4.setFromAxisAngle(new THREE.Vector3(0, 1, 0), i * 1.3), s4.setScalar(l.scale)));
        motes.setMatrixAt(i, m4.compose(p4.copy(l.pos).setY(l.pos.y + 1.9 * l.scale), q4.identity(), s4.setScalar(1)));
      });
      // the stone: a rounded boulder, gold rings round it, a lantern on its top
      const stoneParts = [{ geo: new THREE.SphereGeometry(1.15, 14, 9), pos: [0, 0.55, 0], scale: [1, 0.8, 0.92], color: '#8d88b0' }];
      for (const [y, r] of [[0.35, 1.16], [0.85, 1.1]]) stoneParts.push({ geo: new THREE.TorusGeometry(r, 0.08, 5, 28), pos: [0, y, 0], rot: [Math.PI / 2, 0, 0], color: '#ffc93a' });
      stoneParts.push({ geo: new THREE.CylinderGeometry(0.05, 0.08, 0.9, 5, 1, true), pos: [0, 1.7, 0], color: '#b07d22' }, { geo: new THREE.SphereGeometry(0.38, 10, 7), pos: [0, 2.2, 0], color: '#ffbf2e' }, { geo: new THREE.ConeGeometry(0.24, 0.28, 8), pos: [0, 2.63, 0], color: '#ffe680' });
      const stoneGeo = mergeColored(stoneParts);
      {   // only the boulder's own skin is shaded, darker underneath; the rings and the lantern keep their full glow
        const sp = stoneGeo.attributes.position, sc = stoneGeo.attributes.color;
        for (let i = 0; i < sp.count; i++) if (sc.getX(i) < 0.8 && sp.getY(i) < 1.3) { const k = 0.55 + 0.4 * smoothstep(0, 1.3, sp.getY(i)); sc.setXYZ(i, sc.getX(i) * k, sc.getY(i) * k, sc.getZ(i) * k); }
      }
      const stone = new THREE.Mesh(stoneGeo, glowMat('trailstone'));
      stone.position.copy(trail.start); stone.position.y -= 0.15; stone.scale.setScalar(1.3);
      // and over the stone a soft beam of gold light, up to just under the surface: what a diver sees first on going under.
      // Gold, fading out upward, with the thin fog the other glowing things have. (Plain blending: added light turns
      // white against the bright shallows.)
      const beamH = Math.max(4, -2.2 - (trail.start.y + 1.2));
      const beamGeo = new THREE.CylinderGeometry(0.85, 1.3, beamH, 14, 1, true).translate(0, beamH / 2, 0);
      const beamMat = glowFog(new THREE.MeshBasicMaterial({ color: 0xffd65a, transparent: true, opacity: 0.8, depthWrite: false, side: THREE.DoubleSide }), 'trailbeam');
      {
        const fog = beamMat.onBeforeCompile;
        beamMat.onBeforeCompile = (sh, r) => {
          fog(sh, r);
          sh.vertexShader = 'varying float vBeamK;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
            vBeamK = pow(clamp(1.0 - position.y / ${beamH.toFixed(3)}, 0.0, 1.0), 0.9);`);
          sh.fragmentShader = 'varying float vBeamK;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
            diffuseColor.a *= vBeamK;`);
        };
      }
      const beam = new THREE.Mesh(beamGeo, beamMat);
      beam.position.copy(trail.start); beam.position.y += 1.2; beam.renderOrder = 4;
      trail.beam = beam;
      motes.setMatrixAt(trail.lanterns.length, m4.compose(p4.copy(trail.start).setY(trail.start.y + 3.5), q4.identity(), s4.setScalar(1.3)));
      lanterns.instanceMatrix.needsUpdate = true; motes.instanceMatrix.needsUpdate = true;
      for (const mesh of [lanterns, motes, stone, beam]) {
        mesh.name = 'lantern trail'; group.add(mesh);
        if (mesh.isInstancedMesh) { mesh.computeBoundingSphere(); if (mesh === motes) mesh.boundingSphere.radius += 3.5; }
        else { mesh.geometry.computeBoundingSphere(); }
        const sp = mesh.isInstancedMesh ? mesh.boundingSphere : mesh === beam ? { center: beam.position.clone().setY(beam.position.y + beamH / 2), radius: beamH / 2 + 1.3 } : { center: stone.position, radius: 2.4 * 1.3 };
        chunks.push({ mesh, x: sp.center.x, y: sp.center.y, z: sp.center.z, r: sp.radius, fogK: GLOW_FOG, inside: true });
      }
    }
  }

  // ---------- sun shafts ----------
  const rayTex = (() => {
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
  })();
  const rayMat = new THREE.MeshBasicMaterial({ map: rayTex, transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false, color: 0xdff8ff });
  const rayGeo = new THREE.PlaneGeometry(1, 1).translate(0, -0.5, 0);
  const rays = [];
  const RAY_CELL = 13;
  for (let i = 0; i < 22; i++) {
    const m = new THREE.Mesh(rayGeo, rayMat);
    m.userData = { ox: (i % 5) * RAY_CELL + rand() * 8, oz: ((i / 5) | 0) * RAY_CELL + rand() * 8, w: 1.6 + rand() * 3.2, len: 22 + rand() * 20, ph: rand() * 6.28 };
    m.renderOrder = 5;
    group.add(m); rays.push(m);
  }

  // ---------- drifting specks ----------
  const SPECKS = 520, BOX = 56;
  const sp = new Float32Array(SPECKS * 3), ss = new Float32Array(SPECKS);
  for (let i = 0; i < SPECKS; i++) { sp[i * 3] = rand() * BOX; sp[i * 3 + 1] = rand() * BOX; sp[i * 3 + 2] = rand() * BOX; ss[i] = 0.5 + rand(); }
  const sgeo = new THREE.BufferGeometry();
  sgeo.setAttribute('position', new THREE.BufferAttribute(sp, 3));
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
  specks.frustumCulled = false;
  specks.renderOrder = 6;
  group.add(specks);

  // ---------- marine snow and living sparks ----------
  // Snow: pale flecks sinking through the water, thicker the deeper you go, and bright where the lamp catches them.
  // Sparks: slow drifting points of living light, only in the dark.
  const lampU = { pos: { value: new THREE.Vector3() }, dir: { value: new THREE.Vector3(0, 0, 1) }, k: { value: 0 } };
  function drift(count, box, { size, fall, sway, additive }) {
    const p = new Float32Array(count * 3), a = new Float32Array(count * 3), cA = new Float32Array(count * 3), cc = new THREE.Color();
    for (let i = 0; i < count; i++) {
      p[i * 3] = rand() * box; p[i * 3 + 1] = rand() * box; p[i * 3 + 2] = rand() * box;
      a[i * 3] = 0.5 + rand(); a[i * 3 + 1] = rand(); a[i * 3 + 2] = rand() * 6.28;   // size, rank (thinned out by uAmount), phase
      cc.set(additive ? GLOW_TINTS[i % GLOW_TINTS.length] : '#dfeeff'); cA[i * 3] = cc.r; cA[i * 3 + 1] = cc.g; cA[i * 3 + 2] = cc.b;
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
  const snowU = drift(900, 44, { size: 0.05, fall: 0.5, sway: 0.5 });
  const sparkU = drift(300, 56, { size: 0.3, fall: -0.06, sway: 1.4, additive: true });

  const fogCol = new THREE.Color();
  const tmp = new THREE.Vector3();
  let shade01 = 0;   // 0..1: how much ice or rock is over the camera
  const DENSITY = [[0, 0.017], [15, 0.021], [45, 0.031], [75, 0.038], [100, 0.044]];
  const HEMI = [[0, 1.25], [4, 1.25], [15, 0.98], [45, 0.36], [60, 0.16], [75, 0.07], [100, 0.035]];
  const SUN = [[0, 1.5], [4, 1.5], [15, 1.05], [45, 0.14], [62, 0], [100, 0]];
  // 0..1: how much of the daylight at a point is cut off by ice flats, bergs and cave roofs
  function shadeAt(p) {
    let k = 0;
    for (const c of colliders) {
      if (c.kind !== 'flat' && c.kind !== 'floe') continue;
      const d = Math.hypot(p.x - c.x, p.z - c.z);
      if (d < c.r + 4) k = Math.max(k, (1 - smoothstep(c.r - 5, c.r + 4, d)) * (c.kind === 'flat' ? 0.55 : 0.2) * (1 - smoothstep(4, 26, -p.y)));
    }
    for (const m of solids.masses) {
      const b = m.box;
      if (p.x < b.min.x || p.x > b.max.x || p.z < b.min.z || p.z > b.max.z || p.y > b.max.y) continue;
      if (m.kind === 'ice') k = Math.max(k, 0.4 * (1 - smoothstep(m.R * 0.5, m.R + 3, Math.hypot(p.x - m.x, p.z - m.z))) * (1 - smoothstep(m.D, m.D + 14, -p.y)));
      else if (m.kind === 'cave') continue;
      else { const a = m.airDist(p.x, p.y, p.z); if (a < 1.5) k = Math.max(k, 0.8 * (1 - smoothstep(-2.5, 1.5, a))); }
    }
    return k;
  }
  // 0..1: how far into a cave system a point is (0 at a mouth and outside, 1 where no daylight reaches)
  function caveDark(p) {
    for (const m of systems) {
      if (!m.inAir(p.x, p.y, p.z, 1.2)) continue;
      let d = 1e9;
      for (const o of m.mouths) d = Math.min(d, Math.hypot(p.x - o.at.x, p.y - o.at.y, p.z - o.at.z));
      return smoothstep(1, 20, d);
    }
    return 0;
  }
  let cave01 = 0, forest01 = 0;
  const forestTint = new THREE.Color('#2f6a4a');

  // lamp: { pos, dir, k } for the diver's headlamp (k = 0 when it is off), so the snow can catch its beam
  function update(dt, camera, viewHeight, lamp, diver, ring) {
    time.value += dt;
    reef.update(dt, camera, diver, ring);
    surfMat.uniforms.uTime.value = time.value;
    const depth = clamp(-camera.position.y, 0, WORLD.maxDepth);
    waterColor(depth, fogCol);
    cave01 = lerp(cave01, caveDark(camera.position), damp(3, dt));
    forest01 = lerp(forest01, forestAt(camera.position.x, camera.position.z) * (1 - smoothstep(9, 17, camera.position.y + floorDepth(camera.position.x, camera.position.z))), damp(2, dt));
    shade01 = lerp(shade01, Math.max(shadeAt(camera.position), cave01 * 0.95, forest01 * 0.3), damp(4, dt));
    fogCol.lerp(forestTint, forest01 * 0.3).multiplyScalar(1 - cave01 * 0.86);   // green gloom among the kelp, black water in the caves
    scene.fog.color.copy(fogCol);
    scene.background.copy(fogCol);
    scene.fog.density = ramp(depth, DENSITY) * (1 + forest01 * 0.35) * (1 - cave01 * 0.25);
    const dim = 1 - shade01;
    hemi.intensity = ramp(depth, HEMI) * dim;
    sun.intensity = ramp(depth, SUN) * dim * dim;
    dome.position.copy(camera.position);
    domeMat.uniforms.uMid.value.copy(fogCol);
    waterColor(Math.max(0, depth - 20), domeMat.uniforms.uUp.value).multiplyScalar(1 - shade01 * 0.6);
    waterColor(depth + 26, domeMat.uniforms.uDown.value);
    if (cave01 > 0.01) { const kd = 1 - cave01 * 0.9; domeMat.uniforms.uUp.value.multiplyScalar(kd); domeMat.uniforms.uDown.value.multiplyScalar(kd); }
    // sun shafts follow the camera on a grid and fade with depth
    const rayFade = (1 - smoothstep(10, 34, depth)) * (1 - smoothstep(0.1, 0.5, cave01));
    rayMat.opacity = 0.17 * rayFade;
    const span = RAY_CELL * 5;
    for (const m of rays) {
      const u = m.userData;
      m.visible = rayFade > 0.01;
      if (!m.visible) continue;
      const x = camera.position.x + ((((u.ox - camera.position.x) % span) + span) % span) - span / 2;
      const z = camera.position.z + ((((u.oz - camera.position.z) % span) + span) % span) - span / 2;
      for (const c of colliders) if (c.kind === 'flat' && (x - c.x) ** 2 + (z - c.z) ** 2 < c.r * c.r) { m.visible = false; break; }   // no shafts through an ice flat
      if (!m.visible) continue;
      m.position.set(x, 0, z);
      m.scale.set(u.w * (1 + 0.25 * Math.sin(time.value * 0.7 + u.ph)), u.len, 1);
      tmp.set(camera.position.x - x, 0, camera.position.z - z);
      m.rotation.set(0, Math.atan2(tmp.x, tmp.z), 0.18 + 0.05 * Math.sin(time.value * 0.3 + u.ph));
    }
    // scenery the fog has fully swallowed is not drawn (the deep's glowing things carry further, so they stay longer),
    // and scenery a way off is drawn with its lighter copy
    // (the ground and the big masses a little longer than the small things, whose last half-percent nobody sees)
    lookForCaves(camera.position);
    const reach = 2.7 / scene.fog.density, small = 2.15 / scene.fog.density, cp = camera.position;
    const glowReach = lerp(85, 420, smoothstep(6, 30, depth));   // from the bright shallows the deep's lights are lost in the glare
    for (const ch of chunks) {
      const gap = Math.hypot(ch.x - cp.x, ch.y - cp.y, ch.z - cp.z) - ch.r;
      const limit = Math.min(ch.max || Infinity, ch.fogK ? Math.min(small / ch.fogK, glowReach) : ch.big ? reach : small);
      const seen = gap < limit && (ch.cave ? caveSeen.get(ch.cave) === true : !deepIn || ch.inside === true), near = !ch.far || gap < LOD_NEAR;
      ch.mesh.visible = seen && near;
      if (ch.far) ch.far.visible = seen && !near;
    }
    speckMat.uniforms.uCam.value.copy(camera.position);
    speckMat.uniforms.uScale.value = viewHeight;
    speckMat.uniforms.uTint.value.setRGB(1, 1, 1).lerp(fogCol, 0.25);
    if (lamp) { lampU.pos.value.copy(lamp.pos); lampU.dir.value.copy(lamp.dir); lampU.k.value = lamp.k; }
    snowU.uCam.value.copy(camera.position); snowU.uScale.value = viewHeight;
    snowU.uAmount.value = 0.12 + 0.88 * smoothstep(10, 70, depth);
    snowU.uAmbient.value = clamp(hemi.intensity / 1.25, 0, 1);
    sparkU.uCam.value.copy(camera.position); sparkU.uScale.value = viewHeight;
    sparkU.uAmount.value = smoothstep(38, 80, depth);
  }

  return {
    mapId: 'reef', landmarks: { spawn: { x: 0, y: -0.6, z: 16, yaw: 0 } },
    underside: { surface, dome },   // (js/surface.js hides these while the camera is above the water)
    update, time, kelpSpots, colliders, vents, group, caves, solids, reef, systems, mazeSpots: mazeArt ? mazeArt.spots : [], trail,
    shells: shellSys.list, shellSystem: shellSys, forests: reef.forests, habitats: reef.habitats, seeps: reef.seeps,
    kelpAround: (p) => reef.kelpAround(p),
    // the cave system whose water `p` is in, if any (margin > 0 reaches a little into the rock)
    inCave: (p, margin = 0) => caveAir(p.x, p.y, p.z, margin),
    // the height of the water's surface over `p`: the sea's, an air pocket's, or null under a cave roof with no air
    surfaceAt(p) { const m = caveAir(p.x, p.y, p.z, 0.8); if (!m) return 0; const pk = m.pocketOver(p.x, p.y, p.z); return pk ? pk.y : null; },
    get caveDark() { return cave01; },
    get deepInCave() { return deepIn; },
    isSolid: (p, margin = 0) => solids.isSolid(p, margin),
    solidDist: (p) => solids.dist(p.x, p.y, p.z),
    get shade() { return shade01; },
  };
}
