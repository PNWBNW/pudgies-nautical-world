// Waterville's little shoals: small fish (nobody can catch them; each is one low-poly model) that stream round set loops,
// some by the places the story goes, the rest all over the lagoon, so there is always something swimming by. One instanced
// mesh, one draw call; each 66 triangles; only the shoals near the camera and in front of it are worked out or drawn.
// They part round the diver and the ranch folk like a curtain, and hurry on when somebody dashes.
// Each loop is worked out as somebody comes near it, a little a frame: kept off the sand, under the surface, and clear of rock,
// the barn, the corrals and the folk's own spots, with room over for the parting.
import * as THREE from '../vendor/three.module.min.js';
import { clamp, lerp, damp, mulberry32 } from './util.js';

// where they go: a middle, how wide, how many; a colour (back, tint)
const GOLD = '#ffe45c', CORAL = '#ff9a78', AQUA = '#7fe4ee', ROSE = '#ff9fb0', MINT = '#a8f0d0', SKY = '#d6f1ff', PEACH = '#ffbe8a', LILAC = '#cdb8ff';
const LOOPS = [
  [-84, -116, 11, 8, 18, GOLD], [-112, -118, 7, 8, 12, ROSE],       // the arrival reef
  [-37, -65, 9, 4, 15, SKY], [-76, -58, 9, 6, 16, GOLD],            // off the pier, and before the barn's door
  [-76, -98, 7, 9, 13, LILAC], [-3, -98, 13, 8, 18, PEACH], [76, -92, 8, 10, 14, ROSE],   // round the corrals
  [2, 5, 12, 6, 17, GOLD], [46, 33, 7, 11, 15, MINT], [-46, 24, 9, 9, 14, ROSE],          // about Saddle Key
  [-134, 79, 6, 7, 12, MINT], [-108, -45, 8, 7, 14, GOLD], [106, 82, 6, 6, 12, SKY],      // by the Whisper Weed
  [-70, 118, 6, 7, 13, PEACH], [-126, 40, 6, 6, 12, SKY], [124, 51, 8, 4, 12, ROSE], [-110, 6, 5, 6, 10, LILAC], [106, 30, 5, 7, 10, GOLD],   // by the grape flats
  [50, 76, 12, 8, 18, GOLD], [-58, 58, 10, 9, 16, LILAC], [64, 14, 9, 9, 15, SKY], [84, -53, 10, 8, 15, MINT], [-10, 88, 11, 7, 14, ROSE],    // the derby lagoon and round it
];
const FILL = { step: 16, x: 150, z: 138, apart: 13 };   // the rest: one about every `step` metres, not on top of those above
const PTS = 28, SEE = 44, CAP = 420;   // points along a loop; metres from the camera a shoal is drawn; fish drawn at once, at most
const SIDE = 1.15, TALL = 0.6;     // how far off its loop a fish swims, sideways and up or down
const OUTER = 3.4;                 // they start to part this far from a swimmer

const EYE = 'eye';   // (the white of an eye keeps white, whatever the shoal's colour: marked 2, 2, 2 for the shader)
function fishGeo() {
  // a six-sided body in four rings, rounded by its normals, pointed at both ends; a forked tail; a white eye with a dark
  // middle on each side; nose at +z, one long
  const pos = [], col = [], nor = [], c = new THREE.Color();
  const V = (p, n, k) => { pos.push(p[0], p[1], p[2]); nor.push(n[0], n[1], n[2]); if (k === EYE) { col.push(2, 2, 2); return; } c.set(k); col.push(c.r, c.g, c.b); };
  const back = '#a9bccb', side = '#ffffff', belly = '#fff9ea', M = 6;
  const rings = [[-0.3, 0.02, 0.035], [-0.05, 0.075, 0.125], [0.2, 0.085, 0.14], [0.38, 0.05, 0.08]];
  const at = (r, j) => { const a = (j / M) * Math.PI * 2; return [Math.cos(a) * r[1], Math.sin(a) * r[2], r[0]]; };
  const shade = (y) => (y > 0.03 ? back : y < -0.03 ? belly : side);
  const round = (p) => { const x = p[0] * 1.7, y = p[1], z = (p[2] - 0.12) * 0.16, l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l]; };
  const tri = (a, b, d) => { for (const p of [a, b, d]) V(p, round(p), shade(p[1])); };
  for (let i = 0; i < 3; i++) for (let j = 0; j < M; j++) { const a = at(rings[i], j), b = at(rings[i], j + 1), d = at(rings[i + 1], j), e = at(rings[i + 1], j + 1); tri(a, b, d); tri(b, e, d); }
  for (let j = 0; j < M; j++) { tri(at(rings[3], j), at(rings[3], j + 1), [0, 0, 0.47]); tri(at(rings[0], j + 1), at(rings[0], j), [0, 0, -0.33]); }
  for (const s of [1, -1]) for (const y of [0.17, -0.17]) {   // the tail, both faces
    const a = [0, 0, -0.27], b = [0, y, -0.52], d = [0, 0, -0.4], t = (s > 0) === (y > 0) ? [a, b, d] : [a, d, b];
    for (const p of t) V([p[0] + s * 0.004, p[1], p[2]], [s, 0, 0], '#eef4f6');
  }
  for (const s of [1, -1]) for (const [n, r, x, k] of [[6, 0.056, 0.086, EYE], [5, 0.03, 0.092, '#1c2230']]) {   // the eyes: a white disc, and a dark one on it
    const n3 = [s * 0.94, 0.2, 0.28], P = Array.from({ length: n }, (_, q) => { const a = (q / n) * Math.PI * 2; return [s * (x - Math.cos(a) * r * 0.42), 0.032 + Math.sin(a) * r, 0.27 + Math.cos(a) * r]; });
    for (let q = 1; q < n - 1; q++) for (const p of s < 0 ? [P[0], P[q], P[q + 1]] : [P[0], P[q + 1], P[q]]) V(p, n3, k);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return g;
}

export function createShoals({ scene, world, floor, solids, clear, folkR, calm }) {
  const total = CAP, geo = fishGeo();
  const phase = new THREE.InstancedBufferAttribute(new Float32Array(total), 1); phase.setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('aPh', phase);
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aPh;')
      .replace('#include <color_vertex>', '#include <color_vertex>\nif (color.r > 1.5) vColor.rgb = vec3(1.0);')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat wz = 0.47 - position.z;\ntransformed.x += sin(aPh - position.z * 5.0) * wz * wz * 0.16;');
    shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * 0.7;');
  };
  mat.customProgramCacheKey = () => 'wv-shoal';
  const mesh = new THREE.InstancedMesh(geo, mat, total);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.frustumCulled = false; mesh.count = 0;
  const tints = mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(total * 3), 3); tints.setUsage(THREE.DynamicDrawUsage);
  scene.add(mesh);

  const r = mulberry32(8123), c = new THREE.Color();
  const loops = LOOPS.slice(), cols = [GOLD, ROSE, MINT, AQUA, CORAL, LILAC];
  for (let x = -FILL.x; x <= FILL.x; x += FILL.step) for (let z = -FILL.z; z <= FILL.z; z += FILL.step) {
    const lx = x + (r() - 0.5) * 8, lz = z + (r() - 0.5) * 8, n = 11 + ((r() * 9) | 0), k = (r() * 6) | 0;
    if (!LOOPS.some((l) => Math.hypot(l[0] - lx, l[1] - lz) < FILL.apart)) loops.push([lx, lz, 4 + r() * 4, 4 + r() * 4, n, cols[k]]);
  }
  const shoals = loops.map(([x, z, rx, rz, n, col], i) => ({ x, z, rx, rz, col: c.set(col).clone(), s: r() * 100, v: 1.1 + r() * 0.5, way: i % 2 ? 1 : -1, hurry: 0, pts: [], laid: 0, route: null, len: 0, high: 0.3 + r() * 0.3,
    fish: Array.from({ length: n }, (_, k) => { const a = r() * 6.283, q = Math.sqrt(r()); return { back: (k / n) * (n * 0.34) + r() * 0.5, side: Math.cos(a) * q * SIDE, up: Math.sin(a) * q * TALL, ph: r() * 6.283, size: 0.46 + r() * 0.2, x: 0, y: 0, z: 0, seen: false }; }) }));

  // a shoal's loop: an ellipse, each point drawn in toward the middle until it has clear water all round
  const room = SIDE + OUTER * 0.45;
  const good = (x, y, z) => floor(x, z) > 2.5 && world.edge(x, z) > 7 && solids.dist(x, y, z) > room && clear(x, y, z, SIDE + 0.4);
  const depthAt = (x, z, high) => { let d = floor(x, z); for (let a = 0; a < 6.28; a += 1.57) d = Math.min(d, floor(x + Math.cos(a) * SIDE, z + Math.sin(a) * SIDE)); return -clamp(d * high, 0.55 + TALL, Math.max(0.56 + TALL, d - 0.7 - TALL)); };
  function layPoint(s) {   // one more point of a loop; the last one closes it
    const a = (s.laid / PTS) * Math.PI * 2 * s.way, wob = 1 + 0.12 * Math.sin(a * 3 + s.x);
    let x = 0, y = 0, z = 0, ok = false;
    for (let k = 1; k > 0.2 && !ok; k -= 0.16) { x = s.x + Math.cos(a) * s.rx * k * wob; z = s.z + Math.sin(a) * s.rz * k * wob; y = depthAt(x, z, s.high); ok = good(x, y, z); }
    if (ok) s.pts.push([x, y, z]);
    if (++s.laid < PTS && s.laid - s.pts.length <= PTS * 0.4) return;
    const P = s.pts;
    s.route = P;
    if (P.length < PTS * 0.6) { s.route = []; return; }   // (nowhere to swim after all: this shoal stays away)
    for (let pass = 0; pass < 2; pass++) for (let i = 0; i < P.length; i++) { const a = P[(i + P.length - 1) % P.length], b = P[(i + 1) % P.length]; for (let j = 0; j < 3; j++) P[i][j] = P[i][j] * 0.5 + (a[j] + b[j]) * 0.25; }
    // (between its points too: a corner cut through a rock and it tries again, smaller; then it stays away)
    for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; for (let t = 0; t < 1; t += 0.25) if (solids.dist(lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)) < SIDE + 0.25) {
      if (s.again) s.route = []; else { s.again = true; s.route = null; s.pts = []; s.laid = 0; s.rx *= 0.55; s.rz *= 0.55; }
      return;
    } }
    s.acc = [0];
    for (let i = 1; i <= P.length; i++) { const a = P[i - 1], b = P[i % P.length]; s.acc.push(s.acc[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2])); }
    s.len = s.acc[P.length];
  }
  // where a loop is, u metres along it: into p, and the way it is going into d (level)
  const p = new THREE.Vector3(), d = new THREE.Vector3(), q = new THREE.Quaternion(), eul = new THREE.Euler(0, 0, 0, 'YXZ'), scl = new THREE.Vector3(), m4 = new THREE.Matrix4(), fwd = new THREE.Vector3();
  function along(s, u) {
    const P = s.route, n = P.length;
    u = ((u % s.len) + s.len) % s.len;
    let lo = 0, hi = n;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (s.acc[m] <= u) lo = m; else hi = m; }
    const a = P[lo], b = P[(lo + 1) % n], e = P[(lo + 2) % n], t = (u - s.acc[lo]) / (s.acc[lo + 1] - s.acc[lo] || 1);
    p.set(lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t));
    d.set(lerp(b[0] - a[0], e[0] - b[0], t), 0, lerp(b[2] - a[2], e[2] - b[2], t)).normalize();
  }
  // round a swimmer: whoever would be within OUTER is moved out along the way from it, nobody nearer than `inner`
  function round(x, y, z, inner) {
    const dx = p.x - x, dy = (p.y - y) * 0.5, dz = p.z - z, g = Math.hypot(dx, dy, dz);
    if (g >= OUTER) return false;
    const want = inner + g * (OUTER - inner) / OUTER, h = Math.hypot(dx, dz);
    if (h < 0.05) { p.x += want; return true; }
    const k = Math.sqrt(Math.max(0, want * want - dy * dy)) / h;
    if (k > 1) { p.x = x + dx * k; p.z = z + dz * k; }
    return true;
  }
  let folk = [], drawn = 0, want = null;
  const near = [];   // the folk near one shoal

  function update(dt, player, time, camera) {
    const cam = camera ? camera.position : player.pos, slow = calm() ? 0.6 : 1;
    if (camera) camera.getWorldDirection(fwd);
    if (want) for (let i = 0; i < 2 && !want.route; i++) layPoint(want);   // (two points a frame: nobody notices)
    want = null; let wd = 1e9;
    let n = 0;
    for (const s of shoals) {
      const far = Math.hypot(s.x - cam.x, s.z - cam.z) - Math.max(s.rx, s.rz);
      const cx = s.x - cam.x, cz = s.z - cam.z, big = Math.max(s.rx, s.rz) + 9;
      s.on = far <= SEE && !(camera && cx * cx + cz * cz > big * big && cx * fwd.x + cz * fwd.z < -big);   // (near enough, and not all of it behind the camera)
      if (!s.on) { if (s.route) s.s += s.v * slow * dt; else if (far <= SEE && !want) want = s; continue; }
      if (!s.route) { const q = cx * cx + cz * cz; if (q < wd) { wd = q; want = s; } continue; }   // (its loop is not worked out yet: the nearest such is next)
      if (!s.route.length) continue;
      const pd = Math.hypot(player.pos.x - s.x, player.pos.z - s.z), by = !player.ghost && pd < Math.max(s.rx, s.rz) + 7;
      s.hurry = lerp(s.hurry, by && player.dashing ? 1 : 0, damp(by && player.dashing ? 8 : 0.7, dt));
      s.s += s.v * (1 + s.hurry * 2.2) * slow * dt;
      near.length = 0;
      for (const f of folk) if (f.on && Math.hypot(f.pos.x - s.x, f.pos.z - s.z) < Math.max(s.rx, s.rz) + 6) near.push(f);
      for (const f of s.fish) {
        along(s, s.s - f.back);
        const a = time * 0.8 + f.ph, side = f.side * (0.85 + 0.15 * Math.sin(a)), wag = Math.cos(a) * 0.12;
        p.x += -d.z * side; p.z += d.x * side; p.y += f.up + Math.sin(a * 1.3) * 0.06;
        let moved = by && round(player.pos.x, player.pos.y, player.pos.z, 1.1 + s.hurry * 0.5);
        for (let i = 0; i < near.length; i++) { const k = near[i]; if (round(k.pos.x, k.pos.y - (k.rider || k.driven ? 0.5 : 0), k.pos.z, folkR(k) + 0.35)) moved = true; }
        if (moved) solids.push(p, 0.3);
        if (p.y > -0.3) p.y = -0.3;
        const vx = p.x - cam.x, vy = p.y - cam.y, vz = p.z - cam.z, dc = Math.hypot(vx, vy, vz);
        if (n >= total || camera && dc > 6 && (dc > SEE || vx * fwd.x + vy * fwd.y + vz * fwd.z < dc * 0.2)) { f.x = p.x; f.y = p.y; f.z = p.z; f.seen = false; continue; }
        f.x = p.x; f.y = p.y; f.z = p.z; f.seen = true;
        q.setFromEuler(eul.set(0, Math.atan2(d.x, d.z) + wag, 0));
        m4.compose(p, q, scl.setScalar(f.size));
        mesh.setMatrixAt(n, m4);
        tints.setXYZ(n, s.col.r, s.col.g, s.col.b);
        phase.setX(n, f.ph + time * (6 + s.v * 2 + s.hurry * 9));
        n++;
      }
    }
    mesh.count = drawn = n;
    if (n) { mesh.instanceMatrix.needsUpdate = true; tints.needsUpdate = true; phase.needsUpdate = true; }
  }
  return {
    update, mesh, list: shoals,
    // work out every loop round here now (as a dive begins)
    ready(x, z, r = 34) { for (const s of shoals) if (Math.hypot(s.x - x, s.z - z) < r) while (!s.route) layPoint(s); }, setFolk(l) { folk = l; }, get drawn() { return drawn; },
    // (for tests) every fish that has been worked out: fn(x, y, z, size)
    each(fn) { for (const s of shoals) if (s.on && s.route && s.route.length) for (const f of s.fish) fn(f.x, f.y, f.z, f.size, f.seen); },
  };
}
