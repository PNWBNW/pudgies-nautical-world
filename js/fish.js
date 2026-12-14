// Fish: nine made-up species, how they look, how they behave, where they live.
import * as THREE from '../vendor/three.module.min.js';
import { clamp, lerp, damp } from './util.js';
import { floorDepth, WORLD } from './world.js';

const TIER = {
  S: { aware: 6.5, sprintT: 1.3, tiredT: 2.4, stareT: 1.6, cruise: 1.7, catchR: 1.0 },
  M: { aware: 9.5, sprintT: 2.2, tiredT: 2.6, stareT: 1.0, cruise: 1.5, catchR: 1.0 },
  L: { aware: 13, sprintT: 2.6, tiredT: 3.2, stareT: 0.7, cruise: 1.2, catchR: 1.6 },
};
export const TAGS_NEEDED = 3;
const TAG_RESET = 14;
const BOLT_SPEED = 12, BOLT_TIME = 1;
const REGROUP = 4;
const RESIDENT_ROOM = { lantern: 28, ribbon: 5 };   // room for the fish that live inside the caverns
const NEAR_ABOVE_BELOW = 40;   // schools are only kept within this many metres of the diver's depth

// band = [shallowest, deepest] in metres: the big rare ones live in the dark (45 m+) and the midnight water (75 m+).
// group = fish per school, groups = schools kept near the diver.
export const SPECIES = [
  { id: 'pipkin', name: 'Pipkin', tier: 'S', band: [1, 6], size: 0.46, sprint: 7, tired: 4, pts: 10, rarity: 'Common', group: 12, groups: 2, quirk: 'split', main: '#9fd3ff', accent: '#ffd84d', blurb: 'Tiny and quick. A school splits in two when startled.' },
  { id: 'dabble', name: 'Sunny Dabble', tier: 'S', band: [2, 9], size: 0.52, sprint: 6.5, tired: 4, pts: 10, rarity: 'Common', group: 8, groups: 2, quirk: 'arc', main: '#ffb52e', accent: '#fff3c4', blurb: 'Flees in a big curve, right back to where it started.' },
  { id: 'zebra', name: 'Zebra Flit', tier: 'S', band: [5, 12], size: 0.58, sprint: 7.5, tired: 4, pts: 15, rarity: 'Common', group: 6, groups: 2, quirk: 'zigzag', main: '#f6f6f6', accent: '#20242e', blurb: 'Zigzags when chased. Wait for the turn.' },
  { id: 'lantern', name: 'Lantern Skip', tier: 'M', band: [8, 20], size: 0.85, sprint: 8.5, tired: 4, pts: 40, rarity: 'Uncommon', group: 2, groups: 3, quirk: 'jink', main: '#1fb8a6', accent: '#fff27a', glow: 0.55, blurb: 'Carries its own light. Jinks hard, then tires.' },
  { id: 'tuck', name: 'Kelp Tuck', tier: 'M', band: [12, 28], size: 0.95, sprint: 8, tired: 4, pts: 50, rarity: 'Uncommon', group: 1, groups: 3, quirk: 'kelp', main: '#58b85c', accent: '#256b45', blurb: 'Hides in kelp. Blow a bubble ring to coax it out.' },
  { id: 'puff', name: 'Bubblegum Puff', tier: 'M', band: [18, 38], size: 0.9, sprint: 8.5, tired: 2.5, pts: 40, rarity: 'Uncommon', group: 3, groups: 2, quirk: 'puff', main: '#ff8fc4', accent: '#ffd6ea', blurb: 'Puffs up to twice its size when it runs out of breath.' },
  { id: 'ribbon', name: 'Glass Ribbon', tier: 'M', band: [30, 55], size: 1.5, sprint: 9, tired: 4.5, pts: 80, rarity: 'Rare', group: 1, groups: 2, quirk: 'glass', main: '#c9f6ff', accent: '#ffffff', glow: 0.5, blurb: 'Nearly invisible, until a headlamp finds it.' },
  { id: 'grouper', name: 'Moon Grouper', tier: 'L', band: [50, 75], size: 2.0, sprint: 10, tired: 5, pts: 250, rarity: 'Epic', group: 1, groups: 2, quirk: 'home', main: '#f4ecc8', accent: '#bfb486', glow: 0.5, blurb: 'Big, slow to trust. Takes three good dashes.' },
  { id: 'comet', name: 'Trench Comet', tier: 'L', band: [78, 98], size: 2.5, sprint: 11, tired: 5, pts: 400, rarity: 'Legendary', group: 1, groups: 1, quirk: 'comet', main: '#3a3fa0', accent: '#ffb347', glow: 0.85, blurb: 'One at a time, down in the trench. Leaves a trail of sparks.' },
];
SPECIES.forEach((s, i) => { Object.assign(s, TIER[s.tier], { index: i, needsScuba: s.band[0] >= 12 }); });

// ---------- shapes (unit length along Z, nose at +Z) ----------
// Every fish is skinned from smooth rings (a body, fins with a little thickness), with colour baked per vertex.
const Z_AXIS = new THREE.Vector3(0, 0, 1);
const Y_AXIS = new THREE.Vector3(0, 1, 0);
const C = (c) => new THREE.Color(c);
const tint = (c, to, k) => C(c).lerp(C(to), k);
const sstep = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const S = (w = 10, h = 7) => new THREE.SphereGeometry(0.5, w, h);

// A smooth closed skin through n rings of m points. ring(t) gives { c: centre, a, b: half-axes, low?: gain below the centre }.
function skin(n, m, ring, color, { t0 = 0, t1 = 1, open = false, ease = 'both' } = {}) {
  const pos = [], col = [], idx = [];
  // rings crowd toward the ends they round off: both, only the far one ('tip'), or neither
  const T = (i) => { const u = i / n; return t0 + (t1 - t0) * (ease === 'both' ? 0.5 - 0.5 * Math.cos(Math.PI * u) : ease === 'tip' ? Math.sin(Math.PI * 0.5 * u) : u); };
  const put = (x, y, z, c) => { pos.push(x, y, z); col.push(c.r, c.g, c.b); };
  const first = open ? 0 : 1, last = open ? n : n - 1, rings = last - first + 1;
  for (let i = first; i <= last; i++) {
    const t = T(i), r = ring(t);
    for (let j = 0; j < m; j++) {
      const th = (j / m) * Math.PI * 2, cs = Math.cos(th);
      let sn = Math.sin(th); if (sn < 0) sn *= r.low ?? 1;
      put(r.c[0] + r.a[0] * cs + r.b[0] * sn, r.c[1] + r.a[1] * cs + r.b[1] * sn, r.c[2] + r.a[2] * cs + r.b[2] * sn, color(t, th));
    }
  }
  for (let i = 0; i < rings - 1; i++) for (let j = 0; j < m; j++) {
    const a = i * m + j, b = i * m + ((j + 1) % m), c = a + m, d = b + m;
    idx.push(a, b, c, b, d, c);
  }
  if (!open) {
    const i0 = rings * m, i1 = i0 + 1, e = (rings - 1) * m;
    put(...ring(T(0)).c, color(T(0), 0)); put(...ring(T(n)).c, color(T(n), 0));
    for (let j = 0; j < m; j++) { idx.push(i0, (j + 1) % m, j); idx.push(i1, e + j, e + ((j + 1) % m)); }
  }
  // face outward: compare one triangle's winding with the way out of its ring
  const r0 = ring(T(first)), P = (k) => new THREE.Vector3(pos[k * 3], pos[k * 3 + 1], pos[k * 3 + 2]);
  const fn = P(idx[1]).sub(P(idx[0])).cross(P(idx[2]).sub(P(idx[0])));
  const out = P(idx[0]).add(P(idx[1])).add(P(idx[2])).multiplyScalar(1 / 3).sub(new THREE.Vector3(...r0.c));
  if (fn.dot(out) < 0) for (let k = 0; k < idx.length; k += 3) { const s = idx[k + 1]; idx[k + 1] = idx[k + 2]; idx[k + 2] = s; }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

// Merge parts into one indexed geometry. A part keeps its own vertex colours, or takes `color`.
// parts: [{ geo, color?, pos?, rot? | quat?, scale? }]
function merge(parts) {
  const pos = [], nor = [], col = [], idx = [];
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  const p = new THREE.Vector3(), s = new THREE.Vector3(), c = new THREE.Color();
  for (const part of parts) {
    const g = part.geo;
    p.set(...(part.pos || [0, 0, 0]));
    if (part.quat) q.copy(part.quat); else q.setFromEuler(e.set(...(part.rot || [0, 0, 0])));
    if (Array.isArray(part.scale)) s.set(...part.scale); else s.setScalar(part.scale ?? 1);
    g.applyMatrix4(m.compose(p, q, s));
    c.set(part.color ?? 0xffffff);
    const base = pos.length / 3, gp = g.attributes.position, gn = g.attributes.normal, gc = g.attributes.color;
    for (let i = 0; i < gp.count; i++) {
      pos.push(gp.getX(i), gp.getY(i), gp.getZ(i));
      nor.push(gn.getX(i), gn.getY(i), gn.getZ(i));
      if (gc) col.push(gc.getX(i), gc.getY(i), gc.getZ(i)); else col.push(c.r, c.g, c.b);
    }
    if (g.index) for (let i = 0; i < g.index.count; i++) idx.push(base + g.index.getX(i));
    else for (let i = 0; i < gp.count; i++) idx.push(base + i);
    g.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  out.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  out.setIndex(idx);
  out.computeBoundingSphere();
  return out;
}

// Belly, flank and back: a soft gradient round the body.
const tone = (main, belly, back) => (t, ny) => (ny < 0 ? tint(main, belly, sstep(-0.05, -0.7, ny)) : tint(main, back, sstep(0.25, 1, ny) * 0.6));

// A fish body from tail tip (t = 0) to nose (t = 1). `peak` is where it is fattest, `full` how blunt the ends are.
function body({ z0 = -0.36, z1 = 0.47, w, h, peak = 0.6, full = 0.6, nose = full, low = 1, n = 14, m = 12, arch = null, color }) {
  const k = Math.log(0.5) / Math.log(peak);
  const prof = (t) => Math.pow(Math.max(0, Math.sin(Math.PI * Math.pow(clamp(t, 0, 1), k))), lerp(full, nose, t));
  const ring = (t, f = 1) => { const r = prof(t) * f; return { c: [0, arch ? arch(t) : 0, lerp(z0, z1, t)], a: [w * r, 0, 0], b: [0, h * r, 0], low }; };
  const at = (t, th, f = 1) => { const r = ring(t, f), sn = Math.sin(th); return new THREE.Vector3(r.a[0] * Math.cos(th), r.c[1] + r.b[1] * sn * (sn < 0 ? low : 1), r.c[2]); };
  const normal = (t, th) => {
    const e = 0.02, nn = at(t, th + e).sub(at(t, th - e)).cross(at(t + e, th).sub(at(t - e, th))).normalize();
    const p = at(t, th); p.y -= ring(t).c[1]; p.z = 0;
    return nn.dot(p) < 0 ? nn.negate() : nn;
  };
  return { geo: skin(n, m, ring, (t, th) => color(t, Math.sin(th), th)), ring, at, normal, m, side: (t, ang, s) => (s > 0 ? ang : Math.PI - ang) };
}
// A stripe that hugs the body between t0 and t1.
function band(B, t0, t1, color, n = 4) {
  const c = C(color);
  return skin(n, B.m, (t) => B.ring(t, 1.035 - 0.06 * Math.abs(((t - t0) / (t1 - t0)) * 2 - 1) ** 4), () => c, { t0, t1, open: true, ease: 'none' });
}
// A fin: a thin lens standing in the YZ plane. `lead` and `trail` give its front and back edge (z) along the span,
// u = 0..1 from root to tip, or -1..1 across when `both` (a tail).
function fin({ y0 = 0, y1 = 1, lead, trail, thick = 0.015, both = false, n = 7, m = 10, color, edge = null }) {
  const cA = C(color), cB = C(edge ?? color);
  const U = (s) => (both ? s * 2 - 1 : s);
  const ring = (s) => {
    const u = U(s), e = Math.abs(u), round = Math.sqrt(Math.max(0, 1 - e ** 2.6)), L = lead(u), T = trail(u);
    return { c: [0, lerp(y0, y1, s), (L + T) / 2], a: [thick * (1 - 0.5 * e) * (0.35 + 0.65 * round), 0, 0], b: [0, 0, ((L - T) / 2) * round] };
  };
  return skin(n, m, ring, (s, th) => cA.clone().lerp(cB, clamp(Math.abs(U(s)) ** 1.5 * 0.6 + Math.max(0, -Math.sin(th)) * 0.45, 0, 1)), { ease: both ? 'both' : 'tip' });
}
// A tail fin at z, half-height h, reaching len back. fork 0 = a fan, 0.5 = deeply forked.
function tail(color, edge, z, h, len, { fork = 0.3, sweep = 0.45, thick = 0.016, n = 10, m = 10 } = {}) {
  return fin({ y0: -h, y1: h, both: true, n, m, thick, color, edge,
    lead: (u) => z + 0.05 - Math.abs(u) ** 1.5 * len * sweep, trail: (u) => z - len * (1 - fork * (1 - Math.abs(u) ** 1.4)) });
}
function pectorals(p, B, t, ang, len, color, edge, { back = 0.6, down = 0.3, roll = 0.9, chord = 0.55, n = 5, m = 8 } = {}) {
  for (const s of [-1, 1]) {
    const o = B.at(t, B.side(t, ang, s), 0.85);
    const q = new THREE.Quaternion().setFromUnitVectors(Y_AXIS, new THREE.Vector3(s * 0.75, -down, -back).normalize());
    q.multiply(new THREE.Quaternion().setFromAxisAngle(Y_AXIS, -s * roll));
    p.push({ geo: fin({ y0: 0, y1: len, n, m, thick: 0.013, color, edge, lead: (u) => len * chord * (0.45 - 0.2 * u), trail: (u) => -len * chord * (0.45 + 0.55 * u) }), pos: o.toArray(), quat: q });
  }
}
// Something small sitting on the skin (a spot, a spike), turned to face outward.
function stud(p, B, t, ang, geo, color, scale, lift = 1) {
  for (const s of [-1, 1]) {
    const th = B.side(t, ang, s);
    p.push({ geo: geo(), color, pos: B.at(t, th, lift).toArray(), quat: new THREE.Quaternion().setFromUnitVectors(Z_AXIS, B.normal(t, th)), scale });
  }
}
// Eyes on the skin: white, a dark pupil looking a little forward, and a glint.
function eyes(p, B, t, ang, r, { white = '#ffffff', pupil = '#141820', look = 0.5, fine = false, lid = null } = {}) {
  for (const s of [-1, 1]) {
    const th = B.side(t, ang, s), n = B.normal(t, th);
    const c = B.at(t, th).addScaledVector(n, -r * 0.35);
    const d = n.clone().add(new THREE.Vector3(0, 0.04, look)).normalize();
    const qd = new THREE.Quaternion().setFromUnitVectors(Z_AXIS, d);
    p.push({ geo: fine ? S(18, 12) : S(12, 8), color: white, pos: c.toArray(), scale: r * 2 });
    // the pupil is a lens that sits proud of the eyeball, so its edge is its own clean circle
    p.push({ geo: fine ? S(18, 7) : S(12, 5), color: pupil, pos: c.clone().addScaledVector(d, r * 0.9).toArray(), quat: qd, scale: [r * 1.12, r * 1.12, r * 0.44] });
    const g = d.clone().add(new THREE.Vector3(0, 0.42, 0.1)).normalize();
    p.push({ geo: S(6, 4), color: '#ffffff', pos: c.clone().addScaledVector(g, r * 1.07).toArray(), scale: r * 0.34 });
    if (lid) p.push({ geo: new THREE.SphereGeometry(0.5, 22, 6, 0, Math.PI * 2, 0, Math.PI * 0.36), color: lid, pos: c.toArray(), quat: new THREE.Quaternion().setFromUnitVectors(Y_AXIS, new THREE.Vector3(n.x * 0.45, 1, -0.25).normalize()), scale: r * 2.5 });
  }
}

const SHAPES = {
  pipkin(p, sp) {
    const B = body({ w: 0.15, h: 0.185, peak: 0.62, full: 0.6, low: 1.08, color: tone(sp.main, '#f6fcff', '#6aaef0') });
    p.push({ geo: B.geo });
    p.push({ geo: tail(sp.accent, '#fff2ae', -0.28, 0.21, 0.24, { fork: 0.4 }) });
    p.push({ geo: fin({ y0: 0.12, y1: 0.3, color: sp.accent, edge: '#fff2ae', lead: (u) => 0.15 - u * 0.17, trail: (u) => -0.1 - u * 0.06 }) });
    pectorals(p, B, 0.6, -0.5, 0.13, sp.accent, '#fff2ae');
    eyes(p, B, 0.83, 0.32, 0.078);
  },
  dabble(p, sp) {
    const B = body({ z0: -0.33, z1: 0.45, w: 0.115, h: 0.37, peak: 0.56, full: 0.55, n: 14, m: 14, color: tone(sp.main, '#ffd98a', '#f58a1f') });
    p.push({ geo: B.geo });
    p.push({ geo: band(B, 0.36, 0.48, sp.accent) });
    p.push({ geo: band(B, 0.13, 0.23, '#ff7b54') });
    p.push({ geo: tail('#4dc3ff', '#c9efff', -0.27, 0.24, 0.24, { fork: 0.18 }) });
    p.push({ geo: fin({ y0: 0.3, y1: 0.53, color: '#4dc3ff', edge: '#c9efff', lead: (u) => 0.12 - u * 0.2, trail: (u) => -0.22 - u * 0.04 }) });
    p.push({ geo: fin({ y0: -0.3, y1: -0.51, color: '#4dc3ff', edge: '#c9efff', lead: (u) => 0.08 - u * 0.18, trail: (u) => -0.22 - u * 0.04 }) });
    pectorals(p, B, 0.6, -0.25, 0.14, '#4dc3ff', '#c9efff');
    eyes(p, B, 0.83, 0.28, 0.088);
  },
  zebra(p, sp) {
    const B = body({ z0: -0.34, z1: 0.46, w: 0.115, h: 0.27, peak: 0.58, full: 0.58, n: 14, m: 14, color: tone(sp.main, '#ffffff', '#cfd8e8') });
    p.push({ geo: B.geo });
    for (const t of [0.7, 0.46, 0.22]) p.push({ geo: band(B, t - 0.045, t + 0.045, sp.accent) });
    p.push({ geo: tail('#ffd84d', '#fff2ae', -0.28, 0.2, 0.24, { fork: 0.35 }) });
    p.push({ geo: fin({ y0: 0.2, y1: 0.66, color: sp.accent, edge: '#4a5266', lead: (u) => 0.06 - u * 0.4, trail: (u) => -0.2 - u * 0.3 }) });
    p.push({ geo: fin({ y0: -0.2, y1: -0.6, color: sp.accent, edge: '#4a5266', lead: (u) => 0.04 - u * 0.38, trail: (u) => -0.2 - u * 0.28 }) });
    pectorals(p, B, 0.6, -0.3, 0.12, '#ffd84d', '#fff2ae');
    eyes(p, B, 0.84, 0.3, 0.082);
  },
  lantern(p, sp) {
    const B = body({ w: 0.185, h: 0.23, peak: 0.6, full: 0.56, low: 1.1, n: 16, m: 14, color: tone(sp.main, '#9ff8e8', '#128f80') });
    p.push({ geo: B.geo });
    p.push({ geo: tail('#12897c', '#6fe6d2', -0.29, 0.23, 0.25, { fork: 0.3 }) });
    p.push({ geo: fin({ y0: 0.16, y1: 0.36, color: '#12897c', edge: '#6fe6d2', lead: (u) => 0.08 - u * 0.2, trail: (u) => -0.2 - u * 0.05 }) });
    pectorals(p, B, 0.58, -0.45, 0.16, '#12897c', '#6fe6d2');
    const stalk = new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, 0.17, 0.26), new THREE.Vector3(0, 0.46, 0.24), new THREE.Vector3(0, 0.45, 0.5));
    p.push({ geo: new THREE.TubeGeometry(stalk, 8, 0.014, 6), color: '#12897c' });
    p.push({ geo: S(18, 12), color: sp.accent, pos: [0, 0.45, 0.5], scale: 0.18 });
    p.push({ geo: S(6, 4), color: '#ffffff', pos: [0.03, 0.49, 0.54], scale: 0.05 });
    for (const t of [0.64, 0.46, 0.28]) stud(p, B, t, 0.05, () => S(14, 6), sp.accent, [0.075, 0.075, 0.03]);
    eyes(p, B, 0.82, 0.38, 0.09, { fine: true });
  },
  tuck(p, sp) {
    const B = body({ z0: -0.38, z1: 0.68, w: 0.105, h: 0.15, peak: 0.42, full: 0.62, nose: 1.15, n: 16, m: 12, color: tone(sp.main, '#c8ef9a', '#3d9a4a') });
    p.push({ geo: B.geo });
    const leaf = (len, wd, col) => fin({ y0: 0, y1: len, n: 7, m: 8, thick: 0.018, color: col, edge: tint(col, '#d9f7a8', 0.5), lead: (u) => wd * Math.sin(Math.PI * u ** 0.8) + 0.02, trail: (u) => -wd * Math.sin(Math.PI * u ** 0.8) - 0.02 });
    for (const [y, z, r, c] of [[0.09, 0.12, -0.45, sp.accent], [0.1, -0.08, -0.75, sp.main], [0.07, -0.26, -1.05, sp.accent]]) p.push({ geo: leaf(0.34, 0.1, c), pos: [0, y, z], rot: [r, 0, 0] });
    for (const [y, z, r, c] of [[-0.09, 0.06, 0.5, sp.accent], [-0.08, -0.16, 0.9, sp.main]]) p.push({ geo: leaf(0.3, 0.09, c), pos: [0, y, z], rot: [Math.PI + r, 0, 0] });
    p.push({ geo: leaf(0.34, 0.16, sp.accent), pos: [0, 0, -0.26], rot: [-Math.PI / 2, 0, 0] });
    pectorals(p, B, 0.5, -0.3, 0.13, sp.main, '#c8ef9a');
    eyes(p, B, 0.66, 0.42, 0.075, { fine: true });
  },
  puff(p, sp) {
    const B = body({ z0: -0.35, z1: 0.43, w: 0.33, h: 0.33, peak: 0.54, full: 0.5, low: 1.04, n: 16, m: 16, color: tone(sp.main, sp.accent, '#ff7ab8') });
    p.push({ geo: B.geo });
    for (let i = 0; i < 14; i++) {
      const t = 0.26 + ((i * 5) % 7) * 0.07, ang = ((i % 5) - 1.6) * 0.42 + (i % 2) * 0.15;
      stud(p, B, t, ang, () => new THREE.ConeGeometry(0.042, 0.095, 10).rotateX(Math.PI / 2), '#ff5fa2', 1, 1.04);
    }
    p.push({ geo: tail('#ff5fa2', '#ffc2de', -0.3, 0.14, 0.17, { fork: 0.15 }) });
    pectorals(p, B, 0.52, -0.1, 0.15, '#ff5fa2', '#ffc2de', { back: 0.45, down: 0.1, chord: 0.8 });
    eyes(p, B, 0.82, 0.42, 0.11, { fine: true });
    p.push({ geo: S(10, 7), color: '#ff5fa2', pos: [0, -0.02, 0.425], scale: [0.11, 0.07, 0.06] });
  },
  ribbon(p, sp) {
    const B = body({ z0: -0.5, z1: 0.5, w: 0.04, h: 0.15, peak: 0.72, full: 0.5, n: 22, m: 10, color: tone(sp.main, '#ffffff', '#9eeeff') });
    p.push({ geo: B.geo });
    for (const s of [-1, 1]) p.push({ geo: fin({ y0: s * 0.09, y1: s * 0.27, n: 5, m: 22, thick: 0.012, color: '#7fe8ff', edge: '#e8fdff', lead: (u) => 0.36 - u * 0.12, trail: (u) => -0.47 + u * 0.1 }) });
    p.push({ geo: tail('#7fe8ff', '#e8fdff', -0.42, 0.1, 0.1, { fork: 0.3, n: 6 }) });
    for (let i = 0; i < 6; i++) stud(p, B, 0.78 - i * 0.11, 0, () => S(6, 4), sp.accent, [0.05, 0.05, 0.02], 1.02);
    eyes(p, B, 0.9, 0.2, 0.052);
  },
  grouper(p, sp) {
    const B = body({ z0: -0.36, z1: 0.46, w: 0.26, h: 0.31, peak: 0.57, full: 0.52, low: 1.1, n: 18, m: 16, color: tone(sp.main, '#fffbe6', '#d9cf9c') });
    p.push({ geo: B.geo });
    for (const [t, ang, r] of [[0.5, 0.6, 0.12], [0.28, -0.05, 0.09], [0.25, 0.85, 0.07], [0.66, 0.1, 0.06], [0.56, 1.1, 0.06], [0.4, 0.2, 0.05]]) stud(p, B, t, ang, () => S(10, 5), sp.accent, [r, r, 0.03], 1.01);
    p.push({ geo: S(12, 7), color: '#e8a7a0', pos: [0, -0.07, 0.435], scale: [0.26, 0.07, 0.11] });
    p.push({ geo: S(12, 7), color: '#d98f8a', pos: [0, -0.125, 0.42], scale: [0.22, 0.06, 0.1] });
    p.push({ geo: tail(sp.accent, '#efe7bd', -0.28, 0.27, 0.24, { fork: 0.06, sweep: 0.3, n: 10, m: 10, thick: 0.026 }) });
    p.push({ geo: fin({ y0: 0.24, y1: 0.45, n: 6, m: 12, thick: 0.026, color: sp.accent, edge: '#efe7bd', lead: (u) => 0.16 - u * 0.22, trail: (u) => -0.3 - u * 0.02 }) });
    p.push({ geo: fin({ y0: -0.26, y1: -0.4, n: 5, m: 8, thick: 0.024, color: sp.accent, edge: '#efe7bd', lead: (u) => -0.06 - u * 0.1, trail: (u) => -0.26 - u * 0.02 }) });
    pectorals(p, B, 0.56, -0.4, 0.2, sp.accent, '#efe7bd', { n: 6, m: 10, chord: 0.7 });
    eyes(p, B, 0.8, 0.5, 0.078, { fine: true, lid: sp.main });
  },
  comet(p, sp) {
    const B = body({ z0: -0.34, z1: 0.68, w: 0.1, h: 0.13, peak: 0.5, full: 0.62, nose: 1.1, n: 18, m: 14, color: tone(sp.main, '#6f74dc', '#25296e') });
    p.push({ geo: B.geo });
    for (const s of [-1, 1]) p.push({ geo: S(10, 8), color: sp.accent, pos: [0.066 * s, 0.015, 0.12], scale: [0.07, 0.07, 0.66] });
    p.push({ geo: fin({ y0: 0.09, y1: 0.3, color: sp.accent, edge: '#ffe2a6', lead: (u) => 0.16 - u * 0.36, trail: (u) => -0.14 - u * 0.2 }) });
    const streamer = (col, len) => body({ z0: -len, z1: 0.04, w: 0.034, h: 0.05, peak: 0.86, full: 1, n: 8, m: 6, color: () => C(col) }).geo;
    p.push({ geo: streamer(sp.accent, 0.5), pos: [0, 0.03, -0.26], rot: [0.3, 0, 0] });
    p.push({ geo: streamer(sp.accent, 0.5), pos: [0, -0.03, -0.26], rot: [-0.3, 0, 0] });
    p.push({ geo: streamer('#fff0b8', 0.56), pos: [0, 0, -0.26] });
    pectorals(p, B, 0.48, -0.3, 0.2, sp.accent, '#ffe2a6', { back: 0.8, down: 0.15, chord: 0.4, roll: 0.3 });
    eyes(p, B, 0.72, 0.4, 0.045, { white: '#7df9ff', pupil: '#0d1440', fine: true });
  },
};

export function createFish(scene, world, fx) {
  const fish = [];       // every live fish
  const groups = [];
  const meshes = [];
  let cometCooldown = 0, spawnTick = 0, spawnCursor = 0;
  let rng = Math.random;

  for (const sp of SPECIES) {
    const parts = [];
    SHAPES[sp.id](parts, sp);
    const geo = merge(parts);
    const cap = sp.group * (sp.groups + 1) + 2 + (RESIDENT_ROOM[sp.id] || 0);
    const fxAttr = new THREE.InstancedBufferAttribute(new Float32Array(cap * 2), 2);
    fxAttr.setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute('aFx', fxAttr);
    const glass = sp.quirk === 'glass';
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true, transparent: glass, depthWrite: !glass });
    const glow = sp.glow || 0, wiggle = sp.id === 'ribbon' ? 0.2 : sp.tier === 'L' ? 0.07 : 0.11;
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uGlow = { value: glow };
      shader.uniforms.uWiggle = { value: wiggle };
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nattribute vec2 aFx;\nuniform float uWiggle;\nvarying float vAlpha;\nvarying float vRim;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          float wz = 0.5 - position.z;
          transformed.x += sin(aFx.x - position.z * 5.0) * wz * wz * uWiggle;
          vAlpha = aFx.y;`)
        .replace('#include <project_vertex>', `#include <project_vertex>
          vRim = 1.0 - abs(dot(normalize(transformedNormal), normalize(-mvPosition.xyz)));
          vRim = vRim * vRim;`);
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform float uGlow;\nvarying float vAlpha;\nvarying float vRim;')
        .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.a *= vAlpha;')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * (uGlow + 0.08 + vRim * 0.3);');
    };
    mat.customProgramCacheKey = () => 'fish' + (glass ? 'g' : '');
    const mesh = new THREE.InstancedMesh(geo, mat, cap);
    mesh.count = 0;
    mesh.frustumCulled = false;
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    if (glass) mesh.renderOrder = 3;
    scene.add(mesh);
    meshes.push({ mesh, fxAttr, cap });
  }

  const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3();
  const eul = new THREE.Euler(0, 0, 0, 'YXZ');
  const solids = world.solids || null;
  const camFwd = new THREE.Vector3();
  let camCos = 0;
  const q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), m4 = new THREE.Matrix4(), scl = new THREE.Vector3();

  function countOf(sp) { let n = 0; for (const f of fish) if (f.sp === sp) n++; return n; }

  function makeGroup(sp, x, depth, z, n) {
    const g = { sp, anchor: new THREE.Vector3(x, -depth, z), home: new THREE.Vector3(x, -depth, z), dir: rng() * 6.28, members: [], scattered: false, turn: (rng() - 0.5) * 0.6 };
    const spread = 0.35 + Math.cbrt(n) * sp.size * 1.5;
    for (let i = 0; i < n; i++) {
      const f = {
        sp, group: g, slot: i, band: sp.band, quest: null,
        pos: new THREE.Vector3(x + (rng() - 0.5) * spread * 2, -depth + (rng() - 0.5) * spread, z + (rng() - 0.5) * spread * 2),
        vel: new THREE.Vector3(), heading: new THREE.Vector3(Math.cos(g.dir), 0, Math.sin(g.dir)),
        off: new THREE.Vector3((rng() - 0.5) * 2, (rng() - 0.5) * 0.9, (rng() - 0.5) * 2).multiplyScalar(spread),
        state: 'calm', t: 0, phase: rng() * 6.28, wig: rng() * 6.28, scl: 0.85 + rng() * 0.3, puff: 1, grow: 0,
        tags: 0, tagT: 0, immune: 0, alpha: sp.quirk === 'glass' ? 0.06 : 1,
        spread: 0, jinkT: 0, jinkSign: rng() < 0.5 ? -1 : 1, fleeT: 0, noHide: 0, hideSpot: null, spin: 0,
        origin: new THREE.Vector3(), trail: 0, dead: false,
      };
      g.members.push(f); fish.push(f);
    }
    groups.push(g);
    return g;
  }

  // Try to place a school of `sp` somewhere around the diver.
  function trySpawn(sp, px, pz, heading, minD, maxD, arc = 2.5, nearDepth = null) {
    const cap = meshes[sp.index].cap - (RESIDENT_ROOM[sp.id] || 0);
    let free = 0;
    for (const f of fish) if (f.sp === sp && !f.group.cave) free++;
    if (free + sp.group > cap) return null;
    for (let k = 0; k < 5; k++) {
      const a = heading + (rng() - 0.5) * 2 * arc, d = lerp(minD, maxD, rng());
      let x = px + Math.sin(a) * d, z = pz + Math.cos(a) * d;
      // schools keep to what stands on the floor: a bommie, a patch of reef, the edge of a kelp forest
      if (k < 3 && world.habitats && rng() < 0.6) {
        let best = null, bd = 30 * 30;
        for (const hb of world.habitats) { const q = (hb.x - x) ** 2 + (hb.z - z) ** 2; if (q < bd && -hb.y + 2 > sp.band[0]) { bd = q; best = hb; } }
        if (best) { const a2 = rng() * 6.283, r2 = best.r * (0.5 + rng() * 0.6); x = best.x + Math.cos(a2) * r2; z = best.z + Math.sin(a2) * r2; if (Math.hypot(x - px, z - pz) < minD * 0.8) continue; }
      }
      if (Math.hypot(x, z) > WORLD.radius - 12) continue;
      const fd = floorDepth(x, z);
      let lo = sp.band[0], hi = Math.min(sp.band[1], fd - 0.9 - sp.size * 0.5);
      if (hi < lo + 0.4) continue;
      if (nearDepth !== null) {   // in deep water, the part of its band nearest the diver
        const a0 = Math.max(lo, nearDepth - 22), a1 = Math.min(hi, nearDepth + 22);
        if (a1 > a0) { lo = a0; hi = a1; } else lo = hi = clamp(nearDepth, lo, hi);
      }
      const depth = lerp(lo, hi, rng());
      if (world.solids && world.solids.dist(x, -depth, z) < 2.5 + sp.size) continue;   // never inside rock or ice
      const n = sp.group > 2 ? Math.max(3, Math.round(sp.group * (0.75 + rng() * 0.35))) : sp.group;
      return makeGroup(sp, x, depth, z, Math.min(n, sp.group));
    }
    return null;
  }

  // The fish that live inside the caverns: a few glowing ones in each room, put back once the diver is far away.
  function stockCaves(player) {
    for (const cave of world.caves || []) {
      if (cave.kind === 'system' && !groups.some((g) => g.cave === cave) && !(player && player.pos.distanceToSquared(cave.inside) < 110 * 110)) {
        // the rooms of a cave system: lantern fish where something glows, ribbon eels in the pool
        for (const room of cave.rooms) {
          const id = room.kind === 'pool' ? 'ribbon' : room.kind === 'nook' ? null : 'lantern';
          if (!id) continue;
          const sp = SPECIES.find((s) => s.id === id), y = room.pos.y - (room.kind === 'pool' ? 3 : 0);
          const g = makeGroup(sp, room.pos.x, -y, room.pos.z, id === 'ribbon' ? 2 : 3);
          g.keep = true; g.cave = cave; g.under = true; g.roam = Math.min(3.5, room.radius * 0.4); g.band = [-y - 2, -y + 2]; g.spot = new THREE.Vector3(room.pos.x, y, room.pos.z);
          for (const f of g.members) f.band = g.band;
        }
      }
      if (cave.kind !== 'cavern' || groups.some((g) => g.cave === cave)) continue;
      if (player && player.pos.distanceToSquared(cave.inside) < 70 * 70) continue;
      cave.pockets.forEach(([x, y, z], i) => {
        const sp = SPECIES.find((s) => s.id === (i === 0 ? 'lantern' : 'ribbon'));
        const g = makeGroup(sp, x, -y, z, i === 0 ? 5 : 2);
        g.keep = true; g.cave = cave; g.roam = 3.5; g.band = [-y - 2.5, -y + 2.5]; g.spot = new THREE.Vector3(x, y, z);
        for (const f of g.members) { f.band = g.band; f.off.multiplyScalar(i === 0 ? 1.6 : 1); }
      });
    }
  }
  // After a chase, a school settles where it is; cave fish go back to their room.
  function settle(f) {
    const g = f.group;
    g.scattered = false;
    if (g.spot) { g.home.copy(g.spot); g.anchor.copy(g.spot); return; }
    g.home.copy(f.pos); g.anchor.copy(f.pos); g.anchor.y = clamp(g.anchor.y, -f.band[1], -f.band[0]);
  }

  function startle(f, player, hard) {
    const g = f.group;
    for (const m of g.members) {
      if (m.dead || (m.state !== 'calm' && m !== f)) continue;
      if (m !== f && m.pos.distanceToSquared(f.pos) > 100) continue;
      flee(m, player, hard);
    }
    g.scattered = true;
  }
  function flee(f, player, hard) {
    const sp = f.sp;
    f.state = 'flee'; f.t = sp.sprintT * (0.85 + rng() * 0.3); f.fleeT = 0;
    f.origin.copy(f.pos);
    f.spread = sp.quirk === 'split' ? (f.slot % 2 ? 0.9 : -0.9) + (rng() - 0.5) * 0.4 : (rng() - 0.5) * (hard ? 1.6 : 0.7);
    f.jinkT = sp.quirk === 'zigzag' ? 0.5 : 0.7;
    if (sp.quirk === 'kelp' && f.noHide <= 0) {
      let best = null, bd = 196;
      for (const k of world.kelpSpots) {
        const d = (k.x - f.pos.x) ** 2 + (k.z - f.pos.z) ** 2;
        if (d < bd) { bd = d; best = k; }
      }
      if (best) {
        const fy = -floorDepth(best.x, best.z);
        f.hideSpot = { x: best.x, y: clamp(f.pos.y, fy + 1.2, Math.max(fy + 1.2, best.top - 1.2)), z: best.z };
        f.state = 'tohide'; f.t = 3;
      }
    }
  }

  function removeFish(f) {
    f.dead = true;
    const g = f.group, i = g.members.indexOf(f);
    if (i >= 0) g.members.splice(i, 1);
  }

  const api = {
    species: SPECIES, fish, groups,
    setRandom(fn) { rng = fn; },

    reset() {
      fish.length = 0; groups.length = 0; cometCooldown = 0;
      for (const m of meshes) m.mesh.count = 0;
    },

    // Fill the water around the diver before the first frame.
    populate(px, pz, heading) {
      for (let pass = 0; pass < 4; pass++) {
        for (const sp of SPECIES) {
          const near = groups.filter((g) => g.sp === sp).length;
          if (near < sp.groups) trySpawn(sp, px, pz, heading, 14, 60, Math.PI);
        }
      }
      stockCaves(null);
    },
    // A school right in front of the diver, so the first catch comes fast.
    spawnOpening(px, pz, heading) {
      const sp = SPECIES[0];
      return makeGroup(sp, px + Math.sin(heading) * 12, 3, pz + Math.cos(heading) * 12, sp.group);
    },

    // A story fish: one of a species, placed exactly, never tidied away.
    spawnQuest(id, x, depth, z, band) {
      const sp = SPECIES.find((s) => s.id === id);
      const g = makeGroup(sp, x, depth, z, 1);
      g.keep = true;
      const f = g.members[0];
      f.quest = id; f.scl = 1.15;
      // it stays where the story put it, even when that is outside where its kind usually lives
      f.band = band || [Math.min(sp.band[0], depth - 4), Math.max(sp.band[1], depth + 4)];
      return f;
    },

    catchFish(f) { removeFish(f); if (f.sp.quirk === 'comet') cometCooldown = 45; },

    // A dash connected with a big fish. Returns true when that was the last tag.
    tagFish(f, player) {
      f.tags++; f.tagT = TAG_RESET; f.immune = 0.7;
      if (f.tags >= TAGS_NEEDED) return true;
      f.state = 'bolt'; f.t = BOLT_TIME; f.spread = (rng() - 0.5) * 1.2; f.origin.copy(f.pos);
      return false;
    },
    dizzy(f, seconds) { if (f.dead || f.state === 'hide') return; f.state = 'dizzy'; f.t = seconds; f.spin = 0; },

    // A bubble ring passed: fish near it stop and stare. Returns how many.
    stareAt(point, radius) {
      let n = 0;
      for (const f of fish) {
        if (f.dead || f.state === 'stare') continue;
        if (f.pos.distanceToSquared(point) > radius * radius) continue;
        f.state = 'stare'; f.t = f.sp.stareT; f.hideSpot = null; f.noHide = 6; n++;
      }
      return n;
    },

    // Pick what the dash and the bubble aim at.
    findLock(origin, fwd, current, range, coneDeg) {
      const cosCone = Math.cos((coneDeg * Math.PI) / 180), cosKeep = Math.cos(((coneDeg + 12) * Math.PI) / 180);
      let best = null, bestScore = Infinity, curScore = Infinity;
      for (const f of fish) {
        if (f.dead || f.alpha < 0.3 || f.grow < 0.5) continue;
        v1.subVectors(f.pos, origin);
        const d = v1.length();
        if (d < 0.01) continue;
        const cos = v1.dot(fwd) / d;
        const keep = f === current;
        if (d > (keep ? range + 3 : range) || cos < (keep ? cosKeep : cosCone)) continue;
        const ang = Math.acos(clamp(cos, -1, 1));
        const score = d * (1 + ang * 2.2) / (f.sp.tier === 'L' ? 1.6 : 1);
        if (keep) curScore = score;
        if (score < bestScore) { bestScore = score; best = f; }
      }
      // stick with the current target unless something is clearly better
      if (current && curScore < Infinity && bestScore > curScore * 0.62) return current;
      return best;
    },

    // camera (optional): fish well out of its view are not drawn
    update(dt, player, time, camera = null) {
      if (camera) {
        camera.getWorldDirection(camFwd);
        const th = Math.tan(((camera.fov + 14) * Math.PI) / 360);   // the corner of the view, with room for a dash's wider lens and a frame's turn
        camCos = Math.cos(Math.min(1.5, Math.atan(Math.hypot(th, th * camera.aspect)) + 0.16));
      }
      // ---- keep the water stocked ----
      cometCooldown = Math.max(0, cometCooldown - dt);
      spawnTick -= dt;
      if (spawnTick <= 0) {
        spawnTick = 0.35;
        const sp = SPECIES[spawnCursor++ % SPECIES.length];
        const depth = -player.pos.y;
        let near = 0;
        for (const g of groups) if (g.sp === sp && !g.keep) near++;
        // only what lives within reach of this depth: the shallows stay stocked up top, the abyss down below
        const inReach = sp.band[0] < depth + NEAR_ABOVE_BELOW && sp.band[1] > depth - NEAR_ABOVE_BELOW;
        if (inReach && near < sp.groups && !(sp.quirk === 'comet' && cometCooldown > 0)) {
          trySpawn(sp, player.pos.x, player.pos.z, player.yaw, 30, 52, 2.4, depth);
        }
        if (spawnCursor % SPECIES.length === 0) stockCaves(player);
      }
      // ---- schools drift ----
      for (let i = groups.length - 1; i >= 0; i--) {
        const g = groups[i], sp = g.sp;
        if (!g.members.length) { groups.splice(i, 1); continue; }
        const hx = g.home.x - player.pos.x, hz = g.home.z - player.pos.z;
        if (!g.keep && (hx * hx + hz * hz > 95 * 95 || Math.abs(g.home.y - player.pos.y) > NEAR_ABOVE_BELOW + 20)) {
          for (const m of g.members) m.dead = true;
          g.members.length = 0; groups.splice(i, 1); continue;
        }
        if (g.scattered) continue;
        g.dir += g.turn * dt + Math.sin(time * 0.3 + g.anchor.x) * 0.25 * dt;
        v1.subVectors(g.anchor, g.home);
        const roam = g.roam || (sp.quirk === 'home' ? 9 : 12), band = g.band || sp.band;
        if (v1.lengthSq() > roam * roam) {
          const want = Math.atan2(v1.z, v1.x);
          let diff = want - g.dir;
          diff = Math.atan2(Math.sin(diff), Math.cos(diff));
          g.dir += diff * Math.min(1, dt * 1.2);
        }
        const sp2 = sp.cruise * 0.6;
        g.home.x += Math.cos(g.dir) * sp2 * dt; g.home.z += Math.sin(g.dir) * sp2 * dt;
        const fy = -floorDepth(g.home.x, g.home.z) + 1 + sp.size;
        g.home.y = clamp(g.anchor.y + Math.sin(time * 0.25 + g.anchor.z) * 1.2, Math.max(fy, -band[1]), Math.max(fy, -band[0]));
      }

      // ---- each fish ----
      for (const m of meshes) m.n = 0;
      for (let i = fish.length - 1; i >= 0; i--) {
        const f = fish[i];
        if (f.dead) { fish[i] = fish[fish.length - 1]; fish.pop(); continue; }
        const sp = f.sp, g = f.group;
        f.grow = Math.min(1, f.grow + dt * 1.6);
        f.immune = Math.max(0, f.immune - dt);
        f.noHide = Math.max(0, f.noHide - dt);
        // hits on a big fish stay for as long as the diver is anywhere near; they only fade once it has been left well behind
        if (f.tags > 0) { if (f.pos.distanceToSquared(player.pos) > 60 * 60) { f.tagT -= dt; if (f.tagT <= 0) f.tags = 0; } else f.tagT = TAG_RESET; }
        v1.subVectors(f.pos, player.pos);           // from the diver to the fish
        const dist = v1.length();
        let speed = sp.cruise, rate = 2.6;
        const want = v2.set(0, 0, 0);
        let face = null;

        if (f.state === 'calm') {
          const a = time * 0.35 + f.phase, c = Math.cos(a * 0.6), s = Math.sin(a * 0.6);
          v3.set(g.home.x + f.off.x * c - f.off.z * s, g.home.y + f.off.y + Math.sin(a) * 0.25, g.home.z + f.off.x * s + f.off.z * c);
          want.subVectors(v3, f.pos);
          const d = want.length();
          speed = clamp(d * 1.3, 0.4, sp.cruise * 2.2);
          if (d > 0.001) want.multiplyScalar(1 / d);
          // notice the diver: half as far when approached from behind
          const behind = dist > 0.01 && f.heading.dot(v1) / dist > 0.7;
          const aware = sp.aware * (behind ? 0.5 : 1) * (player.dashing ? 1.25 : 1);
          if (dist < aware && !player.ghost) startle(f, player, player.dashing);
        } else if (f.state === 'flee' || f.state === 'tired' || f.state === 'bolt') {
          f.t -= dt; f.fleeT += dt;
          const horiz = Math.hypot(v1.x, v1.z) || 1;
          want.set(v1.x, clamp(v1.y, -0.2 * horiz, 0.2 * horiz), v1.z);
          if (sp.quirk === 'comet') want.y = -0.55 * horiz;
          let yawOff = f.spread;
          if ((sp.quirk === 'zigzag' || (sp.quirk === 'jink' && f.state !== 'tired'))) {
            f.jinkT -= dt;
            if (f.jinkT <= 0) { f.jinkSign *= -1; f.jinkT = sp.quirk === 'zigzag' ? 0.5 : 0.7; }
            yawOff += f.jinkSign * (sp.quirk === 'zigzag' ? 0.78 : 1.22) * 0.5;
          }
          want.normalize().applyAxisAngle(Y_AXIS, yawOff);
          if (sp.quirk === 'arc') {            // curve back to where the chase began
            const k = clamp(f.fleeT / (sp.sprintT + sp.tiredT), 0, 1);
            v3.subVectors(f.origin, f.pos); v3.y *= 0.3;
            if (v3.lengthSq() > 1) want.lerp(v3.normalize(), k * k * 0.9).normalize();
          }
          if (sp.quirk === 'home') {           // a grouper loops back to its rock
            v3.subVectors(g.anchor, f.pos);
            const far = clamp((v3.length() - 14) / 14, 0, 0.75);
            if (far > 0) want.lerp(v3.normalize(), far).normalize();
          }
          speed = f.state === 'bolt' ? BOLT_SPEED : f.state === 'flee' ? sp.sprint : sp.tired;
          rate = 7;
          if (f.t <= 0) {
            if (f.state === 'flee' || f.state === 'bolt') { f.state = f.state === 'bolt' ? 'flee' : 'tired'; f.t = f.state === 'flee' ? sp.sprintT : sp.tiredT; if (f.state === 'tired') fx.puff(f.pos, 3, sp.size); }
            else if (dist < sp.aware) { f.state = 'flee'; f.t = sp.sprintT; f.fleeT = 0; f.origin.copy(f.pos); }
            else {
              f.state = 'calm';
              if (g.scattered) settle(f);
            }
          }
        } else if (f.state === 'tohide') {
          f.t -= dt;
          want.set(f.hideSpot.x - f.pos.x, f.hideSpot.y - f.pos.y, f.hideSpot.z - f.pos.z);
          const d = want.length();
          speed = sp.sprint; rate = 8;
          if (d < 0.8) { f.state = 'hide'; f.t = 5; } else if (f.t <= 0) { f.state = 'flee'; f.t = sp.sprintT; f.hideSpot = null; f.noHide = 5; }
          want.normalize();
        } else if (f.state === 'hide') {
          f.t -= dt;
          f.pos.x = lerp(f.pos.x, f.hideSpot.x + Math.sin(time * 1.1 + f.phase) * 0.25, damp(4, dt));
          f.pos.z = lerp(f.pos.z, f.hideSpot.z + Math.cos(time * 0.9 + f.phase) * 0.25, damp(4, dt));
          speed = 0; rate = 8;
          face = v3.set(Math.sin(time * 0.7 + f.phase), 0.9, Math.cos(time * 0.7 + f.phase)).normalize();
          if (f.t <= 0) { f.state = 'calm'; f.hideSpot = null; f.noHide = 5; g.home.copy(f.pos); g.anchor.copy(f.pos); g.scattered = false; }
        } else if (f.state === 'stare' || f.state === 'dizzy') {
          f.t -= dt; speed = 0; rate = 9;
          if (f.state === 'stare') face = dist > 0.01 ? v3.copy(v1).multiplyScalar(-1 / dist) : null;
          else f.spin += dt * 14;
          if (f.t <= 0) {
            if (dist < sp.aware * 1.3) { f.state = 'flee'; f.t = sp.sprintT; f.fleeT = 0; f.origin.copy(f.pos); f.spread = (rng() - 0.5); }
            else { f.state = 'calm'; if (g.scattered) settle(f); }
          }
        }

        // steer: stay inside the reef, the depth band and above the floor
        const r = Math.hypot(f.pos.x, f.pos.z);
        if (r > WORLD.radius - 6 && speed > 0) { want.x -= (f.pos.x / r) * 1.5; want.z -= (f.pos.z / r) * 1.5; want.normalize(); }
        f.vel.lerp(want.multiplyScalar(speed), damp(rate, dt));
        f.pos.addScaledVector(f.vel, dt);
        const floorTop = g.under ? -1e9 : -floorDepth(f.pos.x, f.pos.z) + 0.35 + sp.size * 0.35;   // (cave fish live under the sea floor)
        const top = -f.band[0], bottom = Math.max(-f.band[1], floorTop);
        if (f.pos.y > top) { f.pos.y = lerp(f.pos.y, top, damp(6, dt)); if (f.vel.y > 0) f.vel.y = 0; }
        if (f.pos.y < bottom) { f.pos.y = lerp(f.pos.y, bottom, damp(10, dt)); if (f.vel.y < 0) f.vel.y = 0; }
        if (f.pos.y < floorTop - 0.3) f.pos.y = floorTop - 0.3;
        if (solids) {
          solids.push(f.pos, 0.3 + sp.size * 0.35, f.vel);   // cave walls and ice are solid to fish too
          if (f.pos.y < floorTop - 0.3) f.pos.y = floorTop - 0.3;   // (and a rock must not shove one down through the sand)
        }

        // look where it's going
        const sp1 = f.vel.length();
        if (face) f.heading.lerp(face, damp(6, dt)).normalize();
        else if (sp1 > 0.25) f.heading.lerp(v3.copy(f.vel).multiplyScalar(1 / sp1), damp(9, dt)).normalize();
        f.wig += dt * (3.5 + sp1 * 2.6) * (sp.tier === 'L' ? 0.6 : 1);

        // quirks that show
        const puffTo = sp.quirk === 'puff' && (f.state === 'tired' || f.state === 'stare' || f.state === 'dizzy') ? 2 : 1;
        f.puff = lerp(f.puff, puffTo, damp(5, dt));
        if (sp.quirk === 'glass') {
          let seen = 0.06;
          if (player.lampOn) {
            v3.subVectors(f.pos, player.pos);
            const d = v3.length();
            if (d < 25 && v3.dot(player.fwd) / (d || 1) > 0.85) seen = 0.9;
          }
          if (f.state === 'stare' || f.state === 'dizzy') seen = Math.max(seen, 0.7);
          f.alpha = lerp(f.alpha, seen, damp(5, dt));
        }
        if (sp.quirk === 'comet' && sp1 > 4) {
          f.trail -= dt;
          if (f.trail <= 0) { f.trail = 0.05; fx.spark(f.pos, 1, 0xffc86b, 0.5); }
        }

        // draw
        const md = meshes[sp.index];
        let inView = true;
        if (camera) {
          v3.subVectors(f.pos, camera.position);
          const dc = v3.length();
          inView = dc < 8 + sp.size * 3 || (dc < 120 && v3.dot(camFwd) > dc * camCos);
        }
        if (inView && md.n < md.cap) {
          q.setFromEuler(eul.set(-Math.asin(clamp(f.heading.y, -1, 1)), Math.atan2(f.heading.x, f.heading.z), 0));
          if (f.state === 'dizzy') q.multiply(q2.setFromAxisAngle(Y_AXIS, f.spin));
          const s = sp.size * f.scl * f.puff * (0.2 + 0.8 * f.grow) * (f.state === 'hide' ? 0.8 : 1);
          m4.compose(f.pos, q, scl.set(s, s, s));
          md.mesh.setMatrixAt(md.n, m4);
          md.fxAttr.setXY(md.n, f.wig, f.alpha * Math.min(1, f.grow * 1.5));
          md.n++;
        }
      }
      for (const md of meshes) {
        md.mesh.count = md.n;
        md.mesh.instanceMatrix.needsUpdate = true;
        md.fxAttr.needsUpdate = true;
      }
    },
  };
  return api;
}
