// Waterville's small life and set dressing (the "sea" lane): things that make the lagoon and the ranch look lived in.
//   dressing: tack, lanterns, crates, barrels, nets, painted picture signs and a long table round the ranch, pier, barn,
//     corrals and Saddle Key; wagon wheels, anchors, baskets, driftwood, starfish, urchins, anemones and sea fans out in
//     the lagoon. Place by place (`chunk` below), all in one mesh and one draw call: only the places near enough and in
//     front are in its index, which is laid out again when that changes.
//   life: garden eels that slip into the sand as you near, feather worms that snap shut, clams that close with a puff of
//     bubbles, crabs that wear a little garden on their backs and freeze when watched, gulls that take off from the pier
//     and pelicans that turn to look at you. One instanced mesh a kind, only what is near enough drawn.
// Nothing here is solid, scored, saved or picked up, and nothing stands on the derby course (`clear` below). It uses its
// own dice, so nobody else's are moved. Loaded as chapter three's last part (js/chapter3.js), so only on Waterville.
//   createLife(C) -> { begin, end, update, anchors, chunks, kinds, setThin(on), ... }
import * as THREE from '../vendor/three.module.min.js';
import { clamp, damp, lerp, mulberry32, addCaustics, addNoise } from './util.js';
import { WV_SHEET } from './waterville.js';
import { INK_ON } from './inkstyle.js';

const TAU = Math.PI * 2;
const SEE = 74;                 // metres from the camera a place's dressing is drawn (the fog has nearly taken it by then)
const WOOD = '#b08a62', DARK = '#8a6a4c', RED = '#c8574a', CREAM = '#f2ead8', ROPE = '#e6cf98', BRASS = '#eebb48', IRON = '#5b6470', GLASS = '#ffd37a', TEAL = '#35b5ad', BLUE = '#3a78c8', GOLD = '#ffc93f', NAVY = '#26406e';

export function createLife(C) {
  const t0 = performance.now();
  const { scene, world, fx } = C, L = C.L || {}, T = C.parts;
  const api = { anchors: [], chunks: [], kinds: {}, log: { eels: 0, worms: 0, clams: 0, crabs: 0, gulls: 0, pelicans: 0 } };
  if (!L.pier || !L.wetBarn || !L.derby) return Object.assign(api, { begin() {}, end() {}, update() {} });
  // (each place and each kind of creature throws its own dice, so a change to one doesn't move the others)
  let dice = mulberry32(90210); const r = () => dice(), roll = (name) => { let h = 90210; for (let i = 0; i < name.length; i++) h = Math.imul(h ^ name.charCodeAt(i), 16777619); dice = mulberry32(h >>> 0); };
  const pick = (l) => l[(r() * l.length) | 0];
  const v = new THREE.Vector3(), v2 = new THREE.Vector3(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), e3 = new THREE.Euler(), s3 = new THREE.Vector3(1, 1, 1), m4 = new THREE.Matrix4(), UP = new THREE.Vector3(0, 1, 0), col = new THREE.Color();

  // ---------- the ground: exactly as it is drawn ----------
  const { SIZE, SEG } = WV_SHEET, CELL = SIZE / SEG, grid = new Map();
  const corner = (i, j) => { const k = i * 1000 + j; let y = grid.get(k); if (y === undefined) grid.set(k, y = -world.floorDepth(-SIZE / 2 + i * CELL, -SIZE / 2 + j * CELL)); return y; };
  function sand(x, z) {   // the sand's height: on the floor mesh's own triangles
    const gx = (x + SIZE / 2) / CELL, gz = (z + SIZE / 2) / CELL, i = Math.floor(gx), j = Math.floor(gz), u = gx - i, w = gz - j;
    if (u + w <= 1) { const a = corner(i, j); return a + u * (corner(i + 1, j) - a) + w * (corner(i, j + 1) - a); }
    const c = corner(i + 1, j + 1); return c + (1 - u) * (corner(i, j + 1) - c) + (1 - w) * (corner(i + 1, j) - c);
  }
  const lean = (x, z, out, d = 0.5) => out.set((sand(x - d, z) - sand(x + d, z)) / (2 * d), 1, (sand(x, z - d) - sand(x, z + d)) / (2 * d)).normalize();
  const ray = new THREE.Raycaster(), rocks = world.solids.masses.filter((m) => m.mesh && m.kind === 'rock'), hits = [];
  // straight down: the faces of some meshes that look up, by 3 m squares, so a look costs a few triangles and not all
  function columns(meshes) {
    const at = new Map(), n = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), G = 3;
    for (const m of meshes) {
      m.updateWorldMatrix(true, false); const P = m.geometry.attributes.position, I = m.geometry.index;
      for (let i = 0, N = I ? I.count : P.count; i < N; i += 3) {
        a.fromBufferAttribute(P, I ? I.getX(i) : i).applyMatrix4(m.matrixWorld); b.fromBufferAttribute(P, I ? I.getX(i + 1) : i + 1).applyMatrix4(m.matrixWorld); c.fromBufferAttribute(P, I ? I.getX(i + 2) : i + 2).applyMatrix4(m.matrixWorld);
        n.subVectors(b, a).cross(v.subVectors(c, a)).normalize(); if (n.y < 0.02) continue;
        const t = [a.x, a.y, a.z, b.x, b.z, c.x, c.z, n.x, n.y, n.z];
        for (let gx = Math.floor(Math.min(a.x, b.x, c.x) / G); gx <= Math.floor(Math.max(a.x, b.x, c.x) / G); gx++) for (let gz = Math.floor(Math.min(a.z, b.z, c.z) / G); gz <= Math.floor(Math.max(a.z, b.z, c.z) / G); gz++) { const k = gx * 1000 + gz; if (!at.has(k)) at.set(k, []); at.get(k).push(t); }
      }
    }
    return (x, z, under, out) => {   // the highest at or under `under` (and its face's way up in `out`), or null
      let y = null;
      for (const t of at.get(Math.floor(x / G) * 1000 + Math.floor(z / G)) || []) {
        const s1 = (t[3] - t[0]) * (z - t[2]) - (t[4] - t[2]) * (x - t[0]), s2 = (t[5] - t[3]) * (z - t[4]) - (t[6] - t[4]) * (x - t[3]), s3b = (t[0] - t[5]) * (z - t[6]) - (t[2] - t[6]) * (x - t[5]);
        if ((s1 < 0 || s2 < 0 || s3b < 0) && (s1 > 0 || s2 > 0 || s3b > 0)) continue;
        const h = t[1] - (t[7] * (x - t[0]) + t[9] * (z - t[2])) / t[8]; if (h <= under && (y === null || h > y)) { y = h; if (out) out.set(t[7], t[8], t[9]); }
      }
      return y;
    };
  }
  const rockTop = columns(rocks.map((m) => m.mesh));
  const rockDown = (x, z) => { const n = new THREE.Vector3(), y = rockTop(x, z, 0, n); return y === null ? null : { p: new THREE.Vector3(x, y, z), n }; };
  // the first rock face along a ray: { p, n } or null (only as the map is made)
  function rockAt(ox, oy, oz, dx, dy, dz, far = 12) {
    ray.set(v.set(ox, oy, oz), v2.set(dx, dy, dz).normalize()); ray.far = far;
    let best = null;
    for (const m of rocks) {
      if (ray.ray.distanceToPoint(m.sphere.center) > m.sphere.radius + 0.5) continue;
      hits.length = 0; ray.intersectObject(m.mesh, false, hits);
      if (hits.length && (!best || hits[0].distance < best.distance)) best = hits[0];
    }
    return best ? { p: best.point.clone(), n: best.face.normal.clone() } : null;
  }
  const land = C.hooks.topside?.group ? C.hooks.topside.group.children.filter((o) => o.isMesh && o.geometry.attributes.color && o.frustumCulled) : [];
  const landTop = columns(land);
  // the islands as js/surface.js draws them: the highest face at a spot (a roof, a palm); `ground`: the sand or grass, and
  // nothing over it. null: none there
  function landY(x, z, ground = false) {
    let y = landTop(x, z, 30, null); if (y !== null && y < 0.05) y = null;
    return ground && y > 2.9 ? null : y;
  }

  // ---------- where nothing may stand ----------
  const COURSE = L.derby.course, WEED = world.weedDensity;
  const courseD = (x, z) => { let b = 1e9; for (const p of COURSE) { const d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < b) b = d; } return Math.sqrt(b); };
  // the derby's two kelp shortcuts: straight lines across from one place on the course to another (metres round it). The
  // derby's own (js/derby.js) if they are here, else where the design has them
  const CUTS = T.derby?.LANES?.[0]?.ch ? T.derby.LANES : [[75, 225], [330, 465]].map(([s0, s1]) => {
    let len = 0; for (let i = 0; i < COURSE.length; i++) { const a = COURSE[i], b = COURSE[(i + 1) % COURSE.length]; len += Math.hypot(b.x - a.x, b.z - a.z); }
    const at = (s) => { const f = s / len * COURSE.length, i = Math.floor(f), a = COURSE[i % COURSE.length], b = COURSE[(i + 1) % COURSE.length]; return [lerp(a.x, b.x, f - i), lerp(a.z, b.z, f - i)]; }, a = at(s0), b = at(s1), ch = Math.hypot(b[0] - a[0], b[1] - a[1]);
    return { ax: a[0], az: a[1], ux: (b[0] - a[0]) / ch, uz: (b[1] - a[1]) / ch, ch };
  }), CUT = 4;                  // (metres each side of a shortcut's middle to keep free; its clear water is 1.7, its kelp starts to count at 3.2)
  const cutD = (x, z) => { let b = 1e9; for (const c of CUTS) { const u = clamp((x - c.ax) * c.ux + (z - c.az) * c.uz, 0, c.ch); b = Math.min(b, Math.hypot(x - c.ax - c.ux * u, z - c.az - c.uz * u)); } return b; };
  const LANE = 8.4;             // metres from the course's middle line to keep free (its ropes are at 7)
  const keep = [];              // [x, z, metres]
  for (const s of world.shells || []) keep.push([s.home.x, s.home.z, 1.5]);
  for (const c of T.grapes?.clusters || []) keep.push([c.x, c.z, 1.25]);
  for (const l of (T.grapes?.lips || []).flat()) keep.push([l.x, l.z, 2.6]);
  for (const s of L.snailSpots || []) keep.push([s.x, s.z, 2.2]);
  for (const a of L.airStops || []) keep.push([a.x, a.z, 4]);
  if (T.mend?.pieces) { for (const p of T.mend.pieces) keep.push([p.x, p.z, 1.6]); for (const g of T.mend.gaps) keep.push([g.x, g.z, 1.6]); keep.push([T.mend.kelpAt.x, T.mend.kelpAt.z, 3.6]); }
  for (const f of T.cowboys?.list || []) if (f.spot) keep.push([f.spot.x, f.spot.z, 2.2]);
  if (T.derby?.lineSpot) keep.push([T.derby.lineSpot.x, T.derby.lineSpot.z, 2.2]);   // merge: Ma Hattie treads water at the derby's line, just outside its lane
  for (const l of Object.values(T.cowboys?.LOOPS || {})) for (const p of new THREE.CatmullRomCurve3(l.pts.map(([x, z]) => new THREE.Vector3(x, 0, z)), true, 'catmullrom', 0.5).getSpacedPoints(110)) keep.push([p.x, p.z, 1.3]);   // (where the riders ride)
  const solidD = (x, y, z) => (world.solids.withRocks || world.solids).dist(x, y, z);
  const grown = [];             // the reef's own bigger plants and stones: [x, z, metres]
  for (const t of world.reef?.types || []) { const P = t.posA || t.pos; if (P) for (let i = 0; i < t.n; i++) { const R = P[i * 4 + 3]; if (R > 0.55 && !/grass|ribbon|pebble|kelp/.test(t.name)) grown.push([P[i * 4], P[i * 4 + 2], Math.min(R * 0.62, 1.7)]); } }
  const GC = 8, near = new Map();   // (the two lists by 8 m squares)
  for (const list of [keep, grown]) for (const k of list) { const c = Math.floor(k[0] / GC) * 1000 + Math.floor(k[1] / GC); if (!near.has(c)) near.set(c, []); near.get(c).push([k[0], k[1], k[2], list === grown]); }
  function clear(x, z, R = 0.4, { plants = true, rock = true, weed = 0.02, ring = true } = {}) {
    if (courseD(x, z) < LANE + R || cutD(x, z) < CUT + R || world.edge(x, z) < 3 || WEED(x, z) > weed) return false;
    const ix = Math.floor(x / GC), iz = Math.floor(z / GC);
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const k of near.get((ix + a) * 1000 + iz + b) || []) if ((plants || !k[3]) && Math.hypot(k[0] - x, k[1] - z) < k[2] + R) return false;
    if (ring) for (const c of L.corrals) if (Math.abs(Math.hypot(c.x - x, c.z - z) - c.r) < 1.3 + R) return false;
    return !rock || solidD(x, sand(x, z) + 0.25, z) > R + 0.1;
  }
  // the nearest clear floor to a wished-for spot (or null)
  function spot(x, z, R = 0.5, o = {}, reach = 7, own = R) {   // (own: how much of it is then taken)
    for (let d = 0; d <= reach; d += 0.6) for (let k = 0, n = Math.max(1, Math.round(d * 6)); k < n; k++) { const a = (k / n) * TAU + d, px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d; if (clear(px, pz, R, o)) { near.get(Math.floor(px / GC) * 1000 + Math.floor(pz / GC))?.push([px, pz, own, false]); return [px, pz]; } }
    return null;
  }

  // ---------- the materials: one for the dressing, one for the life ----------
  const uDiver = { value: new THREE.Vector4(0, 99, 0, 0) }, uMove = { value: 1 };
  function material(live) {
    const mat = addCaustics(new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: THREE.DoubleSide }), world.time, 0.42, 0.2), before = mat.onBeforeCompile;
    mat.onBeforeCompile = (sh) => {
      before(sh);
      sh.uniforms.uDiver = uDiver; sh.uniforms.uMove = uMove;
      // aSw: x how far it sways (metres; -1: it glows), y its phase (under 0: a living thing, lit softly). The life's aPiv: where a vertex goes as its creature
      // tucks in; aSet: 1 or 2, one of two sets of parts (aK.z says which is on), 3: keeps its own colour; aK: x how far out, y phase, z the set
      sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>
        attribute vec2 aSw; uniform float uTime; uniform vec4 uDiver; uniform float uMove; varying float vGlow; varying float vSoft;
        ${live ? 'attribute vec3 aPiv; attribute float aSet; attribute vec3 aK;' : ''}`)
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          vGlow = aSw.x < 0.0 ? 1.0 : 0.0; vSoft = ${live ? '1.0' : 'aSw.y < 0.0 ? 1.0 : 0.0'};
          ${live ? 'transformed = mix(aPiv, transformed, aK.x); if ((aSet > 1.5 && aK.z > 0.5) || (aSet > 0.5 && aSet < 1.5 && aK.z < 0.5)) transformed = vec3(0.0, 0.05, 0.0); if (aSet > 2.5) vColor = color;' : ''}
          if (aSw.x > 0.0) {
            float ph = aSw.y ${live ? '+ aK.y' : '+ position.x * 0.5'};
            transformed.xz += vec2(sin(uTime * 1.15 + ph), cos(uTime * 0.9 + ph * 1.3)) * aSw.x * uMove;
            ${live ? '' : `vec3 dv = transformed - uDiver.xyz; float dl = length(dv) + 0.01;
            transformed.xz += dv.xz / dl * aSw.x * 2.2 * uDiver.w * (1.0 - smoothstep(0.6, 2.4, dl));`}
          }`);
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vGlow; varying float vSoft;')
        // (what grows and lives is lit as the reef's leafy kinds are: from above, with a little light of its own)
        .replace('#include <normal_fragment_maps>', 'normal = normalize(mix(normal, (viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz, vSoft * 0.55));\n#include <normal_fragment_maps>')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * (vGlow * 0.75 + vSoft * 0.16);');
    };
    mat.customProgramCacheKey = () => (live ? 'wv-life' : 'wv-dress');
    return mat;
  }
  const dressMat = material(false), lifeMat = material(true);
  // wood grain on the boards, posts and staves (K.box, K.cyl), faint soft patches on the rest; what grows, lives or glows stays smooth
  addNoise(dressMat, `if (dot(nzG, nzG) > 0.5) diffuseColor.rgb = nzWood(diffuseColor.rgb, nzP * 1.5, nzG, 0.8);
    else diffuseColor.rgb = nzSoft(diffuseColor.rgb, nzP, 0.5, 0.5 * (1.0 - max(vSoft, vGlow)));`, 'world', true);
  dressMat.userData.inkFlat = lifeMat.userData.inkFlat = true;   // ink: hard planes, as the planks and rocks

  // ---------- building: loose triangles gathered into one geometry ----------
  // A kit K writes parts into `out`; `K.frame` is where they go (a matrix), so a prop is drawn round its own foot.
  function kit() {
    const out = { pos: [], col: [], sw: [], piv: [], set: [], idx: [], gra: [] }, same = new Map(), K = { out, frame: new THREE.Matrix4(), tuck: null, set: 0, ph: 0 };
    const nm = new THREE.Matrix4(), gv = new THREE.Vector3(); let nth = 0;
    // g: a geometry; o: { p, r (euler), s, c (colour, or fn(x,y,z) -> colour), sw (metres, or fn(x,y,z)), glow }
    K.add = (g, o = {}) => {
      const G = g.index ? g.toNonIndexed() : g, P = G.attributes.position;
      nm.compose(v.set(...(o.p || [0, 0, 0])), q.setFromEuler(e3.set(...(o.r || [0, 0, 0]))), Array.isArray(o.s) ? s3.set(...o.s) : s3.setScalar(o.s ?? 1));
      const fc = typeof o.c === 'function', fs = typeof o.sw === 'function';
      if (!fc) col.set(o.c ?? '#ffffff');
      const shade = 0.94 + r() * 0.1;
      // (the way its wood grain runs, for nzWood: only what is brown is wood)
      const wood = o.grain && !fc && !o.glow && col.r > col.g * 1.25 && col.g > col.b * 1.15 && col.g > col.r * 0.42;
      if (wood) gv.fromArray(o.grain).transformDirection(nm).transformDirection(K.frame); else gv.set(0, 0, 0);
      const gn = nth++ % 64;
      same.clear();   // (corners that match share a vertex: the facets are worked out per pixel)
      for (let i = 0; i < P.count; i++) {
        v.fromBufferAttribute(P, i).applyMatrix4(nm);
        const x = v.x, y = v.y, z = v.z;
        if (fc) col.set(o.c(x, y, z));
        v.applyMatrix4(K.frame);
        const R8 = Math.min(255, col.r * shade * 255) | 0, G8 = Math.min(255, col.g * shade * 255) | 0, B8 = Math.min(255, col.b * shade * 255) | 0;
        const key = Math.imul(Math.round(v.x * 2000), 73856093) ^ Math.imul(Math.round(v.y * 2000), 19349663) ^ Math.imul(Math.round(v.z * 2000), 83492791) ^ (R8 << 16 | G8 << 8 | B8), at = same.get(key), n = out.pos.length / 3;
        if (at !== undefined && Math.abs(out.pos[at * 3] - v.x) + Math.abs(out.pos[at * 3 + 1] - v.y) + Math.abs(out.pos[at * 3 + 2] - v.z) < 0.003 && out.col[at * 3] === R8 && out.col[at * 3 + 1] === G8) { out.idx.push(at); continue; }
        same.set(key, n); out.idx.push(n);
        out.pos.push(v.x, v.y, v.z); out.col.push(R8, G8, B8); out.set.push(K.set); out.gra.push(gv.x * 127, gv.y * 127, gv.z * 127, gn);
        out.sw.push(o.glow ? -1 : fs ? o.sw(x, y, z) : o.sw || 0, K.ph);
        if (K.tuck) { const t = K.tuck(x, y, z); v2.set(t[0], t[1], t[2]).applyMatrix4(K.frame); out.piv.push(v2.x, v2.y, v2.z); }
      }
      if (G !== g) G.dispose(); g.dispose();
      return K;
    };
    K.box = (w, h, d, c, p, rot, o) => K.add(new THREE.BoxGeometry(w, h, d), { c, p, r: rot, grain: w >= h && w >= d ? [1, 0, 0] : h >= d ? [0, 1, 0] : [0, 0, 1], ...o });
    K.cyl = (r0, r1, h, n, c, p, rot, o) => K.add(new THREE.CylinderGeometry(r1, r0, h, n, 1, !!o?.open), { c, p, r: rot, grain: h > r0 * 0.5 ? [0, 1, 0] : [1, 0, 0], ...o });
    K.ball = (R, n, m, c, p, s, o) => K.add(new THREE.SphereGeometry(R, n, m), { c, p, s, ...o });
    K.ring = (R, t, c, p, rot, o = {}) => K.add(new THREE.TorusGeometry(R, t, o.side || 4, o.seg || 12, o.arc || TAU), { c, p, r: rot, ...o });
    K.flat = (pts, c, p, rot, o) => { const g = new THREE.BufferGeometry(), a = []; for (let i = 1; i < pts.length - 1; i++) for (const k of [0, i, i + 1]) a.push(pts[k][0], pts[k][1], 0); g.setAttribute('position', new THREE.Float32BufferAttribute(a, 3)); return K.add(g, { c, p, r: rot, ...o }); };   // (a flat many-sided shape; convex)
    K.tri = (list, o) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(list.flat(), 3)); return K.add(g, o); };
    // a rope or a stalk through points: `rad` a number or one a point; n sides
    K.rope = (pts, rad, n, c, o) => {
      const rg = [], a = [], t = new THREE.Vector3(), x = new THREE.Vector3(), y = new THREE.Vector3();
      for (let i = 0; i < pts.length; i++) {
        const A = pts[Math.max(0, i - 1)], B = pts[Math.min(pts.length - 1, i + 1)], R = Array.isArray(rad) ? rad[i] : rad;
        t.set(B[0] - A[0], B[1] - A[1], B[2] - A[2]).normalize(); x.set(Math.abs(t.y) > 0.8 ? 1 : 0, Math.abs(t.y) > 0.8 ? 0 : 1, 0).cross(t).normalize(); y.crossVectors(t, x);
        rg.push(Array.from({ length: n }, (_, k) => { const w = (k / n) * TAU, cs = Math.cos(w) * R, sn = Math.sin(w) * R; return [pts[i][0] + x.x * cs + y.x * sn, pts[i][1] + x.y * cs + y.y * sn, pts[i][2] + x.z * cs + y.z * sn]; }));
      }
      for (let i = 0; i < rg.length - 1; i++) for (let k = 0; k < n; k++) { const l = (k + 1) % n; a.push(rg[i][k], rg[i][l], rg[i + 1][k], rg[i][l], rg[i + 1][l], rg[i + 1][k]); }
      return K.tri(a, { c, ...o });
    };
    K.done = () => {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(out.pos, 3));
      g.setAttribute('color', new THREE.BufferAttribute(new Uint8Array(out.col), 3, true));
      g.setAttribute('aSw', new THREE.Float32BufferAttribute(out.sw, 2));
      if (!out.piv.length) g.setAttribute('aGrain', new THREE.BufferAttribute(new Int8Array(out.gra), 4, true));
      if (out.piv.length) { g.setAttribute('aPiv', new THREE.Float32BufferAttribute(out.piv, 3)); g.setAttribute('aSet', new THREE.BufferAttribute(new Uint8Array(out.set), 1)); }
      g.setIndex(out.idx); g.computeBoundingSphere();
      return g;
    };
    return K;
  }
  const glows = [];   // [x, y, z, size, above?]: a soft light round each lantern
  // a chunk: a place's dressing. how: 'under' (in the water), 'deck' (the pier: seen from both), 'top' (on the islands: only from above)
  const GROWN = /^(star|urchin|anemone|cup coral|leaves|tuft|planter)$/;
  const all = kit();
  function chunk(name, how = 'under', see = SEE, over = 0.4) {   // (over: what is under the water, seen from over it: this much of its reach)
    roll(name); const K = all, from = all.out.idx.length, v0 = all.out.pos.length, a = { K, name, how };
    const note = (kind, x, y, z, n = UP, on = how === 'top' ? 'land' : 'sand') => { soft = GROWN.test(kind); return api.anchors.push({ kind, at: name, x, y, z, nx: n.x, ny: n.y, nz: n.z, on }); };
    let soft = false;
    const frame = (x, y, z, up, yaw, s) => { K.frame.compose(v.set(x, y, z), q.setFromUnitVectors(UP, up).multiply(q2.setFromAxisAngle(UP, yaw)), s3.setScalar(s)); K.ph = (soft ? -1 : 1) * (r() * TAU + 0.01); };
    // stand something on the sand, leaning with it (up 1) or upright (up 0), its foot `sink` metres in
    a.stand = (kind, x, z, fn, { yaw = r() * TAU, up = 1, sink = 0.02, s = 1 } = {}) => { const n = new THREE.Vector3(); lean(x, z, n).lerp(UP, 1 - up).normalize(); const y = sand(x, z); note(kind, x, y, z); frame(x, y - sink, z, n, yaw, s); fn(K); };
    // on a rock's face: h from rockAt
    a.stick = (kind, h, fn, { yaw = r() * TAU, s = 1, sink = 0.015, tilt = 1 } = {}) => { const n = h.n.clone(); note(kind, h.p.x, h.p.y, h.p.z, h.n, 'rock'); n.lerp(UP, 1 - tilt).normalize(); frame(h.p.x - h.n.x * sink, h.p.y - h.n.y * sink, h.p.z - h.n.z * sink, n, yaw, s); fn(K); };
    // on a level or upright face of something built (deck, wall, post): `yaw` is the way it faces; on: what it touches
    a.set = (kind, x, y, z, yaw, fn, { s = 1, n = UP, on = 'wood' } = {}) => { note(kind, x, y, z, n, on); frame(x, y, z, UP, yaw, s); fn(K); };
    a.land = (kind, x, z, fn, { yaw = r() * TAU, sink = 0.04, s = 1 } = {}) => { const y = landY(x, z, true); if (y === null) return null; note(kind, x, y, z); frame(x, y - sink, z, UP, yaw, s); fn(K); return y; };
    a.free = (fn) => { K.frame.identity(); fn(K); };
    a.close = () => {   // (one place at a time: close one before the next is begun)
      const P = all.out.pos, n = all.out.idx.length - from; if (!n) return;
      let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = v0; i < P.length; i += 3) { x0 = Math.min(x0, P[i]); x1 = Math.max(x1, P[i]); z0 = Math.min(z0, P[i + 2]); z1 = Math.max(z1, P[i + 2]); }
      api.chunks.push({ name, how, see, over, from, n, v0: v0 / 3, v1: P.length / 3, x: (x0 + x1) / 2, z: (z0 + z1) / 2, r: Math.hypot(x1 - x0, z1 - z0) / 2, tris: n / 3, on: false });
    };
    return a;
  }

  // ---------- the props: each drawn round its own foot (y up, facing +z) ----------
  const P = {
    crate: (w = 0.62, c = WOOD) => (K) => { const h = w * 0.82, e = w / 2, d = '#7d5c3e'; K.box(w * 0.93, h, w * 0.93, c, [0, h / 2, 0]); for (const y of [0.07, 0.93]) K.box(w, h * 0.14, w, d, [0, h * y, 0]); for (const x of [-1, 1]) for (const z of [-1, 1]) K.box(0.08, h * 0.98, 0.08, d, [x * (e - 0.035), h / 2, z * (e - 0.035)]); for (const [x, z, ry] of [[0, e - 0.02, 0], [0, -e + 0.02, 0], [e - 0.02, 0, 1], [-e + 0.02, 0, 1]]) K.box(w * 0.98, 0.07, 0.03, d, [x, h / 2, z], [0, ry * Math.PI / 2, ry ? 0 : 0.62], ry ? { r: [0, Math.PI / 2, 0.62] } : null); },
    barrel: (c = '#a8784a', hoop = IRON) => (K) => { K.cyl(0.24, 0.31, 0.38, 10, c, [0, 0.19, 0], null, { open: true }).cyl(0.31, 0.24, 0.38, 10, c, [0, 0.57, 0], null, { open: true }); K.cyl(0.24, 0.24, 0.03, 10, DARK, [0, 0.745, 0]).flat(poly(10, 0.24), DARK, [0, 0.03, 0], [Math.PI / 2, 0, 0]); for (const [y, R] of [[0.12, 0.275], [0.38, 0.322], [0.64, 0.275]]) K.cyl(R, R, 0.06, 10, hoop, [0, y, 0], null, { open: true }); },
    coil: (c = ROPE) => (K) => { for (let i = 0; i < 3; i++) K.ring(0.27 - i * 0.02, 0.045, c, [0, 0.045 + i * 0.075, 0], [Math.PI / 2, 0, i], { seg: 12 }); K.rope([[0.25, 0.04, 0.1], [0.42, 0.03, 0.22], [0.56, 0.03, 0.14]], 0.035, 4, c); },
    bucket: (c = TEAL) => (K) => { K.cyl(0.14, 0.19, 0.3, 9, c, [0, 0.15, 0], null, { open: true }); K.cyl(0.14, 0.14, 0.02, 9, NAVY, [0, 0.06, 0]); K.ring(0.19, 0.015, CREAM, [0, 0.3, 0], [Math.PI / 2, 0, 0], { seg: 9, side: 3 }); K.ring(0.18, 0.012, IRON, [0, 0.3, 0], [0.5, 0, 0], { seg: 8, side: 3, arc: Math.PI }); },
    basket: (c = '#d9ac68') => (K) => { K.cyl(0.24, 0.34, 0.3, 10, (x, y) => (Math.floor(y * 14) % 2 ? c : '#b98544'), [0, 0.15, 0], null, { open: true }); for (const [y, R] of [[0.02, 0.25], [0.15, 0.3], [0.3, 0.345]]) K.ring(R, 0.025, '#b98544', [0, y, 0], [Math.PI / 2, 0, 0], { seg: 10, side: 3 }); K.cyl(0.24, 0.24, 0.02, 10, '#8a6236', [0, 0.05, 0]); K.ring(0.33, 0.024, c, [0, 0.29, 0], null, { seg: 10, side: 3, arc: Math.PI }); K.box(0.3, 0.05, 0.3, RED, [0.05, 0.2, 0], [0.1, 0.5, 0.12]); },
    lantern: (K, y = 0, s = 1, glow = GLASS) => { K.cyl(0.11 * s, 0.11 * s, 0.05 * s, 6, IRON, [0, y - 0.13 * s, 0]); K.cyl(0.085 * s, 0.085 * s, 0.2 * s, 6, glow, [0, y, 0], null, { open: true, glow: true }); for (let k = 0; k < 3; k++) { const a = (k / 3) * TAU; K.box(0.018 * s, 0.22 * s, 0.018 * s, IRON, [Math.cos(a) * 0.1 * s, y, Math.sin(a) * 0.1 * s]); } K.cyl(0.13 * s, 0.03 * s, 0.09 * s, 6, IRON, [0, y + 0.14 * s, 0]); K.ring(0.05 * s, 0.012 * s, IRON, [0, y + 0.22 * s, 0], null, { seg: 7, side: 3 }); },
    // a wagon wheel, half sunk: built standing in the x-y plane, its hub at y
    wheel: (R = 0.62, y = 0.3) => (K) => { K.ring(R, 0.055, WOOD, [0, y, 0], null, { seg: 16, s: [1, 1, 1.3] }); K.ring(R + 0.045, 0.022, IRON, [0, y, 0], null, { seg: 16, side: 3, s: [1, 1, 2.6] }); for (let k = 0; k < 8; k++) if (k !== 5) K.box(0.05, R - 0.08, 0.05, DARK, [Math.cos((k / 8) * TAU) * R * 0.53, y + Math.sin((k / 8) * TAU) * R * 0.53, 0], [0, 0, (k / 8) * TAU - Math.PI / 2]); K.cyl(0.11, 0.11, 0.22, 8, WOOD, [0, y, 0], [Math.PI / 2, 0, 0]); K.cyl(0.055, 0.055, 0.26, 6, IRON, [0, y, 0], [Math.PI / 2, 0, 0]); },
    anchor: (c = '#66717e') => (K) => { K.box(0.09, 1.25, 0.09, c, [0, 0.72, 0]); K.ring(0.11, 0.028, c, [0, 1.42, 0], null, { seg: 9 }); K.cyl(0.035, 0.035, 0.75, 6, WOOD, [0, 1.17, 0], [Math.PI / 2, 0, 0]); K.ring(0.5, 0.05, c, [0, 0.62, 0], [0, 0, Math.PI + 0.35], { seg: 9, arc: Math.PI - 0.7, side: 5 }); for (const s of [-1, 1]) K.tri([[s * 0.36, 0.36, 0.13], [s * 0.36, 0.36, -0.13], [s * 0.58, 0.62, 0], [s * 0.36, 0.36, 0.13], [s * 0.58, 0.62, 0], [s * 0.5, 0.3, 0]], { c }); },
    log: (n = 1.7) => (K) => { K.rope([[-n / 2, 0.1, 0], [-n * 0.2, 0.13, 0.06], [n * 0.15, 0.12, -0.03], [n / 2, 0.16, 0.05]], [0.1, 0.135, 0.12, 0.07], 6, '#b9a184'); K.rope([[-n * 0.1, 0.16, 0.04], [-n * 0.02, 0.38, 0.1], [n * 0.02, 0.52, 0.02]], [0.06, 0.045, 0.015], 5, '#a8906f'); K.rope([[n * 0.2, 0.14, 0], [n * 0.3, 0.3, -0.14]], [0.05, 0.015], 5, '#a8906f'); },
    jar: (c = '#d98a5a') => (K) => { K.cyl(0.1, 0.26, 0.3, 8, c, [0, 0.13, 0], null, { open: true }).cyl(0.26, 0.11, 0.24, 8, c, [0, 0.4, 0], null, { open: true }).cyl(0.11, 0.15, 0.1, 8, c, [0, 0.57, 0], null, { open: true }); K.cyl(0.255, 0.255, 0.05, 8, CREAM, [0, 0.285, 0], null, { open: true }); K.cyl(0.1, 0.1, 0.02, 8, '#3c2a2a', [0, 0.54, 0]); for (const s of [-1, 1]) K.ring(0.1, 0.025, c, [s * 0.17, 0.48, 0], [0, 0, 0], { seg: 6, side: 3 }); },
    // the little things that grow
    star: (c = '#ff8a4c', R = 0.27) => (K) => { for (let k = 0; k < 5; k++) { const a = (k / 5) * TAU, b = 0.62, A = [Math.cos(a) * R, 0.015, Math.sin(a) * R], l = [Math.cos(a - b) * R * 0.44, 0.01, Math.sin(a - b) * R * 0.44], m = [Math.cos(a + b) * R * 0.44, 0.01, Math.sin(a + b) * R * 0.44], t = [0, R * 0.3, 0]; K.tri([l, t, A, A, t, m], { c }); } K.cyl(R * 0.17, R * 0.1, 0.03, 5, '#fff0d0', [0, R * 0.29, 0]); },
    urchin: (c = '#9a6ad0') => (K) => { K.ball(0.15, 8, 5, c, [0, 0.09, 0], [1, 0.8, 1]); for (let i = 0; i < 15; i++) { const y = 0.08 + 0.92 * ((i + 0.5) / 15), h = Math.sqrt(1 - y * y), a = i * 2.4, d = [Math.cos(a) * h, y, Math.sin(a) * h]; K.tri([[d[0] * 0.12 - d[2] * 0.032, 0.09 + d[1] * 0.1, d[2] * 0.12 + d[0] * 0.032], [d[0] * 0.12 + d[2] * 0.032, 0.09 + d[1] * 0.1, d[2] * 0.12 - d[0] * 0.032], [d[0] * 0.3, 0.09 + d[1] * 0.29, d[2] * 0.3]], { c: i % 3 ? c : '#e2c8ff' }); } },
    // an anemone: a stout foot and a ring of fat, pale-tipped arms
    nem: (c = '#ff9ec2', tip = '#fff4d8', n = 8) => (K) => { K.cyl(0.2, 0.17, 0.2, 7, c, [0, 0.08, 0], null, { open: true }); K.cyl(0.17, 0.06, 0.05, 7, '#fff0c8', [0, 0.2, 0]); for (let i = 0; i < n; i++) { const a = (i / n) * TAU + (i % 2) * 0.2, R = i % 2 ? 0.16 : 0.1, o = i % 2 ? 0.27 : 0.15, H = i % 2 ? 0.3 : 0.4; K.rope([[Math.cos(a) * R, 0.15, Math.sin(a) * R], [Math.cos(a) * o, 0.12 + H * 0.65, Math.sin(a) * o], [Math.cos(a) * (o + 0.02), 0.12 + H, Math.sin(a) * (o + 0.02)]], [0.055, 0.058, 0.03], 4, (x, y) => (y > 0.1 + H * 0.9 ? tip : c), { sw: (x, y) => Math.max(0, y - 0.13) * 0.2 }); } },
    cups: (c = '#ffb347', n = 6) => (K) => { K.ball(0.2, 7, 3, c, [0, 0, 0], [1, 0.35, 1]); for (let i = 0; i < n; i++) { const a = i * 2.4, R = 0.095 * Math.sqrt(i), h = 0.26 - R * 0.45 + r() * 0.05, w = 0.075 + r() * 0.02, k = 1.2 * R, t = [Math.sin(a) * k * 2, 0, -Math.cos(a) * k * 2], x = Math.cos(a) * R, z = Math.sin(a) * R; K.cyl(w * 0.6, w, h, 6, c, [x + Math.cos(a) * h * k, h / 2, z + Math.sin(a) * h * k], t, { open: true }); K.cyl(w * 0.25, w * 0.92, 0.05, 6, '#fff0c0', [x + Math.cos(a) * h * k * 1.75, h * 0.93, z + Math.sin(a) * h * k * 1.75], t, { open: true }); } },
    // a tuft of broad leaves (blue-green, rose or sand: the grapes are the only bright yellow-green)
    leaves: (c = '#5cc4a8', n = 6, H = 0.5) => (K) => { for (let i = 0; i < n; i++) { const a = i * 2.4, h = H * (0.7 + r() * 0.5), cs = Math.cos(a), sn = Math.sin(a), w = 0.12, o = 0.13 + r() * 0.12, sw = (x, y) => Math.max(0, y) * 0.16, b0 = [-sn * 0.04, 0, cs * 0.04], b1 = [sn * 0.04, 0, -cs * 0.04], m0 = [cs * o * 0.6 - sn * w, h * 0.55, sn * o * 0.6 + cs * w], m1 = [cs * o * 0.6 + sn * w, h * 0.55, sn * o * 0.6 - cs * w]; K.tri([b0, b1, m0, b1, m1, m0, m0, m1, [cs * o * 1.4, h, sn * o * 1.4]], { c, sw }); } },
    stones: (n = 4, R = 0.4) => (K) => { for (let i = 0; i < n; i++) { const a = r() * TAU, d = Math.sqrt(r()) * R, s = 0.1 + r() * 0.13; K.add(new THREE.IcosahedronGeometry(s, 0), { c: pick(['#e0cfa8', '#c9b898', '#f0e2c0', '#bcc6c4']), p: [Math.cos(a) * d, s * 0.3, Math.sin(a) * d], r: [0, a, 0], s: [1.25, 0.7, 1] }); } },
  };
  // painted pictures for the signs (flat, facing +z, about a metre across at s 1)
  const pic = {
    // a tide stallion: a curled tail, a crest, a long snout
    stallion: (K, c, x, y, z, s = 1) => { const at = [[0.03, 0.36], [-0.03, 0.25], [-0.075, 0.12], [-0.06, -0.02], [0, -0.14], [0.045, -0.25], [0.02, -0.35], [-0.06, -0.38], [-0.1, -0.32], [-0.065, -0.28]], w = [0.07, 0.07, 0.095, 0.105, 0.08, 0.055, 0.042, 0.034, 0.025, 0.012], a = []; for (let i = 0; i < at.length - 1; i++) { const A = at[Math.max(0, i - 1)], B = at[i + 1], n0 = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1, D = at[Math.min(at.length - 1, i + 2)], n1 = Math.hypot(D[0] - at[i][0], D[1] - at[i][1]) || 1, l = [at[i][0] - (B[1] - A[1]) / n0 * w[i], at[i][1] + (B[0] - A[0]) / n0 * w[i], 0], m = [at[i][0] + (B[1] - A[1]) / n0 * w[i], at[i][1] - (B[0] - A[0]) / n0 * w[i], 0], l2 = [B[0] - (D[1] - at[i][1]) / n1 * w[i + 1], B[1] + (D[0] - at[i][0]) / n1 * w[i + 1], 0], m2 = [B[0] + (D[1] - at[i][1]) / n1 * w[i + 1], B[1] - (D[0] - at[i][0]) / n1 * w[i + 1], 0]; a.push(l, m, l2, m, m2, l2); } a.push([0.06, 0.4, 0], [0.24, 0.33, 0], [0.06, 0.29, 0], [0.24, 0.35, 0], [0.24, 0.29, 0], [0.06, 0.32, 0]); for (const k of [0, 1, 2]) a.push([-0.02 - k * 0.035, 0.42 - k * 0.09, 0], [-0.13 - k * 0.03, 0.44 - k * 0.1, 0], [-0.05 - k * 0.03, 0.33 - k * 0.09, 0]); K.tri(a, { c, p: [x, y, z], s }); K.flat(poly(5, 0.02), '#1c2230', [x + 0.06 * s, y + 0.36 * s, z + 0.006], null, { s }); },
    star: (K, c, x, y, z, s = 1) => { for (let k = 0; k < 5; k++) { const a = Math.PI / 2 + (k / 5) * TAU, p = (b, R) => [Math.cos(b) * R, Math.sin(b) * R, 0]; K.tri([[0, 0, 0], p(a - 0.628, 0.045), p(a, 0.11), [0, 0, 0], p(a, 0.11), p(a + 0.628, 0.045)], { c, p: [x, y, z], s }); } },
    arrow: (K, c, x, y, z, s = 1) => { K.flat([[-0.3, -0.045], [0.1, -0.045], [0.1, 0.045], [-0.3, 0.045]], c, [x, y, z], null, { s }); K.flat([[0.08, -0.13], [0.3, 0], [0.08, 0.13]], c, [x, y, z], null, { s }); },
    dot: (K, c, x, y, z, R = 0.05) => K.flat(poly(8, R), c, [x, y, z]),
    leaf: (K, c, x, y, z, s = 1) => { K.flat([[0, -0.16], [0.08, -0.04], [0.07, 0.08], [0, 0.18], [-0.07, 0.08], [-0.08, -0.04]], c, [x, y, z], [0, 0, -0.35], { s }); K.box(0.012 * s, 0.3 * s, 0.006, CREAM, [x, y - 0.02 * s, z + 0.004], [0, 0, -0.35]); },
    // a white windmill with a red cap, its four sails turning, on a round of blue sky
    mill: (K, x, y, z, s = 1) => {
      const f = (pts, c, d) => K.flat(pts, c, [x, y, z + d], null, { s }); f(poly(14, 0.3), '#4fa9d6', 0); f([[-0.24, -0.18], [-0.12, -0.275], [0.12, -0.275], [0.24, -0.18]], '#8fc45c', 0.004); f([[-0.125, -0.23], [0.125, -0.23], [0.065, 0.08], [-0.065, 0.08]], '#ffffff', 0.008); f([[-0.09, 0.07], [0.09, 0.07], [0, 0.2]], '#b8664a', 0.011); f([[-0.032, -0.23], [0.032, -0.23], [0.032, -0.13], [-0.032, -0.13]], NAVY, 0.011);
      for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + 0.2, cs = Math.cos(a), sn = Math.sin(a), at = (u, w) => [cs * u - sn * w, 0.08 + sn * u + cs * w], bar = (u0, u1, w0, w1) => [at(u0, w0), at(u1, w0), at(u1, w1), at(u0, w1)]; f(bar(0, 0.205, -0.01, 0.01), NAVY, 0.015); f(bar(0.045, 0.205, 0, 0.088), NAVY, 0.015); f(bar(0.055, 0.195, 0.01, 0.078), '#fffbe8', 0.019); }
      f(poly(8, 0.028), GOLD, 0.022);
    },
    hat: (K, c, x, y, z, s = 1) => { K.flat([[-0.24, -0.02], [-0.12, -0.06], [0.12, -0.06], [0.24, -0.02], [0.12, 0], [-0.12, 0]], c, [x, y, z], null, { s }); K.flat([[-0.12, -0.02], [0.12, -0.02], [0.1, 0.13], [0.03, 0.1], [-0.04, 0.14], [-0.1, 0.12]], c, [x, y, z + 0.003], null, { s }); K.box(0.23 * s, 0.03 * s, 0.006, GOLD, [x, y + 0.01 * s, z + 0.006]); },
  };
  const poly = (n, R) => Array.from({ length: n }, (_, i) => [Math.cos((i / n) * TAU) * R, Math.sin((i / n) * TAU) * R]);
  // a board of two or three planks, its middle at y; the picture is painted on both faces
  const board = (K, w, h, y, paint, { c = '#e3c48e', n = 2, z = 0, both = true } = {}) => { for (let i = 0; i < n; i++) K.box(w * (0.95 + r() * 0.08), h / n - 0.02, 0.05, i % 2 ? c : '#d6b47c', [(r() - 0.5) * 0.04, y - h / 2 + (i + 0.5) * (h / n), z], [0, 0, (r() - 0.5) * 0.03]); const f = K.frame.clone(); K.frame.multiply(m4.makeTranslation(0, y, 0)); paint(K, z + 0.034); if (both) { K.frame.multiply(m4.makeRotationY(Math.PI)); paint(K, 0.034 - z); } K.frame.copy(f); };
  const signpost = (w, h, y, paint, o = {}) => (K) => { K.cyl(0.075, 0.06, y + h * 0.5 + 0.55, 6, DARK, [0, (y + h * 0.5 + 0.55) / 2 - 0.4, -0.07]); board(K, w, h, y, (_, z) => paint(K, z), o); K.ring(0.085, 0.022, ROPE, [0, y - h / 2 - 0.05, -0.07], [Math.PI / 2, 0, 0], { seg: 8, side: 3 }); };
  // a net between two top corners, hanging `drop` with a belly in it, corks along the top
  const net = (K, a, b, drop, { n = 7, m = 4, c = '#efe0b4', belly = 0.18, corks = true } = {}) => {
    const at = (u, w) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u) - drop * w * (0.82 + 0.18 * Math.sin(u * Math.PI)) - Math.sin(u * Math.PI) * 0.12, lerp(a[2], b[2], u) + Math.sin(w * Math.PI * 0.8) * belly], sw = (x, y) => clamp((Math.max(a[1], b[1]) - y) / drop, 0, 1) * 0.07, t = 0.017;
    const line = (A, B) => { const dx = B[0] - A[0], dy = B[1] - A[1], l = Math.hypot(dx, dy) || 1, x = -dy / l * t, y = dx / l * t; K.tri([[A[0] - x, A[1] - y, A[2]], [A[0] + x, A[1] + y, A[2]], [B[0] + x, B[1] + y, B[2]], [A[0] - x, A[1] - y, A[2]], [B[0] + x, B[1] + y, B[2]], [B[0] - x, B[1] - y, B[2]]], { c, sw }); };
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const u = i / n, w = j / m, d = (i + j) % 2; line(at(u + (d ? 0 : 1 / n), w), at(u + (d ? 1 / n : 0), w + 1 / m)); }
    K.rope([at(0, 0), at(0.25, 0), at(0.5, 0), at(0.75, 0), at(1, 0)], 0.02, 4, ROPE);
    if (corks) for (let i = 0; i <= 4; i++) K.ball(0.07, 6, 4, i % 2 ? RED : CREAM, at(i / 4, 0.02));
  };
  // a sagging line from a to b: at(u) along it
  const sag = (a, b, d) => (u) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u) - Math.sin(u * Math.PI) * d, lerp(a[2], b[2], u)];
  const line = (K, at, n = 6, R = 0.014, c = ROPE) => K.rope(Array.from({ length: n + 1 }, (_, i) => at(i / n)), R, 3, c);
  const bunting = (K, a, b, d, n) => { const at = sag(a, b, d), dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz) || 1, ux = dx / l, uz = dz / l; line(K, at); for (let i = 0; i < n; i++) { const p = at((i + 0.5) / n), w = 0.12; K.tri([[p[0] - ux * w, p[1], p[2] - uz * w], [p[0] + ux * w, p[1], p[2] + uz * w], [p[0], p[1] - 0.3, p[2]]], { c: [GOLD, RED, BLUE, '#5fe0a8', CREAM][i % 5], sw: (x, y) => Math.max(0, p[1] - y) * 0.25 }); } };
  const bulbs = (K, a, b, d, n) => { const at = sag(a, b, d); line(K, at); for (let i = 0; i < n; i++) { const p = at((i + 0.5) / n); K.ball(0.055, 5, 4, [GLASS, '#ffb0a0', '#a8f0e0'][i % 3], [p[0], p[1] - 0.06, p[2]], null, { glow: true }); } };
  const lamp = (ch, x, y, z, big = 1) => glows.push([x, y, z, big, ch.how === 'top' || y > 0]);

  // what grows on a rock: a scatter over its faces, seen from above and all round. All of it stays under the waves (TOP):
  // near the surface things are smaller, and highest up there are only starfish. TALL: how high and how wide each is at s 1
  const TOP = -0.17, TALL = { star: [0.1, 0.27], urchin: [0.4, 0.3], anemone: [0.54, 0.3], 'cup coral': [0.34, 0.26], leaves: [0.6, 0.26] };
  const fits = (name, h, s) => Math.min(s, (TOP - h.p.y) / (TALL[name][0] + TALL[name][1] * Math.sqrt(Math.max(0, 1 - h.n.y * h.n.y))));
  // the rock goes on under the whole of its foot (not half over an edge)
  const ta = new THREE.Vector3(), tb = new THREE.Vector3();
  const firm = (h, R) => {
    ta.set(Math.abs(h.n.y) > 0.8 ? 1 : 0, Math.abs(h.n.y) > 0.8 ? 0 : 1, 0).cross(h.n).normalize(); tb.crossVectors(h.n, ta);
    for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2, t = R * Math.cos(a), w = R * Math.sin(a), x = h.p.x + ta.x * t + tb.x * w, y = h.p.y + ta.y * t + tb.y * w, z = h.p.z + ta.z * t + tb.z * w; if (y > sand(x, z) - 0.03 && !rockAt(x + h.n.x * 0.3, y + h.n.y * 0.3, z + h.n.z * 0.3, -h.n.x, -h.n.y, -h.n.z, 0.39)) return false; }
    return true;
  };
  function growOn(ch, x, z, R, n, kinds, { minY = -9, maxY = -0.35 } = {}) {
    const seen = [];
    for (let i = 0, k = 0; i < n * 14 && k < n; i++) {
      const a = r() * TAU, d = Math.sqrt(r()) * R, side = r() < 0.45, px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d;
      const h = side ? rockAt(x + Math.cos(a) * (R + 2), sand(x + Math.cos(a) * R, z + Math.sin(a) * R) + 0.25 + r() * 1.1, z + Math.sin(a) * (R + 2), -Math.cos(a), -0.15, -Math.sin(a), R * 1.6) : rockDown(px, pz);
      if (!h || h.n.y < -0.1 || h.p.y > maxY || h.p.y < minY || h.p.y < sand(h.p.x, h.p.z) + 0.08 || seen.some((s) => s.distanceTo(h.p) < 0.5)) continue;
      if (!clear(h.p.x, h.p.z, 0.15, { rock: false, plants: false }) || !firm(h, 0.26)) continue;
      let [name, fn, tilt = 1, s = 1] = pick(kinds)(); s *= 0.85 + r() * 0.4;
      if (fits(name, h, s) < 0.6 * s) [name, fn, tilt, s] = STAR();
      s = fits(name, h, s); if (s < 0.6) continue;
      seen.push(h.p); k++; ch.stick(name, h, fn, { tilt, s });
    }
  }
  const STAR = () => ['star', P.star(pick(['#ff8a4c', '#ffc044', '#ff6f8c', '#c78cf0'])), 1, 1.1], URCHIN = () => ['urchin', P.urchin(pick(['#9a6ad0', '#6a86d8', '#d0689c'])), 1, 1.1], NEM = () => ['anemone', P.nem(...pick([['#ff9ec2', '#fff4d8'], ['#7fe0d0', '#fffbe6'], ['#ffb46a', '#fff2dc'], ['#cda8f8', '#ffffff']])), 0.7, 1.25], CUPS = () => ['cup coral', P.cups(pick(['#ffb347', '#ff8468', '#ffd75c'])), 1, 1.2], LEAF = () => ['leaves', P.leaves(pick(['#5cc4a8', '#e88aa8', '#d8a868'])), 0.6, 1.15];

  // =====================================================================================================================
  // ---------- the pier: its deck (y 0.88), its rail (north side), its pilings, the platform over the barn ----------
  const PR = L.pier, B = L.wetBarn, DECK = 0.88, pz = PR.z;
  {
    const ch = chunk('pier', 'deck', 54), K = ch.K, plat = B.z0 + 1.15;   // (the platform's seaward edge)
    // lanterns on tall posts along the rail, bulbs strung between
    const tops = [];
    for (let x = PR.x1 + 2; x < PR.x0 - 7; x += 8) { ch.set('lamp post', x, DECK, pz + 1.2, 0, (k) => { k.box(0.1, 1.95, 0.1, DARK, [0, 0.975, 0]); k.box(0.07, 0.07, 0.5, DARK, [0, 1.85, -0.2]); k.box(0.05, 0.05, 0.34, DARK, [0, 1.68, -0.13], [0.8, 0, 0]); k.frame.multiply(m4.makeTranslation(0, 0, -0.4)); P.lantern(k, 1.56, 1.2); }); lamp(ch, x, DECK + 1.56, pz + 0.8); tops.push([x, DECK + 1.9, pz + 1.2]); }
    ch.free((k) => { for (let i = 0; i < tops.length - 1; i++) bulbs(k, tops[i], tops[i + 1], 0.45, 7); });
    // on the deck: stores by the edge, out of the way of the board
    ch.set('crate', -29.4, DECK, pz - 0.75, 0.2, P.crate(0.66)); ch.set('crate', -30.2, DECK, pz - 0.8, -0.15, P.crate(0.6, '#c79a68')); ch.set('crate', -29.75, DECK + 0.53, pz - 0.78, 0.5, P.crate(0.5, '#8fb7b0'), { on: 'prop' });
    ch.set('barrel', -36.4, DECK, pz - 0.85, 0, P.barrel()); ch.set('barrel', -37.1, DECK, pz - 0.75, 1, P.barrel('#8c6a94', BRASS)); ch.set('rope coil', -35.4, DECK, pz - 0.8, 1, P.coil()); ch.set('bucket', -37.9, DECK, pz - 0.95, 0, P.bucket());
    ch.set('rope coil', -31.4, DECK, pz + 0.8, 2, P.coil('#f0a08a')); ch.set('bucket', -26.6, DECK, pz - 0.95, 0.6, P.bucket(RED));
    ch.set('barrel', -57, DECK, pz - 0.8, 0, P.barrel('#a8784a', BRASS)); ch.set('rope coil', -56.1, DECK, pz - 0.85, 0, P.coil());
    // a net hung to dry on the rail, a ring buoy beside it
    ch.free((k) => net(k, [-44.6, 1.68, pz + 1.33], [-41.4, 1.68, pz + 1.33], 1.35, { belly: 0.1 })); api.anchors.push({ kind: 'net', at: 'pier', x: -43, y: 1.68, z: pz + 1.3, nx: 0, ny: 0, nz: 1, on: 'wood' });
    for (const [x, c] of [[-34, RED], [-52.5, BLUE]]) ch.set('ring buoy', x, 1.66, pz + 1.3, 0, (k) => { for (let i = 0; i < 4; i++) k.ring(0.27, 0.075, i % 2 ? CREAM : c, [0, -0.28, 0.07], [0, 0, (i / 4) * TAU], { seg: 4, side: 5, arc: TAU / 4 }); }, { n: new THREE.Vector3(0, 0, 1) });
    // the platform: the long supper table under its lanterns, benches, stools of rope
    const tx = (B.x0 + B.x1) / 2, tz = plat + 1.15;
    ch.set('table', tx, DECK, tz, 0, (k) => {
      for (let i = 0; i < 3; i++) k.box(5.2, 0.07, 0.29, i % 2 ? '#c99e6c' : '#bb8e5e', [0, 0.78, (i - 1) * 0.3]);
      for (const x of [-2.2, 0, 2.2]) for (const s of [-1, 1]) k.box(0.08, 0.86, 0.08, DARK, [x, 0.39, s * 0.24], [s * 0.35, 0, 0]);
      for (const s of [-1, 1]) { k.box(4.8, 0.06, 0.28, '#a87c50', [0, 0.46, s * 0.85]); for (const x of [-2, 0, 2]) k.box(0.08, 0.45, 0.22, DARK, [x, 0.22, s * 0.85]); }
      k.box(5.24, 0.012, 0.36, '#e9f3f4', [0, 0.822, 0]); for (let i = 0; i < 7; i++) k.box(0.18, 0.014, 0.365, RED, [-2.3 + i * 0.77, 0.824, 0]);
      for (let i = 0; i < 6; i++) for (const s of [-1, 1]) { const x = -2.1 + i * 0.84; k.cyl(0.07, 0.115, 0.06, 7, (i + (s > 0)) % 2 ? BLUE : CREAM, [x, 0.85, s * 0.3]); }
      k.cyl(0.13, 0.1, 0.26, 8, BLUE, [0.5, 0.95, 0]); k.cyl(0.1, 0.03, 0.08, 8, BLUE, [0.5, 1.12, 0]); k.rope([[0.6, 0.9, 0], [0.72, 1, 0], [0.76, 1.08, 0]], 0.022, 4, BLUE); k.ring(0.08, 0.018, BLUE, [0.38, 0.97, 0], null, { seg: 7, side: 3 });   // the coffee pot
      k.cyl(0.2, 0.24, 0.08, 9, '#d8a05a', [-0.9, 0.86, 0]); k.ball(0.2, 9, 4, '#f0c27a', [-0.9, 0.9, 0], [1, 0.32, 1]);   // a pie
    });
    const posts = [[B.x0 - 0.2, plat + 0.1], [B.x1 + 0.2, plat + 0.1], [B.x0 - 0.2, pz - 1.5], [B.x1 + 0.2, pz - 1.5]];
    for (const [x, z] of posts) ch.set('post', x, DECK, z, 0, (k) => { k.box(0.11, 2.3, 0.11, DARK, [0, 1.15, 0]); k.ball(0.09, 6, 4, BRASS, [0, 2.36, 0]); });
    const hang = (i) => [posts[i][0], DECK + 2.24, posts[i][1]];
    ch.free((k) => { bunting(k, hang(0), hang(1), 0.55, 24); bunting(k, hang(2), hang(3), 0.5, 24); });
    { const at = sag(hang(0), hang(3), 0.4), at2 = sag(hang(2), hang(1), 0.4); ch.free((k) => { line(k, at); line(k, at2); });
      for (const [f, u] of [[at, 0.28], [at, 0.72], [at2, 0.28], [at2, 0.72], [at, 0.5]]) { const p = f(u); K.frame.makeTranslation(p[0], p[1] - 0.26, p[2]); K.ph = 0; P.lantern(K, 0, 1.25); lamp(ch, p[0], p[1] - 0.26, p[2]); } }
    ch.set('crate', B.x0 + 0.5, DECK, plat + 0.6, 0.1, P.crate(0.68, '#c79a68')); ch.set('crate', B.x0 + 0.5, DECK + 0.56, plat + 0.58, 0.4, P.crate(0.52), { on: 'prop' }); ch.set('barrel', B.x0 + 1.25, DECK, plat + 0.45, 0, P.barrel('#6c8fa8', BRASS));
    ch.set('barrel', B.x1 - 0.5, DECK, plat + 0.5, 0, P.barrel()); ch.set('basket', B.x1 - 1.25, DECK, plat + 0.45, 0.4, P.basket());
    // over the platform's seaward edge: two nets, a ladder down into the water, ring-and-rope fenders
    const ez = B.z0 + 1;
    for (const x of [B.x0 + 1.6, B.x1 - 4.6]) { ch.free((k) => net(k, [x, 0.76, ez], [x + 2.9, 0.76, ez], 0.58, { belly: -0.12, n: 7, m: 3 })); api.anchors.push({ kind: 'net', at: 'pier', x: x + 1.4, y: 0.76, z: ez, nx: 0, ny: 0, nz: -1, on: 'wood' }); }
    ch.set('ladder', B.x1 - 1.1, 0.8, ez, 0, (k) => { for (const s of [-1, 1]) k.box(0.07, 1.85, 0.07, WOOD, [s * 0.24, -0.62, -0.03]); for (let i = 0; i < 5; i++) k.box(0.44, 0.05, 0.06, WOOD, [0, 0.05 - i * 0.34, -0.03]); }, { n: new THREE.Vector3(0, 0, -1) });
    for (const x of [B.x0 + 0.7, B.x1 - 1.9]) ch.set('fender', x, 0.8, ez, 0, (k) => { k.rope([[0, 0.05, -0.02], [0, -0.35, -0.08]], 0.02, 4, ROPE); k.ball(0.15, 7, 5, CREAM, [0, -0.52, -0.12], [1, 1.3, 1]); k.cyl(0.155, 0.155, 0.09, 7, RED, [0, -0.52, -0.12], null, { open: true }); }, { n: new THREE.Vector3(0, 0, -1) });
    // the pilings: mussels at the tide line, weed under it, a starfish here and there
    for (let i = 0, x = PR.x0 - 2; x >= PR.x1; x -= 4, i++) for (const s of [-1, 1]) {
      const z = pz + s * (1.3 + 0.2); if (x < B.x1 + 0.5 && x > B.x0 - 0.5) continue;
      const fy = -world.floorDepth(x, z) - 0.4, rad = (y) => lerp(0.2, 0.24, (0.9 - y) / (0.9 - fy)) * 0.93;
      K.ph = r() * TAU; K.frame.makeTranslation(x, 0, z);
      for (let k = 0; k < 12; k++) { const a = r() * TAU, y = -0.55 + r() * 0.75, R = rad(y); K.add(new THREE.OctahedronGeometry(0.075, 0), { c: pick(['#2f3f6e', '#3f5590', '#27305a']), p: [Math.cos(a) * R, y, Math.sin(a) * R], r: [r() * 0.6, -a, r() * 0.6], s: [0.7, 1.5, 0.8] }); }
      for (let k = 0; k < 7; k++) { const a = (k / 7) * TAU + r() * 0.4, y = -0.35 - r() * 0.3, R = rad(y), h = 0.4 + r() * 0.5, cs = Math.cos(a), sn = Math.sin(a); K.tri([[cs * R - sn * 0.05, y, sn * R + cs * 0.05], [cs * R + sn * 0.05, y, sn * R - cs * 0.05], [cs * (R + 0.14), y - h, sn * (R + 0.14)]], { c: pick(['#4f8f5c', '#6f9a4a', '#3f8a78']), sw: (p, h2) => clamp((y - h2) / h, 0, 1) * 0.1 }); }
      if ((i + (s > 0)) % 2 === 0) { const a = s > 0 ? 1.9 : -1.3, y = -1 - r() * 0.5, R = rad(y) + 0.015, n = new THREE.Vector3(Math.cos(a), 0, Math.sin(a)); K.frame.compose(v.set(x + n.x * R, y, z + n.z * R), q.setFromUnitVectors(UP, n), s3.setScalar(1)); P.star(pick(['#ff8a4c', '#ffb844', '#f0627c']), 0.19)(K); api.anchors.push({ kind: 'star', at: 'pier', x: x + n.x * R, y, z: z + n.z * R, nx: n.x, ny: 0, nz: n.z, on: 'wood' }); }
    }
    ch.close();
  }

  // ---------- the Wet Barn: outside its door, and within ----------
  {
    let ch = chunk('barn', 'under', 50); const K = ch.K, out = B.x0, W = (n) => ({ n });
    const face = { W: W(new THREE.Vector3(-1, 0, 0)), N: W(new THREE.Vector3(0, 0, -1)), S: W(new THREE.Vector3(0, 0, 1)), E: W(new THREE.Vector3(-1, 0, 0)), w: W(new THREE.Vector3(1, 0, 0)) };
    // over the door: a painted board with a stallion between two stars
    ch.set('sign', out, -2.5, pz, -Math.PI / 2, (k) => { board(k, 2.5, 0.86, 0, (_, z) => { pic.stallion(k, TEAL, 0, -0.01, z, 0.95); pic.star(k, RED, -0.62, 0, z, 1.7); pic.star(k, GOLD, 0.68, 0, z, 1.7); pic.dot(k, BLUE, -1, 0, z, 0.07); pic.dot(k, BLUE, 1.04, 0, z, 0.07); }, { n: 3, z: 0.06, both: false }); k.box(2.66, 0.07, 0.1, DARK, [0, 0.45, 0.05]); k.box(2.66, 0.07, 0.1, DARK, [0, -0.45, 0.05]); }, face.W);
    // a lantern each side of it, tack on the wall, a planter, stores at the corner
    const bracket = (k) => { k.box(0.16, 0.5, 0.05, DARK, [0, 0.1, 0.025]); k.box(0.06, 0.06, 0.22, DARK, [0, 0.38, 0.11]); k.frame.multiply(m4.makeTranslation(0, 0, 0.18)); P.lantern(k, 0.06, 1.2); };
    for (const z of [-52.75, -47.25]) { ch.set('lantern', out, -3.7, z, -Math.PI / 2, bracket, face.W); lamp(ch, out - 0.18, -3.64, z, 1.25); }
    const tack = (c1, c2) => (k) => { k.box(0.7, 0.1, 0.05, DARK, [0, 0.12, 0.025]); for (const x of [-0.22, 0.22]) k.cyl(0.025, 0.02, 0.16, 5, BRASS, [x, 0.12, 0.1], [Math.PI / 2, 0, 0]); k.ring(0.17, 0.028, c1, [-0.22, -0.06, 0.12], null, { seg: 11 }); k.ring(0.13, 0.024, ROPE, [-0.2, -0.05, 0.15], null, { seg: 11 }); k.ring(0.16, 0.034, c2, [0.22, -0.07, 0.12], [0, 0, -Math.PI / 2 + 0.45 + Math.PI], { seg: 9, arc: TAU - 1.1 }); };   // (a coiled bridle, and a brass tail ring: what a stallion holds on by, our horseshoe)
    ch.set('tack', out, -4.3, -53.9, -Math.PI / 2, tack(RED, BRASS), face.W); ch.set('tack', out, -4.3, -46.1, -Math.PI / 2, tack(TEAL, BRASS), face.W);
    for (const z of [-53.4, -47.35]) { const y = sand(out - 0.17, z); ch.stand('planter', out - 0.17, z, (k) => { k.box(1.1, 0.36, 0.28, WOOD, [0, 0.12, 0]); k.box(1.16, 0.06, 0.32, DARK, [0, 0.3, 0]); k.box(1, 0.02, 0.22, '#6a5140', [0, 0.32, 0]); }, { yaw: -Math.PI / 2, up: 0, sink: 0.05 }); for (const d of [-0.32, 0, 0.32]) { K.frame.compose(v.set(out - 0.17, y + 0.26, z + d), q.identity(), s3.set(0.42, 0.8, 0.8)); K.ph = -0.1 - r() * 6; (d ? P.nem(...pick([['#ff9ec2', '#fff0c8'], ['#ffb870', '#fff2dc']]), 9) : P.leaves('#5cc4a8', 6, 0.6))(K); } }
    ch.stand('barrel', out - 0.45, -54.75, P.barrel('#8c6a94', BRASS), { up: 0.5 }); ch.stand('crate', out - 1.2, -54.7, P.crate(0.62), { yaw: 0.2, up: 0.5 }); ch.stand('rope coil', out - 1.95, -54.9, P.coil());
    // a hitching rail on the sand north of the way in? no: the way in stays clear. South of it, a trough of kelp
    { const s = spot(out - 4.6, -55.6, 0.9, { rock: false }, 4); if (s) ch.stand('trough', s[0], s[1], (k) => { k.box(1.7, 0.08, 0.5, WOOD, [0, 0.22, 0]); for (const d of [-1, 1]) { k.box(1.7, 0.3, 0.06, d > 0 ? WOOD : '#a07a54', [0, 0.36, d * 0.26], [d * 0.15, 0, 0]); k.box(0.07, 0.42, 0.56, DARK, [d * 0.82, 0.2, 0]); } for (let i = 0; i < 6; i++) k.ball(0.17, 6, 4, i % 2 ? '#4f8f62' : '#3f7f6a', [-0.6 + i * 0.24, 0.42, (i % 2 - 0.5) * 0.12], [1, 0.6, 0.9]); }, { yaw: 0.5 }); }
    ch.close(); ch = chunk('barn inside', 'under', 50, 0.02);   // (under its roof: nothing of it shows from up at the surface)
    // inside. The north wall: a board of tack, saddle blankets on a rail; the south: a shelf over the bench, brushes, a broom
    const n = B.z1 - 0.3, s = B.z0 + 0.3, east = B.x1 - 0.3, west = B.x0 + 0.3;
    ch.set('tack', -47.6, -3.9, n, Math.PI, tack(BLUE, BRASS), face.N); ch.set('tack', -46.7, -3.9, n, Math.PI, tack(RED, '#cfd6dc'), face.N);
    ch.set('blankets', -47.15, -4.75, n, Math.PI, (k) => { k.cyl(0.03, 0.03, 1.9, 6, DARK, [0, 0, 0.17], [0, 0, Math.PI / 2]); for (const x of [-0.9, 0.9]) k.box(0.05, 0.05, 0.2, DARK, [x, 0, 0.09]); [[RED, GOLD], [TEAL, CREAM], [NAVY, '#ff9ec2']].forEach(([c, d], i) => { const x = -0.58 + i * 0.58; for (const zz of [0.13, 0.215]) { k.box(0.46, 0.5, 0.025, c, [x, -0.24, zz]); for (const y of [-0.14, -0.36]) k.box(0.465, 0.05, 0.03, d, [x, y, zz]); } k.box(0.46, 0.03, 0.11, c, [x, 0.035, 0.17]); }); }, face.N);
    ch.set('shelf', -50.4, -4, s, 0, (k) => { k.box(2.1, 0.06, 0.32, WOOD, [0, 0, 0.17]); for (const x of [-0.85, 0.85]) k.box(0.05, 0.24, 0.22, DARK, [x, -0.12, 0.18], [0.5, 0, 0]); [[BLUE, 0.13], ['#ff9ec2', 0.1], [GLASS, 0.12], ['#8fd0c0', 0.1], [RED, 0.12]].forEach(([c, w], i) => { const x = -0.82 + i * 0.41; k.cyl(w * 0.8, w * 0.8, w * 2, 7, c, [x, 0.03 + w, 0.16]); k.cyl(w * 0.6, w * 0.6, 0.05, 7, DARK, [x, 0.055 + w * 2, 0.16]); }); }, face.S);
    ch.set('sign', -47, -3.5, s, 0, (k) => board(k, 1.15, 0.72, 0, (_, z) => { pic.hat(k, '#8a5a3a', 0, -0.02, z, 1.6); pic.star(k, RED, -0.42, 0.2, z, 0.8); pic.star(k, RED, 0.42, 0.2, z, 0.8); }, { z: 0.04, both: false }), face.S);
    ch.set('broom', -45.75, sand(-45.75, s + 0.16), s + 0.16, 0, (k) => { k.box(0.045, 1.5, 0.045, WOOD, [0, 0.92, -0.05], [-0.09, 0, 0.06]); k.cyl(0.17, 0.05, 0.34, 7, '#d8b45a', [0.03, 0.17, 0.02], [-0.09, 0, 0.06]); k.ring(0.075, 0.018, RED, [0.02, 0.32, 0], [Math.PI / 2, 0, 0], { seg: 7, side: 3 }); }, { on: 'sand' });
    ch.stand('bucket', -48.35, s + 0.35, P.bucket(), { up: 0 }); ch.stand('bucket', -47.8, s + 0.3, P.bucket(RED), { up: 0 }); ch.stand('barrel', -46.75, s + 0.45, P.barrel('#6c8fa8', BRASS), { up: 0 }); ch.stand('basket', -45.6, n - 0.45, P.basket(), { up: 0 }); ch.stand('crate', -48.3, n - 0.42, P.crate(0.6, '#c79a68'), { yaw: 0.12, up: 0 }); ch.stand('rope coil', -52.1, -47, P.coil('#f0a08a'), { up: 0 });
    // over each stall: a name board with a painted stallion in its own colour, a tail ring for luck on the posts
    const sw = (B.z1 - B.z0 - 1.2) / 3; ['#ff8f7a', '#7fc6e8', '#b79af0'].forEach((c, i) => ch.set('stall sign', east, -3.75, B.z0 + 0.6 + (i + 0.5) * sw, -Math.PI / 2, (k) => { board(k, 1.2, 0.62, 0, (_, z) => { pic.stallion(k, c, 0, 0, z, 0.74); for (let d = 0; d <= i; d++) { pic.dot(k, NAVY, -0.4 + (d % 2) * 0.12, 0.08 - (d >> 1) * 0.13, z, 0.04); } pic.star(k, GOLD, 0.42, 0.02, z, 1); }, { z: 0.04, both: false }); }, face.E));
    for (const z of [-53.4, -46.6]) ch.set('tack', west, -3.9, z, Math.PI / 2, tack('#8c6a94', BRASS), face.w);
    // lanterns on ropes from the roof
    for (const [x, z] of [[-49.9, -53.6], [-49.9, -46.4]]) { ch.set('hung lantern', x, B.pocket.y + 0.89, z, 0, (k) => { k.rope([[0, 0, 0], [0, -1.01, 0]], 0.016, 3, ROPE); P.lantern(k, -1.27, 1.3); }, { n: new THREE.Vector3(0, -1, 0) }); lamp(ch, x, B.pocket.y - 0.38, z, 1.35); }
    ch.close();
  }

  // ---------- the corrals: a painted board by each gate, a lantern, a trough, stores ----------
  const COATC = { 1: '#ff8f7a', 2: '#7fc6e8', 3: '#b79af0' };
  for (const c of L.corrals) {
    const ch = chunk('corral ' + c.id), g = c.id === 1 ? Math.PI / 2 : c.id === 2 ? Math.PI : -Math.PI / 2, o = { ring: false };
    const by = (side, fwd, R = 0.4) => spot(c.x + Math.cos(g) * (c.r + fwd) - Math.sin(g) * side, c.z + Math.sin(g) * (c.r + fwd) + Math.cos(g) * side, R, o, 3.4), look = Math.PI / 2 - g;
    let s = by(3.4, 1.9);
    if (s) { ch.stand('corral board', s[0], s[1], signpost(1.15, 0.8, 1.15, (k, z) => { pic.stallion(k, COATC[c.id], -0.2, 0, z, 0.95); for (let d = 0; d < c.id; d++) pic.dot(k, NAVY, 0.3 + (d === 2 ? 0 : (d - (c.id === 1 ? 0 : 0.5)) * 0.16), d === 2 ? 0.1 : -0.03, z, 0.055); }), { yaw: look + 0.25, up: 0, sink: 0 }); }
    s = by(-3.3, 1.8);
    if (s) { ch.stand('lamp post', s[0], s[1], (k) => { k.cyl(0.07, 0.055, 2, 6, DARK, [0, 0.65, 0]); k.box(0.05, 0.05, 0.4, DARK, [0, 1.58, 0.17]); k.ring(0.13, 0.026, BRASS, [0, 1.18, 0.09], [0, 0, 2.1], { seg: 9, arc: TAU - 1.1 }); k.frame.multiply(m4.makeTranslation(0, 0, 0.3)); P.lantern(k, 1.3, 1.2); }, { yaw: look, up: 0, sink: 0 }); lamp(ch, s[0] + Math.sin(look) * 0.3, sand(s[0], s[1]) + 1.3, s[1] + Math.cos(look) * 0.3, 1.1); }
    s = by(-4.8, 1.6, 0.7); if (s) ch.stand('barrel', s[0], s[1], P.barrel(c.id === 2 ? '#6c8fa8' : '#a8784a', BRASS), { up: 0.7 });
    s = by(-5.7, 1.9, 0.5); if (s) ch.stand('rope coil', s[0], s[1], P.coil());
    s = by(5, 1.6, 0.6); if (s) ch.stand('crate', s[0], s[1], P.crate(0.6, c.id === 1 ? '#c79a68' : '#8fb7b0'));
    s = by(5.9, 1.5, 0.4); if (s) ch.stand('basket', s[0], s[1], P.basket());
    // the side people come from, when it isn't the gate's
    if (c.id === 3) { const [a1, a2] = [Math.PI / 2 + 0.62, Math.PI / 2 - 0.55], put = (a, d, R = 0.5) => spot(c.x + Math.cos(a) * (c.r + d), c.z + Math.sin(a) * (c.r + d), R, o, 2.4); s = put(a1, 2.6); if (s) ch.stand('corral board', s[0], s[1], signpost(1.15, 0.8, 1.15, (k, z) => { pic.stallion(k, COATC[3], -0.2, 0, z, 0.95); for (let d = 0; d < 3; d++) pic.dot(k, NAVY, 0.3 + (d === 2 ? 0 : (d - 0.5) * 0.16), d === 2 ? 0.1 : -0.03, z, 0.055); }), { yaw: 0.2, up: 0, sink: 0 }); s = put(a2, 2.4); if (s) ch.stand('barrel', s[0], s[1], P.barrel('#8c6a94', BRASS), { up: 0.7 }); s = put(a2 - 0.13, 2.6); if (s) ch.stand('crate', s[0], s[1], P.crate(0.6)); s = put(a1 + 0.16, 2.5); if (s) ch.stand('rope coil', s[0], s[1], P.coil('#f0a08a')); s = put(a2 + 0.16, 2.8); if (s) ch.stand('basket', s[0], s[1], P.basket()); }
    // round the ring's outside: things that like a sheltered foot
    for (let i = 0; i < 16; i++) { const a = r() * TAU, d = c.r + 1.5 + r() * 2.6, x = c.x + Math.cos(a) * d, z = c.z + Math.sin(a) * d; if (Math.abs(Math.atan2(Math.sin(a - g), Math.cos(a - g))) < 0.45 || !clear(x, z, 0.3, { ring: false })) continue; const [name, fn, , sc] = pick([STAR, URCHIN, NEM, CUPS, LEAF, () => ['stones', P.stones(), 1, 1]])(); ch.stand(name, x, z, fn, { s: sc }); }
    ch.close();
  }

  // ---------- Saddle Key, under the water and on it; Marlow's shores ----------
  {
    const S = L.saddleKey, ch = chunk('saddle key'), kinds = [STAR, URCHIN, NEM, CUPS, LEAF, NEM];
    growOn(ch, S.x, S.z, 9.5, 26, kinds, { maxY: -0.45 });
    for (let i = 0; i < 18; i++) { const a = r() * TAU, d = 9 + r() * 5, x = S.x + Math.cos(a) * d * 1.15, z = S.z + Math.sin(a) * d; if (!clear(x, z, 0.35) || sand(x, z) > -0.9) continue; const [name, fn, , sc] = pick([STAR, URCHIN, NEM, CUPS, LEAF, () => ['stones', P.stones(), 1, 1]])(); ch.stand(name, x, z, fn, { s: sc }); }
    { const s = spot(S.x + 6, S.z - 11, 0.8); if (s) ch.stand('wagon wheel', s[0], s[1], P.wheel(0.62, 0.34), { yaw: 0.6, up: 0.6, sink: 0 }); }
    { const s = spot(S.x - 8.5, S.z - 9.5, 0.7); if (s) ch.stand('jar', s[0], s[1], P.jar(), { sink: 0.05 }); }
    ch.close();
    const top = chunk('saddle porch', 'top');
    top.set('hung lantern', S.x - 2.4, 3.2, S.z - 1.9, 0, (k) => P.lantern(k, -0.32, 1.2), { on: 'land', n: new THREE.Vector3(0, -1, 0) }); lamp(top, S.x - 2.4, 2.88, S.z - 1.9);
    top.free((k) => bunting(k, [S.x - 2.9, 3.1, S.z - 2.2], [S.x + 0.9, 3.1, S.z - 2.2], 0.25, 9));
    // (the island's grass has grown over the old porch: a low deck of fresh planks stands level on it, with the chair and a crate)
    const DX = S.x + 0.1, DZ = S.z - 1.62, under = [[0, 0], [-0.95, -0.55], [0.95, -0.55], [-0.95, 0.55], [0.95, 0.55]].map(([x, z]) => landTop(DX + x, DZ + z, 2.6, null) ?? 1.1), deckY = Math.max(...under) + 0.05;
    top.set('low deck', DX, under[0], DZ, 0, (k) => { const h = deckY - under[0], lo = Math.min(...under) - 0.12 - under[0]; for (let i = 0; i < 6; i++) k.box(0.305, 0.06, 1.14, i % 2 ? '#c99e6c' : '#bb8e5e', [(i - 2.5) * 0.315, h - 0.03, 0]); for (const z of [-0.5, 0.5]) k.box(1.8, h - 0.06 - lo, 0.08, DARK, [0, (h - 0.06 + lo) / 2, z]); for (const x of [-0.86, 0.86]) k.box(0.08, h - 0.06 - lo, 1, DARK, [x, (h - 0.06 + lo) / 2, 0]); }, { on: 'land' });
    top.set('rocking chair', S.x - 0.2, deckY, S.z - 1.62, Math.PI, (k) => { k.box(0.55, 0.05, 0.5, '#c79a68', [0, 0.42, 0]); k.box(0.55, 0.65, 0.05, '#c79a68', [0, 0.78, -0.27], [-0.18, 0, 0]); for (const s of [-1, 1]) { k.ring(0.72, 0.028, DARK, [s * 0.25, 0.745, -0.03], [0, Math.PI / 2, -Math.PI / 2 - 0.75], { seg: 8, side: 4, arc: 1.5 }); k.box(0.05, 0.4, 0.05, DARK, [s * 0.25, 0.22, 0.2]); k.box(0.05, 0.4, 0.05, DARK, [s * 0.25, 0.22, -0.2]); k.box(0.05, 0.05, 0.5, DARK, [s * 0.27, 0.66, 0]); } k.box(0.46, 0.06, 0.4, RED, [0, 0.47, 0]); }, { on: 'prop' });
    top.set('crate', S.x + 0.68, deckY, S.z - 1.5, 0.2, P.crate(0.5), { on: 'prop' });
    top.land('barrel', S.x + 2.2, S.z - 1.6, P.barrel('#6c8fa8', BRASS)); top.land('rope coil', S.x + 2.9, S.z - 2.4, P.coil());
    // a net drying on a frame
    { const y = landY(S.x + 4.2, S.z - 3.2, true); if (y !== null) { const x = S.x + 4.2, z = S.z - 3.2; for (const d of [-1.1, 1.1]) top.land('post', x + d, z, (k) => k.box(0.09, 1.7, 0.09, DARK, [0, 0.75, 0]), { yaw: 0 }); top.free((k) => { net(k, [x - 1.1, y + 1.5, z], [x + 1.1, y + 1.5, z], 1.1, { n: 6, m: 4, belly: 0.1 }); }); } }
    vane(top, S.x - 1, S.z + 1, '#2f3a4e');
    for (const [x, z] of [[-6.2, 1.5], [3.4, -4.3], [6.3, -1], [-2.2, -4.6], [5, 2.8]]) top.land('tuft', S.x + x, S.z + z, tuft);
    top.close();
  }
  function boat(k) {   // a little rowing boat, blue and cream, an oar across it
    const n = 6, rg = [[-1.3, 0.12, 0.62], [-0.8, 0.42, 0.46], [0, 0.55, 0.42], [0.8, 0.44, 0.46], [1.35, 0.04, 0.7]], a = [], b = [];
    for (let i = 0; i < rg.length - 1; i++) for (const s of [-1, 1]) { const [x0, w0, h0] = rg[i], [x1, w1, h1] = rg[i + 1], lo = (w) => w * 0.5; a.push([x0, 0.02, s * lo(w0) * 0.7], [x1, 0.02, s * lo(w1) * 0.7], [x0, h0 * 0.6, s * w0 * 0.92], [x1, 0.02, s * lo(w1) * 0.7], [x1, h1 * 0.6, s * w1 * 0.92], [x0, h0 * 0.6, s * w0 * 0.92]); b.push([x0, h0 * 0.6, s * w0 * 0.92], [x1, h1 * 0.6, s * w1 * 0.92], [x0, h0, s * w0], [x1, h1 * 0.6, s * w1 * 0.92], [x1, h1, s * w1], [x0, h0, s * w0]); }
    for (let i = 0; i < rg.length - 1; i++) { const [x0, w0] = rg[i], [x1, w1] = rg[i + 1]; a.push([x0, 0.02, -w0 * 0.35], [x1, 0.02, -w1 * 0.35], [x0, 0.02, w0 * 0.35], [x1, 0.02, -w1 * 0.35], [x1, 0.02, w1 * 0.35], [x0, 0.02, w0 * 0.35]); }
    k.tri(a, { c: BLUE }); k.tri(b, { c: CREAM }); for (const x of [-0.6, 0.35]) k.box(0.22, 0.05, 0.86, WOOD, [x, 0.32, 0]); k.rope([[-1.1, 0.5, 0.35], [0.9, 0.52, -0.3]], 0.025, n - 1, '#c79a68'); k.box(0.4, 0.03, 0.14, RED, [1.05, 0.53, -0.35], [0, 0.32, 0]);
  }
  function vane(ch, x, z, c) {   // a weathervane: an arrow with a stallion on it, on the roof's ridge
    const y = landY(x, z); if (y === null) return;
    ch.set('weathervane', x, y, z, 0.7, (k) => { k.cyl(0.03, 0.025, 1.1, 5, c, [0, 0.48, 0]); k.box(0.7, 0.03, 0.03, c, [0, 0.45, 0]); k.box(0.03, 0.03, 0.7, c, [0, 0.45, 0]); k.box(1.1, 0.035, 0.03, c, [0, 0.72, 0]); k.flat([[0, -0.12], [0.24, 0], [0, 0.12]], c, [0.5, 0.72, 0]); k.flat([[-0.16, -0.1], [0, 0], [-0.16, 0.1]], c, [-0.48, 0.72, 0]); pic.stallion(k, c, 0, 1.12, 0, 0.95); k.ball(0.06, 6, 4, BRASS, [0, 0.62, 0]); }, { on: 'land' });
  }
  function tuft(k) { for (let i = 0; i < 9; i++) { const a = i * 2.4, h = 0.25 + r() * 0.25, d = 0.05 + r() * 0.13; k.tri([[Math.cos(a) * d - 0.03, 0, Math.sin(a) * d], [Math.cos(a) * d + 0.03, 0, Math.sin(a) * d], [Math.cos(a) * d * 2.4, h, Math.sin(a) * d * 2.4]], { c: i % 2 ? '#8fc45c' : '#a9d66e', sw: (x, y) => y * 0.1 }); } for (let i = 0; i < 3; i++) { const a = i * 2.1 + 1, x = Math.cos(a) * 0.17, z = Math.sin(a) * 0.17, h = 0.36 + r() * 0.12; k.box(0.018, h, 0.018, '#7fb04c', [x, h / 2, z]); k.cyl(0.02, 0.085, 0.05, 6, pick(['#ff8fb0', '#ffd34a', '#ffffff', '#b99af4']), [x, h, z]); k.ball(0.03, 5, 3, '#ffb03a', [x, h + 0.03, z]); } }
  {
    const M = L.marlow, ch = chunk('marlow shore', 'under', 54);
    // under the water: what grows on the island's rocky foot, thickest toward the pier and the places people swim
    for (const [a, n] of [[2.75, 10], [3.3, 8], [3.9, 6], [4.7, 6], [5.5, 5], [2.1, 5]]) growOn(ch, M.x + Math.cos(a) * M.rx * 0.86, M.z + Math.sin(a) * M.rz * 0.86, 6, n, [STAR, URCHIN, NEM, CUPS, LEAF], { maxY: -0.45 });
    ch.close();
    const top = chunk('marlow town', 'top');
    // on it: a washing line of bandanas, boats, stores and lanterns by the shore, flowers, a weathervane on the ranch barn
    vane(top, 16, -53, '#2f3a4e'); vane(top, -9, -55, '#8a5a3a');
    const wash = (x0, z0, x1, z1) => { const y0 = landY(x0, z0, true), y1 = landY(x1, z1, true); if (y0 === null || y1 === null) return; for (const [x, z] of [[x0, z0], [x1, z1]]) top.land('post', x, z, (k) => { k.box(0.1, 2.2, 0.1, DARK, [0, 1, 0]); k.box(0.1, 0.08, 0.7, DARK, [0, 1.95, 0]); }, { yaw: 0 }); const at = sag([x0, y0 + 2, z0], [x1, y1 + 2, z1], 0.2); top.free((k) => { line(k, at); [RED, GOLD, BLUE, '#ff9ec2', TEAL, CREAM].forEach((c, i) => { const p = at((i + 0.7) / 6.4), w = 0.24, dx = (x1 - x0), dz = (z1 - z0), l = Math.hypot(dx, dz), ux = dx / l * w, uz = dz / l * w, sw = (x, y) => Math.max(0, p[1] - y) * 0.2, h = i % 2 ? 0.55 : 0.48; k.tri(i % 2 ? [[p[0] - ux, p[1], p[2] - uz], [p[0] + ux, p[1], p[2] + uz], [p[0] + ux, p[1] - h, p[2] + uz], [p[0] - ux, p[1], p[2] - uz], [p[0] + ux, p[1] - h, p[2] + uz], [p[0] - ux, p[1] - h, p[2] - uz]] : [[p[0] - ux * 1.2, p[1], p[2] - uz * 1.2], [p[0] + ux * 1.2, p[1], p[2] + uz * 1.2], [p[0], p[1] - h, p[2]]], { c, sw }); }); }); };
    wash(-19.5, -56.2, -14.6, -55); wash(-9.5, -46.6, -5, -46.8);
    top.land('boat', -20.5, -64.5, boat, { yaw: 2.2, sink: 0.1 }); top.land('boat', -7, -72.6, boat, { yaw: 1.2, sink: 0.1 }); top.land('boat', 7.5, -45.2, boat, { yaw: -0.6, sink: 0.1 });
    for (const [x, z] of [[-19.4, -53], [-19.2, -47.9 - 1.2]]) top.land('barrel', x, z, P.barrel()); for (const [x, z, y] of [[-18.4, -50.4, 0.2], [-17.6, -50.1, -0.3], [-12, -71, 0.4], [1.5, -73, 0.4]]) top.land('crate', x, z, P.crate(0.7, pick([WOOD, '#c79a68', '#8fb7b0'])), { yaw: y }); top.land('rope coil', -20, -51.6, P.coil()); top.land('basket', -11, -70.9, P.basket());
    for (const [x, z] of [[-20.6, -49.4], [-12.5, -47.9], [-16, -67.5], [0.5, -71.8], [13, -47.6]]) { const y = top.land('lamp post', x, z, (k) => { k.cyl(0.075, 0.06, 2.6, 6, DARK, [0, 1.1, 0]); k.box(0.05, 0.05, 0.5, DARK, [0, 2.3, 0.2]); k.frame.multiply(m4.makeTranslation(0, 0, 0.36)); P.lantern(k, 2.02, 1.3); }, { yaw: 3.6 }); if (y !== null) lamp(top, x + Math.sin(3.6) * 0.36, y + 1.98, z + Math.cos(3.6) * 0.36); }
    top.land('wagon wheel', -13, -51.6, P.wheel(0.6, 0.6), { yaw: 0.4 }); top.land('wagon wheel', 12.8, -50.4, P.wheel(0.7, 0.7), { yaw: 0.05 });
    for (let i = 0; i < 26; i++) { const a = r() * TAU, d = 0.55 + r() * 0.36; top.land('tuft', M.x + Math.cos(a) * 24 * d, M.z + Math.sin(a) * 15.5 * d, tuft); }
    top.close();
  }

  // ---------- the grape flats: tended like a garden. The snail pools: full of small life ----------
  for (const f of L.flats) {
    const ch = chunk('flat ' + f.id), o = { rock: true, plants: false };
    growOn(ch, f.x, f.z, f.r * 0.95, 18, [STAR, URCHIN, CUPS, NEM, NEM, STAR]);
    const toward = Math.atan2(-f.z, -f.x);
    const bx = f.x + Math.cos(toward) * f.r * 0.98, bz = f.z + Math.sin(toward) * f.r * 0.98;
    let s = spot(bx, bz, 1.3, o, 6, 0.4) || spot(bx, bz, 0.4, o); if (s) ch.stand('garden board', s[0], s[1], signpost(0.85, 0.62, 0.85, (k, z) => { pic.leaf(k, '#3f8a5c', -0.14, 0, z, 1.25); pic.leaf(k, '#3f8a5c', 0.12, 0, z, 1.25); pic.star(k, GOLD, 0.32, 0.17, z, 0.6); }), { yaw: Math.PI / 2 - toward, up: 0, sink: 0 });
    s = spot(f.x + Math.cos(toward + 0.35) * f.r * 0.85, f.z + Math.sin(toward + 0.35) * f.r * 0.85, 0.4, o); if (s) ch.stand('basket', s[0], s[1], P.basket());
    s = spot(f.x + Math.cos(toward + 0.42) * f.r * 0.9, f.z + Math.sin(toward + 0.42) * f.r * 0.9, 0.4, o); if (s) ch.stand('basket', s[0], s[1], P.basket('#c9b27a'), { s: 0.8 });
    s = spot(f.x + Math.cos(toward - 0.3) * f.r * 0.9, f.z + Math.sin(toward - 0.3) * f.r * 0.9, 0.4, o); if (s) ch.stand('rake', s[0], s[1], (k) => { k.box(0.05, 1.5, 0.05, WOOD, [0, 0.55, 0], [0.12, 0, 0.08]); k.box(0.5, 0.06, 0.05, DARK, [-0.06, 1.27, 0.09]); for (let i = 0; i < 5; i++) k.box(0.025, 0.16, 0.03, DARK, [-0.26 + i * 0.1, 1.36, 0.09]); }, { up: 0, sink: 0 });
    // tidy rings of stones, as round garden beds
    for (const d of [0.9, 2.2, -1.4]) { const c0 = spot(f.x + Math.cos(toward + d) * f.r * 0.8, f.z + Math.sin(toward + d) * f.r * 0.8, 0.8, o); if (!c0) continue; for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU, x = c0[0] + Math.cos(a) * 0.72, z = c0[1] + Math.sin(a) * 0.72; ch.stand('stone', x, z, (k) => k.ball(0.15, 6, 4, pick(['#cdbb98', '#e2d3b0', '#b7a68c']), [0, 0.05, 0], [1.2, 0.75, 1])); } ch.stand('leaves', c0[0], c0[1], P.leaves(pick(['#5cc4a8', '#e88aa8']), 9, 0.6)); for (const k of [0, 2.1, 4.2]) ch.stand('cup coral', c0[0] + Math.cos(k) * 0.38, c0[1] + Math.sin(k) * 0.38, P.cups(pick(['#ffb347', '#ff7a5c'])), { s: 0.9 }); }
    ch.close();
  }
  for (const [i, p] of L.pools.entries()) {
    const ch = chunk('pool ' + (i + 1));
    growOn(ch, p.x, p.z, p.r + 2.4, 30, [STAR, URCHIN, NEM, NEM, CUPS, LEAF], { maxY: -0.4 });
    for (let k = 0; k < 20; k++) { const a = r() * TAU, d = p.r * Math.sqrt(r()) * 1.3, x = p.x + Math.cos(a) * d, z = p.z + Math.sin(a) * d; if (!clear(x, z, 0.3)) continue; const [name, fn, , sc] = pick([STAR, URCHIN, NEM, CUPS, LEAF, () => ['stones', P.stones(), 1, 1]])(); ch.stand(name, x, z, fn, { s: sc }); }
    ch.close();
  }

  // ---------- where you arrive, by the Whisper Weed, out in the lagoon and down the Dip: small finds ----------
  const finds = {
    wheel: (ch, x, z) => { ch.stand('wagon wheel', x, z, P.wheel(0.66, 0.28), { up: 0.4, sink: 0 }); skirt(ch, x, z, 0.95, 3); },
    anchor: (ch, x, z) => { ch.stand('anchor', x, z, (k) => { k.frame.multiply(m4.makeRotationX(0.5)); P.anchor()(k); }, { sink: 0.16 }); skirt(ch, x, z, 0.95, 3); },
    log: (ch, x, z) => { ch.stand('driftwood', x, z, P.log(), { sink: 0.03 }); skirt(ch, x, z, 0.8, 3); },
    jar: (ch, x, z) => { ch.stand('jar', x, z, (k) => { k.frame.multiply(m4.makeRotationZ(1.2)).multiply(m4.makeTranslation(-0.2, -0.05, 0)); P.jar(pick(['#d98a5a', '#5a9ab8', '#e0b45a']))(k); }, { sink: 0 }); ch.stand('jar', ...near2(x, z, 0.62), P.jar('#c9785a'), { sink: 0.06 }); skirt(ch, x, z, 1, 3); },
    crates: (ch, x, z) => { ch.stand('crate', x, z, P.crate(0.62)); ch.stand('barrel', ...near2(x, z, 0.8), (k) => { k.frame.multiply(m4.makeTranslation(0, 0.27, 0)).multiply(m4.makeRotationX(Math.PI / 2)).multiply(m4.makeTranslation(0, -0.38, 0)); P.barrel()(k); }, { sink: 0.03 }); skirt(ch, x, z, 1.15, 3); },
    garden: (ch, x, z) => { ch.stand('stones', x, z, P.stones(5, 0.5)); skirt(ch, x, z, 0.8, 5); },
  };
  const near2 = (x, z, d) => { const a = r() * TAU; for (let k = 0; k < 7; k++) { const px = x + Math.cos(a + k * 0.9) * d, pz2 = z + Math.sin(a + k * 0.9) * d; if (solidD(px, sand(px, pz2) + 0.25, pz2) > 0.4) return [px, pz2]; } return [x + Math.cos(a) * d, z + Math.sin(a) * d]; };
  function skirt(ch, x, z, R, n) { for (let i = 0; i < n; i++) { const a = (i / n) * TAU + r() * 0.7, d = R * (0.75 + r() * 0.5), px = x + Math.cos(a) * d, pz2 = z + Math.sin(a) * d; if (!clear(px, pz2, 0.12, { plants: false })) continue; const [name, fn, , sc] = pick([STAR, URCHIN, NEM, CUPS, LEAF, () => ['stones', P.stones(4, 0.25), 1, 1]])(); ch.stand(name, px, pz2, fn, { s: sc * 0.9 }); } }
  {
    const sp = L.spawn, ch = chunk('arrival'), toMill = Math.atan2(L.windmill.x - sp.x, L.windmill.z - sp.z);
    const ahead = (d, side) => [sp.x + Math.sin(toMill) * d + Math.cos(toMill) * side, sp.z + Math.cos(toMill) * d - Math.sin(toMill) * side];
    let s = spot(sp.x + 6.4, sp.z + 2.6, 0.5, {}, 3);   // a signpost: the windmill, that way
    if (s) ch.stand('signpost', s[0], s[1], (k) => { k.cyl(0.08, 0.06, 2.5, 6, DARK, [0, 0.85, -0.07]); const plank = (y, w, tall, ry, paint) => { const f = k.frame.clone(); k.frame.multiply(m4.makeRotationY(ry)); board(k, w, tall, y, (_, z) => paint(z), { n: 2, both: false }); k.frame.copy(f); }; plank(1.78, 1.45, 0.62, 0.12, (z) => { pic.mill(k, -0.38, 0, z); pic.arrow(k, NAVY, 0.28, 0, z, -1.15); }); plank(1.2, 1.15, 0.42, -0.18, (z) => { pic.stallion(k, TEAL, -0.28, 0, z, 0.5); pic.arrow(k, BLUE, 0.18, 0, z, -0.95); }); k.ring(0.13, 0.03, BRASS, [0, 0.8, 0.02], [0, 0, 2.1], { seg: 9, arc: TAU - 1.1 }); }, { yaw: toMill + Math.PI / 2 + 0.5, up: 0, sink: 0 });
    for (const [d, side, what] of [[13, 4.5, 'wheel'], [19, -6, 'crates'], [6, 6.5, 'garden'], [25, 5, 'log'], [15, -10, 'garden'], [31, -3, 'jar'], [22, 13, 'garden'], [4, -8, 'log']]) { s = spot(...ahead(d, side), 0.8); if (s) finds[what](ch, s[0], s[1]); }
    ch.close();
  }
  for (const w of L.weeds) {
    const ch = chunk('weed ' + w.id), R = Math.max(w.w, w.h) * 0.62;
    for (const [i, what] of ['log', 'garden', 'wheel', 'garden', 'jar', 'garden'].entries()) { const a = i * 1.05 + w.x, s = spot(w.x + Math.cos(a) * (R + 4), w.z + Math.sin(a) * (R + 4), 0.8); if (s) finds[what](ch, s[0], s[1]); }
    ch.close();
  }
  {
    // all over the lagoon, about one every 19 m where nothing else is
    const WHAT = ['garden', 'log', 'wheel', 'garden', 'jar', 'crates', 'garden', 'anchor'];
    let k = 0;
    for (let gx = -148; gx <= 148; gx += 19) for (let gz = -140; gz <= 140; gz += 19) {
      const x = gx + (r() - 0.5) * 9, z = gz + (r() - 0.5) * 9;
      if (api.anchors.some((a) => Math.hypot(a.x - x, a.z - z) < 8)) continue;
      const s = spot(x, z, 1.3, {}, 4, 0.9) || spot(x, z, 0.9, {}, 4); if (!s || sand(s[0], s[1]) > -1.7) continue;
      const ch = chunk('find ' + k, 'under', 58); finds[WHAT[k++ % WHAT.length]](ch, s[0], s[1]); ch.close();
    }
    const D = L.blueDip, dip = chunk('dip'); dip.stand('anchor', D.x + 3, D.z - 2.5, (g) => { g.frame.multiply(m4.makeRotationX(0.42)); P.anchor('#7a8794')(g); }, { yaw: 2.2, sink: 0.3, s: 2 }); for (let i = 0; i < 9; i++) { const a = i * 0.7 + 1, d = 4 + r() * 6; finds[i % 3 ? 'garden' : 'jar'](dip, D.x + Math.cos(a) * d, D.z + Math.sin(a) * d); } dip.close();
  }

  // ---------- the dressing's one mesh: every place's vertices, and an index of the places on show ----------
  const dressGeo = all.done(), IDX = new Uint32Array(all.out.idx), live = new THREE.BufferAttribute(new Uint32Array(IDX.length), 1);
  live.setUsage(THREE.DynamicDrawUsage); dressGeo.setIndex(live);
  const dress = new THREE.Mesh(dressGeo, dressMat); dress.name = 'wv-dress'; dress.frustumCulled = false; scene.add(dress);
  api.tris = IDX.length / 3; api.verts = all.out.pos.length / 3; all.out.pos.length = all.out.col.length = all.out.sw.length = all.out.set.length = all.out.idx.length = 0;
  const CAP = 26000, order = [], nearer = (a, b) => a.gap - b.gap;   // (triangles of dressing at once: the nearest places first)
  function layOut() {
    order.length = 0; for (const c of api.chunks) if (c.on) order.push(c); order.sort(nearer);
    let n = 0; for (const c of order) if (n + c.n <= CAP * 3) { live.array.set(IDX.subarray(c.from, c.from + c.n), n); n += c.n; }
    live.clearUpdateRanges(); live.addUpdateRange(0, n); live.needsUpdate = true; dressGeo.setDrawRange(0, n); dress.visible = n > 0; api.shown = n / 3; api.laid = (api.laid || 0) + 1;
  }

  // =====================================================================================================================
  // ---------- the life: one instanced mesh a kind; `list` is everybody, only those near enough are drawn ----------
  function kindOf(name, K, cap, reach) {
    roll(name);
    const geo = K.done(), mesh = new THREE.InstancedMesh(geo, lifeMat, cap), k = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3);
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); k.setUsage(THREE.DynamicDrawUsage); geo.setAttribute('aK', k);
    mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3).fill(1), 3); mesh.instanceColor.setUsage(THREE.DynamicDrawUsage);
    mesh.frustumCulled = false; mesh.count = 0; mesh.name = 'wv-' + name; scene.add(mesh);
    const kd = { name, mesh, k, cap, reach, list: [], n: 0, tris: K.out.idx.length / 3, out: [] };
    kd.put = (o, pose, set = 0) => {   // (this frame's next one)
      if (kd.n >= kd.max) return;
      mesh.setMatrixAt(kd.n, m4.compose(v.set(o.x, o.y, o.z), o.q || q.setFromAxisAngle(UP, o.yaw), s3.setScalar(o.s)));
      k.setXYZ(kd.n, pose, o.ph, set); mesh.instanceColor.setXYZ(kd.n, o.c.r, o.c.g, o.c.b); kd.n++;
    };
    kd.max = cap;
    kd.flush = () => { mesh.count = kd.n; mesh.visible = kd.n > 0; if (kd.n) { mesh.instanceMatrix.needsUpdate = k.needsUpdate = mesh.instanceColor.needsUpdate = true; } };
    api.kinds[name] = kd;
    return kd;
  }
  const add = (kd, x, y, z, o, on = 'sand', n = UP) => { kd.list.push({ x, y, z, yaw: r() * TAU, s: 1, ph: r() * TAU, c: new THREE.Color('#ffffff'), k: 1, wait: 0, ...o }); api.anchors.push({ kind: kd.name, at: 'life', x, y, z, nx: n.x, ny: n.y, nz: n.z, on }); };

  // garden eels: banded, big-eyed, leaning into the current out of their holes; a little collar of sand stays when they go
  const eelK = kit();
  {
    const K = eelK, H = 0.74, pts = [[0, -0.08, 0], [0, 0.2, 0], [0, 0.42, 0.015], [0, 0.59, 0.05], [0, 0.7, 0.13], [0, 0.71, 0.21], [0, 0.69, 0.26]], bend = (x, y) => Math.max(0, y) ** 2 * 0.17;
    K.tuck = (x, y, z) => [x, y - H - 0.12, z];
    const rad = [0.05, 0.051, 0.053, 0.057, 0.066, 0.058, 0.026];
    for (let i = 0; i < pts.length - 1; i++) { const A = pts[i], D = pts[i + 1], bits = i < 3 ? 2 : 1; for (let b = 0; b < bits; b++) { const u0 = b / bits, u1 = (b + 1) / bits, at = (u) => [0, lerp(A[1], D[1], u), lerp(A[2], D[2], u)]; K.rope([at(u0), at(u1)], [lerp(rad[i], rad[i + 1], u0), lerp(rad[i], rad[i + 1], u1)], 5, (i * 2 + b) % 2 ? '#fff6e6' : '#ff9a3c', { sw: bend }); } }
    for (const s of [-1, 1]) { K.add(new THREE.OctahedronGeometry(0.04, 0), { c: '#ffffff', p: [s * 0.052, 0.74, 0.175], s: [0.7, 1, 1], sw: bend }); K.add(new THREE.OctahedronGeometry(0.022, 0), { c: '#161a26', p: [s * 0.078, 0.742, 0.183], sw: bend }); }
    K.tuck = (x, y, z) => [x, y, z]; K.cyl(0.13, 0.045, 0.06, 7, '#f0d9a2', [0, 0.012, 0], null, { open: true });
  }
  const eels = kindOf('eels', eelK, 90, 40);
  {
    const W = L.weeds, F = L.flats, beds = [[-108, -112, 9], [-89, -122, 8], [-72, -62, 11], [-37, -72, 9], [-27, -84, 8], [28, -83, 9], [W[1].x + 15, W[1].z + 4, 12], [W[0].x + 14, W[0].z - 7, 11], [W[2].x - 13, W[2].z - 6, 11], [F[1].x + 17, F[1].z - 6, 9], [F[2].x - 5, F[2].z + 16, 9], [-14, 27, 9], [15, 48, 9], [-55, -108, 9], [58, -112, 9], [-42, 64, 10], [60, 40, 10], [100, -40, 9]];
    for (const [bx, bz, n] of beds) { const c = spot(bx, bz, 1.6, {}, 9); if (!c) continue; const face = r() * TAU; for (let i = 0, k = 0; i < 90 && k < n; i++) { const a = r() * TAU, d = Math.sqrt(r()) * 2.6, x = c[0] + Math.cos(a) * d, z = c[1] + Math.sin(a) * d; if (!clear(x, z, 0.12) || eels.list.some((o) => Math.hypot(o.x - x, o.z - z) < 0.55)) continue; add(eels, x, sand(x, z), z, { yaw: face + (r() - 0.5) * 0.9, s: 1.05 + r() * 0.55, shy: 2.8 + r() * 0.9 }); k++; } }
  }
  // feather worms: a tube with a two-ring crown that snaps in
  const wormK = kit();
  {
    const K = wormK, H = 0.2; K.tuck = (x, y, z) => [x, y, z]; K.set = 3; K.rope([[0, -0.05, 0], [0.012, 0.1, 0], [0, H, 0]], [0.055, 0.05, 0.052], 5, '#f0e0bc'); K.set = 0;
    K.tuck = (x, y, z) => [x * 0.12, H - 0.08 + (y - H) * 0.12, z * 0.12];   // the crown: a scalloped funnel, bright without and cream within
    const sw = (x, y) => Math.max(0, y - H) * 0.2, p = (w, d, y) => [Math.cos(w) * d, H + y, Math.sin(w) * d];   // the crown: two rings of plumes, pale at the tips
    for (const [n, R, h, o] of [[9, 0.2, 0.3, 0], [5, 0.09, 0.36, 0.35]]) for (let i = 0; i < n; i++) { const a = (i / n) * TAU + o, b = TAU / n * 0.4, A = p(a - b, R * 0.62, h * 0.55), D = p(a + b, R * 0.62, h * 0.55); K.tri([p(a, 0.03, -0.02), A, D], { c: '#e8e8e8', sw }); K.set = 3; K.tri([A, p(a, R, h), D], { c: '#fff3d6', sw }); K.set = 0; if (i % 3 === 0) K.tri([A, p(a, R * 0.85, h * 0.86), D], { c: '#ffffff', sw }); }
  }
  const worms = kindOf('worms', wormK, 120, 30);
  {
    const COLS = ['#ff7f9e', '#ff9d4d', '#b98cf5', '#6fd8d0', '#ffd057', '#f2668b'];
    const group = (x, z, c, rock) => { for (let i = 0, n = 3 + ((r() * 3) | 0); i < n; i++) { const a = i * 2.4, d = 0.27 * Math.sqrt(i), px = x + Math.cos(a) * d, pz2 = z + Math.sin(a) * d; let y = sand(px, pz2), nrm = UP, on = 'sand'; if (rock) { const h = rockDown(px, pz2); if (!h || h.n.y < 0.6 || h.p.y < y || !firm(h, 0.05)) continue; y = h.p.y; nrm = h.n; on = 'rock'; } const s = Math.min(0.95 + r() * 0.6, (TOP - y) / 0.57); if (s < 0.8) continue; add(worms, px, y, pz2, { s, c: new THREE.Color(c), shy: 1.5 + r() * 0.5 }, on, nrm); } };
    // on the rocks of the flats, the pools and the islands' feet
    for (const [x0, z0, R, n] of [...L.flats.map((f) => [f.x, f.z, f.r, 9]), ...L.pools.map((p) => [p.x, p.z, p.r + 1.5, 10]), [L.saddleKey.x, L.saddleKey.z, 9.5, 11], [L.marlow.x - 20, L.marlow.z + 6, 8, 8], [L.marlow.x - 14, L.marlow.z - 12, 8, 6], [L.marlow.x + 14, L.marlow.z - 12, 8, 6]]) for (let i = 0, k = 0; i < 160 && k < n; i++) { const a = r() * TAU, d = Math.sqrt(r()) * R, x = x0 + Math.cos(a) * d, z = z0 + Math.sin(a) * d, h = rockDown(x, z); if (!h || h.n.y < 0.7 || h.p.y > -0.75 || h.p.y < sand(x, z) + 0.06 || !clear(x, z, 0.35, { rock: false, plants: false })) continue; group(x, z, pick(COLS), true); k++; }
    // and by the finds and the corrals, on the sand
    for (const a of api.anchors.slice()) if (/wheel|driftwood|anchor|board|stones|jar|crate/.test(a.kind) && a.on === 'sand' && a.y < -1.5 && !/barn/.test(a.at) && r() < 0.42) { const p = near2(a.x, a.z, 0.85); if (clear(p[0], p[1], 0.2, { plants: false })) group(p[0], p[1], pick(COLS), false); }
  }
  // clams: two fluted shells and a frilly mantle; they shut with a puff
  const clamK = kit();
  {
    const K = clamK, N = 7, rim = (i, w) => { const u = i / N, a = (u - 0.5) * 2.3; return [Math.sin(a) * 0.42, 0.06 + Math.cos(a) * 0.36 + (i % 2 ? 0.05 : 0), w]; };
    for (const s of [-1, 1]) {
      const open = 0.2, shut = 0.03;
      K.tuck = (x, y, z) => { const h = clamp((y - 0.02) / 0.42, 0, 1); return [x, y + h * 0.015, z - s * (open - shut) * h]; };
      const foot = (i) => { const p = rim(i, 0); return [p[0] * 0.3, 0.0, s * 0.03]; }, belly = (i) => { const p = rim(i, 0); return [p[0] * 0.8, p[1] * 0.5, s * (i % 2 ? 0.27 : 0.21)]; }, top = (i) => { const p = rim(i, s * open); return p; }, tri = [];
      for (let i = 0; i < N; i++) tri.push(foot(i), foot(i + 1), belly(i), foot(i + 1), belly(i + 1), belly(i), belly(i), belly(i + 1), top(i), belly(i + 1), top(i + 1), top(i));
      K.tri(tri, { c: (x, y) => (y > 0.3 ? '#fff6e4' : y > 0.12 ? '#e6d2ac' : '#c9ad84') });
      // the mantle: a frill just inside the rim, tucked down as it shuts
      K.tuck = (x, y, z) => [x * 0.7, 0.16, s * 0.02]; const fr = []; const f0 = (i) => { const p = rim(i, 0); return [p[0] * 0.9, p[1] - 0.03 + (i % 2 ? 0.05 : 0), s * 0.17]; }, f1 = (i) => { const p = rim(i, 0); return [p[0] * 0.82, p[1] - 0.12, s * 0.05]; };
      for (let i = 0; i < N; i++) fr.push(f0(i), f0(i + 1), f1(i), f0(i + 1), f1(i + 1), f1(i)); K.tri(fr, { c: (x, y, z) => (Math.abs(z) > 0.1 ? '#3fd0c4' : '#5a5fd0') });
    }
  }
  const clams = kindOf('clams', clamK, 14, 34);
  for (const [x, z] of [[-86, -112], [-103, -120], [-66, -58], [-46, -78], [-30, -90], [36, -76], [54, -90], [-58, -119], [47, -124], [-7, 26], [12, 31], [-109, -26], [-111, 77], [109, 60], [-80, 110], [-113, 22], [113, 26], [-35, 60], [36, 60], [70, 40], [-60, 20], [90, -60], [-130, -90], [130, -20], [0, 150], [-70, 140], [20, -110]]) { const s = spot(x, z, 0.5, {}, 6); if (s) { const n = lean(s[0], s[1], new THREE.Vector3()).clone(), yaw = r() * TAU; add(clams, s[0], sand(s[0], s[1]) - 0.02, s[1], { yaw, q: new THREE.Quaternion().setFromUnitVectors(UP, n).multiply(new THREE.Quaternion().setFromAxisAngle(UP, yaw)), s: 0.85 + r() * 0.5, shy: 2.3, puff: 3 + r() * 9 }); } }

  // little crabs: under the water each wears a garden (weed, a sponge, a tiny anemone); the ones on the beaches don't
  const crabK = kit();
  {
    const K = crabK, C1 = '#ff8a5a', C2 = '#ffb48a'; K.tuck = (x, y, z) => [x, y, z];
    K.ball(0.2, 8, 5, (x, y) => (y > 0.13 ? C1 : C2), [0, 0.13, 0], [1.15, 0.6, 0.85]);
    for (const s of [-1, 1]) { K.box(0.02, 0.1, 0.02, C1, [s * 0.07, 0.25, 0.12]); K.add(new THREE.OctahedronGeometry(0.042, 0), { c: '#ffffff', p: [s * 0.07, 0.32, 0.12] }); K.add(new THREE.OctahedronGeometry(0.024, 0), { c: '#161a26', p: [s * 0.07, 0.325, 0.152] }); K.rope([[s * 0.17, 0.12, 0.08], [s * 0.29, 0.14, 0.17], [s * 0.24, 0.13, 0.25]], [0.03, 0.028, 0.035], 4, C1); K.add(new THREE.OctahedronGeometry(0.085, 0), { c: C1, p: [s * 0.2, 0.14, 0.31], s: [0.75, 0.6, 1.2] }); }
    // the legs: two poses, half the legs up while the others are down
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const z = 0.05 - i * 0.09, up = (i + (s > 0)) % 2 ? 1 : 0, foot = [s * 0.42, up ? 0.06 : 0, z - 0.05], foot2 = [s * 0.4, up ? 0 : 0.06, z - 0.02]; K.tuck = (x, y, zz) => { const u = clamp((Math.abs(x) - 0.18) / 0.22, 0, 1); return [x + (foot2[0] - foot[0]) * u, y + (foot2[1] - foot[1]) * u, zz + (foot2[2] - foot[2]) * u]; }; K.rope([[s * 0.17, 0.11, z], [s * 0.3, 0.17, z - 0.02], foot], [0.024, 0.02, 0.006], 3, C2); }
    K.tuck = (x, y, z) => [x, y, z]; K.set = 1;
    { const f = K.frame.clone(); K.frame.makeTranslation(-0.05, 0.22, -0.04).scale(s3.setScalar(0.55)); P.leaves('#5cc4a8', 5, 0.6)(K); K.frame.makeTranslation(0.1, 0.21, -0.03).scale(s3.setScalar(0.42)); P.nem('#ff9ec2', '#fff4d8', 5)(K); K.frame.makeTranslation(0.02, 0.22, 0.04).scale(s3.setScalar(0.4)); P.cups('#ffd75c', 2)(K); K.frame.copy(f); }
  }
  const crabs = kindOf('crabs', crabK, 18, 26);
  {
    const COL = ['#ffffff', '#ffc9b8', '#ffe08a', '#e8b8ff'], homes = [[-94, -118], [-83, -104], [-104, -108], [-64, -66], [-60, -44.5], [-42, -74], [-33, -78], [37, -74], [49, -79], [-50, -116], [-60, -128], [38, -118], [44, -136], [-9, 27], [8, 29], [-14, 38], [13, 46], [-116, -24], [-122, -44], [-108, 90], [-104, 80], [112, 58], [106, 74], [-88, 104], [-101, 106], [-116, 8], [-114, 24], [114, 22], [122, 46], [-40, 40], [40, 62], [70, -60], [-10, -92], [15, -100], [-75, -90], [90, -100], [-60, 130], [60, 130], [-140, -70], [140, 0]];
    for (const [x, z] of homes) { const h = spot(x, z, 0.5, {}, 5); if (!h) continue; const way = []; for (let i = 0; i < 40 && way.length < 6; i++) { const a = r() * TAU, d = 0.7 + r() * 1.8, px = h[0] + Math.cos(a) * d, pz2 = h[1] + Math.sin(a) * d; let ok = clear(px, pz2, 0.3); for (let u = 0.2; u < 1 && ok; u += 0.2) ok = clear(lerp(h[0], px, u), lerp(h[1], pz2, u), 0.25); if (ok) way.push([px, pz2]); } if (way.length > 1) add(crabs, h[0], sand(h[0], h[1]), h[1], { s: 0.75 + r() * 0.4, c: new THREE.Color(pick(COL)), way, hx: h[0], hz: h[1], tx: h[0], tz: h[1], home: true, gait: 0, scare: 0, still: 0, set: 1, shore: false }); }
    // on the beaches: their run is a straight one, its height read off the island's own faces every 12 cm. It keeps to the
    // ground: no step up on to anything (a tank, a rock, the porch), nobody's feet and none of the things above in the way
    const STEP = 0.07, busy = (x, z) => api.anchors.some((a) => a.on === 'land' && a.y < 3 && Math.hypot(a.x - x, a.z - z) < (a.kind === 'boat' ? 1.7 : a.kind === 'crabs' ? 0.9 : 0.6)) || (T.cowboys?.list || []).some((f) => f.spot && Math.hypot(f.spot.x - x, f.spot.z - z) < 0.8);
    for (const [hx, hz] of [[-21, -55], [-20, -66], [-16, -69.5], [-5, -74], [0, 34.6], [4.5, 34.8], [7.5, 38], [-7.4, 39.5], [9, -45], [-14, -45.8]]) {
      const a0 = r() * TAU, L2 = 1.5;
      for (let k = 0; k < 64; k++) {   // (sixteen ways from the spot itself, then from a little beside it)
        const a = a0 + k * TAU / 16, off = (k >> 4) * 0.8, x = hx + Math.cos(a * 3) * off, z = hz + Math.sin(a * 3) * off, ys = [];
        for (let i = 0; i <= 12; i++) { const px = x + Math.cos(a) * L2 * (i / 12), pz2 = z + Math.sin(a) * L2 * (i / 12), y = landY(px, pz2, true); if (y === null || y > 1.6 || (i && Math.abs(y - ys[i - 1]) > STEP) || busy(px, pz2)) break; ys.push(y); }
        if (ys.length === 13) { add(crabs, x, ys[0], z, { s: 0.85, c: new THREE.Color('#ffb09a'), run: { x, z, cx: Math.cos(a), cz: Math.sin(a), ys, L: L2 }, u: 0, tu: 0, gait: 0, scare: 0, still: 0, set: 0, shore: true }, 'land'); break; }
      }
    }
  }

  // gulls: on the pier's rail and the roofs, up and away in a circle when you come close; a few far off over the windmill
  const gullK = kit();
  {
    const K = gullK, W = '#ffffff', G = '#b9c6d4', D = '#4a5566'; K.tuck = (x, y, z) => [x, y, z];
    K.ball(0.17, 7, 5, W, [0, 0.26, 0], [0.85, 0.8, 1.6]); K.ball(0.115, 7, 5, W, [0, 0.42, 0.22]); K.cyl(0.035, 0.004, 0.15, 5, '#ffb03a', [0, 0.4, 0.38], [Math.PI / 2 + 0.12, 0, 0]);
    for (const s of [-1, 1]) K.add(new THREE.OctahedronGeometry(0.022, 0), { c: '#161a26', p: [s * 0.085, 0.45, 0.285] });
    K.tri([[-0.07, 0.27, -0.2], [0.07, 0.27, -0.2], [0.1, 0.27, -0.42], [-0.07, 0.27, -0.2], [0.1, 0.27, -0.42], [-0.1, 0.27, -0.42]], { c: W });
    K.set = 1;   // standing: wings folded along the back, two feet
    for (const s of [-1, 1]) { K.tri([[s * 0.1, 0.36, 0.12], [s * 0.155, 0.24, 0], [s * 0.05, 0.3, -0.36], [s * 0.1, 0.36, 0.12], [s * 0.05, 0.3, -0.36], [s * 0.04, 0.38, -0.02]], { c: G }); K.tri([[s * 0.07, 0.31, -0.26], [s * 0.1, 0.28, -0.24], [s * 0.03, 0.29, -0.47]], { c: D }); K.box(0.018, 0.14, 0.018, '#ffb03a', [s * 0.06, 0.07, 0.02]); K.box(0.07, 0.015, 0.1, '#ffb03a', [s * 0.06, 0.008, 0.05]); }
    K.set = 2;   // flying: wings out, up (as built) and down (tucked)
    for (const s of [-1, 1]) { K.tuck = (x, y, z) => { const u = Math.max(0, Math.abs(x) - 0.08); return [x * 0.96, 0.32 - u * 0.42, z]; }; const y = (x) => 0.32 + (Math.abs(x) - 0.08) * 0.5, p = (x, z) => [s * x, y(x), z]; K.tri([p(0.08, 0.14), p(0.08, -0.1), p(0.46, 0.14), p(0.08, -0.1), p(0.46, -0.06), p(0.46, 0.14)], { c: G }); K.tri([p(0.46, 0.14), p(0.46, -0.06), p(0.8, -0.1)], { c: G }); K.tri([p(0.66, 0.045), p(0.63, -0.08), p(0.88, -0.14)], { c: D }); }
  }
  const gulls = kindOf('gulls', gullK, 14, 95);
  for (const [x, y, z] of [[-30, 1.8, pz + 1.22], [-42, 1.8, pz + 1.22], [-50, 1.8, pz + 1.22], [-58, 1.8, pz + 1.22]]) add(gulls, x, y, z, { y0: y, state: 'sit', s: 1 }, 'wood');
  for (const [x, z] of [[-1.9, 41], [L.windmill.x - 12.6, -57], [16 + 1.6, -53], [-6.4, -62], [-7.3, 34.4]]) { const y = landY(x, z); if (y !== null) add(gulls, x, y, z, { y0: y, state: 'sit', s: 1 }, 'land'); }
  for (let i = 0; i < 5; i++) gulls.list.push({ x: 0, y: 15, z: 0, yaw: 0, s: 1.2, ph: r() * TAU, c: new THREE.Color('#ffffff'), k: 1, wait: 0, state: 'far', cx: i < 3 ? L.windmill.x : L.saddleKey.x, cz: i < 3 ? L.windmill.z : L.saddleKey.z, R: 17 + i * 5, h: 13 + i * 2.2, v: 0.22 - i * 0.02, a: i * 2.1 });
  // pelicans: on the pilings and the porch; they turn to look, and yawn
  const peliK = kit();
  {
    const K = peliK, W = '#f7efe0', G = '#8b7f78', Y = '#ffb64a'; K.tuck = (x, y, z) => [x, y, z];
    K.ball(0.27, 8, 6, W, [0, 0.4, -0.04], [0.85, 0.95, 1.25], {}); K.rope([[0, 0.5, 0.16], [0, 0.72, 0.27], [0, 0.93, 0.22], [0, 1.02, 0.25]], [0.12, 0.075, 0.065, 0.09], 6, W); K.ball(0.115, 7, 5, W, [0, 1.04, 0.27]); K.tri([[0, 1.14, 0.2], [0.03, 1.08, 0.13], [0, 1.1, 0.02], [0, 1.14, 0.2], [0, 1.1, 0.02], [-0.03, 1.08, 0.13]], { c: Y });
    for (const s of [-1, 1]) { K.add(new THREE.OctahedronGeometry(0.03, 0), { c: '#ffffff', p: [s * 0.088, 1.07, 0.33] }); K.add(new THREE.OctahedronGeometry(0.018, 0), { c: '#161a26', p: [s * 0.104, 1.07, 0.345] }); K.tri([[s * 0.16, 0.6, 0.12], [s * 0.25, 0.38, 0.04], [s * 0.08, 0.36, -0.46], [s * 0.16, 0.6, 0.12], [s * 0.08, 0.36, -0.46], [s * 0.08, 0.6, -0.12]], { c: G }); K.box(0.035, 0.18, 0.035, Y, [s * 0.09, 0.09, 0]); K.box(0.12, 0.02, 0.16, Y, [s * 0.09, 0.01, 0.05]); }
    // the beak: the upper half still; the pouch drops as it opens (built open, tucked shut)
    K.tri([[-0.05, 1.03, 0.36], [0.05, 1.03, 0.36], [0, 0.93, 0.84], [-0.05, 1.03, 0.36], [0, 1.07, 0.38], [0, 0.93, 0.84], [0.05, 1.03, 0.36], [0, 1.07, 0.38], [0, 0.93, 0.84]], { c: Y });
    K.tuck = (x, y, z) => [x, y + (1.02 - (z - 0.34) * 0.19 - y) * 0.72, z + (z - 0.34) * 0.12];
    K.tri([[-0.05, 1.01, 0.35], [0, 0.8, 0.46], [0, 0.72, 0.74], [0.05, 1.01, 0.35], [0, 0.8, 0.46], [0, 0.72, 0.74], [-0.05, 1.01, 0.35], [0, 0.86, 0.34], [0, 0.8, 0.46], [0.05, 1.01, 0.35], [0, 0.86, 0.34], [0, 0.8, 0.46]], { c: '#ff9466' });
  }
  const pelis = kindOf('pelicans', peliK, 4, 70);
  for (const [x, z] of [[-27, pz - 1.5], [-55, pz - 1.5], [-39, pz + 1.5]]) add(pelis, x, 0.9, z, { yaw: Math.PI, yaw0: Math.PI, s: 0.95, k: 0 }, 'wood');
  { const x = L.saddleKey.x + 1.9, z = L.saddleKey.z - 4.2, y = landY(x, z); if (y !== null) add(pelis, x, y, z, { yaw: Math.PI, yaw0: Math.PI, s: 1, k: 0 }, 'land'); }

  // ---------- the lanterns' soft lights: one draw ----------
  const gp = new Float32Array(glows.length * 3), gs = new Float32Array(glows.length);
  glows.forEach((g, i) => { gp[i * 3] = g[0]; gp[i * 3 + 1] = g[1]; gp[i * 3 + 2] = g[2]; gs[i] = g[3]; });
  const ggeo = new THREE.BufferGeometry(); ggeo.setAttribute('position', new THREE.BufferAttribute(gp, 3)); ggeo.setAttribute('aSize', new THREE.BufferAttribute(gs, 1));
  const uAbove = { value: 0 };
  const glow = new THREE.Points(ggeo, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTime: world.time, uScale: { value: 300 }, uMove, uAbove },
    vertexShader: `uniform float uTime; uniform float uScale; uniform float uMove; uniform float uAbove; attribute float aSize; varying float vK;
      void main() { vec4 mv = viewMatrix * vec4(position, 1.0); float d = max(-mv.z, 0.1);
        float on = step(position.y, 0.0) + step(0.0, position.y) * uAbove;   // (those over the water: only seen from over it)
        vK = on * (0.86 + 0.14 * uMove * sin(uTime * 2.3 + position.x * 5.0 + position.z)) * (1.0 - smoothstep(26.0, 44.0, d)) * smoothstep(0.7, 2.2, d);
        gl_PointSize = vK < 0.01 ? 0.0 : aSize * uScale * 1.5 / max(d, 1.0); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: 'varying float vK; void main() { float d = length(gl_PointCoord - 0.5); float a = pow(1.0 - smoothstep(0.0, 0.5, d), 2.2) * vK * 0.4; if (a < 0.01) discard; gl_FragColor = vec4(1.0, 0.74, 0.36, a); }',
  }));
  glow.frustumCulled = false; glow.renderOrder = 6; glow.name = 'wv-glow'; scene.add(glow);

  // ---------- every frame ----------
  // thin: draw less. The game has no quality menu; its one cheaper way of drawing is the ink switched off, so then this
  // thins out too, and setThin(true) is here for a setting to come.
  let thin = false, active = false, time = 0;
  function setThin(on) { thin = !!on; for (const kd of Object.values(api.kinds)) kd.max = thin ? Math.ceil(kd.cap * 0.5) : kd.cap; }
  setThin(!INK_ON);
  const cam = new THREE.Vector3(), fwd = new THREE.Vector3(0, 0, 1), bp = new THREE.Vector3();
  const turn = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;
  // those worth drawing: near enough, and not behind the camera
  function inView(o, reach) { const dx = o.x - cam.x, dz = o.z - cam.z, d = Math.hypot(dx, dz); return d < reach && (d < 4 || dx * fwd.x + dz * fwd.z > -1.5); }
  const flat = (o) => Math.hypot(o.x - uDiver.value.x, o.z - uDiver.value.z);   // (metres off, on the level)
  function show(above) {
    const k = thin ? 0.6 : 1; let changed = false;
    for (const c of api.chunks) {
      const dx = c.x - cam.x, dz = c.z - cam.z, gap = Math.hypot(dx, dz) - c.r, ahead = dx * fwd.x + dz * fwd.z, side = Math.abs(dx * fwd.z - dz * fwd.x);
      const reach = (c.how === 'top' ? (above ? c.see * 1.7 : -1e9) : above ? c.see * (c.how === 'under' ? c.over : 1.9) : c.see) * k + (c.on ? 1.5 : 0), pad = c.r + (c.on ? 5 : 3);   // (a little slack, so a place on the edge doesn't come and go)
      const on = gap < reach && (gap < 2 || (ahead > -pad && side < Math.max(0, ahead) * 1.9 + pad + 2));
      c.gap = gap;
      if (on !== c.on) { c.on = on; changed = true; }
    }
    if (changed) layOut();
    glow.visible = !thin; uAbove.value = above ? 1 : 0; glow.material.uniforms.uScale.value = innerHeight;
  }
  function update(dt, Pl, now, camera) {
    time += dt;
    const calm = C.calm(), above = !!C.hooks.topside?.above, sub = above ? 0.5 : 1;
    if (camera) { cam.copy(camera.position); camera.getWorldDirection(fwd); }
    uMove.value = calm ? 0.12 : 1;
    const px = Pl.pos.x, py = Pl.pos.y, pz2 = Pl.pos.z, there = !Pl.ghost;
    uDiver.value.set(px, py, pz2, there ? 1 : 0);
    show(above);
    // eels, worms, clams: out, or in when you are near
    eels.n = worms.n = clams.n = crabs.n = gulls.n = pelis.n = 0;
    for (const o of eels.list) {
      if (!inView(o, eels.reach * sub)) { if (o.k < 1 && flat(o) > 8) o.k = 1; continue; }
      const d = Math.hypot(o.x - px, o.y + 0.5 - py, o.z - pz2), shy = there && d < o.shy * (Pl.dashing ? 1.7 : 1);
      if (shy) { if (o.wait <= 0) api.log.eels++; o.wait = 1.6 + (o.ph % 1) * 1.8; } else o.wait -= dt;
      o.k += ((o.wait > 0 ? 0 : 1) - o.k) * damp(o.wait > 0 ? 9 - (o.ph % 1) * 3 : 1.1, dt);
      eels.put(o, o.k);
    }
    for (const o of worms.list) {
      if (!inView(o, worms.reach * sub)) { if (flat(o) > 6) o.k = 1; continue; }
      const d = Math.hypot(o.x - px, o.y + 0.3 - py, o.z - pz2), shy = there && d < o.shy;
      if (shy) { if (o.wait <= 0) api.log.worms++; o.wait = 1.8 + (o.ph % 1) * 1.4; } else o.wait -= dt;
      o.k += ((o.wait > 0 ? 0 : 1) - o.k) * damp(o.wait > 0 ? 16 : 1.6, dt);
      worms.put(o, o.k);
    }
    for (const o of clams.list) {
      if (!inView(o, clams.reach * sub)) continue;
      const d = Math.hypot(o.x - px, o.y + 0.3 - py, o.z - pz2), shy = there && d < o.shy;
      if (shy) { if (o.wait <= 0) { api.log.clams++; fx.bubbles(bp.set(o.x, o.y + 0.5, o.z), 6, 0.1, 0.25); } o.wait = 2.4; } else o.wait -= dt;
      if (!calm && o.wait <= 0 && (o.puff -= dt) <= 0) { o.puff = 7 + (o.ph % 1) * 9; if (d < 22) fx.bubbles(bp.set(o.x, o.y + 0.5, o.z), 2, 0.09, 0.12); }   // (now and then, for no reason)
      const rest = calm ? 1 : 0.88 + 0.12 * Math.sin(time * 0.7 + o.ph);
      o.k += ((o.wait > 0 ? 0 : rest) - o.k) * damp(o.wait > 0 ? 13 : 1.3, dt);
      clams.put(o, o.k);
    }
    for (const o of crabs.list) {
      if (o.shore ? !above || !inView(o, crabs.reach) : !inView(o, crabs.reach * sub)) continue;
      const d = Math.hypot(o.x - px, o.y + 0.2 - py, o.z - pz2);
      let going = 0;
      if (there && d < 3.4 && o.scare <= 0 && o.still <= 0) {   // a dash to the far side, then it stops dead: just a tuft of weed
        o.scare = 1.1; o.wait = 0; api.log.crabs++;
        if (o.shore) o.tu = o.u > 0.5 ? 0 : 1;
        else if (o.at && Math.hypot(o.x - o.hx, o.z - o.hz) > 0.05) { const w = Math.hypot(o.x - o.hx, o.z - o.hz) > Math.hypot(o.x - o.at[0], o.z - o.at[1]) ? null : o.at; o.tx = w ? w[0] : o.hx; o.tz = w ? w[1] : o.hz; }   // (on its way between home and a place: to the end that is farther)
        else { let b = -1; for (const w of o.way) { const f = Math.hypot(w[0] - px, w[1] - pz2); if (f > b) { b = f; o.at = w; } } o.tx = o.at[0]; o.tz = o.at[1]; }
      }
      if (o.scare > 0) { o.scare -= dt; going = 2.6; if (o.scare <= 0) o.still = 2.2; } else if (o.still > 0) { if (!there || d > 3.4) o.still -= dt; }
      else { going = calm ? 0 : 0.42; if ((o.wait -= dt) <= 0 && !calm) { o.wait = 1.4 + r2() * 4; if (o.shore) o.tu = r2(); else if (Math.hypot(o.x - o.hx, o.z - o.hz) > 0.05) { o.tx = o.hx; o.tz = o.hz; } else { const w = o.at = o.way[(r2() * o.way.length) | 0]; o.tx = w[0]; o.tz = w[1]; } } }
      let moved = false;
      if (o.shore) {
        const R = o.run, gap = o.tu - o.u, st = clamp(gap, -going * dt / R.L, going * dt / R.L); if (Math.abs(st) > 1e-5) { o.u += st; moved = true; o.yaw = turn(o.yaw, Math.atan2(R.cx, R.cz) + Math.PI / 2, damp(9, dt)); }
        const f = clamp(o.u, 0, 1) * 12, i = Math.min(11, f | 0); o.x = R.x + R.cx * R.L * o.u; o.z = R.z + R.cz * R.L * o.u; o.y = lerp(R.ys[i], R.ys[i + 1], f - i);
      } else {
        const mx = o.tx - o.x, mz = o.tz - o.z, md = Math.hypot(mx, mz), st = Math.min(md, going * dt);
        if (md > 0.01 && st > 0) { o.x += mx / md * st; o.z += mz / md * st; moved = true; let w = Math.atan2(mx, mz) + Math.PI / 2; if (Math.cos(w - o.yaw) < 0) w += Math.PI; o.yaw = turn(o.yaw, w, damp(9, dt)); }   // (sideways, as crabs go)
        o.y = sand(o.x, o.z);
      }
      if (moved) o.gait += dt * going * 11;
      crabs.put(o, 0.5 + 0.5 * Math.sin(o.gait), o.set);
    }
    if (above) {
      for (const o of gulls.list) {
        if (o.state === 'far') { if (calm) continue; o.a += o.v * dt; o.x = o.cx + Math.sin(o.a) * o.R; o.z = o.cz + Math.cos(o.a) * o.R; o.y = o.h + Math.sin(o.a * 1.7) * 1.2; o.yaw = o.a + Math.PI / 2; gulls.put(o, 0.62 + 0.38 * Math.sin(time * 5 + o.ph) * (Math.sin(time * 0.5 + o.ph) > 0.2 ? 1 : 0.15), 0); continue; }
        if (o.state === 'sit') {
          const d = Math.hypot(o.hx0 - px, o.hz0 - pz2);
          if (there && d < 6.5) { api.log.gulls += o.seen ? 0 : 1; o.seen = true; if (calm) o.yaw = turn(o.yaw, Math.atan2(px - o.x, pz2 - o.z), damp(3, dt)); else { o.state = 'fly'; o.t = 0; o.a = Math.atan2(o.x - px, o.z - pz2); } } else { if (d > 12) o.seen = false; if (!calm && (o.wait -= dt) <= 0) { o.wait = 2 + r2() * 5; o.ty = o.yaw + (r2() - 0.5) * 1.6; } if (o.ty !== undefined) o.yaw = turn(o.yaw, o.ty, damp(5, dt)); }
          if (inView(o, gulls.reach)) gulls.put(o, 1, 1); continue;
        }
        // up, round in a wide ring over its perch, and down again once there is room
        o.t += dt; const T2 = 11, u = Math.min(1, o.t / T2), up = Math.sin(Math.PI * u) ** 0.8, R = 11 * Math.sin(Math.PI * u), a = o.a + u * TAU, x = o.hx0 + Math.sin(a) * R, z = o.hz0 + Math.cos(a) * R, y = o.y0 + up * 6.5;
        if (Math.hypot(x - o.x, z - o.z) > 1e-4) o.yaw = turn(o.yaw, Math.atan2(x - o.x, z - o.z), damp(8, dt)); o.x = x; o.y = y; o.z = z;
        if (u >= 1) { if (there && Math.hypot(o.hx0 - px, o.hz0 - pz2) < 6.5) { o.t = 0; o.a = a; } else { o.state = 'sit'; o.x = o.hx0; o.y = o.y0; o.z = o.hz0; } }
        if (inView(o, gulls.reach)) gulls.put(o, 0.5 + 0.5 * Math.sin(time * (u < 0.3 ? 13 : 8) + o.ph), o.state === 'sit' ? 1 : 0);
      }
      for (const o of pelis.list) {
        if (!inView(o, pelis.reach)) continue;
        const d = flat(o), look = there && d < 9; if (look && !o.seen) { o.seen = true; api.log.pelicans++; o.yawn = 1.1; } else if (d > 13) o.seen = false;
        o.yaw = turn(o.yaw, look ? Math.atan2(px - o.x, pz2 - o.z) : o.yaw0, damp(2.2, dt)); if (!look && !calm && (o.wait -= dt) <= 0) { o.wait = 6 + r2() * 8; o.yawn = 1; }
        o.yawn = Math.max(0, (o.yawn || 0) - dt); o.k += ((o.yawn > 0 ? 1 : 0) - o.k) * damp(7, dt); pelis.put(o, o.k, 0);
      }
    }
    for (const kd of kindList) kd.flush();
  }
  for (const o of gulls.list) { o.hx0 = o.x; o.hz0 = o.z; }
  const kindList = Object.values(api.kinds), r2 = mulberry32(777);
  // at rest behind the title: what stands by the arrival is there, the life sleeps
  cam.set(L.spawn.x, -1, L.spawn.z); show(false);
  grid.clear();   // (the crabs ask for a few of its corners again as they walk)

  api.ms = performance.now() - t0;   // (how long it all took to make)
  return Object.assign(api, {
    begin() { active = true; }, end() { active = false; },
    update(dt, Pl, now, camera) { if (active && Pl) update(dt, Pl, now, camera); },
    setThin, get thin() { return thin; }, dress, move: uMove, IDX, sand, landY, courseD, cutD, LANE, CUT, glows, meshes: () => [dress, ...kindList.map((kd) => kd.mesh), glow],
  });
}
