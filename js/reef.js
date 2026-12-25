// The living sea floor: corals, sponges, kelp, weed, grass, rocks and small creatures, grouped into
// places (coral gardens and bommies, kelp forests, seagrass meadows, rubble, the wall, the deep).
// Everything close to the diver is drawn in full from a small pool of instanced meshes that is
// refilled every frame; everything further off is one light, pre-baked mesh per stretch of reef.
// Plants bend in the vertex shader: with the swell, and away from the diver and its wake.
import * as THREE from '../vendor/three.module.min.js';
import { clamp, lerp, smoothstep, fbm2, noise2, mulberry32, addNoise, CAUSTIC_GLSL } from './util.js';
import { rockShape, makeBoulder } from './solid.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const V2 = (x, y) => new THREE.Vector2(x, y);
const _m = new THREE.Matrix4(), _nm = new THREE.Matrix3(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _e = new THREE.Euler();
const _p = V3(0, 0, 0), _s = V3(1, 1, 1), _v = V3(0, 0, 0), _n = V3(0, 0, 0), _c = new THREE.Color(), UP = V3(0, 1, 0);

// ---------- where things grow ----------
export const FORESTS = [
  { name: 'Tangle Wood', x: -60, z: 30, r: 25 },
  { name: 'Golden Stand', x: 58, z: 62, r: 22 },
  { name: 'The Green Deep', x: -50, z: -70, r: 26 },
  { name: 'Lee Grove', x: 74, z: -22, r: 19 },
];
// 0..1: how deep inside a kelp forest a point is
export function forestAt(x, z) {
  let k = 0;
  for (const f of FORESTS) {
    const d = Math.hypot(x - f.x, z - f.z) / f.r + (noise2(x * 0.09 + 7, z * 0.09 - 3) - 0.5) * 0.35;
    if (d < 1) k = Math.max(k, 1 - smoothstep(0.7, 1, d));
  }
  return k;
}
export const meadowAt = (x, z, d) => smoothstep(0.5, 0.6, fbm2(x * 0.032 + 50, z * 0.032 - 4, 2)) * (1 - smoothstep(13, 18, d)) * (1 - forestAt(x, z));
export const gardenAt = (x, z, d) => smoothstep(0.43, 0.56, fbm2(x * 0.03 + 3, z * 0.03 + 8, 2)) * (1 - smoothstep(28, 36, d)) * (1 - meadowAt(x, z, d)) * smoothstep(8, 13, Math.hypot(x, z));
export const rubbleAt = (x, z, d) => smoothstep(0.55, 0.66, fbm2(x * 0.026 - 31, z * 0.026 + 17, 2)) * smoothstep(9, 15, d) * (1 - smoothstep(60, 75, d));

// ---------- geometry kit ----------
// Shapes are gathered as loose triangles with a colour, a bend weight, a glow and (for the few that
// react to the diver) the place each vertex moves to; `finish` joins matching vertices.
const acc = () => ({ pos: [], nor: [], col: [], bend: [], piv: [] });
function add(a, geo, o = {}) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  _p.set(...(o.pos || [0, 0, 0]));
  if (o.quat) _q.copy(o.quat); else _q.setFromEuler(_e.set(...(o.rot || [0, 0, 0])));
  if (Array.isArray(o.scale)) _s.set(...o.scale); else _s.setScalar(o.scale ?? 1);
  _m.compose(_p, _q, _s); _nm.getNormalMatrix(_m);
  const gp = g.attributes.position, gn = g.attributes.normal, gc = g.attributes.color;
  const colF = typeof o.color === 'function' ? o.color : null, bendF = typeof o.bend === 'function' ? o.bend : null;
  if (!colF) _c.set(o.color ?? '#ffffff');
  const cr = _c.r, cg = _c.g, cb = _c.b;
  for (let i = 0; i < gp.count; i++) {
    _v.fromBufferAttribute(gp, i).applyMatrix4(_m);
    _n.fromBufferAttribute(gn, i).applyMatrix3(_nm).normalize();
    a.pos.push(_v.x, _v.y, _v.z); a.nor.push(_n.x, _n.y, _n.z);
    let r = cr, gg = cg, b = cb;
    if (colF) { const k = colF(_v.x, _v.y, _v.z); r = k[0]; gg = k[1]; b = k[2]; }
    if (gc) { r *= gc.getX(i); gg *= gc.getY(i); b *= gc.getZ(i); }
    a.col.push(r, gg, b);
    const bd = bendF ? bendF(_v.x, _v.y, _v.z) : o.bend || 0;
    if (typeof bd === 'number') a.bend.push(bd, o.glow || 0, 0); else a.bend.push(bd[0], bd[1] ?? (o.glow || 0), bd[2] || 0);
    if (o.pivot) { const t = o.pivot(_v.x, _v.y, _v.z); a.piv.push(t[0], t[1], t[2]); } else a.piv.push(_v.x, _v.y, _v.z);
  }
  if (g !== geo) g.dispose();
  geo.dispose();
  return a;
}
function finish(a) {
  const seen = new Map(), pos = [], nor = [], col = [], bend = [], piv = [], idx = [];
  const n = a.pos.length / 3, Q = (v) => Math.round(v * 500);
  for (let i = 0; i < n; i++) {
    const k = Q(a.pos[i * 3]) + ',' + Q(a.pos[i * 3 + 1]) + ',' + Q(a.pos[i * 3 + 2]) + ',' + Math.round(a.nor[i * 3] * 6) + ',' + Math.round(a.nor[i * 3 + 1] * 6) + ',' + Math.round(a.nor[i * 3 + 2] * 6) + ',' + Math.round(a.col[i * 3] * 24) + ',' + Math.round(a.col[i * 3 + 1] * 24) + ',' + Math.round(a.col[i * 3 + 2] * 24);
    let j = seen.get(k);
    if (j === undefined) {
      j = pos.length / 3; seen.set(k, j);
      for (let q = 0; q < 3; q++) { pos.push(a.pos[i * 3 + q]); nor.push(a.nor[i * 3 + q]); col.push(a.col[i * 3 + q]); bend.push(a.bend[i * 3 + q]); piv.push(a.piv[i * 3 + q]); }
    }
    idx.push(j);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('aBend', new THREE.Float32BufferAttribute(bend, 3));
  g.setAttribute('aPivot', new THREE.Float32BufferAttribute(piv, 3));
  g.setIndex(idx);
  return g;
}
// A round limb along `pts` with radius `radii`, closed by a point.
function tube(pts, radii, radial, tip = 0.8) {
  const pos = [], idx = [], T = V3(0, 0, 0), S = V3(0, 0, 0), W = V3(0, 0, 0);
  const n = pts.length;
  for (let i = 0; i < n; i++) {
    T.copy(pts[Math.min(i + 1, n - 1)]).sub(pts[Math.max(i - 1, 0)]).normalize();
    S.set(1, 0, 0); if (Math.abs(T.x) > 0.9) S.set(0, 0, 1);
    S.crossVectors(T, S).normalize(); W.crossVectors(T, S);
    for (let j = 0; j < radial; j++) { const a = (j / radial) * Math.PI * 2, c = Math.cos(a) * radii[i], s = Math.sin(a) * radii[i]; pos.push(pts[i].x + S.x * c + W.x * s, pts[i].y + S.y * c + W.y * s, pts[i].z + S.z * c + W.z * s); }
  }
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < radial; j++) { const a = i * radial + j, b = i * radial + (j + 1) % radial; idx.push(a, a + radial, b, b, a + radial, b + radial); }
  if (tip) {
    T.copy(pts[n - 1]).sub(pts[n - 2]).normalize();
    const k = pos.length / 3, base = (n - 1) * radial;
    pos.push(pts[n - 1].x + T.x * radii[n - 1] * tip, pts[n - 1].y + T.y * radii[n - 1] * tip, pts[n - 1].z + T.z * radii[n - 1] * tip);
    for (let j = 0; j < radial; j++) idx.push(base + j, k, base + (j + 1) % radial);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
// A flat strip through `pts`, `widths` wide, lying across `side` (a function of the step, or one vector).
function strip(pts, widths, side) {
  const pos = [], idx = [], n = pts.length;
  for (let i = 0; i < n; i++) {
    const s = typeof side === 'function' ? side(i) : side, w = widths[i] / 2;
    pos.push(pts[i].x - s.x * w, pts[i].y - s.y * w, pts[i].z - s.z * w, pts[i].x + s.x * w, pts[i].y + s.y * w, pts[i].z + s.z * w);
    if (i < n - 1) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
const grad = (lo, hi, y0, y1) => (x, y) => { const k = lerp(lo, hi, smoothstep(y0, y1, y)); return [k, k, k]; };
const hash = (i, k = 1) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); };

// ---------- the shapes: q = 1 near, 0 far ----------
const SHAPES = {
  // branching coral: stems that fork and fork again, paler toward the tips
  staghorn(q) {
    const a = acc();
    if (!q) { for (let i = 0; i < 7; i++) { const an = i * 0.9, t = 0.25 + hash(i) * 0.35; add(a, new THREE.ConeGeometry(0.1, 0.8 + hash(i, 2) * 0.5, 3, 1, true), { pos: [Math.cos(an) * t * 0.6, 0.45, Math.sin(an) * t * 0.6], rot: [Math.sin(an) * t, 0, -Math.cos(an) * t], color: grad(0.7, 1, 0, 1) }); } return finish(a); }
    const col = grad(0.62, 1, 0, 1.25);
    const grow = (from, dir, len, r, depth, seed) => {
      const mid = from.clone().addScaledVector(dir, len * 0.5).add(V3(0, len * 0.06, 0)), end = from.clone().addScaledVector(dir, len).add(V3(0, len * 0.16, 0));
      add(a, tube([from, mid, end], [r, r * 0.86, r * 0.7], depth ? 5 : 4, depth ? 0 : 1.4), { color: col });
      if (!depth) return;
      const kids = depth === 2 ? 2 : 2 + (seed % 2);
      for (let k = 0; k < kids; k++) {
        const an = hash(seed, k) * 6.283, spread = 0.5 + hash(seed, k + 9) * 0.35;
        const d2 = dir.clone().add(V3(Math.cos(an) * spread, 0.25, Math.sin(an) * spread)).normalize();
        grow(end, d2, len * (0.62 + hash(seed, k + 4) * 0.2), r * 0.7, depth - 1, seed * 3 + k + 1);
      }
    };
    for (let i = 0; i < 5; i++) { const an = i * 1.257 + 0.3, lean = 0.28 + hash(i, 5) * 0.3; grow(V3(Math.cos(an) * 0.1, 0, Math.sin(an) * 0.1), V3(Math.cos(an) * lean, 1, Math.sin(an) * lean).normalize(), 0.5 + hash(i, 3) * 0.2, 0.085, 2, i + 1); }
    add(a, new THREE.SphereGeometry(0.26, 8, 3, 0, 6.283, 0, 1.5), { scale: [1, 0.45, 1], color: grad(0.55, 0.7, 0, 0.2) });
    return finish(a);
  },
  // table coral: a short foot under one or two wide plates with a rippled edge
  table(q) {
    const a = acc(), seg = q ? 18 : 5;
    const plate = (R, y, th) => {
      const g = new THREE.LatheGeometry([V2(0.02, y - th * 2.4), V2(R * 0.3, y - th * 1.6), V2(R * 0.8, y - th * 0.6), V2(R, y - th * 0.1), V2(R * 0.99, y + th * 0.5), V2(R * 0.6, y + th * 0.25), V2(0, y + th * 0.1)], seg);
      if (q) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x, z), th2 = Math.atan2(z, x), k = 1 + 0.07 * Math.sin(th2 * 5 + y * 9) * (r / R); p.setXYZ(i, x * k, p.getY(i) + 0.035 * Math.sin(th2 * 7 + y * 4) * (r / R), z * k); } g.computeVertexNormals(); }
      add(a, g, { color: (x, yy, z) => { const r = Math.hypot(x, z) / R, k = (yy > y ? 0.82 + 0.26 * r : 0.6) * (0.94 + 0.1 * Math.sin(Math.atan2(z, x) * 14)); return [k, k, k]; } });
    };
    add(a, new THREE.CylinderGeometry(0.1, 0.2, 0.5, q ? 7 : 4, 1, true), { pos: [0, 0.25, 0], color: '#8f8f8f' });
    plate(0.9, 0.55, 0.07);
    if (q) { plate(0.5, 0.78, 0.05); add(a, new THREE.CylinderGeometry(0.06, 0.09, 0.2, 5, 1, true), { pos: [0.1, 0.66, 0.05], color: '#8f8f8f' }); }
    return finish(a);
  },
  // brain coral: a dome with winding grooves
  brain(q) {
    const g = new THREE.SphereGeometry(0.7, q ? 26 : 7, q ? 11 : 3, 0, 6.283, 0, 1.75), p = g.attributes.position, cols = [];
    for (let i = 0; i < p.count; i++) {
      _v.fromBufferAttribute(p, i);
      const u = Math.atan2(_v.z, _v.x) * 3, w = _v.y * 9, groove = Math.sin(u * 2.2 + Math.sin(w * 1.3 + u) * 1.6) * Math.cos(w + Math.sin(u * 1.7) * 1.4);
      const k = q ? smoothstep(-0.2, 0.5, groove) : 0.6;
      _v.multiplyScalar(1 + (q ? 0.045 : 0) * (k - 0.5)); p.setXYZ(i, _v.x, _v.y * 0.72, _v.z);
      const s = (0.62 + 0.42 * k) * lerp(0.8, 1, smoothstep(0, 0.4, _v.y)); cols.push(s, s, s);
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3)); g.computeVertexNormals();
    return finish(add(acc(), g, { pos: [0, 0.12, 0] }));
  },
  // pillar coral: a crowd of blunt fingers
  pillar(q) {
    const a = acc(), N = q ? 8 : 3;
    for (let i = 0; i < N; i++) {
      const an = i * 2.4, rad = 0.08 + Math.sqrt(i / N) * 0.34, h = 1.5 - (i / N) * 0.8 + hash(i) * 0.3, r = 0.1 + hash(i, 2) * 0.04, lean = 0.1 + hash(i, 3) * 0.12;
      const b = V3(Math.cos(an) * rad, 0, Math.sin(an) * rad), t = V3(Math.cos(an) * (rad + lean * h), h, Math.sin(an) * (rad + lean * h));
      add(a, tube([b, b.clone().lerp(t, 0.5), b.clone().lerp(t, 0.86), t], [r * 1.25, r * 1.05, r, r * 0.62], q ? 6 : 3, 1), { color: (x, y) => { const k = lerp(0.6, 1.02, smoothstep(0, 1.3, y)) * (0.93 + 0.09 * Math.sin(y * 22)); return [k, k, k]; } });
    }
    return finish(a);
  },
  // tube sponges: flared pipes with a dark throat
  tubes(q) {
    const a = acc(), N = q ? 6 : 4, seg = q ? 9 : 4;
    for (let i = 0; i < N; i++) {
      const an = i * 1.26 + 0.4, h = 0.75 + hash(i) * 0.9, w = 0.13 + hash(i, 2) * 0.05, at = { pos: [Math.cos(an) * 0.24, 0, Math.sin(an) * 0.24], rot: [Math.sin(an) * 0.2, 0, -Math.cos(an) * 0.2] };
      add(a, new THREE.LatheGeometry(q ? [V2(w * 0.8, -0.1), V2(w, h * 0.5), V2(w * 1.3, h * 0.94), V2(w * 1.32, h), V2(w * 1.05, h + 0.03)] : [V2(w * 0.8, -0.1), V2(w * 1.3, h)], seg), { ...at, color: grad(0.62, 1, 0, 1.3) });
      if (q) add(a, new THREE.LatheGeometry([V2(w * 1.05, h + 0.03), V2(w * 0.75, h - 0.12), V2(0, h - 0.3)], seg), { ...at, color: '#3d3550' });
    }
    return finish(a);
  },
  // barrel sponge: a ribbed tub
  barrel(q) {
    const a = acc(), seg = q ? 20 : 6;
    const g = new THREE.LatheGeometry(q ? [V2(0.42, 0), V2(0.62, 0.3), V2(0.68, 0.7), V2(0.6, 1.05), V2(0.52, 1.14), V2(0.45, 1.1)] : [V2(0.45, 0), V2(0.68, 0.6), V2(0.5, 1.12)], seg);
    if (q) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const th = Math.atan2(p.getZ(i), p.getX(i)), k = 1 + 0.05 * Math.sin(th * 11); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } g.computeVertexNormals(); }
    add(a, g, { color: (x, y, z) => { const k = lerp(0.6, 1, smoothstep(0, 1.1, y)) * (0.9 + 0.12 * Math.sin(Math.atan2(z, x) * 11)); return [k, k, k]; } });
    if (q) add(a, new THREE.LatheGeometry([V2(0.45, 1.1), V2(0.36, 0.8), V2(0.2, 0.45), V2(0, 0.35)], seg), { color: '#352a3a' });
    return finish(a);
  },
  // sea fan: fine flat ribs forking out in one plane; it sways
  fan(q) {
    const a = acc();
    if (!q) {
      const pts = [V3(0, 0, 0)]; for (let i = 0; i <= 5; i++) { const an = -1.1 + (i / 5) * 2.2; pts.push(V3(Math.sin(an) * 1.0, 0.15 + Math.cos(an) * 1.15, 0)); }
      const g = new THREE.BufferGeometry().setFromPoints(pts); g.setIndex([0, 1, 2, 0, 2, 3, 0, 3, 4, 0, 4, 5, 0, 5, 6]); g.computeVertexNormals();
      return finish(add(a, g, { color: grad(0.5, 0.78, 0, 1.2), bend: (x, y) => 0.1 * y }));
    }
    const rib = (from, ang, len, w, depth, seed) => {
      const to = from.clone().add(V3(Math.sin(ang) * len, Math.cos(ang) * len, (hash(seed, 7) - 0.5) * 0.05));
      add(a, strip([from, to], [w, w * 0.7], V3(Math.cos(ang), -Math.sin(ang), 0)), { color: grad(0.6, 1.05, 0, 1.3), bend: (x, y) => 0.1 * y });
      if (!depth) return;
      const kids = depth >= 3 ? 3 : 2;
      for (let k = 0; k < kids; k++) rib(to, ang + (k - (kids - 1) / 2) * (0.52 + hash(seed, k) * 0.2) + (hash(seed, k + 3) - 0.5) * 0.2, len * 0.72, w * 0.72, depth - 1, seed * 3 + k + 1);
    };
    rib(V3(0, 0, 0), 0, 0.32, 0.075, 4, 1);
    return finish(a);
  },
  // soft coral: a pale trunk with puffs at the ends of its arms
  soft(q) {
    const a = acc(), bend = (x, y) => 0.09 * y * y;
    add(a, tube([V3(0, 0, 0), V3(0.03, 0.35, 0), V3(0, 0.7, 0.02)], [0.13, 0.1, 0.08], q ? 6 : 3, 0), { color: '#c9bfc6', bend });
    for (let i = 0; i < (q ? 5 : 4); i++) {
      const an = i * 1.3, h = 0.45 + (i % 3) * 0.22, out = 0.28 + hash(i) * 0.14, tipP = V3(Math.cos(an) * out, h + 0.3, Math.sin(an) * out);
      if (q) add(a, tube([V3(0, h * 0.7, 0), V3(Math.cos(an) * out * 0.6, h + 0.08, Math.sin(an) * out * 0.6), tipP], [0.07, 0.055, 0.045], 4, 0), { color: '#d9cfd6', bend });
      const puffs = q ? 3 : 1;
      for (let k = 0; k < puffs; k++) add(a, q ? new THREE.IcosahedronGeometry(0.13 + hash(i, k) * 0.05, 1) : new THREE.OctahedronGeometry(0.22), { pos: [tipP.x + (hash(i, k + 2) - 0.5) * 0.2, tipP.y + k * 0.09, tipP.z + (hash(i, k + 5) - 0.5) * 0.2], color: grad(0.72, 1.05, 0.3, 1.2), bend });
    }
    return finish(a);
  },
  // anemone: a stubby column under a ring of waving arms, which draw in when the diver comes close
  anemone(q) {
    const a = acc();
    add(a, new THREE.LatheGeometry([V2(0.3, 0), V2(0.24, 0.12), V2(0.27, 0.24), V2(0.2, 0.3), V2(0, 0.31)], q ? 10 : 5), { color: '#b9a3ad' });
    if (!q) { for (let i = 0; i < 5; i++) { const an = i * 1.257; add(a, new THREE.ConeGeometry(0.07, 0.42, 3, 1, true), { pos: [Math.cos(an) * 0.2, 0.46, Math.sin(an) * 0.2], rot: [Math.sin(an) * 0.5, 0, -Math.cos(an) * 0.5], color: grad(0.7, 1, 0.3, 0.7), bend: 0.05 }); } return finish(a); }
    for (let i = 0; i < 22; i++) {
      const ring = i % 2, an = (i / 22) * 6.283, r0 = ring ? 0.12 : 0.21, len = 0.4 + hash(i) * 0.18, lean = ring ? 0.25 : 0.7;
      const dir = V3(Math.cos(an) * lean, 1, Math.sin(an) * lean).normalize(), b = V3(Math.cos(an) * r0, 0.29, Math.sin(an) * r0);
      const pts = [0, 0.4, 0.75, 1].map((t) => b.clone().addScaledVector(dir, len * t).add(V3(Math.cos(an) * 0.1 * t * t, 0, Math.sin(an) * 0.1 * t * t)));
      const along = (x, y, z) => clamp(Math.hypot(x - b.x, y - b.y, z - b.z) / len, 0, 1);
      add(a, tube(pts, [0.045, 0.038, 0.032, 0.04], 4, 1.2), {
        color: (x, y, z) => { const t = along(x, y, z); return t > 0.8 ? [1.3, 1.15, 1.3] : [lerp(0.65, 1, t), lerp(0.65, 1, t), lerp(0.65, 1, t)]; },
        bend: (x, y, z) => { const t = along(x, y, z); return [0.16 * t, t > 0.8 ? 0.25 : 0, t]; },
        pivot: (x, y, z) => { const t = along(x, y, z); return [lerp(x, b.x * 0.6, t * 0.8), lerp(y, 0.33, t * 0.85), lerp(z, b.z * 0.6, t * 0.8)]; },
      });
    }
    return finish(a);
  },
  // mushroom coral: a ridged disc lying loose on the sand
  mushroom(q) {
    const g = new THREE.LatheGeometry([V2(0.5, 0), V2(0.46, 0.08), V2(0.28, 0.16), V2(0.06, 0.19), V2(0, 0.17)], q ? 28 : 6);
    return finish(add(acc(), g, { color: (x, y, z) => { const k = (0.72 + 0.3 * (q ? Math.pow(Math.abs(Math.sin(Math.atan2(z, x) * 14)), 0.6) : 0.5)) * lerp(0.8, 1, y / 0.19); return [k, k, k]; }, scale: [1, 1, 0.82] }));
  },
  // lettuce coral: ruffled leaves standing in a whorl
  lettuce(q) {
    const a = acc(), N = q ? 6 : 3;
    for (let i = 0; i < N; i++) {
      const an = (i / N) * 6.283 + 0.3, W = q ? 6 : 1, H = q ? 3 : 1, g = new THREE.PlaneGeometry(1, 1, W, H), p = g.attributes.position;
      for (let k = 0; k < p.count; k++) { const u = p.getX(k) + 0.5, v = p.getY(k) + 0.5, w = (0.3 + 0.55 * Math.sin(u * Math.PI)) * (0.5 + hash(i) * 0.3); p.setXYZ(k, (u - 0.5) * 0.9, v * w * 1.7 * (0.55 + 0.45 * Math.sin(u * Math.PI)), Math.sin(u * 9 + i) * 0.1 * v + (u - 0.5) * (u - 0.5) * 0.9); }
      g.computeVertexNormals();
      add(a, g, { pos: [Math.cos(an) * 0.22, 0, Math.sin(an) * 0.22], rot: [0, -an + 1.57, 0], color: grad(0.6, 1.08, 0, 0.8) });
    }
    return finish(a);
  },
  // a crust of coral on rock
  encrust(q) {
    const g = new THREE.SphereGeometry(0.6, q ? 11 : 5, q ? 4 : 2, 0, 6.283, 0, 1.5), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), k = 1 + 0.3 * noise2(x * 3 + 5, z * 3); p.setXYZ(i, x * k, p.getY(i) * 0.28, z * k); }
    g.computeVertexNormals();
    return finish(add(acc(), g, { color: (x, y, z) => { const k = 0.7 + 0.35 * noise2(x * 7, z * 7); return [k, k, k]; } }));
  },
  // bommie: a great lump of old reef, crusted pink and mauve
  bommie(q) {
    const g = new THREE.SphereGeometry(1, q ? 26 : 8, q ? 12 : 4, 0, 6.283, 0, 1.9), p = g.attributes.position, cols = [];
    for (let i = 0; i < p.count; i++) {
      _v.fromBufferAttribute(p, i);
      const k = bommieR(_v.x, _v.y, _v.z);
      _v.multiplyScalar(k); p.setXYZ(i, _v.x, _v.y, _v.z);
      const crust = smoothstep(0.45, 0.7, noise2(_v.x * 2.2 + 3, _v.z * 2.2 + _v.y * 2)), s = 0.62 + 0.4 * (k - 0.8) + 0.2 * _v.y;
      cols.push(s * lerp(1, 1.18, crust), s * lerp(1, 0.86, crust), s * lerp(1.03, 1.05, crust));
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3)); g.computeVertexNormals();
    return finish(add(acc(), g, {}));
  },
  rockL: (q) => boulder(q ? 3 : 1, 11.7),
  rockS: (q) => boulder(q ? 2 : 0, 3.1),
  // a handful of broken rock
  rubble(q) {
    const a = acc();
    for (let i = 0; i < (q ? 4 : 1); i++) { const an = i * 2.1, r = (q ? 0.25 : 0) + hash(i) * 0.5, s = 0.28 + hash(i, 2) * 0.3; add(a, new THREE.IcosahedronGeometry(1, q ? 1 : 0), { pos: [Math.cos(an) * r, s * 0.3, Math.sin(an) * r], scale: [s * (0.8 + hash(i, 3) * 0.6), s * 0.6, s * (0.8 + hash(i, 4) * 0.6)], rot: [hash(i, 5) * 3, hash(i, 6) * 6, 0], color: grad(0.6, 1, -0.05, 0.4) }); }
    return finish(a);
  },
  pebbles() {
    const a = acc();
    for (let i = 0; i < 7; i++) { const an = i * 2.4, r = 0.1 + hash(i) * 0.55, s = 0.05 + hash(i, 2) * 0.08; add(a, new THREE.IcosahedronGeometry(1, 0), { pos: [Math.cos(an) * r, s * 0.25, Math.sin(an) * r], scale: [s * 1.3, s * 0.6, s], rot: [0, hash(i, 5) * 6, 0], color: [0.75 + hash(i, 6) * 0.3, 0.75 + hash(i, 6) * 0.3, 0.78 + hash(i, 6) * 0.3] }); }
    return finish(a);
  },
  kelpS: (q) => kelp(6, q), kelpM: (q) => kelp(11, q), kelpL: (q) => kelp(17, q),
  // ribbon weed: long straps from one holdfast
  ribbon(q) {
    const a = acc(), N = q ? 7 : 4, S = q ? 6 : 2;
    for (let i = 0; i < N; i++) {
      const an = i * 2.4, lean = 0.12 + hash(i) * 0.22, h = 2.2 + hash(i, 2) * 1.3, pts = [], ws = [];
      for (let k = 0; k <= S; k++) { const t = k / S; pts.push(V3(Math.cos(an) * (0.05 + lean * h * t * t), h * t, Math.sin(an) * (0.05 + lean * h * t * t) + Math.sin(t * 7 + i) * 0.05)); ws.push(0.15 * (0.5 + 0.5 * Math.sin(Math.min(1, t * 1.15 + 0.1) * Math.PI)) + 0.02); }
      add(a, strip(pts, ws, V3(-Math.sin(an), 0, Math.cos(an))), { color: (x, y) => { const t = y / 3; return [lerp(0.45, 1.05, t), lerp(0.55, 1.05, t), lerp(0.5, 0.8, t)]; }, bend: (x, y) => 0.11 * y * y * 0.4 });
    }
    return finish(a);
  },
  // feather weed: soft plumes with leaflets down both sides
  feather(q) {
    const a = acc(), bend = (x, y) => 0.14 * y * y;
    for (let i = 0; i < 3; i++) {
      const an = i * 2.1 + 0.4, lean = 0.2 + hash(i) * 0.15, h = 1.3 + hash(i, 2) * 0.6, side = V3(-Math.sin(an), 0, Math.cos(an));
      const at = (t) => V3(Math.cos(an) * lean * h * t * t, h * t, Math.sin(an) * lean * h * t * t);
      const col = (x, y) => [lerp(0.5, 1.02, y / 1.8), lerp(0.6, 1.05, y / 1.8), lerp(0.6, 0.95, y / 1.8)];
      if (!q) { add(a, strip([at(0), at(0.5), at(1)], [0.1, 0.6, 0.08], side), { color: (x, y) => col(x, y).map((v) => v * 0.8), bend }); continue; }
      add(a, strip([at(0), at(0.5), at(1)], [0.04, 0.035, 0.02], side), { color: col, bend });
      for (let k = 2; k <= 13; k++) for (const sg of [-1, 1]) {
        const t = k / 14, c = at(t), len = 0.34 * Math.sin(Math.min(1, t * 1.1) * Math.PI) + 0.05, g = new THREE.BufferGeometry();
        g.setFromPoints([c.clone().addScaledVector(V3(0, 1, 0), -0.035), c.clone().addScaledVector(V3(0, 1, 0), 0.035), c.clone().addScaledVector(side, sg * len).add(V3(0, 0.1, 0))]);
        g.setIndex([0, 1, 2]); g.computeVertexNormals();
        add(a, g, { color: col, bend });
      }
    }
    return finish(a);
  },
  // seagrass: a tuft of curved blades
  grass(q) {
    const a = acc(), T = q ? [0, 0.34, 0.7, 1] : [0, 1];
    for (let b = 0; b < (q ? 6 : 2); b++) {
      const an = b * 0.9 + (b % 2) * 0.35, lean = 0.22 + ((b * 5) % 7) * 0.07, hb = 0.55 + ((b * 3) % 7) * 0.065, w = q ? 0.11 : 0.34;
      const dir = V3(Math.cos(an), 0, Math.sin(an)), side = V3(-dir.z, 0, dir.x);
      const pts = T.map((t) => dir.clone().multiplyScalar(0.02 + (b % 3) * 0.03 + lean * hb * t * t).setY(hb * (t - 0.12 * t * t)));
      const g = strip(pts, T.map((t) => w * (1 - Math.pow(t, 1.6)) + 0.004), side), nA = g.attributes.normal;
      for (let i = 0; i < nA.count; i++) nA.setXYZ(i, dir.x * 0.5, 0.85, dir.z * 0.5);   // lit from above, like a lawn
      add(a, g, { color: (x, y) => [lerp(0.5, 1.15, y / 0.8), lerp(0.58, 1.12, y / 0.8), lerp(0.55, 0.9, y / 0.8)], bend: (x, y) => 0.3 * y * y });
    }
    return finish(a);
  },
  urchin() {
    const a = acc();
    add(a, new THREE.SphereGeometry(0.16, 8, 5), { pos: [0, 0.13, 0], scale: [1, 0.8, 1], color: grad(0.5, 0.75, 0, 0.3) });
    for (let i = 0; i < 34; i++) {
      const y = 1 - (i / 33) * 1.25, r = Math.sqrt(Math.max(0, 1 - y * y)), an = i * 2.4, d = V3(Math.cos(an) * r, y, Math.sin(an) * r).normalize();
      add(a, new THREE.ConeGeometry(0.018, 0.3 + hash(i) * 0.12, 3, 1, true), { pos: [d.x * 0.26, 0.13 + d.y * 0.24, d.z * 0.26], quat: _q2.setFromUnitVectors(UP, d).clone(), color: grad(0.55, 1.1, 0.1, 0.5) });
    }
    return finish(a);
  },
  star() {
    const N = 20, pts = [V3(0, 0.12, 0)], cols = [1.1, 1.1, 1.1], idx = [];
    for (const f of [0.5, 1]) for (let j = 0; j < N; j++) {
      const th = ((j + 0.5) / N) * 6.283, arm = Math.pow(0.5 + 0.5 * Math.cos(th * 5), 1.4), rad = (0.17 + 0.33 * arm) * f;
      pts.push(V3(Math.cos(th) * rad, 0.005 + 0.11 * (1 - f * f) * (0.45 + 0.55 * arm), Math.sin(th) * rad));
      const k = lerp(1.08, 0.78, f) * (0.9 + 0.1 * arm); cols.push(k, k, k);
    }
    for (let j = 0; j < N; j++) { idx.push(0, 1 + (j + 1) % N, 1 + j); const p = 1 + j, b = 1 + (j + 1) % N; idx.push(p, b, p + N, p + N, b, b + N); }
    const g = new THREE.BufferGeometry().setFromPoints(pts);
    g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3)); g.setIndex(idx); g.computeVertexNormals();
    return finish(add(acc(), g, {}));
  },
  cucumber() {
    const g = new THREE.SphereGeometry(0.2, 10, 6), p = g.attributes.position, cols = [];
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + 0.16 * Math.sin(x * 40) * Math.sin(z * 31 + y * 20); p.setXYZ(i, x * 2.7, y * k * 0.85 + 0.15, z * k + Math.sin(x * 6) * 0.05); const s = 0.7 + 0.3 * k * (y > 0 ? 1 : 0.7); cols.push(s, s, s); }
    g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3)); g.computeVertexNormals();
    return finish(add(acc(), g, {}));
  },
  // giant clam: two fluted valves and a bright mantle; it shuts as the diver comes near
  clam() {
    const a = acc();
    const valve = (open, upper) => {
      const g = new THREE.SphereGeometry(0.5, 14, 5, 0, 6.283, 0, 1.45), p = g.attributes.position, shut = [];
      for (let i = 0; i < p.count; i++) {
        let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
        const th = Math.atan2(z, x), rim = Math.hypot(x, z) / 0.5, flute = 1 + 0.12 * Math.sin(th * 5) * rim;
        x *= flute * 1.15; z *= flute * 0.8; y = (y - 0.06) * 0.62 + 0.05 * Math.sin(th * 5) * rim * rim;
        if (!upper) y = -y;
        // hinge along the back edge (z = -0.42): the upper valve lifts
        const lift = (ang) => { const dz = z + 0.42, c = Math.cos(ang), s = Math.sin(ang); return [x, 0.3 + y * c + dz * s, -0.42 + dz * c - y * s]; };
        const o = upper ? lift(open) : [x, 0.3 + y, z], s = upper ? lift(0.06) : o;
        p.setXYZ(i, o[0], o[1], o[2]); shut.push(s);
      }
      g.computeVertexNormals();
      // both faces are seen (the open lid from underneath, the bowl from above): add the skin twice, once turned over
      for (const turn of [false, true]) {
        const h = g.clone();
        if (turn) { h.index.array.reverse(); const nA = h.attributes.normal; for (let i = 0; i < nA.count; i++) nA.setXYZ(i, -nA.getX(i), -nA.getY(i), -nA.getZ(i)); }
        const gi = h.index.array, order = []; for (let i = 0; i < gi.length; i++) order.push(shut[gi[i]]);
        let n = 0;
        add(a, h, { color: (x, y, z) => { const k = (turn === upper ? 0.62 : 0.72) + 0.3 * Math.sin(Math.atan2(z, x) * 5) ** 2; return [k, k, k * 0.98]; }, bend: () => [0, 0, upper ? 1 : 0], pivot: () => order[n++] });
      }
      g.dispose();
    };
    valve(0.62, true); valve(0, false);
    // the mantle: a wavy band of living colour between the lips
    const g = new THREE.TorusGeometry(0.4, 0.07, 5, 18), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), th = Math.atan2(y, x); p.setXYZ(i, x * 1.12, 0.36 + p.getZ(i) * 1.2 + 0.035 * Math.sin(th * 9), y * 0.72 + 0.03); }
    g.computeVertexNormals();
    add(a, g, { color: (x, y, z) => { const k = 0.8 + 0.5 * Math.sin(Math.atan2(z, x) * 9) ** 2; return [0.25 * k, 0.75 * k, 1.1 * k]; }, bend: () => [0, 0.35, 1], pivot: (x, y, z) => [x * 0.8, 0.27, z * 0.8] });
    return finish(a);
  },
  // tube worms: pale pipes with red plumes that duck inside when the diver is close
  worms(q) {
    const a = acc(), N = q ? 8 : 3;
    for (let i = 0; i < N; i++) {
      const an = i * 2.4, r = 0.06 + Math.sqrt(i / N) * 0.36, h = 0.6 + hash(i) * 0.9, x = Math.cos(an) * r, z = Math.sin(an) * r, lean = [Math.sin(an) * 0.16, 0, -Math.cos(an) * 0.16];
      add(a, new THREE.CylinderGeometry(0.05, 0.065, h, q ? 5 : 3, 1, true), { pos: [x, h / 2, z], rot: lean, color: grad(0.5, 0.95, 0, 1.2) });
      const top = [x - lean[2] * h * 0.5, h * 0.98, z + lean[0] * h * 0.5];
      if (q) for (const ry of [0, 1.57]) add(a, new THREE.PlaneGeometry(0.2, 0.3, 1, 2), { pos: [top[0], top[1] + 0.13, top[2]], rot: [0, ry, 0], color: (xx, y) => [1.25, 0.2 + (y - top[1]) * 0.8, 0.22], bend: (xx, y) => [0.05 * (y - top[1]), 0.45, 1], pivot: () => [top[0], top[1] - 0.12, top[2]] });
      else add(a, new THREE.ConeGeometry(0.1, 0.3, 3, 1, true), { pos: [top[0], top[1] + 0.12, top[2]], rot: [3.14, 0, 0], color: [1.2, 0.25, 0.22], glow: 0.45 });
    }
    return finish(a);
  },
  // sea pen: a pale glowing quill
  seapen(q) {
    const a = acc(), col = (x, y) => [lerp(0.55, 1, y), lerp(0.6, 1, y), 1], bend = (x, y) => [0.1 * y * y, 0.5, 0];
    add(a, strip([V3(0, 0, 0), V3(0.02, 0.6, 0), V3(0, 1.3, 0.04)], q ? [0.05, 0.04, 0.02] : [0.1, 0.5, 0.05], V3(1, 0, 0)), { color: col, bend });
    if (q) for (let k = 3; k <= 12; k++) for (const sg of [-1, 1]) {
      const t = k / 13, len = 0.3 * Math.sin(t * Math.PI) + 0.04, g = new THREE.BufferGeometry();
      g.setFromPoints([V3(0, 1.3 * t - 0.04, 0), V3(0, 1.3 * t + 0.04, 0), V3(sg * len, 1.3 * t + 0.12, 0.05)]); g.setIndex([0, 1, 2]); g.computeVertexNormals();
      add(a, g, { color: col, bend });
    }
    return finish(a);
  },
  // glass sponge: a pale ribbed vase
  glass(q) {
    const g = new THREE.LatheGeometry(q ? [V2(0.08, 0), V2(0.14, 0.3), V2(0.26, 0.75), V2(0.3, 1.05), V2(0.24, 1.1), V2(0.16, 0.8), V2(0.02, 0.4)] : [V2(0.08, 0), V2(0.28, 0.9), V2(0.22, 1.1)], q ? 10 : 4);
    return finish(add(acc(), g, { color: (x, y, z) => { const k = lerp(0.55, 1, y) * (0.85 + 0.15 * Math.sin(Math.atan2(z, x) * 10)); return [k, k, k]; }, bend: () => [0, 0.22, 0] }));
  },

  // ----- cold-water kinds (only the Rime Coast grows these: COLD_KINDS) -----
  // fan worm: a thin pale stalk under a crown of fine filaments; the crown snaps shut when the diver comes close
  fanworm(q) {
    const a = acc(), H = 0.5, sway = (x, y) => 0.05 * y * y;
    if (!q) {
      add(a, new THREE.ConeGeometry(0.035, H, 3, 1, true), { pos: [0, H / 2, 0], color: [0.6, 0.6, 0.6], bend: sway });
      add(a, new THREE.ConeGeometry(0.13, 0.1, 5, 1, true), { pos: [0, H + 0.04, 0], rot: [Math.PI, 0, 0], color: [0.72, 0.72, 0.72], bend: sway });
      return finish(a);
    }
    add(a, tube([V3(0, 0, 0), V3(0.015, H * 0.5, 0), V3(0, H, 0.01)], [0.028, 0.024, 0.022], 4, 0), { color: grad(0.5, 0.72, 0, H), bend: sway });
    const top = V3(0, H, 0.01), N = 13;
    for (let i = 0; i < N; i++) {
      const an = (i / N) * 6.283 + hash(i) * 0.2, out = V3(Math.cos(an), 0, Math.sin(an)), len = 0.2 + hash(i, 2) * 0.06;
      const pts = [0, 0.5, 1].map((t) => top.clone().addScaledVector(out, len * (0.15 + 0.85 * t) * (0.6 + 0.4 * t)).add(V3(0, len * (1.1 * t - 0.25 * t * t), 0)));
      pts[0].copy(top).addScaledVector(out, 0.02);
      const side = V3(-out.z, 0, out.x);
      add(a, strip(pts, [0.02, 0.03, 0.012], side), {
        color: (x, y, z) => { const t = clamp(Math.hypot(x - top.x, y - top.y, z - top.z) / len, 0, 1), k = lerp(0.82, 1.12, t) * (0.94 + 0.08 * Math.sin(t * 16)); return [k, k, k]; },
        bend: (x, y, z) => { const t = clamp(Math.hypot(x - top.x, y - top.y, z - top.z) / len, 0, 1); return [sway(x, y) + 0.04 * t, 0, 1]; },
        pivot: (x, y, z) => [lerp(x, top.x, 0.82), top.y - 0.02 + (y - top.y) * 0.25, lerp(z, top.z, 0.82)],
      });
    }
    return finish(a);
  },
  // finger sponge: a few blunt branching fingers
  fingerSponge(q) {
    const a = acc(), col = (x, y) => { const k = lerp(0.62, 1.05, smoothstep(0, 0.6, y)); return [k, k, k]; };
    if (!q) { for (let i = 0; i < 3; i++) { const an = i * 2.1 + 0.3; add(a, new THREE.ConeGeometry(0.07, 0.5, 3, 1, true), { pos: [Math.cos(an) * 0.08, 0.22, Math.sin(an) * 0.08], rot: [Math.sin(an) * 0.35, 0, -Math.cos(an) * 0.35], color: col }); } return finish(a); }
    for (let i = 0; i < 4; i++) {
      const an = i * 1.7 + 0.3, lean = 0.25 + hash(i, 4) * 0.3, h = 0.32 + hash(i) * 0.18, r = 0.045 + hash(i, 2) * 0.012;
      const b = V3(Math.cos(an) * 0.05, 0, Math.sin(an) * 0.05), m = V3(Math.cos(an) * lean * h * 0.4, h * 0.55, Math.sin(an) * lean * h * 0.4), t = V3(Math.cos(an) * lean * h, h, Math.sin(an) * lean * h).add(b);
      add(a, tube([b, m.add(b), t], [r * 1.2, r, r * 0.9], 5, 0.9), { color: col });
      for (let k = 0; k < 2; k++) {
        const a2 = an + (k ? 1.1 : -1.1), q = 0.1 + hash(i, k + 6) * 0.08, from = b.clone().lerp(t, 0.55);
        add(a, tube([from, from.clone().add(V3(Math.cos(a2) * q * 0.6, q * 0.5, Math.sin(a2) * q * 0.6)), from.clone().add(V3(Math.cos(a2) * q * 0.8, q * 1.3, Math.sin(a2) * q * 0.8))], [r * 0.85, r * 0.8, r * 0.75], 4, 0.9), { color: col });
      }
    }
    return finish(a);
  },
  // volcano sponge: lumpy chalky tubes, wide at the foot, open at the top
  tubeSponge(q) {
    const a = acc();
    if (!q) { for (let i = 0; i < 2; i++) add(a, new THREE.CylinderGeometry(0.08, 0.15, 0.42 - i * 0.12, 4, 1, true), { pos: [i * 0.13, 0.2 - i * 0.06, i * 0.05], color: [0.9, 0.9, 0.9] }); return finish(a); }
    for (let i = 0; i < 3; i++) {
      const an = i * 2.2, h = 0.32 + hash(i) * 0.26, w = 0.09 + hash(i, 2) * 0.03, at = { pos: [Math.cos(an) * 0.11 * (i ? 1 : 0.2), 0, Math.sin(an) * 0.11 * (i ? 1 : 0.2)], rot: [Math.sin(an) * 0.12, 0, -Math.cos(an) * 0.12] };
      const g = new THREE.LatheGeometry([V2(w * 1.6, -0.04), V2(w * 1.25, h * 0.3), V2(w * 0.95, h * 0.7), V2(w * 0.8, h), V2(w * 0.55, h - 0.02)], 6), p = g.attributes.position;
      for (let k = 0; k < p.count; k++) { const x = p.getX(k), y = p.getY(k), z = p.getZ(k), n = 1 + 0.16 * noise2(Math.atan2(z, x) * 1.3 + i * 7, y * 9 + i); p.setXYZ(k, x * n, y, z * n); }
      g.computeVertexNormals();
      add(a, g, { ...at, color: (x, y) => { const k = lerp(0.7, 1.04, smoothstep(0, h, y)); return [k, k, k]; } });
      add(a, new THREE.LatheGeometry([V2(w * 0.56, h - 0.02), V2(w * 0.4, h - 0.1), V2(0, h - 0.16)], 6), { ...at, color: '#5a524c' });
    }
    return finish(a);
  },
  // ball sponges: a cluster of round puffs, one or two up on short stalks
  ballSponge(q) {
    const a = acc();
    if (!q) { add(a, new THREE.OctahedronGeometry(0.13), { pos: [0, 0.11, 0], color: [0.95, 0.95, 0.95] }); add(a, new THREE.OctahedronGeometry(0.09), { pos: [0.15, 0.08, 0.06], color: [0.85, 0.85, 0.85] }); return finish(a); }
    for (let i = 0; i < 4; i++) {
      const an = i * 2.4 + 0.5, q = i ? 0.12 + hash(i) * 0.1 : 0, s = 0.07 + hash(i, 2) * 0.06, stalk = i === 1 || i === 3 ? 0.08 + hash(i, 3) * 0.1 : 0;
      const x = Math.cos(an) * q, z = Math.sin(an) * q;
      if (stalk) add(a, new THREE.CylinderGeometry(0.014, 0.022, stalk + s * 0.5, 4, 1, true), { pos: [x, (stalk + s * 0.5) / 2, z], color: [0.6, 0.6, 0.6] });
      add(a, new THREE.SphereGeometry(s, 6, 4), { pos: [x, stalk + s * 0.85, z], scale: [1, 0.92, 1], color: (xx, y) => { const k = lerp(0.68, 1.05, smoothstep(stalk, stalk + s * 1.7, y)); return [k, k, k]; } });
    }
    return finish(a);
  },
  // brittle star: a small disc and five long thin arms that curl on the floor (and twitch a little)
  brittle() {
    const a = acc();
    add(a, new THREE.SphereGeometry(0.06, 7, 3, 0, 6.283, 0, 1.6), { pos: [0, 0.008, 0], scale: [1, 0.45, 1], color: (x, y, z) => { const k = 0.82 + 0.25 * Math.pow(Math.abs(Math.sin(Math.atan2(z, x) * 2.5)), 2); return [k, k, k]; } });
    for (let i = 0; i < 5; i++) {
      const an = (i / 5) * 6.283 + 0.2, curl = (hash(i, 3) - 0.5) * 2.2, L = 0.42 + hash(i) * 0.12, pts = [];
      for (let k = 0; k <= 6; k++) { const t = k / 6, a2 = an + curl * t * t; pts.push(V3(Math.cos(an) * 0.04 + Math.cos(a2) * L * t, 0.018 + 0.02 * Math.sin(t * 3.1) * (1 - t), Math.sin(an) * 0.04 + Math.sin(a2) * L * t)); }
      add(a, tube(pts, pts.map((p, k) => lerp(0.017, 0.005, k / 6)), 3, 1), {
        color: (x, y, z) => { const t = clamp(Math.hypot(x, z) / L, 0, 1), k = (0.95 - 0.15 * t) * (0.92 + 0.1 * Math.sin(t * 40)); return [k, k, k]; },
        bend: (x, y, z) => 0.1 * clamp(Math.hypot(x, z) / L, 0, 1) ** 2,
      });
    }
    return finish(a);
  },
  // coralline crust: a thin lobed patch of pink stone hugging the ground, knobbled, paler at the growing edge
  crust() {
    const R = [0, 0.45, 0.8, 1], S = 14, pos = [], cols = [], idx = [];
    for (let i = 0; i < R.length; i++) for (let j = 0; j < S; j++) {
      const th = (j / S) * 6.283, lob = 0.5 * (1 + 0.22 * Math.sin(th * 3 + 0.8) + 0.12 * Math.sin(th * 5 + 2)), r = R[i] * lob;
      pos.push(Math.cos(th) * r, 0.05 * (1 - R[i] * R[i]) + (i === 1 || i === 2 ? 0.012 * Math.sin(th * 7 + i) : 0) + 0.004, Math.sin(th) * r);
      const k = (i === 3 ? 1.1 : 0.86 + 0.12 * hash(i * S + j)); cols.push(k, k, k);
    }
    for (let i = 0; i < R.length - 1; i++) for (let j = 0; j < S; j++) { const a0 = i * S + j, b0 = i * S + (j + 1) % S; idx.push(a0, b0, a0 + S, b0, b0 + S, a0 + S); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
    g.setIndex(idx); g.computeVertexNormals();
    const a = add(acc(), g, {});
    for (let k = 0; k < 3; k++) { const an = k * 1.9, q = 0.08 + hash(k, 9) * 0.18; add(a, new THREE.SphereGeometry(0.035, 5, 2, 0, 6.283, 0, 1.6), { pos: [Math.cos(an) * q, 0.03, Math.sin(an) * q], scale: [1, 0.7, 1], color: [1.02, 1.02, 1.02] }); }
    return finish(a);
  },
  // cobbles: a few dark red-brown stones, pink coralline crusting their tops (colour in the vertices; tint near-white)
  cobble() {
    const a = acc();
    for (let i = 0; i < 3; i++) {
      const an = i * 2.3, q = i ? 0.16 + hash(i) * 0.12 : 0, s = 0.09 + hash(i, 2) * 0.07, seed = i * 3.7;
      const g = new THREE.IcosahedronGeometry(1, i ? 0 : 1), p = g.attributes.position, cols = [];
      for (let k = 0; k < p.count; k++) {
        _v.fromBufferAttribute(p, k);
        const crust = _v.y > 0.15 && noise2(_v.x * 2.4 + seed, _v.z * 2.4 - seed) > 0.42 - _v.y * 0.25;
        const base = i === 1 ? [0.42, 0.36, 0.36] : i === 2 ? [0.5, 0.4, 0.4] : [0.44, 0.34, 0.38];
        cols.push(...(crust ? [0.74, 0.55, 0.6] : base));
      }
      g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
      add(a, g, { pos: [Math.cos(an) * q, s * 0.28, Math.sin(an) * q], scale: [s * (1.1 + hash(i, 3) * 0.4), s * 0.62, s * (0.9 + hash(i, 4) * 0.3)], rot: [0, hash(i, 5) * 6, 0] });
    }
    return finish(a);
  },
  // hydroids: a tuft of thread-thin white stalks with tiny heads
  hydroid() {
    const a = acc(), sway = (x, y) => 0.12 * y * y;
    for (let i = 0; i < 4; i++) {
      const an = i * 1.9, h = 0.32 + hash(i) * 0.24, lean = 0.12 + hash(i, 2) * 0.15, b = V3(Math.cos(an) * 0.04, 0, Math.sin(an) * 0.04);
      const pts = [b, b.clone().add(V3(Math.cos(an) * lean * h * 0.3, h * 0.5, Math.sin(an) * lean * h * 0.3)), b.clone().add(V3(Math.cos(an) * lean * h, h, Math.sin(an) * lean * h))];
      for (const sd of [V3(Math.sin(an), 0, -Math.cos(an)), V3(Math.cos(an), 0, Math.sin(an))]) add(a, strip(pts, [0.016, 0.012, 0.008], sd), { color: grad(0.6, 0.95, 0, h), bend: sway });
      add(a, new THREE.OctahedronGeometry(0.025), { pos: [pts[2].x, pts[2].y + 0.015, pts[2].z], scale: [1, 1.4, 1], color: [1.08, 1.08, 1.08], bend: sway(0, h) });
    }
    return finish(a);
  },
};
// how far out the skin of a unit bommie is along a direction
export function bommieR(x, y, z) { return 0.8 + 0.3 * fbm2(x * 1.6 + y * 0.9 + 3, z * 1.6 - y * 0.8 + 9, 2) + 0.07 * noise2(x * 4 + z * 2, y * 4 - z * 2); }
function boulder(detail, seed) {
  const g0 = new THREE.IcosahedronGeometry(1, detail), a = acc(), p = g0.attributes.position, cols = [];
  for (let i = 0; i < p.count; i++) {
    _v.fromBufferAttribute(p, i).normalize();
    const n = fbm2(_v.x * 1.3 + _v.y * 0.6 + seed, _v.z * 1.3 - _v.y * 0.7 + seed * 1.7, 2), n2 = noise2(_v.x * 2.6 + _v.z * 1.5 + seed, _v.y * 2.6 - _v.z * 1.2 - seed);
    _v.multiplyScalar(0.78 + 0.34 * n + 0.05 * n2); p.setXYZ(i, _v.x, _v.y, _v.z);
    const k = 0.8 + 0.3 * n + 0.08 * n2; cols.push(k, k * 1.01, k * 1.04);
  }
  g0.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
  // smooth normals: straight out from the lumpy middle is close enough, and joins every facet
  const nA = g0.attributes.normal; for (let i = 0; i < p.count; i++) { _v.fromBufferAttribute(p, i).normalize(); nA.setXYZ(i, _v.x, _v.y, _v.z); }
  return finish(add(a, g0, {}));
}
// giant kelp, `h` metres tall: a stipe that winds up toward the light, with a blade and its float every half metre
function kelp(h, q) {
  const a = acc();
  const axis = (y) => V3(Math.sin(y * 0.42) * 0.28 + Math.sin(y * 0.17 + 1) * 0.3, y, Math.cos(y * 0.36) * 0.26);
  const bendAt = (y) => 0.1 * Math.pow(Math.max(0, y), 1.12);
  const segs = q ? Math.ceil(h / 1.1) : 4, pts = [], rad = [];
  for (let i = 0; i <= segs; i++) { pts.push(axis((i / segs) * h)); rad.push(lerp(0.075, 0.035, i / segs) * (q ? 1 : 2.2)); }
  add(a, tube(pts, rad, 3, 0), { color: (x, y) => [lerp(0.45, 0.8, y / h), lerp(0.4, 0.72, y / h), 0.3], bend: (x, y) => bendAt(y) });
  // blades: each leaves the stipe at a small float, streams up and out toward the light, then arches over and trails,
  // long and narrow with a ruffled edge; the last few metres spread into a canopy that lies along the water
  const N = q ? Math.round(h / 0.68) : 6;
  for (let i = 0; i < N; i++) {
    const y = q ? 0.9 + i * ((h - 1.2) / N) : (h * (i + 1.2)) / (N + 0.6), an = i * 2.399 + hash(i, 3) * 0.9, c = axis(y), top = y > h - 2.6;
    const out = V3(Math.cos(an), 0, Math.sin(an)), side = V3(-out.z, 0, out.x), len = (q ? 1.55 + hash(i, h) * 0.95 : 2.5) * (top ? 1.3 : 1), w = q ? 0.3 : 0.7;
    const S = q ? 4 : 1, bp = [], bw = [];
    const from = c.clone().addScaledVector(out, q ? 0.16 : 0), e0 = top ? 0.42 : 1.0 + hash(i, 7) * 0.3, e1 = top ? -0.12 : -0.55, cur = from.clone();
    for (let k = 0; k <= S; k++) {
      const t = k / S;
      if (k) { const el = lerp(e0, e1, (k - 0.5) / S); cur.addScaledVector(out, (len / S) * Math.cos(el)).add(V3(0, (len / S) * Math.sin(el), 0)); }
      bp.push(cur.clone().addScaledVector(side, Math.sin(t * 6 + i) * 0.13 * t));
      bw.push(w * Math.pow(Math.sin(Math.PI * (0.1 + 0.88 * t)), 0.8));
    }
    const twist = (k) => side.clone().addScaledVector(UP, 0.55 * Math.sin(k * 2.1 + i)).normalize();
    add(a, strip(bp, bw, twist), {
      color: (x, yy, z) => { const t = clamp(Math.hypot(x - from.x, z - from.z) / len, 0, 1), g = lerp(0.66, 1.1, t) * lerp(0.8, 1.05, y / h); return [g * 1.03, g, g * 0.46]; },
      bend: (x, yy, z) => bendAt(yy) + 0.26 * clamp(Math.hypot(x - from.x, z - from.z) / len, 0, 1),
    });
    if (q) add(a, new THREE.OctahedronGeometry(0.1), { pos: [c.x + out.x * 0.1, y + 0.05, c.z + out.z * 0.1], scale: [1, 1.7, 1], color: [1.05, 0.93, 0.42], bend: bendAt(y) });
  }
  return finish(a);
}

// [name, leafy (two-sided), keeps a far copy, near radius when it has none]
const KINDS = [
  ['staghorn', 0, 1], ['table', 0, 1], ['brain', 0, 1], ['pillar', 0, 1], ['tubes', 0, 1], ['barrel', 0, 1], ['fan', 1, 1], ['soft', 0, 1],
  ['anemone', 0, 1], ['mushroom', 0, 1], ['lettuce', 1, 1], ['encrust', 0, 1], ['bommie', 0, 1], ['rockL', 0, 1], ['rockS', 0, 1], ['rubble', 0, 1],
  ['pebbles', 0, 0, 15], ['kelpS', 1, 1], ['kelpM', 1, 1], ['kelpL', 1, 1], ['ribbon', 1, 1], ['feather', 1, 1], ['grass', 1, 1],
  ['urchin', 0, 0, 17], ['star', 0, 0, 16], ['cucumber', 0, 0, 16], ['clam', 0, 0, 20], ['worms', 1, 1], ['seapen', 1, 1], ['glass', 0, 1],
];
// cold-water kinds that only the Rime Coast asks for (createReef's `extraKinds`), so the reef's own pools stay as they are
export const COLD_KINDS = [
  ['fanworm', 1, 1], ['fingerSponge', 0, 1], ['tubeSponge', 0, 1], ['ballSponge', 0, 1], ['brittle', 0, 0, 17],
  ['crust', 0, 0, 17], ['cobble', 0, 0, 17], ['hydroid', 1, 0, 17],
];
const NEAR_R = 24, CS = 16, FAR_CELL = 50;

// The noise on a kind's skin (js/util.js): 1 coral (small pale bumps), 2 sponge (pores), 3 stone. A kind not listed stays
// smooth: the creatures (urchins, stars, clams, anemones ...), the crabs, the glass sponges, and all that is thin or leafy
const SKIN = {
  staghorn: 1, table: 1, brain: 1, pillar: 1, mushroom: 1, encrust: 1, crust: 1,
  tubes: 2, barrel: 2, fingerSponge: 2, tubeSponge: 2, ballSponge: 2,
  bommie: 3, rockL: 3, rockS: 3, rubble: 3, pebbles: 3, cobble: 3,
};
// Stone, for the body of a noise (js/util.js): soft warm and cool drifts, wavering beds on the steep sides, a few dimples
// that keep together. `size`: 1 for big rock, smaller for stones; `k`: how strong; `beds`: how clear its beds are;
// `drift`: where its broad drifts are read. (world.js paints its rock and caves with it too. Three texture reads, two from 18 m off)
export const stoneSkin = (size, k, beds = 0.17, drift = 'vec2(q.x + q.y * 0.5, q.z - q.y * 0.45) * 0.1') => `{
  vec3 q = nzP * ${(1 / size).toFixed(3)};
  vec4 a = nz(${drift}), b = vec4(0.0);
  float near = 1.0 - smoothstep(12.0, 18.0, length(vViewPosition));   // (grain and dimples: close by only)
  if (near > 0.0) {   // (laid on from the side the rock faces most: where two sides meet, the tile's mip levels hide the join)
    vec3 n = abs(nzN); vec3 r = q * 0.34 + 0.21;
    b = nz(n.y > max(n.x, n.z) ? r.xz : n.x > n.z ? r.zy : r.xy) * near;
  }
  float soft = clamp(a.g * 1.7, -0.5, 0.5), steep = 1.0 - smoothstep(0.6, 0.92, abs(nzN.y));
  float bed = steep > 0.0 ? nz(vec2((q.x + q.z) * 0.016, q.y * 0.15 + a.g * 0.08)).g : 0.0;
  float pit = near * smoothstep(0.26, 0.36, b.b) * smoothstep(0.06, 0.2, b.g) * smoothstep(-0.08, 0.12, a.g);   // (in clusters)
  float up = soft * (soft > 0.0 ? 0.3 : 0.15) + steep * (smoothstep(-0.05, 0.05, bed) - 0.45) * ${beds.toFixed(2)} + b.r * 0.1;
  diffuseColor.rgb *= (1.0 + (up - pit * 0.18) * ${k.toFixed(2)}) * mix(vec3(1.0), up > 0.0 ? vec3(1.07, 1.02, 0.93) : vec3(0.98, 0.985, 1.01), min(1.0, abs(up) * 5.0) * ${k.toFixed(2)});
}`;
const SKIN_BODY = `if (vSkin > 2.5) ${stoneSkin(0.75, 1.3, 0.24)}
else if (vSkin > 0.5) {   // (coral and sponge: close by only)
  float far = length(vViewPosition), k = 1.0 - smoothstep(12.0, 18.0, far);
  if (k > 0.0) {
    vec4 a = nzTri(nzP * (vSkin > 1.5 ? 0.72 : 0.95), nzN);
    diffuseColor.rgb *= 1.0 + k * (a.g * 0.5 + a.r * 0.12 + (vSkin > 1.5 ? -0.3 * smoothstep(0.8, 2.6, far) * smoothstep(0.14, 0.32, a.b) : 0.22 * smoothstep(0.05, 0.32, a.b) - 0.07));
  }
}`;
function floraMaterial(time, push, { leafy, far, fade = 0, skin = 0 }) {
  const mat = new THREE.MeshLambertMaterial({ color: 0xffffff, vertexColors: true, side: leafy ? THREE.DoubleSide : THREE.FrontSide });
  const own = { uFadeR: { value: fade }, uNearR: { value: NEAR_R }, uSkin: { value: skin } };
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, own, { uTime: time, uPush: push.pts, uPushR: push.rad });
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>
        uniform float uTime; uniform vec4 uPush[6]; uniform float uPushR[6]; uniform float uFadeR; uniform float uNearR;${leafy ? '' : ' uniform float uSkin;'}
        attribute vec3 aBend; ${far ? 'attribute vec3 aRoot;' : 'attribute vec3 aPivot;'}
        varying vec3 vCausticPos; varying float vGlow;${leafy ? '' : ' varying float vSkin;'}`)
      .replace('#include <project_vertex>', `
        vec4 wPos = vec4(transformed, 1.0);
        ${far ? '' : `vec3 iRoot = instanceMatrix[3].xyz;
        float close = 1.0 - smoothstep(1.7, 4.6, distance(iRoot, uPush[0].xyz));
        wPos.xyz = mix(wPos.xyz, aPivot, aBend.z * close);
        if (uFadeR > 0.0) wPos.xyz *= 1.0 - smoothstep(uFadeR * 0.78, uFadeR, distance(iRoot, cameraPosition));
        wPos = instanceMatrix * wPos;`}
        float bw = aBend.x;
        if (bw > 0.0) {
          float ph = wPos.x * 0.33 + wPos.z * 0.27;
          wPos.x += (sin(uTime * 1.1 + ph + wPos.y * 0.45) * 0.3 + sin(uTime * 0.37 + ph * 0.41) * 0.24) * bw;
          wPos.z += cos(uTime * 0.83 + ph * 1.3 + wPos.y * 0.38) * 0.24 * bw;
          float give = min(bw * 2.4, 1.0);
          for (int i = 0; i < 6; i++) {
            vec3 dd = wPos.xyz - uPush[i].xyz;
            float k = uPush[i].w * (1.0 - smoothstep(0.2, uPushR[i], length(dd)));
            wPos.xz += normalize(dd.xz + vec2(0.0001)) * k * give * 1.3;
            wPos.y -= abs(k) * give * 0.3;
          }
        }
        vGlow = aBend.y; ${leafy ? '' : `vSkin = ${far ? 'aBend.z' : 'uSkin'}; `}vCausticPos = wPos.xyz;
        vec4 mvPosition = viewMatrix * wPos;
        gl_Position = projectionMatrix * mvPosition;
        ${far ? 'if (distance(aRoot, cameraPosition) < uNearR) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);' : ''}`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>\nuniform float uTime; uniform vec4 uPush[6]; varying vec3 vCausticPos; varying float vGlow;${leafy ? '' : ' varying float vSkin;'}\n${CAUSTIC_GLSL}`)
      .replace('#include <normal_fragment_maps>', (leafy ? 'normal = normalize(vNormal);\n' : '') + '#include <normal_fragment_maps>')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        ${leafy && !far ? `{ // fronds right in front of the lens thin out, and so do those between the lens and the diver,
          // so the diver is never lost behind a blade (an even screen-door pattern, not a grainy one)
          float cd = length(vViewPosition);
          float keep = smoothstep(1.0, 3.0, cd) * 0.92 + 0.08;
          if (uPush[0].w > 0.0) {
            vec3 toDiver = uPush[0].xyz - cameraPosition; float span = length(toDiver); vec3 along = toDiver / max(span, 0.001);
            vec3 rel = vCausticPos - cameraPosition; float t = dot(rel, along);
            if (t < span + 0.5 && span < 9.0) keep = min(keep, mix(0.16, 1.0, smoothstep(0.55, 1.7, length(rel - along * t))));
          }
          if (keep < 0.995 && fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(0.06711056, 0.00583715)))) > keep) discard;
        }` : ''}
        float cFade = smoothstep(-38.0, -3.0, vCausticPos.y);
        float cPat = cFade > 0.0 ? causticPattern(vCausticPos.xz * 0.42, uTime) : 0.0;
        float lift = ${leafy ? '0.4' : '0.28'} * (0.1 + 0.9 * smoothstep(-62.0, -22.0, vCausticPos.y));
        totalEmissiveRadiance += diffuseColor.rgb * (cPat * cFade * 0.4 + lift + vGlow);`);
  };
  mat.customProgramCacheKey = () => 'flora' + (leafy ? 'L' : 'S') + (far ? 'F' : 'N');
  return leafy ? mat : addNoise(mat, SKIN_BODY);
}

const CORAL = {
  staghorn: { s: [0.9, 1.9], tints: ['#f2d49a', '#f6b6c4', '#a9c8f5', '#ffd27a', '#c9f0d0'] },
  table: { s: [1, 2.5], tints: ['#c9a96e', '#b99ad6', '#8fcaa6', '#e0b98a'] },
  brain: { s: [0.7, 2.1], tints: ['#e0bd52', '#a8cc74', '#e39a6a', '#d9c58c'] },
  pillar: { s: [0.8, 1.8], tints: ['#e3cc96', '#cdb4e8', '#f0b0a0'] },
  tubes: { s: [0.9, 2.1], tints: ['#ffd23f', '#a97be0', '#ff9a4d', '#5fb8f0', '#f277b0'] },
  barrel: { s: [0.9, 2.2], tints: ['#b3606a', '#9c6f58', '#8a5f8f'] },
  fan: { s: [1.3, 3], tints: ['#b56be0', '#f0605a', '#f5c451', '#ff8fc0'] },
  soft: { s: [0.9, 2.1], tints: ['#ff9fd0', '#ffb469', '#e8e0ff', '#ff7f8f', '#c6a2ff'] },
  anemone: { s: [0.8, 1.7], tints: ['#8fe88a', '#ff8fd8', '#f5e6c0', '#7fd8f0', '#ffb070'] },
  mushroom: { s: [0.5, 1.1], tints: ['#c9b27a', '#b9c98a', '#e0a8b8'] },
  lettuce: { s: [0.8, 1.8], tints: ['#d2dc66', '#b8d98a', '#e8c77a'] },
  encrust: { s: [0.6, 1.5], tints: ['#ff9ab8', '#c59be8', '#ffb37a', '#f2e08a'] },
  glass: { s: [0.8, 1.7], tints: ['#dff3ff', '#cfe0ff', '#f1e8ff'] },
};

// `bare`: build only the machinery (the pools, the far copies, the sway), and let the caller put() what grows where
// (the Rime Coast does); `forests` and `forestAt` then say where its kelp is thick.
export function createReef({ group, time, floorDepth, solids, colliders, vents, gradient, bare = false, forests = FORESTS, forestAt: thickAt = forestAt, extraKinds = [] }) {
  const push = { pts: { value: [0, 1, 2, 3, 4, 5].map(() => new THREE.Vector4(0, 99, 0, 0)) }, rad: { value: [2.5, 2.5, 2.5, 2.5, 2.5, 4.2] } };
  const types = [...KINDS, ...extraKinds].map(([name, leafy, hasFar, R]) => ({ name, leafy: !!leafy, hasFar: !!hasFar, R: hasFar ? NEAR_R : R, near: SHAPES[name](1), far: hasFar ? SHAPES[name](0) : null, pos: [], mats: [], cols: [], n: 0 }));
  const T = Object.fromEntries(types.map((t) => [t.name, t]));
  for (const t of types) { t.near.computeBoundingSphere(); t.bound = t.near.boundingSphere.radius + t.near.boundingSphere.center.length(); }
  const kelpSpots = [], habitats = [], seeps = [], bommies = [];
  // big boulders made solid in the shape they are drawn (js/solid.js): their places in T.rockL.mats
  const bigRocks = [];
  let rockL = null;
  function solidRocks(list) {
    if (!list.length || !solids.addBoulders) return;
    if (!rockL) rockL = rockShape(T.rockL.near);
    const m = T.rockL.mats;
    solids.addBoulders(list.filter((i) => i >= 0).map((i) => makeBoulder(m.slice(i * 16, i * 16 + 16), rockL)));
  }
  const tn = V3(0, 1, 0);
  const terrainUp = (x, z, k = 1) => tn.set((floorDepth(x + 1, z) - floorDepth(x - 1, z)) * 0.5 * k, 1, (floorDepth(x, z + 1) - floorDepth(x, z - 1)) * 0.5 * k).normalize();
  // true where rock, ice or a cave mouth is in the way
  function blocked(x, y, z) {
    for (const m of solids.masses) {
      const s = m.sphere;
      if (Math.hypot(x - s.center.x, y - s.center.y, z - s.center.z) - s.radius > 2) continue;
      const d = m.kind === 'cave' ? Math.min(m.portalDist(x, y, z), m.airDist(x, y, z) - 1.2) : m.sdf(x, y, z);
      if (d < 0.7) return true;
    }
    return false;
  }
  // how low the ice hangs over a point (0 = open water above)
  const iceOver = (x, z) => { let b = 0; for (const c of colliders) if ((c.kind === 'floe' || c.kind === 'flat' || c.kind === 'berg') && Math.hypot(x - c.x, z - c.z) < c.r + 1.5) b = Math.min(b, c.bottom); return -b; };

  // Put one thing in the world. `up` leans it (a unit vector); `color` tints it.
  function put(name, x, y, z, ry, sx, sy, sz, color, up) {
    const t = T[name];
    _q.setFromAxisAngle(UP, ry);
    if (up) _q.premultiply(_q2.setFromUnitVectors(UP, up));
    _m.compose(_p.set(x, y, z), _q, _s.set(sx, sy, sz));
    for (let i = 0; i < 16; i++) t.mats.push(_m.elements[i]);
    _c.set(color);
    t.cols.push(_c.r, _c.g, _c.b); t.pos.push(x, y, z, t.bound * Math.max(sx, sy, sz)); t.n++;
    return t.n - 1;   // (its place in t.mats: a big boulder is made solid from its matrix)
  }
  const tc = new THREE.Color();
  const tint = (list, r, wander = 1) => tc.set(list[(r() * list.length) | 0]).offsetHSL((r() - 0.5) * 0.05 * wander, (r() - 0.5) * 0.1, (r() - 0.5) * 0.12);
  function coral(name, x, y, z, r, size = 1, up = null, deep = 0) {
    const c = CORAL[name], s = lerp(c.s[0], c.s[1], r() * r()) * size;
    tint(c.tints, r);
    if (deep) tc.lerp(_c.set('#b9a8e8'), deep * 0.35);
    const flat = name === 'table' ? 0.8 : name === 'brain' || name === 'encrust' ? 0.85 + r() * 0.3 : 0.9 + r() * 0.25;
    put(name, x, y - 0.06 * s, z, r() * 6.283, s * (0.9 + r() * 0.2), s * flat, s * (0.9 + r() * 0.2), tc, up);
  }

  if (!bare) {
  // ---------- rocks and rubble ----------
  {
    const r = mulberry32(1201), deepRock = new THREE.Color('#2e3a58');
    const rockTint = (d) => tc.set('#8a97a8').lerp(deepRock, smoothstep(14, 50, d)).offsetHSL(0, 0, (r() - 0.5) * 0.08);
    for (let i = 0, n = 0; n < 400 && i < 12000; i++) {
      const a = r() * 6.283, rad = Math.sqrt(r()) * 252, x = Math.cos(a) * rad, z = Math.sin(a) * rad, d = floorDepth(x, z);
      if (rad < 12 || Math.hypot(x, z - 16) < 9 || r() > 0.22 + rubbleAt(x, z, d) * 0.78 || blocked(x, -d + 0.5, z)) continue;
      const big = r() < 0.2, s = big ? 2.2 + r() * 3.2 : 0.5 + r() * 1.3;
      const at = put(big ? 'rockL' : 'rockS', x, -d + s * 0.25, z, r() * 6.283, s * (0.8 + r() * 0.6), s * (0.55 + r() * 0.6), s * (0.8 + r() * 0.6), rockTint(d), V3(r() - 0.5, 1.2, r() - 0.5).normalize());
      if (big) { colliders.push({ kind: 'rock', x, y: -d + s * 0.25, z, r: s * 0.82, boulder: true }); bigRocks.push(at); }
      n++;
    }
    for (let i = 0, n = 0; n < 330 && i < 20000; i++) {
      const a = r() * 6.283, rad = Math.sqrt(r()) * 240, x = Math.cos(a) * rad, z = Math.sin(a) * rad, d = floorDepth(x, z);
      if (rad < 14 || r() > rubbleAt(x, z, d) * 0.9 + 0.03 || blocked(x, -d + 0.4, z)) continue;
      const s = 0.8 + r() * 1.4;
      put('rubble', x, -d, z, r() * 6.283, s, s * (0.7 + r() * 0.5), s, rockTint(d), terrainUp(x, z));
      n++;
    }
    for (let i = 0, n = 0; n < 800 && i < 20000; i++) {
      const a = r() * 6.283, rad = Math.sqrt(r()) * 200, x = Math.cos(a) * rad, z = Math.sin(a) * rad, d = floorDepth(x, z);
      if (rad < 5 || r() > 0.12 + rubbleAt(x, z, d) * 0.6 + gardenAt(x, z, d) * 0.3 || blocked(x, -d + 0.3, z)) continue;
      const s = 0.8 + r() * 1.6;
      put('pebbles', x, -d, z, r() * 6.283, s, s, s, tc.set('#b9b7b0').lerp(deepRock, smoothstep(20, 60, d) * 0.8).offsetHSL(0, 0, (r() - 0.5) * 0.1), terrainUp(x, z));
      n++;
    }
  }

  // ---------- bommies: big heads of old reef, each crowded with coral ----------
  {
    const r = mulberry32(2202), TOP = ['table', 'brain', 'staghorn', 'pillar', 'staghorn', 'table'], SIDE = ['tubes', 'soft', 'fan', 'encrust', 'anemone', 'lettuce', 'brain', 'encrust'];
    for (let gx = -117; gx <= 117; gx += 26) for (let gz = -117; gz <= 117; gz += 26) {
      const x = gx + (r() - 0.5) * 19, z = gz + (r() - 0.5) * 19, d = floorDepth(x, z);
      if (d < 6.5 || d > 30 || Math.hypot(x, z) < 19 || Math.hypot(x, z - 16) < 15 || forestAt(x, z) > 0.25 || r() < 0.22 || blocked(x, -d + 1.5, z)) continue;
      const R = 2.4 + r() * 3, H = R * (0.7 + r() * 0.45), sx = R * (0.9 + r() * 0.35), sz = R * (0.9 + r() * 0.35), y0 = -d - H * 0.1;
      if (iceOver(x, z) > d - H - 3) continue;
      put('bommie', x, y0, z, 0, sx, H, sz, tc.set('#a39a9a').offsetHSL((r() - 0.5) * 0.06, 0, (r() - 0.5) * 0.08));
      const rho = 0.86 * (sx + sz) / 2;
      colliders.push({ kind: 'rock', x, y: y0 + 0.92 * H - rho, z, r: rho });
      bommies.push({ x, y: y0 + H, z, r: R });
      habitats.push({ kind: 'bommie', x, y: y0 + H + 1.2, z, r: R + 3 });
      for (let i = 0, n = Math.round(9 + R * 5.5); i < n; i++) {
        const th = r() * 6.283, phi = 0.12 + r() * 1.2, dx = Math.sin(phi) * Math.cos(th), dy = Math.cos(phi), dz = Math.sin(phi) * Math.sin(th), k = bommieR(dx, dy, dz);
        const up = V3(dx / sx, dy / H, dz / sz).normalize().lerp(UP, 0.4).normalize();
        const name = phi < 0.55 ? TOP[(r() * TOP.length) | 0] : SIDE[(r() * SIDE.length) | 0];
        coral(name, x + dx * k * sx, y0 + dy * k * H, z + dz * k * sz, r, name === 'fan' ? 0.6 : 0.55 + 0.25 * R / 5.4, up);
      }
      for (let i = 0; i < 3; i++) { const a = r() * 6.283, q = sx + 0.6 + r() * 1.5, px = x + Math.cos(a) * q, pz = z + Math.sin(a) * q; put('urchin', px, -floorDepth(px, pz), pz, r() * 6.283, 1, 1, 1, ['#2a2140', '#5a2a4a', '#1f2a44'][(r() * 3) | 0]); }
    }
  }

  // ---------- coral gardens: patches with a few kinds each, thick in the middle and thinning out ----------
  {
    const r = mulberry32(3303);
    const SHALLOW = ['staghorn', 'table', 'brain', 'pillar', 'lettuce', 'staghorn', 'soft', 'tubes'], MID = ['table', 'tubes', 'barrel', 'soft', 'fan', 'brain', 'pillar'], FILL = ['anemone', 'mushroom', 'encrust', 'mushroom', 'anemone', 'soft'];
    for (let gx = -130; gx <= 130; gx += 13) for (let gz = -130; gz <= 130; gz += 13) {
      const x = gx + (r() - 0.5) * 11, z = gz + (r() - 0.5) * 11, d = floorDepth(x, z);
      if (d > 33 || Math.hypot(x, z) < 11 || r() > gardenAt(x, z, d) * 0.95 || forestAt(x, z) > 0.5) continue;
      const pr = 3.4 + r() * 5, pool = d < 13 ? SHALLOW : MID, pal = [0, 1, 2].map(() => pool[(r() * pool.length) | 0]);
      habitats.push({ kind: 'reef', x, y: -d + 2, z, r: pr });
      for (let i = 0, n = Math.round(pr * pr * 0.5); i < n; i++) {
        const a = r() * 6.283, q = Math.pow(r(), 0.7) * pr, px = x + Math.cos(a) * q, pz = z + Math.sin(a) * q, dd = floorDepth(px, pz);
        if (dd > 35 || Math.hypot(px, pz - 16) < 4 || blocked(px, -dd + 0.4, pz)) continue;
        const name = r() < 0.76 ? pal[(r() * 3) | 0] : FILL[(r() * FILL.length) | 0];
        coral(name, px, -dd, pz, r, lerp(1.2, 0.65, q / pr), terrainUp(px, pz, 0.5), smoothstep(22, 34, dd));
      }
      for (let i = 0; i < 2 + pr * 0.4; i++) { const a = r() * 6.283, q = pr * (0.5 + r() * 0.7), px = x + Math.cos(a) * q, pz = z + Math.sin(a) * q; put(r() < 0.6 ? 'urchin' : 'star', px, -floorDepth(px, pz) + 0.01, pz, r() * 6.283, 1, 1, 1, r() < 0.6 ? ['#2a2140', '#5a2a4a', '#7a2a3a'][(r() * 3) | 0] : ['#ff7a59', '#ffb347', '#ff6fa3', '#b28dff'][(r() * 4) | 0]); }
    }
    // loners between the patches
    const ALL = ['staghorn', 'table', 'brain', 'pillar', 'tubes', 'barrel', 'soft', 'anemone', 'mushroom', 'lettuce', 'fan'];
    for (let i = 0, n = 0; n < 300 && i < 9000; i++) {
      const a = r() * 6.283, rad = 9 + Math.sqrt(r()) * 120, x = Math.cos(a) * rad, z = Math.sin(a) * rad, d = floorDepth(x, z);
      if (d > 34 || r() > 0.05 + gardenAt(x, z, d) * 0.5 || forestAt(x, z) > 0.6 || Math.hypot(x, z - 16) < 4 || blocked(x, -d + 0.4, z)) continue;
      coral(ALL[(r() * ALL.length) | 0], x, -d, z, r, 0.9, terrainUp(x, z, 0.5), smoothstep(22, 34, d)); n++;
    }
    // the wall and the twilight slope: fans, sponges and soft corals standing out from the rock
    const WALL = ['fan', 'fan', 'tubes', 'barrel', 'soft', 'fan', 'encrust', 'soft'];
    for (let i = 0, n = 0; n < 420 && i < 14000; i++) {
      const a = r() * 6.283, rad = 60 + r() * 110, x = Math.cos(a) * rad, z = Math.sin(a) * rad, d = floorDepth(x, z);
      if (d < 26 || d > 64 || r() > 0.25 + 0.75 * smoothstep(0.42, 0.6, fbm2(x * 0.05 + 80, z * 0.05 + 11, 2)) || blocked(x, -d + 0.5, z)) continue;
      const up = terrainUp(x, z, 0.75);
      coral(d > 46 && r() < 0.45 ? 'glass' : WALL[(r() * WALL.length) | 0], x, -d, z, r, 1 + (1 - up.y) * 0.5, up, smoothstep(30, 55, d)); n++;
    }
    // growth on the arches and other standing rock
    const g = V3(0, 0, 0), ROCKY = ['encrust', 'encrust', 'brain', 'soft', 'anemone', 'staghorn', 'tubes'], DEEPROCK = ['fan', 'tubes', 'glass', 'encrust', 'soft'];
    for (const m of solids.masses) {
      if (m.kind !== 'rock') continue;
      for (let i = 0, n = 0; n < 16 && i < 90; i++) {
        const th = r() * 6.283, cy = 0.15 + r() * 0.85, sr = Math.sqrt(1 - cy * cy), s = m.sphere;
        const dir = V3(-sr * Math.cos(th), -cy, -sr * Math.sin(th)), p = V3(s.center.x - dir.x * s.radius, s.center.y - dir.y * s.radius, s.center.z - dir.z * s.radius);
        let hit = false;
        for (let k = 0; k < 90; k++) { const dd = m.sdf(p.x, p.y, p.z); if (dd < 0.06) { hit = true; break; } p.addScaledVector(dir, Math.max(0.1, dd * 0.8)); }
        if (!hit || p.y < -floorDepth(p.x, p.z) + 0.5 || p.y > -1.5) continue;
        gradient(m, p.x, p.y, p.z, g, 0.25);
        if (g.y < 0.05) continue;
        const list = -p.y > 28 ? DEEPROCK : ROCKY;
        coral(list[(r() * list.length) | 0], p.x, p.y, p.z, r, 0.6, g.clone(), smoothstep(28, 50, -p.y)); n++;
      }
    }
  }

  // ---------- kelp forests, and stands of kelp and weed outside them ----------
  {
    const r = mulberry32(4404);
    const kelpAt = (x, z, d, hWant) => {
      const h = Math.min(d - 1.2 - iceOver(x, z), hWant);
      if (h < 3.5 || blocked(x, -d + 1, z) || blocked(x, -d + h * 0.6, z)) return false;
      const name = h < 8.5 ? 'kelpS' : h < 14 ? 'kelpM' : 'kelpL', unit = h < 8.5 ? 6 : h < 14 ? 11 : 17, w = 0.85 + r() * 0.4;
      put(name, x, -d - 0.1, z, r() * 6.283, w, h / unit, w, tc.set('#cdb44e').lerp(_c.set('#79ae52'), r()).offsetHSL(0, 0, (r() - 0.5) * 0.08));   // amber to olive green
      kelpSpots.push({ x, z, top: -d + h });
      return true;
    };
    for (const f of FORESTS) {
      const want = Math.round(Math.PI * f.r * f.r * 0.2);
      for (let i = 0, n = 0; n < want && i < want * 6; i++) {
        const a = r() * 6.283, q = Math.sqrt(r()) * f.r * 1.1, x = f.x + Math.cos(a) * q, z = f.z + Math.sin(a) * q, k = forestAt(x, z), d = floorDepth(x, z);
        if (k <= 0 || r() > 0.3 + k || d < 8 || d > 31 || noise2(x * 0.11 + 40, z * 0.11) > 0.76) continue;   // glades let the light in
        if (kelpAt(x, z, d, (8 + r() * 13) * (0.55 + 0.45 * k))) n++;
      }
      for (let i = 0; i < want * 0.9; i++) {
        const a = r() * 6.283, q = Math.sqrt(r()) * f.r * 1.15, x = f.x + Math.cos(a) * q, z = f.z + Math.sin(a) * q, d = floorDepth(x, z);
        if (d > 32 || blocked(x, -d + 0.5, z)) continue;
        const s = 0.7 + r() * 0.8, which = r();
        if (which < 0.42) put('ribbon', x, -d - 0.05, z, r() * 6.283, s, s, s, tc.set('#6fb86a').lerp(_c.set('#3f9a7a'), r()));
        else if (which < 0.8) put('feather', x, -d - 0.05, z, r() * 6.283, s * 1.2, s * 1.2, s * 1.2, tc.set('#c46a58').lerp(_c.set('#8a9a3a'), r()));
        else if (which < 0.9) put('urchin', x, -d, z, 0, 1, 1, 1, '#3a2148');
        else put('rubble', x, -d, z, r() * 6.283, s, s, s, '#7d8a8a', terrainUp(x, z));
      }
      habitats.push({ kind: 'forest', x: f.x, y: -floorDepth(f.x, f.z) + 5, z: f.z, r: f.r * 0.8 });
    }
    for (let i = 0, n = 0; n < 34 && i < 4000; i++) {
      const a = r() * 6.283, rad = 34 + r() * 75, x = Math.cos(a) * rad, z = Math.sin(a) * rad, d = floorDepth(x, z);
      if (d < 8 || d > 28 || forestAt(x, z) > 0 || gardenAt(x, z, d) > 0.6) continue;
      let any = 0;
      for (let k = 0, m = 4 + ((r() * 5) | 0); k < m; k++) { const px = x + (r() - 0.5) * 7, pz = z + (r() - 0.5) * 7, dd = floorDepth(px, pz); if (kelpAt(px, pz, dd, 4.5 + r() * 6)) any++; }
      if (any) n++;
    }
    // weed in drifts across the slope
    for (let i = 0, n = 0; n < 620 && i < 16000; i++) {
      const a = r() * 6.283, rad = 12 + Math.sqrt(r()) * 110, x = Math.cos(a) * rad, z = Math.sin(a) * rad, d = floorDepth(x, z);
      if (d > 34 || r() > smoothstep(0.52, 0.66, fbm2(x * 0.045 - 20, z * 0.045 + 31, 2)) || blocked(x, -d + 0.5, z)) continue;
      const s = 0.6 + r() * 0.8;
      if (r() < 0.5) put('ribbon', x, -d - 0.05, z, r() * 6.283, s, s, s, tc.set('#74c070').lerp(_c.set('#3f9a7a'), r()));
      else put('feather', x, -d - 0.05, z, r() * 6.283, s * 1.2, s * 1.2, s * 1.2, tc.set('#d0705c').lerp(_c.set('#9aa83a'), r()));
      n++;
    }
  }

  // ---------- seagrass meadows ----------
  {
    const r = mulberry32(5505);
    for (let i = 0, n = 0; n < 6200 && i < 90000; i++) {
      const a = r() * 6.283, rad = 5 + Math.sqrt(r()) * 95, x = Math.cos(a) * rad, z = Math.sin(a) * rad, d = floorDepth(x, z);
      if (d > 18 || r() > meadowAt(x, z, d) * (0.55 + 0.45 * noise2(x * 0.3, z * 0.3))) continue;
      put('grass', x, -d - 0.05, z, r() * 6.283, 1 + r(), 0.7 + r() * 1.3, 1 + r(), tc.set('#8fe07a').lerp(_c.set('#3fb890'), r())); n++;
    }
    for (let i = 0, n = 0; n < 900 && i < 30000; i++) {   // thinner tufts well beyond the meadows
      const a = r() * 6.283, rad = 6 + Math.sqrt(r()) * 120, x = Math.cos(a) * rad, z = Math.sin(a) * rad, d = floorDepth(x, z);
      if (d > 27 || fbm2(x * 0.06 + 50, z * 0.06 - 4, 2) < 0.5) continue;
      put('grass', x, -d - 0.05, z, r() * 6.283, 1 + r(), 0.6 + r() * 0.9, 1 + r(), tc.set('#8fe07a').lerp(_c.set('#3fb890'), r())); n++;
    }
  }

  // ---------- small life on the sand ----------
  {
    const r = mulberry32(6606);
    const sand = (count, tries, dMax, ok, each) => { for (let i = 0, n = 0; n < count && i < tries; i++) { const a = r() * 6.283, rad = 5 + Math.sqrt(r()) * 215, x = Math.cos(a) * rad, z = Math.sin(a) * rad, d = floorDepth(x, z); if (d > dMax || !ok(x, z, d) || blocked(x, -d + 0.3, z)) continue; each(x, z, d); n++; } };
    sand(150, 4000, 45, () => true, (x, z, d) => { const s = 0.7 + r() * 0.9; put('star', x, -d + 0.02, z, r() * 6.283, s, s, s, ['#ff7a59', '#ffb347', '#ff6fa3', '#b28dff', '#5f9bff'][(r() * 5) | 0], terrainUp(x, z)); });
    sand(90, 6000, 40, (x, z, d) => gardenAt(x, z, d) < 0.4, (x, z, d) => { const s = 0.8 + r() * 0.9; put('cucumber', x, -d, z, r() * 6.283, s, s, s, ['#8a5a3a', '#3a3040', '#b0704a', '#6a7a4a'][(r() * 4) | 0], terrainUp(x, z)); });
    sand(170, 9000, 40, (x, z, d) => r() < 0.1 + rubbleAt(x, z, d) + gardenAt(x, z, d) * 0.5, (x, z, d) => { const s = 0.7 + r() * 0.7; put('urchin', x, -d, z, r() * 6.283, s, s, s, ['#2a2140', '#5a2a4a', '#7a2a3a', '#1f2a44'][(r() * 4) | 0]); });
    sand(70, 9000, 27, (x, z, d) => d > 4.5 && Math.hypot(x, z - 16) > 5 && r() < 0.15 + gardenAt(x, z, d) * 0.6 + meadowAt(x, z, d) * 0.3, (x, z, d) => { const s = 0.8 + r() * 0.9; put('clam', x, -d - 0.12 * s, z, r() * 6.283, s, s, s, ['#fff4e8', '#ffe2c8', '#e8ffe4', '#ffd8f0', '#e6e0ff'][(r() * 5) | 0], terrainUp(x, z, 0.6)); });
    sand(14, 9000, 100, (x, z, d) => d > 50, (x, z, d) => { const s = 1 + r(); put('clam', x, -d - 0.12 * s, z, r() * 6.283, s, s, s, '#cfd6ff', terrainUp(x, z, 0.6)); });
    // the deep: tube worms crowd the vents, sea pens and glass sponges stand on the silt
    for (const v of vents) for (let k = 0; k < 7; k++) { const a = r() * 6.283, q = 1.5 + r() * 4, x = v.x + Math.cos(a) * q, z = v.z + Math.sin(a) * q, d = floorDepth(x, z); if (Math.abs(-d - v.y) > 4 || blocked(x, -d + 0.4, z)) continue; const s = 0.8 + r() * 1.1; put('worms', x, -d - 0.05, z, r() * 6.283, s, s, s, '#ffffff', terrainUp(x, z, 0.6)); }
    sand(90, 20000, 100, (x, z, d) => d > 78 && fbm2(x * 0.04 + 5, z * 0.04 + 60, 2) > 0.55, (x, z, d) => { const s = 0.8 + r() * 1.2; put('worms', x, -d - 0.05, z, r() * 6.283, s, s, s, '#ffffff', terrainUp(x, z, 0.6)); });
    sand(320, 30000, 100, (x, z, d) => d > 52 && fbm2(x * 0.035 - 40, z * 0.035 + 22, 2) > 0.5, (x, z, d) => { const s = 0.7 + r() * 1.1; put('seapen', x, -d - 0.03, z, r() * 6.283, s, s, s, ['#9fd8ff', '#c8b0ff', '#a0ffd8', '#ffc8f0'][(r() * 4) | 0]); });
    sand(150, 30000, 100, (x, z, d) => d > 58 && fbm2(x * 0.04 + 70, z * 0.04 - 33, 2) > 0.52, (x, z, d) => coral('glass', x, -d, z, r, 1, terrainUp(x, z, 0.6)));
    sand(50, 9000, 45, (x, z, d) => d > 4 && gardenAt(x, z, d) < 0.2 && meadowAt(x, z, d) < 0.2 && forestAt(x, z) < 0.1, (x, z, d) => seeps.push(V3(x, -d + 0.1, z)));
  }

  // ---------- the slope and the deep: no bare stretches ----------
  // Below the coral gardens the floor is dressed in small gatherings: a few stones with two or three kinds of growth
  // between them, closer together on the twilight slope, further apart on the silt of the deep. (Its own run of
  // random numbers, so nothing placed above moves when this changes.)
  {
    const r = mulberry32(7707), deepRock = new THREE.Color('#2e3a58'), stone = (d) => tc.set('#8a97a8').lerp(deepRock, smoothstep(14, 50, d)).offsetHSL(0, 0, (r() - 0.5) * 0.08).clone();
    const SLOPE = ['fan', 'soft', 'tubes', 'barrel', 'encrust', 'fan', 'anemone', 'soft', 'mushroom'], DEEP = ['glass', 'glass', 'fan', 'tubes', 'soft', 'encrust'];
    const PEN = ['#9fd8ff', '#c8b0ff', '#a0ffd8', '#ffc8f0'], STAR = ['#ff7a59', '#ffb347', '#ff6fa3', '#b28dff', '#5f9bff'];
    const sites = [];
    const gather = (x, z, d) => {
      const deep = smoothstep(30, 58, d), size = 2.2 + r() * 3.2, pool = d > 52 ? DEEP : SLOPE, pal = [pool[(r() * pool.length) | 0], pool[(r() * pool.length) | 0]];
      // the stones it grows round
      for (let i = 0, n = 1 + ((r() * 3) | 0); i < n; i++) {
        const a = r() * 6.283, q = r() * size * 0.5, px = x + Math.cos(a) * q, pz = z + Math.sin(a) * q, dd = floorDepth(px, pz), sc = 0.6 + r() * 1.3;
        if (blocked(px, -dd + 0.5, pz)) continue;
        put('rockS', px, -dd + sc * 0.2, pz, r() * 6.283, sc * (0.8 + r() * 0.6), sc * (0.5 + r() * 0.5), sc * (0.8 + r() * 0.6), stone(dd), V3(r() - 0.5, 1.2, r() - 0.5).normalize());
      }
      if (r() < 0.75) { const sc = 0.9 + r() * 1.3; put(r() < 0.5 ? 'rubble' : 'pebbles', x, -d, z, r() * 6.283, sc, sc * (0.7 + r() * 0.4), sc, stone(d), terrainUp(x, z)); }
      // what grows there
      for (let i = 0, n = 3 + ((r() * 5) | 0); i < n; i++) {
        const a = r() * 6.283, q = Math.pow(r(), 0.7) * size, px = x + Math.cos(a) * q, pz = z + Math.sin(a) * q, dd = floorDepth(px, pz);
        if (Math.abs(dd - d) > 5 || blocked(px, -dd + 0.5, pz)) continue;
        const up = terrainUp(px, pz, 0.7), pick = r();
        if (pick < 0.62) coral(pal[(r() * 2) | 0], px, -dd, pz, r, lerp(1.15, 0.7, q / size) * (1 + (1 - up.y) * 0.4), up, deep);
        else if (pick < 0.78 && dd > 40) { const sc = 0.7 + r() * 1.1; put('seapen', px, -dd - 0.03, pz, r() * 6.283, sc, sc, sc, PEN[(r() * 4) | 0]); }
        else if (pick < 0.9) { const sc = 0.7 + r() * 0.8; put(dd < 48 ? 'star' : 'urchin', px, -dd + 0.02, pz, r() * 6.283, sc, sc, sc, dd < 48 ? STAR[(r() * 5) | 0] : ['#2a2140', '#5a2a4a', '#1f2a44'][(r() * 3) | 0], up); }
        else if (dd > 70 && r() < 0.5) { const sc = 0.8 + r(); put('worms', px, -dd - 0.05, pz, r() * 6.283, sc, sc, sc, '#ffffff', terrainUp(px, pz, 0.6)); }
        else coral(d > 52 ? 'glass' : 'encrust', px, -dd, pz, r, 0.8, up, deep);
      }
    };
    // [shallowest, deepest, how many, how far apart at least, how far out]
    for (const [d0, d1, count, gap, rMax] of [[24, 46, 150, 9, 190], [46, 66, 190, 7, 215], [66, 101, 480, 11, 236]]) {
      for (let i = 0, n = 0; n < count && i < count * 60; i++) {
        const a = r() * 6.283, rad = 30 + Math.sqrt(r()) * (rMax - 30), x = Math.cos(a) * rad, z = Math.sin(a) * rad, d = floorDepth(x, z);
        if (d < d0 || d >= d1 || forestAt(x, z) > 0.3 || blocked(x, -d + 0.5, z) || vents.some((v) => Math.hypot(v.x - x, v.z - z) < 4)) continue;
        if (sites.some((q) => (q[0] - x) ** 2 + (q[1] - z) ** 2 < gap * gap)) continue;
        sites.push([x, z]); gather(x, z, d); n++;
      }
    }
  }

  }

  // ---------- the near pool and the far copies ----------
  const cells = new Map(), built = [];
  const ckey = (i, k) => (i + 64) * 128 + (k + 64);
  function build() {
    for (let ti = 0; ti < types.length; ti++) {
      const t = types[ti];
      if (!t.n) continue;
      t.posA = new Float32Array(t.pos); t.matA = new Float32Array(t.mats); t.colA = new Float32Array(t.cols);
      t.pos = t.mats = t.cols = null;
      const counts = new Map();
      for (let i = 0; i < t.n; i++) {
        const x = t.posA[i * 4], y = t.posA[i * 4 + 1], z = t.posA[i * 4 + 2], b = t.posA[i * 4 + 3], ci = Math.floor(x / CS), ck = Math.floor(z / CS), key = ckey(ci, ck);
        let c = cells.get(key);
        if (!c) cells.set(key, c = { box: new THREE.Box3(), lists: [], ci, ck });
        c.box.expandByPoint(_v.set(x - b, y - b, z - b)); c.box.expandByPoint(_v.set(x + b, y + b, z + b));
        let l = c.lists.find((e) => e.t === t);
        if (!l) c.lists.push(l = { t, idx: [] });
        l.idx.push(i);
        counts.set(key, (counts.get(key) || 0) + 1);
      }
      // the most that can ever be near at once: the busiest block of cells the near radius can span
      const span = Math.ceil(t.R / CS) + 1;
      let cap = 0;
      for (const key of counts.keys()) {
        const c = cells.get(key);
        let sum = 0;
        for (let i = -span; i <= span; i++) for (let k = -span; k <= span; k++) sum += counts.get(ckey(c.ci + i, c.ck + k)) || 0;
        cap = Math.max(cap, sum);
      }
      const mesh = t.mesh = new THREE.InstancedMesh(t.near, floraMaterial(time, push, { leafy: t.leafy, far: false, fade: t.hasFar ? 0 : t.R, skin: SKIN[t.name] }), Math.min(cap, t.n));
      mesh.setColorAt(0, _c.set(0xffffff));
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); mesh.instanceColor.setUsage(THREE.DynamicDrawUsage);
      mesh.frustumCulled = false; mesh.count = 0; mesh.visible = false; t.cap = mesh.instanceMatrix.count;
      group.add(mesh);
    }
    // far copies: one mesh per 80 m square for leafy things and one for the rest
    const buckets = new Map(), fk = (v) => Math.floor(v / FAR_CELL + 8);
    for (const t of types) {
      if (!t.n || !t.far) continue;
      const nv = t.far.attributes.position.count, ni = t.far.index.count;
      for (let i = 0; i < t.n; i++) {
        const key = (t.leafy ? 4096 : 0) + fk(t.posA[i * 4]) * 64 + fk(t.posA[i * 4 + 2]);
        let b = buckets.get(key);
        if (!b) buckets.set(key, b = { leafy: t.leafy, nv: 0, ni: 0, items: [] });
        b.nv += nv; b.ni += ni; b.items.push(t, i);
      }
    }
    const solidMat = floraMaterial(time, push, { leafy: false, far: true }), leafMat = floraMaterial(time, push, { leafy: true, far: true });
    for (const b of buckets.values()) {
      const pos = new Float32Array(b.nv * 3), root = new Float32Array(b.nv * 3), nor = new Int8Array(b.nv * 3), col = new Uint8Array(b.nv * 3), bend = new Float32Array(b.nv * 3), idx = new Uint32Array(b.ni);
      let v0 = 0, i0 = 0;
      for (let q = 0; q < b.items.length; q += 2) {
        const t = b.items[q], i = b.items[q + 1], g = t.far, gp = g.attributes.position, gn = g.attributes.normal, gc = g.attributes.color, gb = g.attributes.aBend, gi = g.index.array;
        if (hideables.length) { const hd = hideables.find((e) => e.t === t && e.i === i); if (hd) hd.far = { pos, v0, n: gp.count, saved: null };   // ch3: (its far copy's vertices)
        }
        _m.fromArray(t.matA, i * 16); _nm.getNormalMatrix(_m);
        const cr = t.colA[i * 3], cg = t.colA[i * 3 + 1], cb = t.colA[i * 3 + 2], rx = t.posA[i * 4], ry = t.posA[i * 4 + 1], rz = t.posA[i * 4 + 2];
        for (let k = 0; k < gp.count; k++) {
          const o = (v0 + k) * 3;
          _v.fromBufferAttribute(gp, k).applyMatrix4(_m); pos[o] = _v.x; pos[o + 1] = _v.y; pos[o + 2] = _v.z;
          _n.fromBufferAttribute(gn, k).applyMatrix3(_nm).normalize(); nor[o] = Math.round(_n.x * 127); nor[o + 1] = Math.round(_n.y * 127); nor[o + 2] = Math.round(_n.z * 127);
          col[o] = Math.min(255, gc.getX(k) * cr * 255); col[o + 1] = Math.min(255, gc.getY(k) * cg * 255); col[o + 2] = Math.min(255, gc.getZ(k) * cb * 255);
          root[o] = rx; root[o + 1] = ry; root[o + 2] = rz;
          bend[o] = gb.getX(k); bend[o + 1] = gb.getY(k); bend[o + 2] = SKIN[t.name] || 0;
        }
        for (let k = 0; k < gi.length; k++) idx[i0 + k] = gi[k] + v0;
        v0 += gp.count; i0 += gi.length;
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3, true));
      geo.setAttribute('color', new THREE.BufferAttribute(col, 3, true));
      geo.setAttribute('aRoot', new THREE.BufferAttribute(root, 3));
      geo.setAttribute('aBend', new THREE.BufferAttribute(bend, 3));
      geo.setIndex(new THREE.BufferAttribute(idx, 1));
      geo.computeBoundingSphere(); geo.boundingSphere.radius += 2;
      const mesh = new THREE.Mesh(geo, b.leafy ? leafMat : solidMat), s = geo.boundingSphere;
      for (const hd of hideables) if (hd.far && hd.far.pos === pos) hd.far.attr = geo.attributes.position;   // ch3:
      group.add(mesh);
      built.push({ mesh, x: s.center.x, y: s.center.y, z: s.center.z, r: s.radius });
    }
    for (const t of types) { if (t.far) { t.farTris = t.far.index.count / 3; t.far.dispose(); t.far = null; } }
    return built;
  }

  // ---------- the diver's wake: what the plants lean away from ----------
  const wake = [], WAKE_EVERY = 0.2;
  let wakeT = 0, ringK = 0, ringAge = 9;
  const ringAt = V3(0, 99, 0), lastWake = V3(0, 99, 0);
  function updatePush(dt, diver, ring) {
    const P = push.pts.value, speed = diver.vel.length();
    P[0].set(diver.pos.x, diver.pos.y, diver.pos.z, diver.ghost ? 0 : 0.5 + Math.min(1, speed / 7) * 0.45 + (diver.dashing ? 0.9 : 0));
    push.rad.value[0] = diver.dashing ? 3.6 : 2.5;
    wakeT -= dt;
    if (wakeT <= 0 && !diver.ghost && lastWake.distanceToSquared(diver.pos) > 0.5) {
      wakeT = WAKE_EVERY; lastWake.copy(diver.pos);
      wake.unshift({ p: diver.pos.clone(), age: 0, s: 0.35 + Math.min(1, speed / 7) * 0.4 + (diver.dashing ? 1 : 0), r: diver.dashing ? 3.6 : 2.5 });
      if (wake.length > 4) wake.pop();
    }
    for (let i = 0; i < 4; i++) {
      const w = wake[i];
      if (!w) { P[i + 1].w = 0; continue; }
      w.age += dt;
      // the frond swings back past where it stood, then settles
      P[i + 1].set(w.p.x, w.p.y, w.p.z, w.s * Math.exp(-w.age * 1.5) * Math.cos(w.age * 3.6) * Math.min(1, w.age * 5));
      push.rad.value[i + 1] = w.r;
    }
    if (ring && ring.active) { ringAt.copy(ring.pos); ringK = 1.7; ringAge = 0; }
    else { ringAge += dt; }
    P[5].set(ringAt.x, ringAt.y, ringAt.z, ringK * Math.exp(-ringAge * 1.6) * Math.cos(ringAge * 3.8));
  }

  const frustum = new THREE.Frustum(), pm = new THREE.Matrix4();
  let nearCount = 0;
  function fillNear(camera) {
    camera.updateMatrixWorld();
    pm.copy(camera.matrixWorld).invert().premultiply(camera.projectionMatrix);
    frustum.setFromProjectionMatrix(pm);
    for (const t of types) if (t.mesh) t.count = 0;
    const cx = camera.position.x, cy = camera.position.y, cz = camera.position.z, RM = NEAR_R;
    const i0 = Math.floor((cx - RM) / CS), i1 = Math.floor((cx + RM) / CS), k0 = Math.floor((cz - RM) / CS), k1 = Math.floor((cz + RM) / CS);
    for (let i = i0; i <= i1; i++) for (let k = k0; k <= k1; k++) {
      const c = cells.get(ckey(i, k));
      if (!c || !frustum.intersectsBox(c.box)) continue;
      const gap = c.box.distanceToPoint(camera.position);
      for (const l of c.lists) {
        const t = l.t, R = t.R;
        if (gap > R) continue;
        const R2 = R * R, pos = t.posA, src = t.matA, col = t.colA, dst = t.mesh.instanceMatrix.array, dc = t.mesh.instanceColor.array, idx = l.idx;
        let n = t.count;
        for (let q = 0; q < idx.length && n < t.cap; q++) {
          const j = idx[q], dx = pos[j * 4] - cx, dy = pos[j * 4 + 1] - cy, dz = pos[j * 4 + 2] - cz;
          if (dx * dx + dy * dy + dz * dz >= R2) continue;
          const s = j * 16, o = n * 16;
          for (let e = 0; e < 16; e++) dst[o + e] = src[s + e];
          dc[n * 3] = col[j * 3]; dc[n * 3 + 1] = col[j * 3 + 1]; dc[n * 3 + 2] = col[j * 3 + 2];
          n++;
        }
        t.count = n;
      }
    }
    nearCount = 0;
    for (const t of types) {
      const m = t.mesh;
      if (!m) continue;
      m.count = t.count; m.visible = t.count > 0; nearCount += t.count;
      if (!t.count) continue;
      m.instanceMatrix.clearUpdateRanges(); m.instanceMatrix.addUpdateRange(0, t.count * 16); m.instanceMatrix.needsUpdate = true;
      m.instanceColor.clearUpdateRanges(); m.instanceColor.addUpdateRange(0, t.count * 3); m.instanceColor.needsUpdate = true;
    }
  }

  // 0..1: how thick the kelp is around a point (inside a forest, below its canopy)
  function kelpAround(p) {
    const k = thickAt(p.x, p.z);
    if (k <= 0) return 0;
    const d = floorDepth(p.x, p.z);
    if (p.y + d < -1) return 0;   // in a cave under the forest
    return k * (1 - smoothstep(Math.min(d - 3, 13), Math.min(d - 1, 17), p.y + d));
  }

  solidRocks(bigRocks);
  const crabs = createCrabs(group, floorDepth, blocked, floraMaterial(time, push, { leafy: false, far: false }));
  // A shell lies here: no loose stone may sit on top of it. (Before build().)
  function keepClear(x, y, z) {
    const t = T.rockS;
    if (!t.pos) return;
    for (let i = 0; i < t.n; i++) {
      const b = t.pos[i * 4 + 3];
      if (Math.hypot(t.pos[i * 4] - x, t.pos[i * 4 + 1] - y, t.pos[i * 4 + 2] - z) > b + 0.45) continue;
      for (let k = 0; k < 11; k++) t.mats[i * 16 + k] = 0;   // shrunk to nothing
    }
  }
  // ch3: things a story takes away for a while and gives back (Waterville's corral #3 on mending day, js/mend.js):
  // `hideable(name, index)` before build() (the index `put` gave), then `hide(h, true|false)` on an event, never per
  // frame. Hidden, the near copy is shrunk to nothing and the far copy's vertices fold onto its root.
  const hideables = [];
  function hideable(name, i) { const h = { t: T[name], i, near: null, far: null, hidden: false }; hideables.push(h); return h; }
  function hide(h, on) {
    if (!h || !h.t.matA || h.hidden === !!on) return;
    h.hidden = !!on;
    const m = h.t.matA, o = h.i * 16;
    if (on) { h.near = m.slice(o, o + 11); for (let k = 0; k < 11; k++) m[o + k] = 0; }
    else if (h.near) m.set(h.near, o);
    const f = h.far;
    if (!f || !f.attr) return;
    const p = f.pos, a = f.v0 * 3, b = (f.v0 + f.n) * 3;
    if (on) {
      if (!f.saved) f.saved = p.slice(a, b);
      const rx = h.t.posA[h.i * 4], ry = h.t.posA[h.i * 4 + 1], rz = h.t.posA[h.i * 4 + 2];
      for (let k = a; k < b; k += 3) { p[k] = rx; p[k + 1] = ry; p[k + 2] = rz; }
    } else if (f.saved) p.set(f.saved, a);
    f.attr.addUpdateRange(a, b - a); f.attr.needsUpdate = true;
  }
  return {
    crabs, keepClear, hideable, hide,
    put, coral, build, blocked, solidRocks, kelpSpots, habitats, seeps, bommies, forests, kelpAround, types, T,
    update(dt, camera, diver, ring) { if (diver) { updatePush(dt, diver, ring); crabs.update(dt, diver); } fillNear(camera); },
    get nearCount() { return nearCount; },
  };
}

// ---------- crabs: they sidle about their patch and scuttle off when the diver comes close ----------
function createCrabs(group, floorDepth, blocked, mat) {
  const a = acc(), shade = grad(0.6, 1.05, 0, 0.16);
  add(a, new THREE.SphereGeometry(0.2, 10, 6), { pos: [0, 0.11, 0], scale: [1.15, 0.5, 0.8], color: shade });
  for (const sx of [-1, 1]) {
    add(a, tube([V3(sx * 0.14, 0.1, 0.1), V3(sx * 0.24, 0.13, 0.2), V3(sx * 0.2, 0.12, 0.3)], [0.035, 0.03, 0.045], 4, 0), { color: shade });
    add(a, new THREE.SphereGeometry(0.07, 6, 4), { pos: [sx * 0.19, 0.12, 0.34], scale: [0.9, 0.7, 1.4], color: '#fff1e0' });
    add(a, new THREE.CylinderGeometry(0.012, 0.012, 0.09, 4), { pos: [sx * 0.07, 0.21, 0.12], color: shade });
    add(a, new THREE.SphereGeometry(0.026, 5, 4), { pos: [sx * 0.07, 0.26, 0.12], color: '#16161c' });
    for (let k = 0; k < 3; k++) { const z = 0.06 - k * 0.09; add(a, tube([V3(sx * 0.17, 0.1, z), V3(sx * 0.3, 0.16, z - 0.02), V3(sx * 0.4, 0, z - 0.04)], [0.022, 0.018, 0.008], 3, 0), { color: shade }); }
  }
  const CAP = 18, mesh = new THREE.InstancedMesh(finish(a), mat, CAP);
  mesh.setColorAt(0, _c.set(0xffffff)); mesh.frustumCulled = false; mesh.count = 0;
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); mesh.instanceColor.setUsage(THREE.DynamicDrawUsage);
  group.add(mesh);
  const list = [], r = mulberry32(7707);
  for (let i = 0, n = 0; n < 64 && i < 9000; i++) {
    const an = r() * 6.283, deep = n >= 48, rad = deep ? 120 + r() * 100 : 8 + Math.sqrt(r()) * 95, x = Math.cos(an) * rad, z = Math.sin(an) * rad, d = floorDepth(x, z);
    if ((deep ? d < 58 : d > 30) || blocked(x, -d + 0.4, z)) continue;
    list.push({ hx: x, hz: z, x, z, tx: x, tz: z, face: r() * 6.283, wait: r() * 3, fear: 0, s: 0.8 + r() * 0.8, hop: 0, color: new THREE.Color(deep ? '#e8ddd6' : ['#ff6a3d', '#e0453a', '#ff9a3d', '#c75a8a'][(r() * 4) | 0]) });
    n++;
  }
  return {
    list,
    update(dt, diver) {
      let n = 0;
      for (const c of list) {
        const dx = c.x - diver.pos.x, dz = c.z - diver.pos.z, flat = dx * dx + dz * dz;
        if (flat > 30 * 30) continue;
        const y = -floorDepth(c.x, c.z), near = Math.sqrt(flat + (y - diver.pos.y) ** 2);
        let speed = 0.55;
        if (near < 3.6 && !diver.ghost) { c.fear = 0.9; const k = 5 / (Math.sqrt(flat) || 1); c.tx = clamp(c.x + dx * k, c.hx - 7, c.hx + 7); c.tz = clamp(c.z + dz * k, c.hz - 7, c.hz + 7); }
        if (c.fear > 0) { c.fear -= dt; speed = 3.4; }
        else if ((c.wait -= dt) <= 0) { c.wait = 1.5 + Math.random() * 4; c.tx = c.hx + (Math.random() - 0.5) * 5; c.tz = c.hz + (Math.random() - 0.5) * 5; }
        const mx = c.tx - c.x, mz = c.tz - c.z, md = Math.hypot(mx, mz);
        let moving = false;
        if (md > 0.08) {
          const step = Math.min(md, speed * dt);
          c.x += (mx / md) * step; c.z += (mz / md) * step; moving = true;
          // crabs walk sideways: the body sits across the way it goes
          const want = Math.atan2(mx, mz) + Math.PI / 2, diff = Math.atan2(Math.sin(want - c.face), Math.cos(want - c.face)), turn = Math.abs(diff) > Math.PI / 2 ? diff - Math.sign(diff) * Math.PI : diff;
          c.face += turn * Math.min(1, dt * 8);
        }
        c.hop += dt * (moving ? speed * 9 : 0);
        if (n >= CAP) continue;
        _m.compose(_p.set(c.x, -floorDepth(c.x, c.z) + 0.02 + Math.abs(Math.sin(c.hop)) * 0.03, c.z), _q.setFromAxisAngle(UP, c.face), _s.setScalar(c.s));
        mesh.setMatrixAt(n, _m); mesh.setColorAt(n, c.color); n++;
      }
      mesh.count = n; mesh.visible = n > 0;
      mesh.instanceMatrix.needsUpdate = true; mesh.instanceColor.needsUpdate = true;
    },
  };
}

// ---------- pearl shells: the thing to collect ----------
// A turban shell of our own: a tube that winds out and down from its point, violet with a pale pearl in its mouth.
function shellGeo() {
  const pos = [], col = [], idx = [], N = 30, M = 8, TURNS = 2.5, c0 = new THREE.Color('#4a1fb8'), c1 = new THREE.Color('#9a5cf0'), c = new THREE.Color();
  let end = null;
  for (let i = 0; i <= N; i++) {
    const t = i / N, ang = t * TURNS * 6.283, R = 0.018 + 0.2 * Math.pow(t, 1.5), pr = 0.02 + 0.17 * Math.pow(t, 1.35), cy = 0.44 * Math.pow(1 - t, 1.15) + R;
    const cx = Math.cos(ang) * pr, cz = Math.sin(ang) * pr;
    for (let j = 0; j < M; j++) {
      const a = (j / M) * 6.283, o = Math.cos(a) * R;
      pos.push(cx + Math.cos(ang) * o, cy + Math.sin(a) * R, cz + Math.sin(ang) * o);
      c.copy(c0).lerp(c1, t * 0.75 + 0.25 * Math.max(0, Math.sin(a))).multiplyScalar(0.86 + 0.16 * Math.sin(t * 44)); col.push(c.r, c.g, c.b);
    }
    if (i < N) for (let j = 0; j < M; j++) { const p = i * M + j, q = i * M + (j + 1) % M; idx.push(p, q, p + M, p + M, q, q + M); }
    end = [cx, cy, cz, R, ang];
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx); g.computeVertexNormals();
  const a = acc();
  add(a, g, {});
  add(a, new THREE.SphereGeometry(end[3] * 0.82, 10, 7), { pos: [end[0] - Math.sin(end[4]) * 0.03, end[1], end[2] + Math.cos(end[4]) * 0.03], color: '#fff4ff' });
  const out = finish(a);
  out.translate(0, -0.2, 0);
  return out;
}
export function createShells(group, time) {
  const list = [];
  const mat = new THREE.MeshLambertMaterial({ color: 0xffffff, vertexColors: true, side: THREE.DoubleSide });
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = time;
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uTime;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * (0.5 + 0.2 * sin(uTime * 2.6));');
  };
  mat.customProgramCacheKey = () => 'pearl-shell';
  const CAP = 72, geo = shellGeo(), mesh = new THREE.InstancedMesh(geo, mat, CAP);
  mesh.setColorAt(0, _c.set(0xffffff)); mesh.frustumCulled = false; mesh.count = 0;
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); mesh.instanceColor.setUsage(THREE.DynamicDrawUsage);
  group.add(mesh);
  // a soft light round each one, so they can be found in the dark
  const hp = new Float32Array(CAP * 3), hs = new Float32Array(CAP), hgeo = new THREE.BufferGeometry();
  hgeo.setAttribute('position', new THREE.BufferAttribute(hp, 3).setUsage(THREE.DynamicDrawUsage));
  hgeo.setAttribute('aSize', new THREE.BufferAttribute(hs, 1).setUsage(THREE.DynamicDrawUsage));
  const halo = new THREE.Points(hgeo, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uTime: time, uScale: { value: 300 } },
    vertexShader: `uniform float uScale; uniform float uTime; attribute float aSize; varying float vK; varying float vBig;
      void main() { vec4 mv = viewMatrix * vec4(position, 1.0); float d = -mv.z; vBig = step(1.5, aSize);
        vK = (0.75 + 0.25 * sin(uTime * 3.0 + position.x * 3.0 + position.z)) * (1.0 - smoothstep(34.0, 52.0, d)) * min(aSize, 1.0);
        gl_PointSize = min(aSize, 1.0) * mix(1.0, 1.9, vBig) * uScale * 1.15 / max(d, 1.0); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `varying float vK; varying float vBig;
      void main() { float d = length(gl_PointCoord - 0.5); float a = pow(1.0 - smoothstep(0.0, 0.5, d), 2.4) * vK * 0.85; if (a < 0.01) discard;
        gl_FragColor = vec4(mix(vec3(0.78, 0.5, 1.0), vec3(1.0, 0.72, 0.9), vBig), a); }`,
  }));
  halo.frustumCulled = false; halo.renderOrder = 6;
  group.add(halo);
  const small = new THREE.Color('#ffffff'), big = new THREE.Color('#ffc4ee'), took = [];
  return {
    list,
    add(x, y, z, value, where = 'floor') { const s = { id: list.length, pos: V3(x, y, z), home: V3(x, y, z), value, where, taken: false, k: 1, wait: 0, pull: false, spin: (list.length * 2.4) % 6.283 }; list.push(s); return s; },
    // ids = the ones already picked up (from the save)
    load(ids) { const got = new Set(ids); for (const s of list) { s.taken = got.has(s.id); s.pos.copy(s.home); s.pull = false; s.k = 1; s.wait = 0; } },
    takenIds() { return list.filter((s) => s.taken).map((s) => s.id); },
    // every shell comes back, a few at a time
    reset() { let n = 0; for (const s of list) { if (s.taken) { s.taken = false; s.k = 0; s.wait = 0.6 + (n++) * 0.12; } s.pos.copy(s.home); s.pull = false; } },
    get points() { return list.reduce((n, s) => n + s.value, 0); },
    // Returns the shells picked up this frame.
    update(dt, diver, canTake, viewHeight) {
      took.length = 0;
      let n = 0;
      const t = time.value;
      for (const s of list) {
        if (s.taken) continue;
        if (s.wait > 0) { s.wait -= dt; continue; }
        s.k = Math.min(1, s.k + dt * 1.4);
        const d = s.pos.distanceTo(diver);
        if (d > 50 && !s.pull && s.pos.equals(s.home)) continue;
        if (canTake && s.k >= 1 && d < (s.value > 1 ? 2 : 1.6)) s.pull = true;
        if (s.pull) {
          // it flies to the diver, faster than a cruise and quicker still up close; a diver who gets clean away loses it
          if (!canTake || d > 8) { s.pull = false; }
          else if (d < 0.6) { s.taken = true; s.pull = false; took.push(s); continue; }
          else s.pos.addScaledVector(_v.subVectors(diver, s.pos), Math.min(1, ((12 + Math.max(0, 2 - d) * 5) * dt) / d));
        } else if (s.pos.distanceToSquared(s.home) > 1e-4) {
          // let go of: it settles back where it lay
          s.pos.lerp(s.home, Math.min(1, dt * 5)); if (s.pos.distanceToSquared(s.home) < 4e-4) s.pos.copy(s.home);
        }
        if (n >= CAP) continue;
        const sc = (s.value > 1 ? 2.6 : 1.8) * s.k * (s.pull ? 0.5 + 0.5 * Math.min(1, d / 1.6) : 1);
        _q.setFromEuler(_e.set(0.5 + Math.sin(t * 1.3 + s.id) * 0.08, s.spin + t * 0.5, 0.25));
        _m.compose(_p.set(s.pos.x, s.pos.y + 0.16 * sc + 0.28 + Math.sin(t * 1.6 + s.id * 1.7) * 0.04, s.pos.z), _q, _s.setScalar(sc));
        mesh.setMatrixAt(n, _m); mesh.setColorAt(n, s.value > 1 ? big : small);
        hp[n * 3] = _p.x; hp[n * 3 + 1] = _p.y + 0.05; hp[n * 3 + 2] = _p.z; hs[n] = s.k * (s.value > 1 ? 2 : 1);
        n++;
      }
      mesh.count = n; mesh.visible = n > 0; halo.visible = n > 0;
      mesh.instanceMatrix.needsUpdate = true; mesh.instanceColor.needsUpdate = true;
      hgeo.setDrawRange(0, n); hgeo.attributes.position.needsUpdate = true; hgeo.attributes.aSize.needsUpdate = true;
      halo.material.uniforms.uScale.value = viewHeight;
      return took;
    },
  };
}
