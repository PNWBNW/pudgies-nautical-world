// Waterville: the third map (chapter three). A warm, bright, shallow lagoon about 360 m across: golden sand, sea grass,
// pink, orange and lilac coral, and two small islands where cowboy penguins keep a ranch. Marlow Island in the south
// (the town, the windmill, the long pier with the Wet Barn under it), Saddle Key in the middle of the lagoon (the derby
// loops round it), three patches of tall Whisper Weed and three rocky grape flats out west and east, three coral corrals,
// snail pools in the south, the Blue Dip in the north-east, and all round the edge the floor falls away to the blue.
// Mostly 2 to 8 m; nothing the story needs is deeper than 6 m. The islands above the water are drawn by js/surface.js
// (topside); their rocky footings below it are solid here, as rock is on every map.
// y = 0 is the surface; depth in metres is -y. x runs east, z runs north.
import * as THREE from '../vendor/three.module.min.js';
import { clamp, lerp, damp, smoothstep, fbm2, noise2, mulberry32, mergeColored, addCaustics, addNoise, useNoise, CAUSTIC_GLSL } from './util.js';
import { makeMass, meshMass, createSolids, gradient, noise3 } from './solid.js';
import { createReef, createShells } from './reef.js';

export const WV_WORLD = {
  radius: 240,        // (fish keep inside the edge below; this only bounds the reef's old round test)
  shallowDepth: 12,
  maxDepth: 24,
  west: -172, east: 172, north: 172, south: -172,   // where the warm current turns you back
};
export const WV_ZONES = [
  { id: 'sunlit', name: 'Sunny shallows', at: 0 },
  { id: 'twilight', name: 'Ranch reef', at: 6 },
  { id: 'dark', name: 'Blue edge', at: 15 },
];
// The floor is one sheet of SEG x SEG cells over SIZE metres, as on the other maps (fish.js lays flatfish on it).
export const WV_SHEET = { SIZE: 400, SEG: 216 };

// ---------- the places (positions only here; js/surface.js draws what stands above the water) ----------
export const WV = {
  marlow: { x: 0, z: -58, rx: 26, rz: 17 },        // Marlow Island: the town, the windmill, Marlow Ranch
  saddle: { x: 0, z: 40, rx: 9, rz: 7 },           // Saddle Key: Hollis's porch, the snail tank, corral #2
  pier: { x0: -21, x1: -58, z: -50, w: 2.6 },      // the long pier, west from Marlow Island
  barn: { x0: -53, x1: -41, z0: -55, z1: -45, floor: 6, eave: -1.9, ridge: -0.9, water: -2.5 },   // the Wet Barn under the pier's end
  windmill: { x: 9, z: -63, h: 11 },
  corrals: [{ id: 1, x: -40, z: -92, r: 7 }, { id: 2, x: 17, z: 30, r: 6 }, { id: 3, x: 42, z: -92, r: 7, gaps: [3, 11, 19, 26, 39] }],   // ch3 part 7: (#3's gaps: the ring's steps a swell knocked loose, mended on mending day)
  // (all of every patch and flat stands well inside the blue edge, which starts falling away about 140 m out)
  weeds: [{ id: 'A', x: -120, z: 96, w: 18, h: 12, yaw: 0.5 }, { id: 'B', x: -134, z: -32, w: 18, h: 12, yaw: -0.3 }, { id: 'C', x: 124, z: 70, w: 18, h: 12, yaw: 1.1 }],
  flats: [{ id: 'A', x: -92, z: 116, r: 13 }, { id: 'B', x: -126, z: 16, r: 12 }, { id: 'C', x: 126, z: 32, r: 12 }],
  pools: [{ x: -52, z: -124, r: 9 }, { x: 40, z: -128, r: 8 }],   // the snail pools (Old Wanderer lives in the first)
  dip: { x: 118, z: 138, r: 20, floor: 24 },       // the Blue Dip
  // the derby course: a loop round Saddle Key, starting and finishing under the arch at the pier's end (clockwise)
  course: [[-56, -40], [-98, -8], [-108, 45], [-78, 96], [-18, 118], [48, 108], [96, 68], [102, 12], [70, -24], [20, -31], [-25, -31]],
  spawn: { x: -98, z: -130 },
};
const BARN = WV.barn, PIER = WV.pier;

// The derby course as a smooth closed curve: n points along it, evenly spaced (Catmull-Rom through WV.course).
function coursePoints(n) {
  const P = WV.course, m = P.length, raw = [];
  for (let i = 0; i < m; i++) for (let k = 0; k < 20; k++) {
    const t = k / 20, p0 = P[(i - 1 + m) % m], p1 = P[i], p2 = P[(i + 1) % m], p3 = P[(i + 2) % m];
    const f = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (-a + 3 * b - 3 * c + d) * t * t * t);
    raw.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]);
  }
  const acc = [0];
  for (let i = 1; i <= raw.length; i++) { const a = raw[i - 1], b = raw[i % raw.length]; acc.push(acc[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
  const L = acc[acc.length - 1], out = [];
  for (let j = 0, i = 0; j < n; j++) {
    const s = (j / n) * L;
    while (acc[i + 1] < s) i++;
    const a = raw[i], b = raw[(i + 1) % raw.length], t = (s - acc[i]) / (acc[i + 1] - acc[i] || 1);
    out.push({ x: lerp(a[0], b[0], t), z: lerp(a[1], b[1], t) });
  }
  return { pts: out, length: L };
}
// (worked out the first time it is needed, so loading this module costs nothing on the other maps)
let COURSE_ = null;
const course = () => COURSE_ || (COURSE_ = coursePoints(240));
// distance from a point to the course's middle line (coarse: the nearest of its points)
function courseDist(x, z) {
  const pts = course().pts;
  let best = 1e9;
  for (let i = 0; i < pts.length; i += 2) { const p = pts[i], d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < best) best = d; }
  return Math.sqrt(best);
}

// ---------- the shape of the lagoon ----------
const ell = (x, z, c, rx, rz, yaw = 0) => {   // how far out of an ellipse a point is (1 on its edge)
  const dx = x - c.x, dz = z - c.z, cs = Math.cos(yaw), sn = Math.sin(yaw);
  return Math.hypot((dx * cs - dz * sn) / rx, (dx * sn + dz * cs) / rz);
};
// a superellipse "radius": the lagoon is squarish, its corners rounded
const square = (x, z) => Math.pow(Math.pow(Math.abs(x), 4) + Math.pow(Math.abs(z), 4), 0.25);
function rawDepth(x, z) {
  // the lagoon: golden sand with gentle swells, 3 to 6 m
  let d = 4.3 + (fbm2(x * 0.018 + 3, z * 0.018 - 7, 3) - 0.5) * 3.2 + (noise2(x * 0.09, z * 0.09) - 0.5) * 0.5;
  // the ranch reef south of the island is a little deeper: the corrals stand in 4 to 6 m
  d = lerp(d, 5.2 + (fbm2(x * 0.05, z * 0.05 + 4, 2) - 0.5) * 1.2, smoothstep(-70, -86, z) * smoothstep(-150, -112, z) * smoothstep(90, 60, Math.abs(x)));
  // the derby lagoon: shallower and smoother along the course, 2 to 4 m
  const cd = courseDist(x, z);
  if (cd < 26) d = lerp(d, 3 + (fbm2(x * 0.04 + 9, z * 0.04, 2) - 0.5) * 1.6, smoothstep(26, 10, cd));
  // the islands rise out of shallows; Marlow's shore is rock (its footing is solid: see the masses below)
  const qm = ell(x, z, WV.marlow, WV.marlow.rx, WV.marlow.rz), qs = ell(x, z, WV.saddle, WV.saddle.rx, WV.saddle.rz);
  d = lerp(d, 1.1, smoothstep(2.0, 1.05, qm));
  d = lerp(d, 1.2, smoothstep(2.6, 1.1, qs));
  // the Whisper Weed patches: 3 to 5 m, a little hollow in the middle (keep: how much of a patch or flat is here, so
  // the blue edge below never pulls them deeper; the story is all done on the snorkel, nothing it needs below 6 m)
  let keep = 0;
  for (const w of WV.weeds) { const q = ell(x, z, w, w.w * 0.75, w.h * 0.75, w.yaw); if (q < 2) { const k = smoothstep(2, 1, q); d = lerp(d, 4.1 + 0.4 * smoothstep(1, 0, q), k); keep = Math.max(keep, k); } }
  // the grape flats: rocky, 2 to 4 m, bumpy
  for (const f of WV.flats) { const q = Math.hypot(x - f.x, z - f.z) / f.r; if (q < 1.8) { const k = smoothstep(1.8, 0.9, q); d = lerp(d, 3 + (noise2(x * 0.3, z * 0.3) - 0.5) * 1.4, k); keep = Math.max(keep, k); } }
  // the corrals: level sand, 5 m
  for (const c of WV.corrals) { const q = Math.hypot(x - c.x, z - c.z) / c.r; if (q < 2.4) d = lerp(d, c.id === 2 ? 4.2 : 5.2, smoothstep(2.4, 1.3, q)); }
  // the Wet Barn's basin, dug out under the pier's end: 6.5 m inside, sloping up all round
  {
    const cx = (BARN.x0 + BARN.x1) / 2, cz = (BARN.z0 + BARN.z1) / 2, hx = (BARN.x1 - BARN.x0) / 2, hz = (BARN.z1 - BARN.z0) / 2;
    const qx = Math.max(0, Math.abs(x - cx) - hx), qz = Math.max(0, Math.abs(z - cz) - hz), q = Math.hypot(qx, qz);
    if (q < 16) d = lerp(d, BARN.floor, smoothstep(16, 2.5, q));
    // the course wins over the basin's slope where it passes the barn's north wall (2 to 4 m all round): not inside the
    // walls, and not in front of the west door, so the way in stays deep
    if (cd < 9 && q < 16) d = lerp(d, 3 + (fbm2(x * 0.04 + 9, z * 0.04, 2) - 0.5) * 1.6, smoothstep(9, 3, cd) * smoothstep(0.5, 2.5, q) * smoothstep(3, 7, Math.hypot(x - (BARN.x0 - 1.5), z + 50)));
  }
  // the snail pools: shallow, 1.5 to 2.5 m
  for (const p of WV.pools) { const q = Math.hypot(x - p.x, z - p.z) / p.r; if (q < 1.9) d = lerp(d, 2 + (noise2(x * 0.4, z * 0.4) - 0.5) * 0.8, smoothstep(1.9, 0.9, q)); }
  // the blue edge: all round the lagoon the floor falls away to 15 to 18 m (a reef crest first in the south-west, where you arrive)
  const s = square(x, z) + (fbm2(x * 0.03 + 21, z * 0.03 - 5, 2) - 0.5) * 14;
  d = lerp(d, 16.5 + (fbm2(x * 0.04 - 3, z * 0.04 + 8, 2) - 0.5) * 3, smoothstep(140, 162, s) * (1 - keep));
  // the Blue Dip: a round bowl to 24 m
  const qd = Math.hypot(x - WV.dip.x, z - WV.dip.z) / WV.dip.r;
  if (qd < 1.6) d = Math.max(d, lerp(d, WV.dip.floor - 0.6 * qd * qd, Math.pow(smoothstep(1.6, 0.35, qd), 0.8)));
  return d;
}
// ch3 part 8: the derby's course is ridden rope to rope, so it is 2 m deep or more all the way across and a little past the
// ropes (off Marlow's north shore it shelved to 1.2 m, too shallow for a stallion), rising again to the beach outside them.
// `plainDepth` is the lagoon without that: what grows is still placed by it (so nothing else moves), then set on the floor.
const RIDE_DEPTH = 2.15;
const plainDepth = (x, z) => clamp(rawDepth(x, z), 0.8, WV_WORLD.maxDepth);
function rideDepth(x, z, d) { if (d >= RIDE_DEPTH) return d; const cd = courseDist(x, z); return cd < 13 ? lerp(d, RIDE_DEPTH, smoothstep(13, 8.6, cd)) : d; }
export function wvFloorDepth(x, z) { return rideDepth(x, z, plainDepth(x, z)); }

// How far a point is inside the swimmable area (metres; < 0 past the edge), and which way is back in.
export function wvEdge(x, z, out) {
  const dW = x - WV_WORLD.west, dE = WV_WORLD.east - x, dN = WV_WORLD.north - z, dS = z - WV_WORLD.south;
  let d = dW, nx = 1, nz = 0;
  if (dE < d) { d = dE; nx = -1; nz = 0; }
  if (dN < d) { d = dN; nx = 0; nz = -1; }
  if (dS < d) { d = dS; nx = 0; nz = 1; }
  if (out) { out.x = nx; out.z = nz; }
  return d;
}

// turquoise in the shallows, a deeper blue over the edge and in the Dip
const WATER_STOPS = [
  [0, new THREE.Color('#4fd8e2')],
  [5, new THREE.Color('#33c0db')],
  [10, new THREE.Color('#229fcf')],
  [16, new THREE.Color('#1680bf')],
  [24, new THREE.Color('#0f5f9e')],
];
export function wvWaterColor(depth, out) {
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

// A solid box (axis-aligned), for the barn's walls and roof: the same face a solid.js mass has.
function boxMass(name, x0, y0, z0, x1, y1, z1) {
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, cz = (z0 + z1) / 2, hx = Math.abs(x1 - x0) / 2, hy = Math.abs(y1 - y0) / 2, hz = Math.abs(z1 - z0) / 2;
  const box = new THREE.Box3(new THREE.Vector3(cx - hx, cy - hy, cz - hz), new THREE.Vector3(cx + hx, cy + hy, cz + hz));
  const sdf = (x, y, z) => {
    const qx = Math.abs(x - cx) - hx, qy = Math.abs(y - cy) - hy, qz = Math.abs(z - cz) - hz;
    return Math.hypot(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qy, qz), 0);
  };
  return { name, kind: 'wood', box, sphere: box.getBoundingSphere(new THREE.Sphere()), sdf, airDist: () => 1e9, air: [], solid: [], routes: [] };
}

// ---------- the Whisper Weed: how thick the fronds stand, baked once into a grid per patch (no ray casts) ----------
function bakeWeed(w) {
  const C = 0.5, ext = Math.max(w.w, w.h) * 0.75 + 4, n = Math.ceil((ext * 2) / C) + 1, grid = new Float32Array(n * n), cs = Math.cos(w.yaw), sn = Math.sin(w.yaw);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const x = w.x - ext + i * C, z = w.z - ext + j * C, dx = x - w.x, dz = z - w.z;
    const u = (dx * cs - dz * sn) / (w.w / 2), v = (dx * sn + dz * cs) / (w.h / 2);
    const q = Math.hypot(u, v) + (noise2(x * 0.35 + w.x, z * 0.35 - w.z) - 0.5) * 0.45;
    grid[j * n + i] = clamp(smoothstep(1.05, 0.55, q) * (0.75 + 0.35 * noise2(x * 0.6 - 3, z * 0.6 + 5)), 0, 1);
  }
  return { ...w, ext, n, C, grid };
}
let WEEDS_ = null;
const weeds = () => WEEDS_ || (WEEDS_ = WV.weeds.map(bakeWeed));
export function weedDensity(x, z) {
  for (const w of weeds()) {
    const gx = (x - (w.x - w.ext)) / w.C, gz = (z - (w.z - w.ext)) / w.C;
    if (gx < 0 || gz < 0 || gx >= w.n - 1 || gz >= w.n - 1) continue;
    const i = gx | 0, j = gz | 0, u = gx - i, v = gz - j, g = w.grid, n = w.n;
    return lerp(lerp(g[j * n + i], g[j * n + i + 1], u), lerp(g[(j + 1) * n + i], g[(j + 1) * n + i + 1], u), v);
  }
  return 0;
}

export function createWatervilleWorld(scene) {
  const floorDepth = plainDepth, fyAt = (x, z) => -wvFloorDepth(x, z);
  const sunk = (x, z) => { const d = plainDepth(x, z); return d - rideDepth(x, z, d); };   // ch3 part 8: (how far the ride's channel lowers the floor here: 0 but off Marlow's north shore)
  const time = { value: 0 };
  const rand = mulberry32(20261220);
  const group = new THREE.Group();
  scene.add(group);
  const chunks = [];   // { mesh, x, y, z, r, big, max }: hidden when the fog has swallowed them

  // ---------- light: warm and bright, a low golden sun ----------
  scene.fog = new THREE.FogExp2(0x4fd8e2, 0.017);
  scene.background = new THREE.Color(0x4fd8e2);
  const hemi = new THREE.HemisphereLight(0xe8fbff, 0x3a7a8a, 1.3);
  const sun = new THREE.DirectionalLight(0xffe7b8, 1.55);
  sun.position.set(-0.5, 0.8, -0.45);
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

  // ---------- sea floor: golden sand, sea-grass meadows, pink coral rubble on the reef, pale blue-grey over the edge ----------
  const meadowAt = (x, z, d) => smoothstep(0.5, 0.62, fbm2(x * 0.035 + 50, z * 0.035 - 4, 2)) * (1 - smoothstep(6, 9, d));
  const { SIZE, SEG } = WV_SHEET, TILES = 8;
  const fgeo = new THREE.PlaneGeometry(SIZE, SIZE, SEG, SEG);
  fgeo.rotateX(-Math.PI / 2);
  const fp = fgeo.attributes.position;
  for (let i = 0; i < fp.count; i++) fp.setY(i, -wvFloorDepth(fp.getX(i), fp.getZ(i)));
  fgeo.computeVertexNormals();
  const fnor = fgeo.attributes.normal, fcol = new Float32Array(fp.count * 3);
  const sandA = new THREE.Color('#f3d99c'), sandB = new THREE.Color('#fbe9be'), grassC = new THREE.Color('#b7c47c'), rubble = new THREE.Color('#efbfa6');
  const edgeC = new THREE.Color('#a8c2c8'), dipC = new THREE.Color('#7f9fb6'), rockC = new THREE.Color('#b9a98a'), wet = new THREE.Color('#d6bf88'), c = new THREE.Color();
  for (let i = 0; i < fp.count; i++) {
    const x = fp.getX(i), z = fp.getZ(i), d = -fp.getY(i);
    const n = fbm2(x * 0.12 + 40, z * 0.12 - 12, 3), patch = fbm2(x * 0.03 - 7, z * 0.03 + 22, 2);
    c.copy(sandA).lerp(sandB, n * 0.8);
    c.multiplyScalar(0.95 + 0.1 * noise2(x * 0.5 + 3, z * 0.5 - 8));
    c.lerp(grassC, meadowAt(x, z, d) * 0.55);
    c.lerp(rubble, smoothstep(0.55, 0.7, patch) * 0.35 * (1 - smoothstep(8, 12, d)));
    for (const f of WV.flats) { const q = Math.hypot(x - f.x, z - f.z) / f.r; if (q < 1.4) c.lerp(rockC, smoothstep(1.4, 0.8, q) * (0.55 + 0.3 * n)); }
    c.lerp(rockC, smoothstep(0.1, 0.3, 1 - fnor.getY(i)) * 0.6);          // steep ground is bare rock
    c.lerp(edgeC, smoothstep(9, 16, d)).lerp(dipC, smoothstep(17, 23, d));
    c.lerp(wet, smoothstep(1.6, 0.9, d) * 0.4);
    fcol[i * 3] = c.r; fcol[i * 3 + 1] = c.g; fcol[i * 3 + 2] = c.b;
  }
  fgeo.setAttribute('color', new THREE.BufferAttribute(fcol, 3));
  const nightU = { value: 0 };   // ch3 part 10: the night race (setNight): the sun's caustics on the sand fade, the surface darkens
  const raceU = { value: 0 };   // a race is on (setRace): the ripples a little softer, seen from its high camera
  const floorMat = (() => {
    const mat = addCaustics(new THREE.MeshLambertMaterial({ vertexColors: true }), time, 0.8, 0.04), caustics = mat.onBeforeCompile;
    mat.onBeforeCompile = (shader) => {
      caustics(shader);
      shader.uniforms.uNightK = nightU; shader.uniforms.uRaceK = raceU;   // ch3 part 10
      shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uNightK; uniform float uRaceK;').replace('#include <aomap_fragment>', 'totalEmissiveRadiance *= 1.0 - uNightK * 0.85;\n#include <aomap_fragment>');
      // the sand's drifts, ripples, grain and specks; they fade with depth
      useNoise(shader, `float up = smoothstep(-12.0, -2.0, vCausticPos.y), far = length(vViewPosition);
        diffuseColor.rgb = nzSand(diffuseColor.rgb, vCausticPos.xz, far, vec3(1.09, 0.97, 0.82), up * (1.0 - 0.45 * max(uNightK, uRaceK * smoothstep(11.0, 20.0, far))) * (1.0 + 0.6 * (1.0 - uRaceK) * smoothstep(6.0, 20.0, far)), up);   // (ripples softer in a race, and at night; else as clear far off as near)
        diffuseColor.rgb *= mix(vec3(1.0), vec3(0.36, 0.5, 1.05), uNightK);`);   // ch3 part 10: (the night race: the sand a moonlit blue; 1 by day)
    };
    mat.customProgramCacheKey = () => 'wv-floor';
    return mat;
  })();
  floorMat.userData.inkSoft = true;   // ink: sand: no crease lines of its own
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

  // ---------- the surface from below: a bright ripple, and straight up a window onto the warm sky ----------
  const surfMat = new THREE.ShaderMaterial({
    uniforms: { ...THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uTime: { value: 0 } }]), uNightK: nightU },   // ch3 part 10: (uNightK shared, not merged: one value)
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
      uniform float uNightK;
      varying vec3 vW;
      #include <fog_pars_fragment>
      ${CAUSTIC_GLSL}
      void main() {
        float c = causticPattern(vW.xz * 0.3, uTime * 1.0);
        float c2 = causticPattern(vW.zx * 0.11 + 9.0, uTime * 0.5);
        vec3 col = mix(vec3(0.55, 0.9, 0.92), vec3(1.0, 0.98, 0.9), clamp(c * 0.75 + c2 * 0.35, 0.0, 1.0));
        vec3 dir = normalize(vW - cameraPosition);
        float win = smoothstep(0.42, 0.7, dir.y);
        col = mix(col, vec3(1.0, 0.95, 0.82) + c * 0.08, win * 0.55);
        // (your head up at the surface, and anyone's near by, shows through it; far off only from steeper below)
        float peek = smoothstep(-1.3, -0.35, cameraPosition.y) * max(smoothstep(-0.05, 0.12, dir.y), 1.0 - smoothstep(9.0, 22.0, length(vW - cameraPosition)));
        col *= mix(vec3(1.0), vec3(0.3, 0.4, 0.66), uNightK);   // ch3 part 10: (the night race)
        gl_FragColor = vec4(col, 1.0 - max(win * 0.5, peek * 0.72));
        #include <fog_fragment>
      }`,
  });
  const surface = new THREE.Mesh(new THREE.CircleGeometry(520, 48).rotateX(Math.PI / 2), surfMat);
  group.add(surface);

  // ---------- rock you can swim round: the islands' footings, the flats' ledges, the snail pools' rims ----------
  const solids = createSolids();
  const colliders = [], look = new Map();
  const rock = (def, how = {}) => { const m = solids.add(makeMass({ kind: 'rock', k: 1.6, noise: 0.9, nf: 0.3, cell: 0.8, ...def })); look.set(m, how); return m; };
  const M = WV.marlow, K = WV.saddle;
  rock({ name: 'Marlow Island', solid: [['e', M.x, -2.2, M.z, 25, 4.2, 16.5], ['e', M.x - 7, -2.1, M.z + 5, 15, 3.8, 10], ['e', M.x + 9, -2.4, M.z - 5, 15, 4, 9.5]], top: 0.55, cell: 1.0 }, { island: true });
  rock({ name: 'Saddle Key', solid: [['e', K.x, -1.9, K.z, 9, 3.3, 7], ['e', K.x + 3, -2.1, K.z - 2, 5.5, 3, 4.5]], top: 0.45, cell: 0.8 }, { island: true });
  // low ledges on the grape flats, where the grapes grow, and the rims of the snail pools
  for (const f of WV.flats) {
    const r = mulberry32(Math.round(f.x * 7 + f.z * 13));
    for (let i = 0; i < 4; i++) {
      const a = r() * 6.283, q = f.r * (0.2 + r() * 0.6), x = f.x + Math.cos(a) * q, z = f.z + Math.sin(a) * q, y = fyAt(x, z);
      rock({ name: 'flat ledge', solid: [['e', x, y + 0.1, z, 2.2 + r() * 1.6, 0.9 + r() * 0.5, 1.6 + r()], ['e', x + 1.4, y, z + 0.8, 1.4, 0.7, 1.2]], k: 1.2, noise: 0.7, cell: 0.55 }, { flat: true });
    }
  }
  for (const p of WV.pools) {
    const r = mulberry32(Math.round(p.x * 3 - p.z * 5));
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * 6.283 + r() * 0.4, x = p.x + Math.cos(a) * p.r * 0.95, z = p.z + Math.sin(a) * p.r * 0.95, y = fyAt(x, z);
      rock({ name: 'pool rim', solid: [['e', x, y + 0.2, z, 1.6 + r(), 1.1 + r() * 0.5, 1.5 + r() * 0.8]], k: 1, noise: 0.6, cell: 0.5 }, { pool: true });
    }
  }
  const rockMat = addCaustics(new THREE.MeshLambertMaterial({ color: 0xffffff, vertexColors: true }), time, 0.6, 0.06);
  // soft patches and dimples, and faint sandy layers, nearly level, round its sides
  addNoise(rockMat, `diffuseColor.rgb = nzRock(diffuseColor.rgb, nzP, nzN, length(vViewPosition), 1.0);
    float side = 1.0 - nzN.y * nzN.y;
    if (side > 0.0) diffuseColor.rgb *= mix(vec3(1.0), vec3(1.3, 1.18, 0.98), smoothstep(0.02, 0.14, nz(vec2(dot(nzP.xz, vec2(0.012, 0.017)), nzP.y * 0.17)).g) * 0.8 * side);`);
  rockMat.userData.inkFlat = true;   // ink: faceted
  {
    const sandy = new THREE.Color('#d9c38f'), warmR = new THREE.Color('#b8957a'), grey = new THREE.Color('#9b968c'), moss = new THREE.Color('#8faa6a'), pink = new THREE.Color('#e9a3a8'), dry = new THREE.Color('#cdb48a');
    for (const m of solids.masses) {
      if (m.kind !== 'rock') continue;   // (the barn's planks and the pier's pilings are drawn with the barn)
      const how = look.get(m) || {};
      const colorFn = (x, y, z, n, out) => {
        const n1 = noise3(x * 0.3, y * 0.3, z * 0.3), n2 = noise3(x * 1.1 + 7, y * 1.1, z * 1.1 - 3);
        out.copy(warmR).lerp(grey, smoothstep(0.35, 0.65, n1));
        out.lerp(sandy, smoothstep(0.55, 0.9, n.y) * 0.6);                                 // sand settles on what faces up
        out.lerp(n1 > 0.5 ? pink : moss, smoothstep(0.5, 0.72, noise3(x * 0.2 + 11, y * 0.2, z * 0.2 + 3)) * 0.45 * Math.max(0, n.y));
        if (how.island && y > -0.4) out.copy(dry).lerp(grey, n1 * 0.5);                  // above the water: sun-dried rock
        out.multiplyScalar(0.82 + 0.26 * n1 + 0.08 * n2 + 0.08 * n.y);
      };
      const geo = meshMass(m, m.cell, colorFn, (x, y, z) => y > fyAt(x, z) - 1.0);
      if (!geo.index || geo.index.count === 0) continue;
      const mesh = new THREE.Mesh(geo, rockMat);
      group.add(mesh);
      m.mesh = mesh; m.triangles = geo.index.count / 3;
      const sp = geo.boundingSphere;
      chunks.push({ mesh, x: sp.center.x, y: sp.center.y, z: sp.center.z, r: sp.radius, big: true });
    }
  }

  // ---------- the Wet Barn: a red plank stable on the floor under the pier's end, its roof a metre under the water, its
  // eaves trapping a pocket of air; a wide door to the west, stalls along the east wall, a hay rack ----------
  const barnParts = [];
  const woodMat = addCaustics(new THREE.MeshLambertMaterial({ color: 0xffffff, vertexColors: true }), time, 0.5, 0.06);
  // grain along each plank (on a sawn end, straight across it)
  addNoise(woodMat, 'if (abs(dot(nzN, nzG)) > 0.8) nzG = nzG.yzx;\ndiffuseColor.rgb = nzWood(diffuseColor.rgb, nzP, nzG, 0.8);', 'world', true);
  woodMat.userData.inkFlat = true;   // ink: planks: hard planes
  {
    const { x0, x1, z0, z1, floor, eave, ridge } = BARN, y0 = -floor - 0.3, T = 0.3, red = '#c8574a', redD = '#a9463d', trim = '#f2ead8', roofC = '#7d6b5e';
    const solid = (n, a, b) => solids.add(boxMass(n, ...a, ...b));
    const box = (xa, ya, za, xb, yb, zb, color, row) => barnParts.push({ row, geo: new THREE.BoxGeometry(Math.abs(xb - xa), Math.abs(yb - ya), Math.abs(zb - za)), pos: [(xa + xb) / 2, (ya + yb) / 2, (za + zb) / 2], color });
    const DOOR = { z0: -52, z1: -48, top: -3.2 };
    // the walls: plank bands of two reds, white trim at the corners
    for (const [xa, xb, za, zb] of [[x0, x1, z0, z0 + T], [x0, x1, z1 - T, z1], [x1 - T, x1, z0, z1]]) {
      solid('barn wall', [xa, y0, za], [xb, eave, zb]);
      for (let y = y0, k = 0; y < eave; y += 0.6, k++) box(xa, y, za, xb, Math.min(eave, y + 0.58), zb, k % 2 ? red : redD);
    }
    // the west wall, with the big door in it
    solid('barn wall', [x0, y0, z0], [x0 + T, eave, DOOR.z0]); solid('barn wall', [x0, y0, DOOR.z1], [x0 + T, eave, z1]); solid('barn wall', [x0, DOOR.top, DOOR.z0], [x0 + T, eave, DOOR.z1]);
    for (let y = y0, k = 0; y < eave; y += 0.6, k++) {
      const top = Math.min(eave, y + 0.58), col = k % 2 ? red : redD;
      box(x0, y, z0, x0 + T, top, DOOR.z0, col, k); box(x0, y, DOOR.z1, x0 + T, top, z1, col, k);   // (k: one plank runs on past the door)
      if (y + 0.3 > DOOR.top) box(x0, Math.max(y, DOOR.top), DOOR.z0, x0 + T, top, DOOR.z1, col, k);
    }
    for (const [x, z] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1]]) box(x - 0.22, y0, z - 0.22, x + 0.22, eave + 0.1, z + 0.22, trim);
    box(x0 - 0.1, DOOR.top - 0.25, DOOR.z0 - 0.25, x0 + T + 0.1, DOOR.top, DOOR.z1 + 0.25, trim);                   // the door's lintel
    for (const z of [DOOR.z0 - 0.15, DOOR.z1 + 0.15]) box(x0 - 0.1, y0, z - 0.12, x0 + T + 0.1, DOOR.top, z + 0.12, trim);
    // the roof: two slopes from the eaves to the ridge (solid as one slab over the attic: the air is trapped under it)
    // (part 7b: its top a hair under the ridge, so a penguin floating at the top, its middle 0.3 m down, glides over the
    // roof a metre under the water as over any shallows: the barn is no wall to a snorkeller crossing it)
    solid('barn roof', [x0 - 0.6, eave, z0 - 0.6], [x1 + 0.6, ridge - 0.02, z1 + 0.6]);
    const cz = (z0 + z1) / 2, half = (z1 - z0) / 2 + 0.7, rise = ridge - eave, slope = Math.atan2(rise, half), len = Math.hypot(rise, half);
    for (const s of [-1, 1]) {
      const g = new THREE.BoxGeometry(x1 - x0 + 1.4, 0.25, len);
      barnParts.push({ geo: g, pos: [(x0 + x1) / 2, (eave + ridge) / 2 + 0.05, cz + (s * half) / 2], rot: [s * slope, 0, 0], color: roofC, grain: 0.45 });   // (one wide board: a faint grain)
    }
    for (const x of [x0, x1]) {   // the gable ends
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute([x, eave, z0, x, eave, z1, x, ridge, cz, x, eave, z1, x, eave, z0, x, ridge, cz], 3));
      g.computeVertexNormals();
      barnParts.push({ geo: g, color: red });
    }
    // inside: stalls along the east wall (low plank dividers), a hay rack of sea lettuce, a bench of brushes
    for (let k = 0; k <= 3; k++) { const z = z0 + 0.6 + k * ((z1 - z0 - 1.2) / 3); box(x1 - 3.4, y0, z - 0.1, x1 - T, -floor + 1.5, z + 0.1, trim); }
    box(x1 - 3.4, -floor + 1.3, z0 + 0.5, x1 - 3.2, -floor + 1.5, z1 - 0.5, trim);
    box(x0 + 1.2, -floor + 1.2, z1 - 1.4, x0 + 4.2, -floor + 2.6, z1 - 0.4, '#9c7b52');   // the hay rack
    for (let i = 0; i < 6; i++) barnParts.push({ geo: new THREE.SphereGeometry(0.42, 7, 5), pos: [x0 + 1.6 + i * 0.5, -floor + 2.75, z1 - 0.9], scale: [1, 0.7, 1], color: i % 2 ? '#7fc06a' : '#9ad27a', grain: false });
    box(x0 + 1.2, -floor + 0.9, z0 + 0.5, x0 + 3.8, -floor + 1.05, z0 + 1.3, '#9c7b52');   // the brush bench
    for (let i = 0; i < 3; i++) box(x0 + 1.5 + i * 0.8, -floor + 1.05, z0 + 0.7, x0 + 2.0 + i * 0.8, -floor + 1.3, z0 + 1.1, '#5e4a3a');
    // the pier's pilings round it and all along the pier (solid, thin)
    const piles = [];
    for (let x = PIER.x0 - 2; x >= PIER.x1; x -= 4) for (const s of [-1, 1]) {
      const z = PIER.z + s * (PIER.w / 2 + 0.2);
      if (x < x1 + 0.5 && x > x0 - 0.5 && z > z0 - 0.5 && z < z1 + 0.5) continue;
      const fy = fyAt(x, z) - 0.4;
      piles.push(['c', x, fy, z, x, 0.9, z, 0.2]);
      barnParts.push({ geo: new THREE.CylinderGeometry(0.2, 0.24, 0.9 - fy, 7), pos: [x, (0.9 + fy) / 2, z], color: '#8a6a4c' });
    }
    // (part 7b) the four corner posts stand in the barn's own corners, up through the roof's edge to the deck: inside
    // the roof's footprint, so the barn is one plain block at every depth and a swimmer sliding along a side goes on
    // round the corner (a post standing just off the corner made a notch with the roof that pinned them). Solid only
    // above the eaves (below them the walls are), never poking out past them
    // (ch3 part 8: the two south ones only: the north ones came up inside the derby's ropes, holding up nothing)
    for (const [x, z] of [[x0, z0], [x1, z0]]) {
      piles.push(['c', x, eave + 0.3, z, x, 0.9, z, 0.2]);
      barnParts.push({ geo: new THREE.CylinderGeometry(0.2, 0.2, 0.9 - y0, 7), pos: [x, (0.9 + y0) / 2, z], color: '#8a6a4c' });
    }
    // the pier's deck (planks across, a rail along the north side) and the platform over the barn
    for (let x = PIER.x1; x < PIER.x0; x += 0.55) box(x, 0.7, PIER.z - PIER.w / 2, x + 0.5, 0.88, PIER.z + PIER.w / 2, ((x * 1.81) | 0) % 2 ? '#b08a62' : '#a07a54');
    box(x0 - 0.5, 0.7, z0 + 1, x1 + 0.5, 0.88, PIER.z - PIER.w / 2, '#a07a54');
    for (let x = PIER.x1; x < PIER.x0; x += 4) box(x - 0.08, 0.88, PIER.z + PIER.w / 2 - 0.16, x + 0.08, 1.8, PIER.z + PIER.w / 2, '#8a6a4c');
    box(PIER.x1, 1.6, PIER.z + PIER.w / 2 - 0.14, PIER.x0, 1.72, PIER.z + PIER.w / 2, '#8a6a4c');
    // the notice board at the pier's land end (the derby's sign-up sheet goes on it later)
    box(PIER.x0 - 4.1, 0.88, PIER.z + PIER.w / 2 - 0.1, PIER.x0 - 3.9, 2.6, PIER.z + PIER.w / 2 + 0.1, '#8a6a4c');
    box(PIER.x0 - 5, 1.7, PIER.z + PIER.w / 2 - 0.06, PIER.x0 - 3, 2.8, PIER.z + PIER.w / 2 + 0.06, '#e9dcc0');
    // the derby arch: two posts standing in the water either side of the course, a beam and a row of pennants
    {
      // ch3 part 8: (just outside the ropes, was 7, on them: a rider by the rope bumped a post; and turned halfway to square
      // with the course as it crosses the line, it stood 20 degrees off)
      const OUT = 8.7, [ax, az] = WV.course[0], [bx, bz] = WV.course[1], pts = course().pts, a = pts[pts.length - 1], b = pts[1];
      const d1 = Math.hypot(bx - ax, bz - az), d2 = Math.hypot(b.x - a.x, b.z - a.z), ux = (bx - ax) / d1 + (b.x - a.x) / d2, uz = (bz - az) / d1 + (b.z - a.z) / d2, dl = Math.hypot(ux, uz), px = uz / dl, pz = -ux / dl;
      const posts = [[ax + px * OUT, az + pz * OUT], [ax - px * OUT, az - pz * OUT]];
      for (const [x, z] of posts) {
        const fy = fyAt(x, z) - 0.3;
        piles.push(['c', x, fy, z, x, 3.6, z, 0.3]);
        barnParts.push({ geo: new THREE.CylinderGeometry(0.3, 0.36, 3.6 - fy, 9), pos: [x, (3.6 + fy) / 2, z], color: '#f2ead8' });
        for (let y = fy + 0.6, k = 0; y < 3.4; y += 0.9, k++) barnParts.push({ geo: new THREE.CylinderGeometry(0.33, 0.33, 0.3, 9), pos: [x, y, z], color: k % 2 ? '#ff6a5a' : '#3a8ad0', grain: false });
      }
      const len = OUT * 2 + 0.6, mx = ax, mz = az, ry = Math.atan2(px, pz);
      barnParts.push({ geo: new THREE.BoxGeometry(0.4, 0.55, len), pos: [mx, 3.7, mz], rot: [0, ry, 0], color: '#c8574a' });
      for (let k = -7; k <= 7; k++) barnParts.push({ geo: new THREE.ConeGeometry(0.28, 0.7, 4), pos: [mx + px * k, 3.15, mz + pz * k], rot: [Math.PI, ry, 0], color: ['#ffd23f', '#ff6a5a', '#3a8ad0', '#5fe0a8'][(k + 8) % 4], grain: false });
    }
    const pm = solids.add(makeMass({ name: 'pier pilings', kind: 'wood', solid: piles, k: 0.05 }));
    look.set(pm, { pier: true });
  }
  const barnGeo = mergeColored(barnParts, true);
  const barnMesh = new THREE.Mesh(barnGeo, woodMat);
  group.add(barnMesh);
  chunks.push({ mesh: barnMesh, x: barnGeo.boundingSphere.center.x, y: barnGeo.boundingSphere.center.y, z: barnGeo.boundingSphere.center.z, r: barnGeo.boundingSphere.radius, big: true });
  const inBarn = (p, m = 0) => p.x > BARN.x0 + 0.3 - m && p.x < BARN.x1 - 0.3 + m && p.z > BARN.z0 + 0.3 - m && p.z < BARN.z1 - 0.3 + m && p.y > -BARN.floor - 1 && p.y < BARN.ridge;
  // the air pocket's water line, silver from below
  const poolMat = new THREE.ShaderMaterial({
    uniforms: { uTime: time }, transparent: true, side: THREE.DoubleSide, depthWrite: false,
    vertexShader: 'varying vec3 vW; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform float uTime; varying vec3 vW; ${CAUSTIC_GLSL}
      void main() { float c = causticPattern(vW.xz * 0.9, uTime * 0.8); gl_FragColor = vec4(mix(vec3(0.78, 0.94, 0.98), vec3(1.0), c * 0.6), 0.55 + c * 0.2);
        #include <colorspace_fragment>
      }`,
  });
  poolMat.userData.inkKind = 0;   // ink: no lines across the water line
  const pocketMesh = new THREE.Mesh(new THREE.PlaneGeometry(BARN.x1 - BARN.x0 - 0.6, BARN.z1 - BARN.z0 - 0.6).rotateX(-Math.PI / 2), poolMat);
  pocketMesh.position.set((BARN.x0 + BARN.x1) / 2, BARN.water, (BARN.z0 + BARN.z1) / 2);
  pocketMesh.renderOrder = 4;
  group.add(pocketMesh);

  // ---------- the living floor: the reef's plants and creatures, in warm-water colours (js/reef.js) ----------
  const COURSE = course(), WEEDS = weeds();
  const forests = WEEDS.map((w) => ({ name: 'Whisper Weed ' + w.id, x: w.x, z: w.z, r: Math.max(w.w, w.h) * 0.55 }));
  const vents = [];
  const reef = createReef({ group, time, floorDepth: wvFloorDepth, solids, colliders, vents, gradient, bare: true, forests, forestAt: weedDensity });
  const blocked = reef.blocked, tc = new THREE.Color(), tn = new THREE.Vector3();
  const up = (x, z, k = 1) => tn.set((floorDepth(x + 1, z) - floorDepth(x - 1, z)) * 0.5 * k, 1, (floorDepth(x, z + 1) - floorDepth(x, z - 1)) * 0.5 * k).normalize().clone();
  const inside = (x, z, m = 4) => wvEdge(x, z) > -m;
  const pick = (r, list) => list[(r() * list.length) | 0];
  const sample = (r) => ({ x: lerp(WV_WORLD.west - 6, WV_WORLD.east + 6, r()), z: lerp(WV_WORLD.south - 6, WV_WORLD.north + 6, r()) });
  const kelpSpots = reef.kelpSpots, habitats = reef.habitats;
  const onCourse = (x, z, m = 5) => courseDist(x, z) < m;   // the course itself stays clear of anything a rider would hit
  const nearBarn = (x, z, m = 2) => x > BARN.x0 - m && x < BARN.x1 + m && z > BARN.z0 - m && z < BARN.z1 + m;
  const keepOut = (x, z) => nearBarn(x, z, 2.5) || (x < PIER.x0 + 2 && x > PIER.x1 - 2 && Math.abs(z - PIER.z) < 3.5);
  const put = (name, x, y, z, ry, sx, sy, sz, color, upv) => reef.put(name, x, y + sunk(x, z), z, ry, sx, sy, sz, color, upv);   // ch3 part 8: (+ sunk: on the floor as it is)
  // boulders, rocks and pebbles
  {
    const r = mulberry32(1301), bigRocks = [];
    const rockTint = (d) => tc.set(pick(r, ['#c9b08c', '#b9a283', '#d2bb96', '#a99a86'])).lerp(new THREE.Color('#7f98a8'), smoothstep(10, 22, d)).offsetHSL(0, 0, (r() - 0.5) * 0.08);
    for (let i = 0, n = 0; n < 260 && i < 20000; i++) {
      const { x, z } = sample(r), d = floorDepth(x, z);
      if (d < 1.6 || !inside(x, z, 8) || r() > 0.2 + 0.8 * smoothstep(0.56, 0.68, fbm2(x * 0.026 - 31, z * 0.026 + 17, 2)) || blocked(x, -d + 0.5, z) || keepOut(x, z) || onCourse(x, z, 7)) continue;
      const big = r() < 0.22 && d > 3.2, s = big ? 1.5 + r() * 2 : 0.4 + r() * 1.1;
      if (big && up(x, z).y < 0.85) continue;
      const deep = big && onCourse(x, z, 12) ? 1.7 : 0;   // ch3 part 8: (one by the ropes sits deeper in the sand, clear under a ridden stallion)
      const at = put(big ? 'rockL' : 'rockS', x, -d + s * 0.25 - deep, z, r() * 6.283, s * (0.8 + r() * 0.6), s * (0.5 + r() * 0.5), s * (0.8 + r() * 0.6), rockTint(d), new THREE.Vector3(r() - 0.5, 1.2, r() - 0.5).normalize());
      if (big) { colliders.push({ kind: 'rock', x, y: -d + s * 0.25 - deep, z, r: s * 0.82, boulder: true }); bigRocks.push(at); if (r() < 0.3) habitats.push({ kind: 'reef', x, y: -d + s + 1, z, r: s + 3 }); }
      n++;
    }
    reef.solidRocks(bigRocks);
    for (let i = 0, n = 0; n < 700 && i < 30000; i++) {
      const { x, z } = sample(r), d = floorDepth(x, z);
      if (d < 0.9 || !inside(x, z, 6) || r() > 0.25 + 0.6 * smoothstep(0.5, 0.65, fbm2(x * 0.05 + 4, z * 0.05 - 9, 2)) || blocked(x, -d + 0.3, z) || keepOut(x, z)) continue;
      const s = 0.8 + r() * 1.5;
      put(r() < 0.7 ? 'pebbles' : 'rubble', x, -d, z, r() * 6.283, s, s * (0.7 + r() * 0.4), s, tc.set('#efe0c0').lerp(new THREE.Color('#9fb2b8'), smoothstep(10, 20, d) * 0.7).offsetHSL(0, 0, (r() - 0.5) * 0.1), up(x, z));
      n++;
    }
    // the grape flats: flat rocks, sea lettuce and crust in a ring round each (the grapes themselves come later)
    for (const f of WV.flats) {
      for (let i = 0; i < 44; i++) {
        const a = r() * 6.283, q = Math.sqrt(r()) * f.r * 1.15, x = f.x + Math.cos(a) * q, z = f.z + Math.sin(a) * q, d = floorDepth(x, z);
        if (blocked(x, -d + 0.4, z)) continue;
        const s = 0.6 + r() * 0.9, k = r();
        if (k < 0.45) put('rockS', x, -d + 0.1, z, r() * 6.283, s * 1.6, s * 0.45, s * 1.4, tc.set(pick(r, ['#b9a98a', '#a8987c', '#c4b394'])), up(x, z));
        else if (k < 0.75) put('lettuce', x, -d, z, r() * 6.283, s * 0.8, s * 0.7, s * 0.8, tc.set(pick(r, ['#9ad27a', '#b9dc6a', '#7fc06a'])), up(x, z));
        else put('encrust', x, -d, z, r() * 6.283, s * 0.7, s * 0.4, s * 0.7, tc.set(pick(r, ['#ff9ab8', '#ffb37a', '#c59be8'])), up(x, z));
      }
      habitats.push({ kind: 'reef', x: f.x, y: -floorDepth(f.x, f.z) + 2, z: f.z, r: f.r });
    }
  }
  // the Whisper Weed: tall golden-green fronds right up to the surface, thickest in the middle of each patch
  {
    const r = mulberry32(4501);
    for (const w of WEEDS) {
      const want = Math.round(w.w * w.h * 0.62);
      for (let i = 0, n = 0; n < want && i < want * 8; i++) {
        const x = w.x + (r() - 0.5) * w.w * 1.5, z = w.z + (r() - 0.5) * w.w * 1.5, k = weedDensity(x, z), d = floorDepth(x, z);
        if (k <= 0.05 || r() > k * 1.2) continue;
        const h = d - 0.15 + r() * 0.3, name = h < 6.5 ? 'kelpS' : 'kelpM', unit = name === 'kelpS' ? 6 : 11, wd = 0.75 + r() * 0.4;
        put(name, x, -d - 0.1, z, r() * 6.283, wd, h / unit, wd, tc.set(pick(r, ['#8aa83a', '#a3a744', '#7c9a3c', '#b0a24a', '#93b048'])).offsetHSL((r() - 0.5) * 0.03, (r() - 0.5) * 0.1, (r() - 0.5) * 0.08));
        kelpSpots.push({ x, z, top: -d + h });
        n++;
      }
      // at the fringe: ribbon weed and sea grass
      for (let i = 0; i < 70; i++) {
        const a = r() * 6.283, q = (0.55 + r() * 0.5) * Math.max(w.w, w.h) * 0.75, x = w.x + Math.cos(a) * q, z = w.z + Math.sin(a) * q, d = floorDepth(x, z);
        if (blocked(x, -d + 0.4, z)) continue;
        const s = 0.7 + r() * 0.7;
        if (r() < 0.5) put('ribbon', x, -d - 0.05, z, r() * 6.283, s, s, s, tc.set(pick(r, ['#8aa83a', '#a6b04c', '#6f9a44'])));
        else put('grass', x, -d - 0.05, z, r() * 6.283, 1 + r(), 0.7 + r(), 1 + r(), tc.set('#9cb05a').lerp(new THREE.Color('#6f9a50'), r()));
      }
      habitats.push({ kind: 'forest', x: w.x, y: -floorDepth(w.x, w.z) + 2, z: w.z, r: Math.max(w.w, w.h) * 0.45 });
    }
  }
  // the coral corrals: rings of branching coral, a gap for the kelp-rope gate; and coral gardens on the ranch reef,
  // round Saddle Key and along the reef crest in the south-west, in pink, orange and lilac
  const gapCorals = {};   // ch3 part 7: corral id -> per gap, the ring's corals there (reef.hideable handles)
  {
    const r = mulberry32(5602);
    for (const cr of WV.corrals) {
      const gate = cr.id === 1 ? Math.PI / 2 : cr.id === 2 ? Math.PI : -Math.PI / 2;   // (#1 opens north to the pier, #3 north too, #2 west)
      const N = Math.round(cr.r * 6.2);
      for (let i = 0; i < N; i++) {
        const a = (i / N) * 6.283;
        if (Math.abs(Math.atan2(Math.sin(a - gate), Math.cos(a - gate))) < 0.28) continue;
        // ch3 part 7: corral #3's gaps: the ring's corals there are drawn as always, and js/mend.js takes them away only
        // on mending day (reef.hide), giving each gap's back as its piece is set
        const gap = cr.gaps ? cr.gaps.findIndex((g) => Math.abs(i - g) <= 1) : -1;
        for (let k = 0; k < 2; k++) {
          const q = cr.r + (r() - 0.5) * 0.9, x = cr.x + Math.cos(a + (r() - 0.5) * 0.06) * q, z = cr.z + Math.sin(a) * q, d = floorDepth(x, z);
          const name = k ? 'staghorn' : pick(r, ['staghorn', 'staghorn', 'pillar', 'tubes']);
          reef.coral(name, x, -d, z, r, 1.25 + r() * 0.4);
          if (gap >= 0) (gapCorals[cr.id] ||= cr.gaps.map(() => []))[gap].push(reef.hideable(name, reef.T[name].n - 1));
        }
      }
      habitats.push({ kind: 'reef', x: cr.x, y: -floorDepth(cr.x, cr.z) + 2, z: cr.z, r: cr.r + 2 });
    }
    const gardens = [[-90, -108, 22], [-60, -78, 14], [70, -78, 16], [-30, 52, 12], [26, 58, 12], [-120, -140, 16], [100, -120, 18], [60, 140, 14], [-40, 150, 14]];
    const KINDS = ['brain', 'table', 'fan', 'soft', 'staghorn', 'tubes', 'anemone', 'mushroom', 'encrust'];
    for (const [gx, gz, gr] of gardens) {
      const want = Math.round(gr * gr * 0.35);
      for (let i = 0; i < want; i++) {
        const a = r() * 6.283, q = Math.sqrt(r()) * gr, x = gx + Math.cos(a) * q, z = gz + Math.sin(a) * q, d = floorDepth(x, z);
        if (d < 1.4 || blocked(x, -d + 0.4, z) || keepOut(x, z) || onCourse(x, z, 6)) continue;
        reef.coral(pick(r, KINDS), x, -d + sunk(x, z), z, r, 0.9 + r() * 0.5, up(x, z, 0.6));
      }
      habitats.push({ kind: 'reef', x: gx, y: -floorDepth(gx, gz) + 2, z: gz, r: gr * 0.8 });
    }
    // single coral heads scattered over the sand (and the course's markers: coral heads beside it)
    for (let i = 0, n = 0; n < 240 && i < 9000; i++) {
      const { x, z } = sample(r), d = floorDepth(x, z);
      if (d < 1.6 || d > 14 || !inside(x, z, 8) || blocked(x, -d + 0.4, z) || keepOut(x, z) || onCourse(x, z, 6)) continue;
      reef.coral(pick(r, KINDS), x, -d + sunk(x, z), z, r, 0.8 + r() * 0.6, up(x, z, 0.6)); n++;
    }
    // sea stars, urchins and cucumbers (on the sand as it is drawn: between its corners it can lie a few centimetres
    // over the true depth, enough to swallow a star)
    const lift = (x, z) => {
      const gx = (x + SIZE / 2) / (SIZE / SEG), gz = (z + SIZE / 2) / (SIZE / SEG), i = Math.floor(gx), j = Math.floor(gz), u = gx - i, w = gz - j, Y = (a, b) => fp.getY(b * (SEG + 1) + a);
      const y = u + w <= 1 ? Y(i, j) + u * (Y(i + 1, j) - Y(i, j)) + w * (Y(i, j + 1) - Y(i, j)) : Y(i + 1, j + 1) + (1 - u) * (Y(i, j + 1) - Y(i + 1, j + 1)) + (1 - w) * (Y(i + 1, j) - Y(i + 1, j + 1));
      return clamp(y + floorDepth(x, z) - sunk(x, z), 0, 0.25);
    };
    for (let i = 0, n = 0; n < 220 && i < 9000; i++) {
      const { x, z } = sample(r), d = floorDepth(x, z);
      if (d < 1 || !inside(x, z, 6) || blocked(x, -d + 0.3, z) || keepOut(x, z)) continue;
      const s = (0.6 + r() * 0.8) * 0.5, k = r();
      if (k < 0.5) put('star', x, -d + 0.02 + lift(x, z), z, r() * 6.283, s, s, s, pick(r, ['#ff7a5c', '#ffb44a', '#e8607a', '#ff9e6e', '#c77adf']), up(x, z));
      else if (k < 0.8) put('urchin', x, -d + lift(x, z), z, 0, 0.42, 0.42, 0.42, pick(r, ['#5a3a6a', '#3e2e58', '#7a3a5a']));
      else put('cucumber', x, -d + lift(x, z), z, r() * 6.283, s * 1.4, s * 1.4, s * 1.4, pick(r, ['#c9885a', '#e0a06a', '#9a6a4a']), up(x, z));
      n++;
    }
  }
  // sea grass meadows in the shallows
  {
    const r = mulberry32(6703);
    for (let i = 0, n = 0; n < 2200 && i < 40000; i++) {
      const { x, z } = sample(r), d = floorDepth(x, z);
      if (d < 1.2 || d > 8 || !inside(x, z, 6) || r() > meadowAt(x, z, d) || keepOut(x, z) || blocked(x, -d + 0.3, z)) continue;
      put('grass', x, -d - 0.05, z, r() * 6.283, 1 + r(), 0.6 + r() * 1.1, 1 + r(), tc.set('#8fae54').lerp(new THREE.Color('#5f9a5a'), r())); n++;
    }
  }

  // ---------- pearl shells: mostly in the shallows, Waterville's own list ----------
  const shellSys = createShells(group, time);
  {
    const sr = mulberry32(4610), placed = [];
    for (const [d0, d1, count, value] of [[1.2, 4, 26, 1], [4, 7, 24, 1], [4, 7, 3, 5], [7, 25, 12, 1], [12, 25, 4, 5]]) {
      for (let n = 0, tries = 0; n < count && tries < 20000; tries++) {
        const { x, z } = sample(sr), d = floorDepth(x, z);
        if (d < d0 || d >= d1 || !inside(x, z, 10) || blocked(x, -d + 0.5, z) || keepOut(x, z) || placed.some((q) => (q[0] - x) ** 2 + (q[1] - z) ** 2 < 140)) continue;
        if (colliders.some((cl) => cl.kind === 'rock' && Math.hypot(cl.x - x, cl.z - z) < cl.r + 0.8)) continue;
        placed.push([x, z]); shellSys.add(x, -d + sunk(x, z) + 0.12, z, value); n++;
      }
    }
    // one in the Wet Barn, in a stall (a 5)
    shellSys.add(BARN.x1 - 1.8, -BARN.floor + 0.12, (BARN.z0 + BARN.z1) / 2 + 1.2, 5, 'Wet Barn');
    for (const s of shellSys.list) reef.keepClear(s.home.x, s.home.y, s.home.z);
  }
  for (const ch of reef.build()) { ch.max = 84; chunks.push(ch); }

  // ---------- the derby course: rope-and-float buoys along both sides (one instanced mesh) ----------
  const buoys = [];
  {
    const n = COURSE.pts.length, step = 6;
    for (let i = 0; i < n; i += step) {
      const a = COURSE.pts[i], b = COURSE.pts[(i + 1) % n], tx = b.x - a.x, tz = b.z - a.z, tl = Math.hypot(tx, tz) || 1;
      for (const s of [-1, 1]) buoys.push({ x: a.x - (tz / tl) * s * 7, z: a.z + (tx / tl) * s * 7, red: ((i / step) | 0) % 2 === 0 });
    }
  }
  const buoyGeo = (() => {
    const parts = [{ geo: new THREE.SphereGeometry(0.46, 10, 7), pos: [0, 0.05, 0], scale: [1, 0.85, 1], color: '#ffffff' }, { geo: new THREE.CylinderGeometry(0.05, 0.05, 0.5, 5), pos: [0, 0.4, 0], color: '#5a4a3a' }];
    return mergeColored(parts);
  })();
  const buoyMat = new THREE.MeshLambertMaterial({ vertexColors: true });
  const buoyMesh = new THREE.InstancedMesh(buoyGeo, buoyMat, buoys.length);
  {
    const m4 = new THREE.Matrix4(), cc = new THREE.Color();
    buoys.forEach((b, i) => { m4.makeTranslation(b.x, 0, b.z); buoyMesh.setMatrixAt(i, m4); buoyMesh.setColorAt(i, cc.set(b.red ? '#ff5a4a' : '#fff4dc')); });
  }
  buoyMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  group.add(buoyMesh);
  // the floating lane ropes from buoy to buoy on each side, so the course reads from above (one instanced mesh)
  {
    const sides = [buoys.filter((_, i) => i % 2 === 0), buoys.filter((_, i) => i % 2 === 1)], segs = [];
    for (const side of sides) for (let i = 0; i < side.length; i++) segs.push([side[i], side[(i + 1) % side.length], i]);
    const ropeMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.09, 0.09, 1), new THREE.MeshLambertMaterial({ color: '#ffffff' }), segs.length);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), cc = new THREE.Color();
    segs.forEach(([a, b, i], k) => {
      const len = Math.hypot(b.x - a.x, b.z - a.z);
      q.setFromAxisAngle(up, Math.atan2(b.x - a.x, b.z - a.z));
      m4.compose(v.set((a.x + b.x) / 2, 0.02, (a.z + b.z) / 2), q, sc.set(1, 1, len));
      ropeMesh.setMatrixAt(k, m4); ropeMesh.setColorAt(k, cc.set(i % 2 ? '#fff4dc' : '#ffd23f'));
    });
    ropeMesh.material.userData.inkFlat = true;   // ink: hard planes, as the planks
    group.add(ropeMesh);
  }

  // ---------- light: the sun's rays in open water ----------
  const rayTex = (() => {
    const cv = document.createElement('canvas'); cv.width = 64; cv.height = 256;
    const g = cv.getContext('2d');
    const gy = g.createLinearGradient(0, 0, 0, 256); gy.addColorStop(0, 'rgba(255,255,255,1)'); gy.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gy; g.fillRect(0, 0, 64, 256);
    g.globalCompositeOperation = 'destination-in';
    const gx = g.createLinearGradient(0, 0, 64, 0); gx.addColorStop(0, 'rgba(0,0,0,0)'); gx.addColorStop(0.5, 'rgba(0,0,0,1)'); gx.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gx; g.fillRect(0, 0, 64, 256);
    return new THREE.CanvasTexture(cv);
  })();
  const rayGeo = new THREE.PlaneGeometry(1, 1).translate(0, -0.5, 0);
  const rayMat = new THREE.MeshBasicMaterial({ map: rayTex, transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false, color: 0xfff1cc, forceSinglePass: true });
  const rays = [], RAY_CELL = 12;
  for (let i = 0; i < 22; i++) {
    const m = new THREE.Mesh(rayGeo, rayMat);
    m.userData = { ox: (i % 5) * RAY_CELL + rand() * 8, oz: ((i / 5) | 0) * RAY_CELL + rand() * 8, w: 1.4 + rand() * 2.8, len: 9 + rand() * 9, ph: rand() * 6.28 };
    m.renderOrder = 5; group.add(m); rays.push(m);
  }

  // ---------- drifting specks ----------
  const SPECKS = 420, BOX = 48;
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
        vec3 p = position + vec3(sin(uTime * 0.3 + position.y) * 0.6, -uTime * 0.12 * aSize, cos(uTime * 0.25 + position.x) * 0.6);
        p = mod(p - uCam + ${(BOX / 2).toFixed(1)}, ${BOX.toFixed(1)}) - ${(BOX / 2).toFixed(1)} + uCam;
        p.y = min(p.y, -0.2);
        vec4 mv = viewMatrix * vec4(p, 1.0);
        float dist = -mv.z;
        vA = (1.0 - smoothstep(8.0, ${(BOX / 2).toFixed(1)}, dist)) * smoothstep(0.4, 2.5, dist);
        gl_PointSize = aSize * uScale * 0.045 / max(dist, 0.5);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uTint; varying float vA;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        float a = (1.0 - smoothstep(0.1, 0.5, d)) * vA * 0.5;
        if (a < 0.01) discard;
        gl_FragColor = vec4(uTint, a);
      }`,
  });
  const specks = new THREE.Points(sgeo, speckMat);
  specks.frustumCulled = false; specks.renderOrder = 6;
  group.add(specks);

  // ---------- light and fog ----------
  const fogCol = new THREE.Color(), tmp = new THREE.Vector3(), edgeN = { x: 0, z: 0 };
  const curtain = new THREE.Color('#9fe0e8'), weedTint = new THREE.Color('#6f9a4a');
  let shade01 = 0, edge01 = 0, weed01 = 0;
  // ch3 part 10: the Tidal Crown's night race (js/derby.js setNight): the water a deep blue, the light low and cool
  let night01 = 0; let nightWas = false;
  const hemiDay = hemi.color.clone(), sunDay = sun.color.clone(), moonUp = new THREE.Color('#7d9cff'), moon = new THREE.Color('#a9bcff');   // (moonlight: blue, so nothing turns olive or grey)
  const nightCol = new THREE.Color('#123a6e'), nightUp = new THREE.Color('#1d4f8a');
  const DENSITY = [[0, 0.016], [6, 0.018], [15, 0.023], [24, 0.028]];
  const HEMI = [[0, 1.3], [4, 1.3], [12, 1.12], [24, 0.9]];
  const SUN = [[0, 1.55], [4, 1.55], [12, 1.25], [24, 0.85]];
  function shadeAt(p) {
    if (inBarn(p, 0.4)) return 0.55;
    const piled = p.x < PIER.x0 && p.x > PIER.x1 && Math.abs(p.z - PIER.z) < PIER.w / 2 + 0.6 && p.y > -4;   // under the pier's planks
    return piled ? 0.3 : 0;
  }

  // ---------- the places later parts build on (positions only) ----------
  const ss0 = WV.spawn, mill = WV.windmill;
  const yawTo = (x, z, tx, tz) => Math.atan2(tx - x, tz - z);
  const barnC = { x: (BARN.x0 + BARN.x1) / 2, z: (BARN.z0 + BARN.z1) / 2 };
  const snailSpots = [
    { id: 1, x: -110, z: -46, y: fyAt(-110, -46) }, { id: 2, x: 62, z: -60, y: fyAt(62, -60) }, { id: 3, x: -126, z: 12, y: fyAt(-126, 12) + 0.6 },
    { id: 4, x: 126, z: 36, y: fyAt(126, 36) + 0.6 }, { id: 5, x: 40, z: -128, y: fyAt(40, -128) }, { id: 6, x: -88, z: 108, y: fyAt(-88, 108) },
    { id: 7, x: BARN.x1 - 2.2, z: BARN.z0 + 1.2, y: -BARN.floor, barn: true }, { id: 8, x: WV.pools[0].x, z: WV.pools[0].z, y: fyAt(WV.pools[0].x, WV.pools[0].z), wanderer: true },
  ];
  const arch = { x: WV.course[0][0], z: WV.course[0][1] };
  const landmarks = {
    spawn: { x: ss0.x, y: -0.6, z: ss0.z, yaw: yawTo(ss0.x, ss0.z, mill.x, mill.z) },
    marlow: { x: M.x, z: M.z, r: 22, rx: M.rx, rz: M.rz },
    windmill: { x: mill.x, z: mill.z, h: mill.h },
    pier: { x: (PIER.x0 + PIER.x1) / 2, z: PIER.z, x0: PIER.x0, x1: PIER.x1, board: { x: PIER.x0 - 4, y: 1.2, z: PIER.z + PIER.w / 2 } },
    wetBarn: { x: barnC.x, y: -BARN.floor, z: barnC.z, x0: BARN.x0, x1: BARN.x1, z0: BARN.z0, z1: BARN.z1, door: { x: BARN.x0 - 1.5, y: -BARN.floor + 1.6, z: -50 },
      pocket: { x: barnC.x, y: BARN.water, z: barnC.z, r: 4.5 }, stall: { x: BARN.x1 - 1.8, y: -BARN.floor + 0.9, z: barnC.z } },
    saddleKey: { x: K.x, z: K.z, r: 8, porch: { x: K.x - 2, y: 1.2, z: K.z - 5 }, tank: { x: K.x - 3.5, y: 1.2, z: K.z - 5.5 } },
    corrals: WV.corrals.map((cr) => ({ id: cr.id, x: cr.x, z: cr.z, r: cr.r, y: fyAt(cr.x, cr.z), ...(cr.gaps ? { gaps: cr.gaps.map((i) => { const N = Math.round(cr.r * 6.2), a = (i / N) * 6.283; return { a, x: cr.x + Math.cos(a) * cr.r, z: cr.z + Math.sin(a) * cr.r, y: fyAt(cr.x + Math.cos(a) * cr.r, cr.z + Math.sin(a) * cr.r) }; }) } : {}) })),   // ch3 part 7: (+ gaps)
    // ch3 part 7: corral #3's gaps open (the swell) or whole: showGap(id, gap, true|false), on an event, never per frame
    showGap(id, g, whole) { for (const h of gapCorals[id]?.[g] || []) reef.hide(h, !whole); },
    weeds: WV.weeds.map((w) => ({ id: w.id, x: w.x, z: w.z, w: w.w, h: w.h, yaw: w.yaw, floor: fyAt(w.x, w.z) })),
    flats: WV.flats.map((f) => ({ id: f.id, x: f.x, z: f.z, r: f.r, y: fyAt(f.x, f.z) })),
    snailSpots,
    pools: WV.pools.map((p) => ({ ...p, y: fyAt(p.x, p.z) })),
    blueDip: { x: WV.dip.x, z: WV.dip.z, r: WV.dip.r, floor: fyAt(WV.dip.x, WV.dip.z) },
    derby: { arch, course: COURSE.pts.map((p) => ({ x: +p.x.toFixed(2), z: +p.z.toFixed(2) })), length: Math.round(COURSE.length), buoys: buoys.map((b) => ({ x: +b.x.toFixed(2), z: +b.z.toFixed(2) })) },
    airStops: [{ name: 'Weed spring', x: -150, z: 64 }, { name: 'Dip spring', x: WV.dip.x, z: WV.dip.z }],
  };

  const WARM = new THREE.Color(1, 0.97, 0.88), buoyM = new THREE.Matrix4();
  // lamp: { pos, dir, k } for the diver's headlamp (none is needed this shallow)
  function update(dt, camera, viewHeight, lamp, diver, ring) {
    time.value += dt;
    reef.update(dt, camera, diver, ring);
    surfMat.uniforms.uTime.value = time.value;
    const cp = camera.position, depth = clamp(-cp.y, 0, WV_WORLD.maxDepth);
    wvWaterColor(depth, fogCol);
    shade01 = lerp(shade01, shadeAt(cp), damp(4, dt));
    edge01 = lerp(edge01, 1 - smoothstep(-6, 46, wvEdge(cp.x, cp.z, edgeN)), damp(2, dt));
    weed01 = lerp(weed01, weedDensity(cp.x, cp.z) * (cp.y < -0.2 ? 1 : 0), damp(2, dt));
    fogCol.lerp(weedTint, weed01 * 0.22).lerp(curtain, edge01 * 0.3);
    fogCol.multiplyScalar(1 - shade01 * 0.35);
    if (night01 > 0) fogCol.lerp(nightCol, night01 * 0.8);   // ch3 part 10
    scene.fog.color.copy(fogCol);
    scene.background.copy(fogCol);
    scene.fog.density = ramp(depth, DENSITY) * (1 + weed01 * 0.35) * (1 + edge01 * 1.1);
    const dim = (1 - shade01) * (1 - night01 * 0.48);   // ch3 part 10: (and the night race's dark)
    hemi.intensity = ramp(depth, HEMI) * dim;
    if (night01 > 0 || nightWas) { nightWas = night01 > 0; hemi.color.copy(hemiDay).lerp(moonUp, night01 * 0.85); sun.color.copy(sunDay).lerp(moon, night01 * 0.9); }   // ch3 part 10: (a cool night light)
    sun.intensity = ramp(depth, SUN) * dim * dim;
    dome.position.copy(cp);
    domeMat.uniforms.uMid.value.copy(fogCol);
    wvWaterColor(Math.max(0, depth - 10), domeMat.uniforms.uUp.value).lerp(WARM, 0.25).multiplyScalar(1 - shade01 * 0.6);
    wvWaterColor(depth + 14, domeMat.uniforms.uDown.value);
    if (night01 > 0) { domeMat.uniforms.uUp.value.lerp(nightUp, night01 * 0.8); domeMat.uniforms.uDown.value.lerp(nightCol, night01 * 0.8); }   // ch3 part 10
    // the sun's rays follow the camera on a grid; none in the barn
    const rayFade = (1 - smoothstep(14, 24, depth)) * (1 - shade01);
    rayMat.opacity = 0.2 * rayFade;
    const span = RAY_CELL * 5;
    for (const m of rays) {
      const u = m.userData;
      m.visible = rayFade > 0.01;
      if (!m.visible) continue;
      const x = cp.x + ((((u.ox - cp.x) % span) + span) % span) - span / 2;
      const z = cp.z + ((((u.oz - cp.z) % span) + span) % span) - span / 2;
      m.position.set(x, 0, z);
      m.scale.set(u.w * (1 + 0.25 * Math.sin(time.value * 0.7 + u.ph)), Math.min(u.len, floorDepth(x, z) + 1), 1);
      tmp.set(cp.x - x, 0, cp.z - z);
      m.rotation.set(0, Math.atan2(tmp.x, tmp.z), 0.2 + 0.05 * Math.sin(time.value * 0.3 + u.ph));
    }
    // the buoys bob on the swell
    if (camera.position.distanceToSquared(arch) < 1e9) {
      for (let i = 0; i < buoys.length; i++) { const b = buoys[i]; buoyM.makeTranslation(b.x, Math.sin(time.value * 1.3 + b.x * 0.3 + b.z * 0.2) * 0.07, b.z); buoyMesh.setMatrixAt(i, buoyM); }
      buoyMesh.instanceMatrix.needsUpdate = true;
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
    speckMat.uniforms.uTint.value.setRGB(1, 1, 0.95).lerp(fogCol, 0.25);
  }

  const solidAt = (p, margin = 0) => solids.isSolid(p, margin);
  return {
    mapId: 'waterville', landmarks, jellySpots: [], spawn: landmarks.spawn,
    underside: { surface, dome },   // (js/surface.js hides these while the camera is above the water)
    update, time, kelpSpots, colliders, vents, group, caves: [], solids, reef, systems: [],
    setRace(k) { raceU.value = k; },
    setNight(k) { night01 = clamp(+k || 0, 0, 1); nightU.value = night01; },   // ch3 part 10: the night race (0 day .. 1 night), set on a change, never per frame
    shells: shellSys.list, shellSystem: shellSys, forests, habitats, seeps: reef.seeps,
    kelpAround: (p) => reef.kelpAround(p),
    weedDensity,
    floorDepth: wvFloorDepth,
    inCave: () => null,
    // the water's surface over `p`: the sea's (0), or the air pocket's under the Wet Barn's roof
    surfaceAt(p) { return inBarn(p) ? BARN.water : 0; },
    get caveDark() { return 0; },
    get deepInCave() { return false; },
    isSolid: solidAt,
    solidDist: (p) => solids.dist(p.x, p.y, p.z),
    get shade() { return shade01; },
    edge: (x, z, out) => wvEdge(x, z, out),
    edgeToast: 'The warm current <small>It turns you back</small>',
    // out of air under the Wet Barn's roof: straight up into its air pocket (null anywhere else: the sky is open)
    wayOut(p, out) { return inBarn(p) && p.y < BARN.water ? out.set(0, 1, 0) : null; },
    triangles() { let t = 0; for (const m of solids.masses) t += m.triangles || 0; return t + barnGeo.attributes.position.count / 3; },
    groundTop(x, z, rad) {
      let y = fyAt(x, z);
      for (let a = 0; a < 6; a++) y = Math.max(y, fyAt(x + Math.cos(a * 1.047) * rad, z + Math.sin(a * 1.047) * rad) - rad * 0.35);
      return y;
    },
  };
}
