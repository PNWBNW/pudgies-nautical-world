// Fish and squid: fifteen made-up creatures, how they look, how they behave, where they live.
import * as THREE from '../vendor/three.module.min.js';
import { clamp, lerp, damp } from './util.js';
import { floorDepth, waterColor, WORLD, FLOOR_SHEET } from './world.js';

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
// group = fish per school, groups = schools kept near the diver. wMin..wMax = what one weighs, in grams.
// place = where it is put ('sand', 'blue': open water, 'vent'; otherwise by the reef), hug = [lo, hi] metres it keeps above the sea floor,
// rest = seconds before another turns up once one is caught. Anything written here wins over its tier's numbers.
// Fifteen creatures in all: thirteen fish and two squid (bait: true).
export const SPECIES = [
  { id: 'pipkin', name: 'Pipkin', tier: 'S', band: [1, 6], size: 0.46, sprint: 7, tired: 4, pts: 10, rarity: 'Common', group: 10, groups: 2, quirk: 'split', main: '#9fd3ff', accent: '#ffd84d', wMin: 8, wMax: 30,
    blurb: 'Tiny and quick. A school splits in two when startled.', habitat: 'Sunlit shallows', tip: 'Dash into the thick of the school before it splits.' },
  { id: 'dabble', name: 'Sunny Dabble', tier: 'S', band: [2, 9], size: 0.52, sprint: 6.5, tired: 4, pts: 10, rarity: 'Common', group: 7, groups: 2, quirk: 'arc', main: '#ffb52e', accent: '#fff3c4', wMin: 40, wMax: 180,
    blurb: 'Flees in a big curve, right back to where it started.', habitat: 'Coral bommies', tip: 'Wait where the chase began: it curves right back to you.' },
  { id: 'zebra', name: 'Zebra Flit', tier: 'S', band: [5, 12], size: 0.58, sprint: 7.5, tired: 4, pts: 15, rarity: 'Common', group: 6, groups: 2, quirk: 'zigzag', main: '#f6f6f6', accent: '#20242e', wMin: 60, wMax: 240,
    blurb: 'Zigzags when chased. Wait for the turn.', habitat: 'Reef tops', tip: 'Dash just as it turns.' },
  { id: 'flapjack', name: 'Sand Flapjack', tier: 'M', band: [4, 14], size: 0.8, sprint: 9.5, tired: 3, pts: 35, rarity: 'Uncommon', group: 1, groups: 3, quirk: 'bury', main: '#ead8a4', accent: '#b08f58', wMin: 120, wMax: 950,
    place: 'sand', hug: [0, 0], aware: 4.2, sprintT: 1.0, tiredT: 1.7, wave: 0.045, wiggle: 0,
    blurb: 'Lies buried in the sand with only its eyes showing, then bursts out in a puff.', habitat: 'Open sand', tip: 'Spot the eyes and dash from a distance, before it feels you coming.' },
  { id: 'zip', name: 'Silver Zip', tier: 'M', band: [4, 20], size: 0.95, sprint: 12.5, tired: 5, pts: 70, rarity: 'Rare', group: 4, groups: 1, quirk: 'zip', main: '#d5ecf7', accent: '#2f86e0', wMin: 90, wMax: 520,
    place: 'blue', aware: 9, cruise: 5.5, wiggle: 0.05, rest: 12,
    blurb: 'Needle-thin. Races up and down the blue in dead straight lines, and never tires.', habitat: 'Open blue water', tip: 'It notices late but leaves fast: charge a dash and let fly from range, or meet it where it hovers to turn.' },
  { id: 'lantern', name: 'Lantern Skip', tier: 'M', band: [8, 20], size: 0.85, sprint: 8.5, tired: 4, pts: 40, rarity: 'Uncommon', group: 2, groups: 3, quirk: 'jink', main: '#1fb8a6', accent: '#fff27a', glow: 0.55, wMin: 150, wMax: 600,
    blurb: 'Carries its own light. Jinks hard, then tires.', habitat: 'Reef slope and glowing caves', tip: 'Keep after it until it tires, then dash.' },
  { id: 'tuck', name: 'Kelp Tuck', tier: 'M', band: [12, 28], size: 0.95, sprint: 8, tired: 4, pts: 50, rarity: 'Uncommon', group: 1, groups: 3, quirk: 'kelp', main: '#58b85c', accent: '#256b45', wMin: 200, wMax: 900,
    blurb: 'Hides in kelp. Blow a bubble ring to coax it out.', habitat: 'Kelp forests', tip: 'A bubble ring coaxes it out of the kelp.' },
  { id: 'squib', name: 'Mimic Squib', tier: 'M', band: [14, 34], size: 1.15, sprint: 13, tired: 8.5, pts: 120, rarity: 'Rare', group: 1, groups: 2, quirk: 'squid', main: '#ff8a5c', accent: '#fff0b8', wMin: 300, wMax: 1800,
    bait: true, inks: 2, inkSize: 2.3, hug: [1.4, 4], aware: 8, cruise: 1.1, stareT: 2.2, rest: 20,
    blurb: 'A squid that paints itself to match whatever is behind it. Squirts ink and jets off backwards. Squid is the best bait there is for rod fishing.',
    habitat: 'Twilight reef, kelp and sand', tip: 'Look for a shimmer with eyes. The headlamp or a bubble ring breaks its disguise. Dash while it glides between jets, or once its two squirts of ink are spent.' },
  { id: 'puff', name: 'Bubblegum Puff', tier: 'M', band: [18, 38], size: 0.9, sprint: 8.5, tired: 2.5, pts: 40, rarity: 'Uncommon', group: 3, groups: 2, quirk: 'puff', main: '#ff8fc4', accent: '#ffd6ea', wMin: 250, wMax: 1400,
    blurb: 'Puffs up to twice its size when it runs out of breath.', habitat: 'Twilight slope', tip: 'Chase it until it puffs up, out of breath.' },
  { id: 'ray', name: 'Quilt Ray', tier: 'L', band: [20, 37], size: 3.0, sprint: 9.5, tired: 5.2, pts: 220, rarity: 'Epic', group: 1, groups: 1, quirk: 'glide', main: '#5f86d2', accent: '#fff3c9', wMin: 6000, wMax: 24000,
    place: 'sand', hug: [1.7, 1.7], aware: 6.5, cruise: 1.6, flap: 0.13, wiggle: 0.03, rest: 40,
    blurb: 'Big and gentle. Glides low over the sand in wide, slow circles.', habitat: 'Sandy slope', tip: 'Three good dashes. It always runs round the same circle: cut across and meet it.' },
  { id: 'ribbon', name: 'Glass Ribbon', tier: 'M', band: [30, 55], size: 1.5, sprint: 9, tired: 4.5, pts: 80, rarity: 'Rare', group: 1, groups: 2, quirk: 'glass', main: '#c9f6ff', accent: '#ffffff', glow: 0.5, wMin: 700, wMax: 3200,
    blurb: 'Nearly invisible, until a headlamp finds it.', habitat: 'The wall and cave pools', tip: 'Sweep the headlamp across open water to find it.' },
  { id: 'grouper', name: 'Moon Grouper', tier: 'L', band: [50, 75], size: 2.0, sprint: 10, tired: 5, pts: 250, rarity: 'Epic', group: 1, groups: 2, quirk: 'home', main: '#f4ecc8', accent: '#bfb486', glow: 0.5, wMin: 9000, wMax: 28000,
    blurb: 'Big, slow to trust. Takes three good dashes.', habitat: 'The dark terrace', tip: 'Three good dashes. It loops back to its rock.' },
  { id: 'dozer', name: 'Vent Dozer', tier: 'M', band: [48, 99], size: 0.95, sprint: 9.5, tired: 3.5, pts: 90, rarity: 'Rare', group: 2, groups: 2, quirk: 'blind', main: '#f6cdbf', accent: '#f0806c', glow: 0.14, wMin: 350, wMax: 2400,
    place: 'vent', aware: 3, sense: 9, feel: 4.3, sprintT: 1.5,
    blurb: 'Blind, and dozing in the warm bubbles of a vent. It feels fast water, not you.', habitat: 'Deep air vents', tip: 'Drift in slowly, then dash from close. Swim fast nearby and it is gone.' },
  { id: 'jetter', name: 'Midnight Jetter', tier: 'M', band: [55, 94], size: 1.9, sprint: 14, tired: 9, pts: 300, rarity: 'Epic', group: 1, groups: 1, quirk: 'squid', main: '#5a2bc4', accent: '#6ff7ff', glow: 0.55, wMin: 2500, wMax: 9500,
    bait: true, inks: 3, inkSize: 3.3, hug: [2, 6], aware: 9, cruise: 1.2, stareT: 2.2, catchR: 1.3, rest: 40,
    blurb: 'A big squid of the deep, black as the water until it flashes. Three squirts of ink. Squid is the best bait there is for rod fishing.',
    habitat: 'The dark wall and the abyssal plain', tip: 'A sudden flash of light in the dark is your squid. Go round its ink, and dash while it glides between jets or once all three squirts are spent.' },
  { id: 'comet', name: 'Trench Comet', tier: 'L', band: [78, 98], size: 2.5, sprint: 11, tired: 5, pts: 400, rarity: 'Legendary', group: 1, groups: 1, quirk: 'comet', main: '#3a3fa0', accent: '#ffb347', glow: 0.85, wMin: 18000, wMax: 62000, rest: 45,
    blurb: 'One at a time, down in the trench. Leaves a trail of sparks.', habitat: 'The trench', tip: 'Three good dashes, and it dives as it runs. Mind your air.' },
];
SPECIES.forEach((s, i) => { Object.assign(s, { ...TIER[s.tier], ...s }, { index: i, needsScuba: s.band[0] >= 12 }); });
// 12400 -> "12,400 g"
export const fmtGrams = (g) => Math.round(g).toLocaleString('en-US') + ' g';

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
// parts: [{ geo, color?, pos?, rot? | quat?, scale?, keep? }]
function merge(parts) {
  const pos = [], nor = [], col = [], idx = [], keep = [];
  let anyKeep = false;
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
      keep.push(part.keep || 0);
    }
    if (part.keep) anyKeep = true;
    if (g.index) for (let i = 0; i < g.index.count; i++) idx.push(base + g.index.getX(i));
    else for (let i = 0; i < gp.count; i++) idx.push(base + i);
    g.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  out.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  if (anyKeep) out.setAttribute('aKeep', new THREE.Float32BufferAttribute(keep, 1));   // (a squid's eyes: what its camouflage leaves showing)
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
  // A flatfish, seen from above: a wide thin oval with a soft fringe, both eyes on top.
  flapjack(p, sp) {
    const mottle = (t, th) => { const h = Math.sin(t * 91.7 + th * 37.3) * 43758.5; return h - Math.floor(h); };
    const B = body({ z0: -0.3, z1: 0.42, w: 0.3, h: 0.055, peak: 0.52, full: 0.55, low: 0.45, n: 12, m: 14,
      color: (t, ny, th) => (ny < -0.1 ? C('#fff8e6') : tint(sp.main, sp.accent, 0.55 * sstep(0.62, 0.9, mottle(t, th)))) });
    p.push({ geo: body({ z0: -0.27, z1: 0.37, w: 0.38, h: 0.016, peak: 0.5, full: 0.5, n: 10, m: 10, color: () => tint(sp.main, '#fff6d8', 0.5) }).geo });
    p.push({ geo: B.geo });
    p.push({ geo: tail(sp.accent, '#f3e2b4', -0.25, 0.14, 0.2, { fork: 0.05, sweep: 0.3, n: 8, m: 8 }), rot: [0, 0, Math.PI / 2] });
    for (const [t, ang, r] of [[0.5, 1.05, 0.05], [0.3, 1.25, 0.04], [0.68, 1.3, 0.035]]) stud(p, B, t, ang, () => S(8, 4), sp.accent, [r, r, 0.012], 1.0);
    for (const [x, z] of [[0.08, 0.25], [-0.05, 0.2]]) {
      p.push({ geo: S(8, 6), color: sp.main, pos: [x, 0.04, z], scale: [0.095, 0.08, 0.095] });
      p.push({ geo: S(12, 8), color: '#ffffff', pos: [x, 0.078, z], scale: 0.078 });
      p.push({ geo: S(10, 5), color: '#141820', pos: [x, 0.108, z + 0.012], scale: [0.048, 0.022, 0.048] });
      p.push({ geo: S(6, 4), color: '#ffffff', pos: [x + 0.012, 0.118, z + 0.022], scale: 0.014 });
    }
  },
  // A needle: a long beak, a stripe, fins set far back.
  zip(p, sp) {
    const B = body({ z0: -0.4, z1: 0.62, w: 0.036, h: 0.046, peak: 0.42, full: 0.7, nose: 1.7, n: 16, m: 8,
      color: (t, ny) => (Math.abs(ny) < 0.3 ? C(sp.accent) : ny < 0 ? C('#ffffff') : tint(sp.main, '#8fc6e8', 0.5)) });
    p.push({ geo: B.geo });
    p.push({ geo: tail(sp.accent, '#bfe3ff', -0.34, 0.1, 0.15, { fork: 0.5, n: 6, m: 8, thick: 0.01 }) });
    for (const s of [-1, 1]) p.push({ geo: fin({ y0: s * 0.025, y1: s * 0.105, n: 4, m: 6, thick: 0.009, color: sp.accent, edge: '#bfe3ff', lead: (u) => -0.14 - u * 0.1, trail: (u) => -0.3 - u * 0.02 }) });
    pectorals(p, B, 0.6, -0.3, 0.075, sp.accent, '#bfe3ff', { n: 4, m: 6 });
    eyes(p, B, 0.7, 0.3, 0.03);
  },
  // A ray: one smooth wing from tip to tip, pale patches on its back like a quilt, a whip of a tail.
  ray(p, sp) {
    const lead = (s) => lerp(0.36, -0.07, s ** 1.25), trail = (s) => lerp(-0.3, -0.11, s ** 0.8), thick = (s) => 0.075 * (1 - s) ** 1.3 + 0.006;
    const back = tint(sp.main, '#27407e', 0.55), belly = C('#f4f1ff');
    const wing = skin(18, 10, (t) => {
      const x = lerp(-0.5, 0.5, t), s = Math.abs(x) * 2, L = lead(s), T = trail(s);
      return { c: [x, 0.035 * s * s, (L + T) / 2], a: [0, 0, (L - T) / 2], b: [0, thick(s), 0], low: 0.55 };
    }, (t, th) => { const ny = Math.sin(th), s = Math.abs(t - 0.5) * 2; return ny < -0.05 ? belly.clone() : C(sp.main).lerp(back, (1 - s) * 0.8 * sstep(0, 1, ny)); });
    p.push({ geo: wing });
    p.push({ geo: S(12, 8), color: tint(sp.main, '#27407e', 0.45), pos: [0, 0.035, 0.1], scale: [0.2, 0.13, 0.5] });
    for (const s of [-1, 1]) {
      p.push({ geo: S(8, 6), color: sp.main, pos: [s * 0.075, 0, 0.36], scale: [0.06, 0.04, 0.13] });   // the two soft horns at the front
      p.push({ geo: S(10, 7), color: '#ffffff', pos: [s * 0.082, 0.072, 0.2], scale: 0.056 });
      p.push({ geo: S(8, 5), color: '#141820', pos: [s * 0.1, 0.08, 0.214], scale: [0.032, 0.036, 0.032] });
    }
    for (const [x, z, r] of [[0.14, 0.05, 0.045], [0.25, -0.02, 0.036], [0.36, -0.07, 0.026], [0.17, -0.13, 0.034], [0.06, -0.2, 0.03]]) {
      for (const s of [-1, 1]) p.push({ geo: S(10, 4), color: sp.accent, pos: [s * x, 0.035 * (x * 2) ** 2 + thick(x * 2) * 0.97, z], scale: [r * 2, 0.012, r * 2] });
    }
    p.push({ geo: body({ z0: -0.88, z1: -0.22, w: 0.013, h: 0.013, peak: 0.9, full: 1, n: 8, m: 5, color: () => back.clone() }).geo });
  },
  // Blind and sleepy: a round head, a tapering eel tail with a soft fringe, four whiskers, no eyes to speak of.
  dozer(p, sp) {
    const shade = tone(sp.main, '#ffe9e0', '#e9a999');
    const B = body({ z0: -0.12, z1: 0.46, w: 0.2, h: 0.185, peak: 0.6, full: 0.52, low: 1.08, n: 14, m: 12, color: shade });
    p.push({ geo: body({ z0: -0.52, z1: 0.08, w: 0.075, h: 0.105, peak: 0.86, full: 0.95, n: 10, m: 8, color: shade }).geo });
    p.push({ geo: B.geo });
    for (const s of [-1, 1]) p.push({ geo: fin({ y0: s * 0.05, y1: s * 0.2, n: 5, m: 14, thick: 0.014, color: sp.accent, edge: '#ffd0c2', lead: (u) => 0.02 - u * 0.12, trail: (u) => -0.52 + u * 0.1 }) });
    pectorals(p, B, 0.5, -0.35, 0.15, sp.accent, '#ffd0c2');
    const whisker = () => body({ z0: 0, z1: 0.17, w: 0.011, h: 0.011, peak: 0.15, full: 0.9, n: 5, m: 5, arch: (t) => -0.05 * t * t, color: () => C(sp.accent) }).geo;
    for (const s of [-1, 1]) for (const [dy, rx, ry] of [[-0.06, 0.5, 0.6], [0.0, 0.1, 1.0]]) p.push({ geo: whisker(), pos: [s * 0.07, dy, 0.39], rot: [rx, s * ry, 0] });
    stud(p, B, 0.8, 0.5, () => S(8, 5), '#b8594c', [0.07, 0.02, 0.02], 1.0);       // eyes shut: two little slits
    stud(p, B, 0.7, -0.05, () => S(8, 5), '#ffb3a6', [0.075, 0.075, 0.02], 1.0);   // and rosy cheeks
  },
  squib(p, sp) { squidShape(p, sp, { fins: 0.2, tent: 0.46, dots: false }); },
  jetter(p, sp) { squidShape(p, sp, { fins: 0.3, tent: 0.6, dots: true }); },
};
// A squid. The arms end is +Z (it looks that way); the tip of the mantle, which leads when it jets, is -Z.
function squidShape(p, sp, { fins, tent, dots }) {
  const dark = tint(sp.main, '#1a0a3a', 0.45), pale = tint(sp.main, '#ffffff', 0.55);
  const mottle = (t, th) => { const h = Math.sin(t * 57.3 + th * 23.1) * 43758.5; return h - Math.floor(h); };
  const B = body({ z0: -0.5, z1: 0.1, w: 0.135, h: 0.12, peak: 0.7, full: 0.72, nose: 0.4, n: 14, m: 12,
    color: (t, ny, th) => (ny < -0.2 ? tint(sp.main, pale, sstep(-0.2, -0.8, ny)) : tint(sp.main, dark, (dots ? 0.25 : 0.5) * sstep(0.6, 0.9, mottle(t, th)) + 0.35 * sstep(0.3, 0, t))) });
  p.push({ geo: B.geo });
  // two rounded fins at the tip of the mantle
  for (const s of [-1, 1]) p.push({ geo: fin({ y0: 0, y1: fins, n: 6, m: 10, thick: 0.02, color: sp.main, edge: pale, lead: (u) => -0.5 + fins * 1.55 - u * fins * 0.5, trail: (u) => -0.5 + u * fins * 0.45 }), pos: [s * 0.045, 0, 0], rot: [0, 0, -s * Math.PI / 2] });
  // head, and two big eyes that the camouflage never quite hides
  const H = body({ z0: 0.02, z1: 0.27, w: 0.1, h: 0.088, peak: 0.5, full: 0.5, n: 8, m: 12, color: tone(sp.main, pale, dark) });
  p.push({ geo: H.geo });
  const i0 = p.length;
  eyes(p, H, 0.52, 0.12, 0.062, { fine: true, white: dots ? '#d9fbff' : '#fff8e6', pupil: '#120a24', look: 0.25 });
  for (let i = i0; i < p.length; i++) p[i].keep = 1;
  // eight arms (drawn as six) and two long tentacles with paddles at the end
  const arm = (len, w, col) => body({ z0: 0, z1: len, w, h: w, peak: 0.14, full: 0.85, n: 7, m: 5, color: (t) => tint(col, pale, t * 0.6) }).geo;
  for (let i = 0; i < 6; i++) {
    const a = (i + 0.5) / 6 * Math.PI * 2, cx = Math.cos(a), sy = Math.sin(a);
    p.push({ geo: arm(0.27 + (i % 2) * 0.04, 0.026, sp.main), pos: [cx * 0.04, sy * 0.035, 0.2], rot: [-sy * 0.13, cx * 0.13, 0] });
  }
  for (const s of [-1, 1]) {
    p.push({ geo: arm(tent, 0.014, sp.main), pos: [s * 0.03, 0.005, 0.2], rot: [0, s * 0.07, 0] });
    p.push({ geo: S(8, 6), color: dots ? sp.accent : pale, pos: [s * (0.03 + tent * 0.07), 0.005, 0.2 + tent * 0.93], scale: [0.04, 0.022, 0.1], keep: dots ? 0.6 : 0 });
  }
  if (dots) for (const [t, ang] of [[0.75, 0.5], [0.56, 0.2], [0.38, 0.55], [0.6, -0.5], [0.24, 0.15]]) {   // lights along the mantle of the deep one
    const i1 = p.length;
    stud(p, B, t, ang, () => S(8, 4), sp.accent, [0.03, 0.03, 0.012], 1.0);
    for (let i = i1; i < p.length; i++) p[i].keep = 0.6;
  }
}

// The sea floor as it is drawn (world.js lays one sheet of cells over the whole map): what lies on the sand sits on this,
// not on the smooth curve under it, or it would float or sink by a hand's width.
const SHEET = FLOOR_SHEET.SIZE, CELL = FLOOR_SHEET.SIZE / FLOOR_SHEET.SEG;
function drawnFloorY(x, z) {
  const gx = (x + SHEET / 2) / CELL, gz = (z + SHEET / 2) / CELL, ix = Math.floor(gx), iz = Math.floor(gz), u = gx - ix, v = gz - iz;
  const X = (i) => i * CELL - SHEET / 2;
  const hb = -floorDepth(X(ix), X(iz + 1)), hd = -floorDepth(X(ix + 1), X(iz));
  if (u + v <= 1) { const ha = -floorDepth(X(ix), X(iz)); return ha + u * (hd - ha) + v * (hb - ha); }
  const hc = -floorDepth(X(ix + 1), X(iz + 1));
  return hc + (1 - u) * (hb - hc) + (1 - v) * (hd - hc);
}

// What a squid sees behind it, for its camouflage.
const CAMO = { sand: C('#ead9a8'), stone: C('#7f8ea3'), deep: C('#3a4868'), ooze: C('#2a2f4c'), kelp: C('#4f9a4c'), coral: [C('#ff8f9a'), C('#ffb35c'), C('#c79bff')] };
const INK_RECHARGE = 14;   // left alone this long, a squid has its ink back
const ZIP_LEG = 6, ZIP_PAUSE = 1.6, ZIP_NOTICE = 0.4, BURY_NOTICE = 0.22;

export function createFish(scene, world, fx) {
  const fish = [];       // every live fish
  const groups = [];
  const meshes = [];
  const rest = {};       // seconds until another of a rare kind may turn up
  let spawnTick = 0, spawnCursor = 0;
  let rng = Math.random;

  for (const sp of SPECIES) {
    const parts = [];
    SHAPES[sp.id](parts, sp);
    const geo = merge(parts);
    const cap = sp.group * (sp.groups + 1) + 2 + (RESIDENT_ROOM[sp.id] || 0);
    const fxAttr = new THREE.InstancedBufferAttribute(new Float32Array(cap * 2), 2);
    fxAttr.setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute('aFx', fxAttr);
    const squid = sp.quirk === 'squid', glass = sp.quirk === 'glass';
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true, transparent: glass || squid, depthWrite: !glass });
    const glow = sp.glow || 0, wiggle = sp.wiggle ?? (sp.id === 'ribbon' ? 0.2 : sp.tier === 'L' ? 0.07 : 0.11);
    let camAttr = null, sqAttr = null;
    if (squid) {
      // A squid's own shader: a mantle that squeezes, arms that trail and sway, and a skin that can take the colour of what is
      // behind it and all but vanish, leaving its eyes and a shimmer along its outline.
      // aFx = (phase, fade in), aCam = (colour to match, how well matched 0..1), aSq = (alarm flash 0..1, jet squeeze 0..1)
      camAttr = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4); camAttr.setUsage(THREE.DynamicDrawUsage);
      sqAttr = new THREE.InstancedBufferAttribute(new Float32Array(cap * 2), 2); sqAttr.setUsage(THREE.DynamicDrawUsage);
      geo.setAttribute('aCam', camAttr); geo.setAttribute('aSq', sqAttr);
      mat.onBeforeCompile = (shader) => {
        shader.uniforms.uGlow = { value: glow };
        shader.uniforms.uFlashCol = { value: new THREE.Color(sp.accent) };
        shader.vertexShader = shader.vertexShader
          .replace('#include <common>', '#include <common>\nattribute vec2 aFx;\nattribute vec4 aCam;\nattribute vec2 aSq;\nattribute float aKeep;\nvarying float vAlpha;\nvarying float vRim;\nvarying vec4 vCam;\nvarying vec2 vSq;\nvarying float vKeep;\nvarying float vZ;\nvarying float vPh;')
          .replace('#include <begin_vertex>', `#include <begin_vertex>
            float man = 1.0 - smoothstep(-0.02, 0.14, position.z);
            float az = max(0.0, position.z - 0.19);
            transformed.xy *= 1.0 + man * (0.045 * sin(aFx.x * 1.3) - 0.2 * aSq.y);
            transformed.xy *= 1.0 + az * mix(2.3, -1.1, aSq.y);
            float loose = 1.0 - 0.75 * aSq.y;
            transformed.x += sin(aFx.x - position.z * 9.0) * az * 0.17 * loose;
            transformed.y += cos(aFx.x * 0.8 - position.z * 7.0) * az * 0.13 * loose;
            transformed.y += sin(aFx.x * 2.0 + position.z * 16.0) * smoothstep(0.1, 0.2, abs(position.x)) * man * 0.035;
            vAlpha = aFx.y; vCam = aCam; vSq = aSq; vKeep = aKeep; vZ = position.z; vPh = aFx.x;`)
          .replace('#include <project_vertex>', `#include <project_vertex>
            vRim = 1.0 - abs(dot(normalize(transformedNormal), normalize(-mvPosition.xyz)));
            vRim = vRim * vRim;`);
        shader.fragmentShader = shader.fragmentShader
          .replace('#include <common>', '#include <common>\nuniform float uGlow;\nuniform vec3 uFlashCol;\nvarying float vAlpha;\nvarying float vRim;\nvarying vec4 vCam;\nvarying vec2 vSq;\nvarying float vKeep;\nvarying float vZ;\nvarying float vPh;')
          .replace('#include <color_fragment>', `#include <color_fragment>
            float stripe = smoothstep(0.3, 0.7, 0.5 + 0.5 * sin(vZ * 24.0 - vPh * 5.0));       // alarm: bands of light run down the body
            diffuseColor.rgb = mix(diffuseColor.rgb, uFlashCol, vSq.x * stripe * (1.0 - step(0.9, vKeep)) * 0.85);
            float cam = vCam.a * (1.0 - vKeep);
            diffuseColor.rgb = mix(diffuseColor.rgb, vCam.rgb, cam * 0.94);
            float shimmer = 0.5 + 0.5 * sin(vPh * 2.3 + vZ * 30.0);
            float seen = mix(1.0, 0.05 + vRim * (0.16 + 0.3 * shimmer), cam);                    // matched: all but gone, save a shimmer at its edge
            seen = max(seen, vKeep * mix(1.0, 0.5, vCam.a));                                     // and its eyes
            diffuseColor.a *= seen * vAlpha;`)
          .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * (0.08 + vRim * 0.3 + (uGlow + vSq.x * 0.5) * (1.0 - vCam.a) + uGlow * vKeep * 0.6);');
      };
      mat.customProgramCacheKey = () => 'squid';
    } else {
      mat.onBeforeCompile = (shader) => {
        shader.uniforms.uGlow = { value: glow };
        shader.uniforms.uWiggle = { value: wiggle };
        shader.uniforms.uFlap = { value: sp.flap || 0 };     // a ray's wings beat up and down
        shader.uniforms.uWave = { value: sp.wave || 0 };     // a flatfish ripples from nose to tail
        shader.vertexShader = shader.vertexShader
          .replace('#include <common>', '#include <common>\nattribute vec2 aFx;\nuniform float uWiggle;\nuniform float uFlap;\nuniform float uWave;\nvarying float vAlpha;\nvarying float vRim;')
          .replace('#include <begin_vertex>', `#include <begin_vertex>
            float wz = 0.5 - position.z;
            transformed.x += sin(aFx.x - position.z * 5.0) * wz * wz * uWiggle;
            transformed.y += sin(aFx.x - position.z * 6.0) * wz * wz * uWave + sin(aFx.x - abs(position.x) * 5.0) * pow(abs(position.x) * 2.0, 1.6) * uFlap;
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
    }
    const mesh = new THREE.InstancedMesh(geo, mat, cap);
    mesh.count = 0;
    mesh.frustumCulled = false;
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    if (glass || squid) mesh.renderOrder = 3;
    scene.add(mesh);
    meshes.push({ mesh, fxAttr, camAttr, sqAttr, cap, triangles: geo.index.count / 3 });
  }

  const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3(), v4 = new THREE.Vector3();
  const eul = new THREE.Euler(0, 0, 0, 'YXZ');
  const solids = world.solids || null;
  const camFwd = new THREE.Vector3();
  let camCos = 0;
  const q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), m4 = new THREE.Matrix4(), scl = new THREE.Vector3();
  const cTmp = new THREE.Color(), cTmp2 = new THREE.Color();
  const emit = (type, f) => { if (api.onEvent) api.onEvent(type, f); };

  function countOf(sp) { let n = 0; for (const f of fish) if (f.sp === sp) n++; return n; }

  function makeGroup(sp, x, depth, z, n) {
    const g = { sp, anchor: new THREE.Vector3(x, -depth, z), home: new THREE.Vector3(x, -depth, z), dir: rng() * 6.28, members: [], scattered: false, turn: (rng() - 0.5) * 0.6 };
    const spread = 0.35 + Math.cbrt(n) * sp.size * 1.5;
    for (let i = 0; i < n; i++) {
      // what it weighs: most are small, a heavy one is rare, and a heavy one is drawn a little bigger
      const wk = Math.pow(rng(), 2.3), raw = sp.wMin + (sp.wMax - sp.wMin) * wk, unit = raw >= 10000 ? 50 : raw >= 1000 ? 5 : 1;
      const f = {
        sp, group: g, slot: i, band: sp.band, quest: null,
        pos: new THREE.Vector3(x + (rng() - 0.5) * spread * 2, -depth + (rng() - 0.5) * spread, z + (rng() - 0.5) * spread * 2),
        vel: new THREE.Vector3(), heading: new THREE.Vector3(Math.cos(g.dir), 0, Math.sin(g.dir)),
        off: new THREE.Vector3((rng() - 0.5) * 2, (rng() - 0.5) * 0.9, (rng() - 0.5) * 2).multiplyScalar(spread),
        state: 'calm', t: 0, phase: rng() * 6.28, wig: rng() * 6.28, w: Math.round(raw / unit) * unit, wk, scl: 0.86 + 0.36 * Math.pow(wk, 0.55), puff: 1, grow: 0,
        tags: 0, tagT: 0, immune: 0, alpha: sp.quirk === 'glass' ? 0.06 : 1,
        spread: 0, jinkT: 0, jinkSign: rng() < 0.5 ? -1 : 1, fleeT: 0, noHide: 0, hideSpot: null, spin: 0,
        origin: new THREE.Vector3(), trail: 0, dead: false, alarmT: 0,
      };
      if (sp.quirk === 'squid') Object.assign(f, { inks: sp.inks, camo: 1, flash: 0, pulse: 0, reveal: 0, litCd: 0, quietT: 0, camT: 0, camCol: new THREE.Color(), jetDir: new THREE.Vector3(0, 0, 1), jetSpeed: 0, jetSign: rng() < 0.5 ? -1 : 1 });
      if (sp.quirk === 'zip') f.dartDir = new THREE.Vector3();
      if (sp.quirk === 'squid') camoColour(f, f.camCol);
      g.members.push(f); fish.push(f);
    }
    if (sp.hug) g.hug = lerp(sp.hug[0], sp.hug[1], rng());
    if (sp.quirk === 'zip') { g.legT = ZIP_LEG * (0.5 + rng() * 0.5); g.pauseT = 0; }
    if (sp.quirk === 'glide') g.spot = g.anchor.clone();   // a ray keeps to its own patch of sand
    groups.push(g);
    return g;
  }

  // Open sand: clear of the bommies, reef patches and kelp.
  function openSand(x, z, margin) {
    for (const hb of world.habitats || []) if ((hb.x - x) ** 2 + (hb.z - z) ** 2 < (hb.r + margin) ** 2) return false;
    for (const fo of world.forests || []) if ((fo.x - x) ** 2 + (fo.z - z) ** 2 < (fo.r + margin) ** 2) return false;
    return true;
  }

  // The colour behind a squid: open water, the sea floor when it is close below, kelp, coral.
  function camoColour(f, out) {
    const depth = -f.pos.y, fd = floorDepth(f.pos.x, f.pos.z);
    waterColor(clamp(depth, 0, WORLD.maxDepth), out);
    const kF = 1 - sstep(1.5, 6, fd - depth);
    if (kF > 0) {
      cTmp.copy(CAMO.sand).lerp(CAMO.stone, sstep(13, 30, fd) * 0.8).lerp(CAMO.deep, sstep(30, 56, fd)).lerp(CAMO.ooze, sstep(62, 92, fd) * 0.8);
      out.lerp(cTmp, kF * 0.85);
    }
    const kK = world.kelpAround ? world.kelpAround(f.pos) : 0;
    if (kK > 0) out.lerp(CAMO.kelp, Math.min(1, kK * 1.5) * 0.8);
    let best = 0, tone = 0;
    for (const hb of world.habitats || []) {
      if (hb.kind === 'forest') continue;
      const d = Math.hypot(hb.x - f.pos.x, hb.z - f.pos.z), k = (1 - sstep(hb.r * 0.5, hb.r + 1.5, d)) * (1 - sstep(2, 7, Math.abs(f.pos.y - hb.y + 1.5)));
      if (k > best) { best = k; tone = Math.abs(Math.round(hb.x * 3 + hb.z * 7)) % 3; }
    }
    if (best > 0) out.lerp(CAMO.coral[tone], best * 0.75);
    return out;
  }

  // Try to place a school of `sp` somewhere around the diver.
  function trySpawn(sp, px, pz, heading, minD, maxD, arc = 2.5, nearDepth = null) {
    const cap = meshes[sp.index].cap - (RESIDENT_ROOM[sp.id] || 0);
    let free = 0;
    for (const f of fish) if (f.sp === sp && !f.group.cave) free++;
    if (free + sp.group > cap) return null;
    if (sp.place === 'vent') return spawnAtVent(sp, px, -(nearDepth ?? 60), pz);
    for (let k = 0; k < 6; k++) {
      const a = heading + (rng() - 0.5) * 2 * arc, d = lerp(minD, maxD, rng());
      let x = px + Math.sin(a) * d, z = pz + Math.cos(a) * d;
      // schools keep to what stands on the floor: a bommie, a patch of reef, the edge of a kelp forest
      if (!sp.place && k < 3 && world.habitats && rng() < 0.6) {
        let best = null, bd = 30 * 30;
        for (const hb of world.habitats) { const q = (hb.x - x) ** 2 + (hb.z - z) ** 2; if (q < bd && -hb.y + 2 > sp.band[0]) { bd = q; best = hb; } }
        if (best) { const a2 = rng() * 6.283, r2 = best.r * (0.5 + rng() * 0.6); x = best.x + Math.cos(a2) * r2; z = best.z + Math.sin(a2) * r2; if (Math.hypot(x - px, z - pz) < minD * 0.8) continue; }
      }
      if (Math.hypot(x, z) > WORLD.radius - 12) continue;
      const fd = floorDepth(x, z);
      let depth;
      if (sp.place === 'sand') {            // on, or just over, open sand at the right depth
        depth = fd - sp.hug[0];
        if (depth < sp.band[0] || depth > sp.band[1] || !openSand(x, z, sp.size + 2)) continue;
      } else if (sp.place === 'blue') {     // out in open water, well clear of the bottom
        const hi = Math.min(sp.band[1], fd - 7);
        if (hi < sp.band[0] + 2) continue;
        depth = lerp(sp.band[0] + 1, hi, rng());
      } else {
        let lo = sp.band[0], hi = Math.min(sp.band[1], fd - 0.9 - sp.size * 0.5);
        if (hi < lo + 0.4) continue;
        if (nearDepth !== null) {   // in deep water, the part of its band nearest the diver
          const a0 = Math.max(lo, nearDepth - 22), a1 = Math.min(hi, nearDepth + 22);
          if (a1 > a0) { lo = a0; hi = a1; } else lo = hi = clamp(nearDepth, lo, hi);
        }
        depth = lerp(lo, hi, rng());
        if (sp.hug) {               // (a squid keeps near the bottom, where there is something to look like)
          depth = fd - lerp(sp.hug[0], sp.hug[1], rng());
          if (depth < sp.band[0] || depth > sp.band[1]) continue;
        }
      }
      if (world.solids && world.solids.dist(x, -depth, z) < 2.5 + sp.size) continue;   // never inside rock or ice
      const n = sp.group > 2 ? Math.max(3, Math.round(sp.group * (0.75 + rng() * 0.35))) : sp.group;
      const g = makeGroup(sp, x, depth, z, Math.min(n, sp.group));
      if (sp.hug) { g.hug = fd - depth; if (sp.place === 'sand') for (const f of g.members) { f.pos.set(x, -depth, z); f.band = [sp.band[0] - 3, WORLD.maxDepth]; } }
      return g;
    }
    return null;
  }
  // The blind ones doze in the bubbles of a deep vent: a pair at the nearest vent that has none.
  function spawnAtVent(sp, px, py, pz) {
    let best = null, bd = 85 * 85;
    for (const vp of world.vents || []) {
      if (-vp.y < sp.band[0] || -vp.y > sp.band[1] + 2 || groups.some((g) => g.vent === vp)) continue;
      const d = (vp.x - px) ** 2 + (vp.z - pz) ** 2 + (vp.y - py) ** 2;
      if (d < bd && d > 18 * 18) { bd = d; best = vp; }
    }
    return best ? ventGroup(sp, best) : null;
  }
  function ventGroup(sp, vp) {
    const y = vp.y + 1.7;
    const g = makeGroup(sp, vp.x, -y, vp.z, sp.group);
    g.vent = vp; g.roam = 2.2; g.spot = new THREE.Vector3(vp.x, y, vp.z); g.band = [-y - 2.5, -y + 1.2];
    g.under = !!(world.inCave && world.inCave(g.spot, 0));
    for (const f of g.members) { f.band = g.band; f.off.multiplyScalar(0.55); f.pos.copy(g.spot).add(f.off); }
    return g;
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
  // (unless the chase ended over a bottom too shallow for its kind: then the old home stands, and it swims back to it)
  function settle(f) {
    const g = f.group;
    g.scattered = false;
    if (g.spot) { g.home.copy(g.spot); g.anchor.copy(g.spot); return; }
    if (!g.under && floorDepth(f.pos.x, f.pos.z) < f.band[0] + f.sp.size + 0.5) return;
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
  // Running up onto ground too shallow for its kind (`dir`, a unit vector, would take it there): veer off downhill instead.
  function downhill(f, dir) {
    if (f.group.under || floorDepth(f.pos.x + dir.x * 4, f.pos.z + dir.z * 4) >= f.band[0] + f.sp.size) return;
    const x = f.pos.x, z = f.pos.z, gx = floorDepth(x + 2, z) - floorDepth(x - 2, z), gz = floorDepth(x, z + 2) - floorDepth(x, z - 2), gl = Math.hypot(gx, gz);
    if (gl > 1e-3) { dir.x += (gx / gl) * 1.5; dir.z += (gz / gl) * 1.5; dir.normalize(); }
  }
  // Where a calm one that keeps to the bottom hovers: over the bottom right under it, unless the bottom there is outside its
  // kind's depths (a slope can fall away beside it), and then over the bottom under its school's middle.
  function overBottom(g, sp, out, lift) {
    const band = g.band || sp.band;
    let fd = floorDepth(out.x, out.z);
    if (fd < band[0] + g.hug - 0.5 || fd > band[1] + g.hug + 0.5) { out.x = g.home.x; out.z = g.home.z; fd = floorDepth(out.x, out.z); }
    out.y = -fd + g.hug + lift;
  }
  // A squid jets off backwards, mantle first: away from the diver and off to one side, left and right by turns.
  // While it has ink, it leaves a cloud where it was.
  function startJet(f, player, dist) {
    const sp = f.sp, spent = f.inks <= 0;
    v4.subVectors(f.pos, player.pos);
    const horiz = Math.hypot(v4.x, v4.z) || 1;
    f.jetDir.set(v4.x, clamp(v4.y, -0.25 * horiz, 0.25 * horiz), v4.z).normalize().applyAxisAngle(Y_AXIS, f.jetSign * 0.7);
    f.jetSign *= -1;
    const room = f.pos.y + floorDepth(f.pos.x, f.pos.z);            // metres of water under it
    if (room < 2.5 && !f.group.under) f.jetDir.y = Math.max(f.jetDir.y, 0.22);
    if (-f.pos.y < f.band[0] + 2) f.jetDir.y = Math.min(f.jetDir.y, -0.15);
    f.jetDir.normalize();
    downhill(f, f.jetDir);
    f.state = 'jet'; f.t = spent ? 0.38 : 0.5; f.jetSpeed = spent ? sp.tired : sp.sprint; f.pulse = 1; f.quietT = 0;
    if (!spent && dist < 12) {
      f.inks--;
      v4.multiplyScalar(-1 / (dist || 1));                           // toward the diver
      fx.ink(v3.copy(f.pos).addScaledVector(v4, sp.size * 0.5), v4, sp.inkSize, sp.glow ? 1 : 0);
      emit('ink', f);
    }
    emit('jet', f);
  }

  function removeFish(f) {
    f.dead = true;
    const g = f.group, i = g.members.indexOf(f);
    if (i >= 0) g.members.splice(i, 1);
  }

  const api = {
    species: SPECIES, fish, groups, meshes,
    onEvent: null,          // (type, fish): 'ink' a squid squirted, 'jet' it shot off, 'burst' a flatfish broke out of the sand
    setRandom(fn) { rng = fn; },

    reset() {
      fish.length = 0; groups.length = 0;
      for (const k in rest) rest[k] = 0;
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
      const f = api.spawnAt(id, x, depth, z, band);
      f.quest = id; f.scl = 1.15;
      return f;
    },
    // One of a species placed exactly (for the story, and for tests), or a school of n around that point. They stay until caught.
    // Returns the first of them.
    spawnAt(id, x, depth, z, band, n = 1) {
      const sp = SPECIES.find((s) => s.id === id);
      const g = makeGroup(sp, x, depth, z, n);
      g.keep = true;
      const f = g.members[0];
      if (n === 1) f.pos.set(x, -depth, z);
      // it stays where it was put, even when that is outside where its kind usually lives
      f.band = band || [Math.min(sp.band[0], depth - 4), Math.max(sp.band[1], depth + 4)];
      for (const m of g.members) m.band = f.band;
      if (sp.hug) g.hug = Math.max(0, floorDepth(x, z) - depth);
      if (sp.place === 'vent') { g.roam = 2.2; g.spot = g.anchor.clone(); g.band = f.band = [depth - 2.5, depth + 2.5]; g.under = !!(world.inCave && world.inCave(g.spot, 0)); f.off.multiplyScalar(0.5); }
      return f;
    },

    catchFish(f) { removeFish(f); if (f.sp.rest && !f.quest) rest[f.sp.id] = f.sp.rest; },

    // A dash connected with a big fish. Returns true when that was the last tag.
    tagFish(f, player) {
      f.tags++; f.tagT = TAG_RESET; f.immune = 0.7;
      if (f.tags >= TAGS_NEEDED) return true;
      f.state = 'bolt'; f.t = BOLT_TIME; f.spread = (rng() - 0.5) * 1.2; f.origin.copy(f.pos);
      return false;
    },
    dizzy(f, seconds) {
      if (f.dead || f.state === 'hide') return;
      if (f.sp.quirk === 'squid' && (f.state === 'jet' || f.state === 'alarm')) return;   // already gone
      f.state = 'dizzy'; f.t = seconds; f.spin = 0;
    },
    // Can a dash catch this one right now? A squid slips away while it is squaring up to jet, and while it jets.
    catchable(f) { return !(f.sp.quirk === 'squid' && (f.state === 'alarm' || f.state === 'jet')); },

    // A bubble ring passed: fish near it stop and stare. Returns how many.
    stareAt(point, radius) {
      let n = 0;
      for (const f of fish) {
        if (f.dead || f.state === 'stare') continue;
        if (f.pos.distanceToSquared(point) > radius * radius) continue;
        if (f.sp.quirk === 'squid') { if (f.state === 'jet') continue; f.reveal = 1; f.quietT = 0; }   // it forgets to hide
        if (f.state === 'dart') continue;
        f.state = 'stare'; f.t = f.sp.stareT; f.hideSpot = null; f.noHide = 6; f.alarmT = 0; n++;
      }
      return n;
    },

    // Pick what the dash and the bubble aim at.
    findLock(origin, fwd, current, range, coneDeg) {
      const cosCone = Math.cos((coneDeg * Math.PI) / 180), cosKeep = Math.cos(((coneDeg + 12) * Math.PI) / 180);
      let best = null, bestScore = Infinity, curScore = Infinity;
      for (const f of fish) {
        if (f.dead || f.alpha < 0.3 || f.grow < 0.5) continue;
        if (f.camo > 0.5) continue;        // a squid that matches what is behind it is not pointed out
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
      for (const k in rest) rest[k] = Math.max(0, rest[k] - dt);
      spawnTick -= dt;
      if (spawnTick <= 0) {
        spawnTick = 0.22;
        const sp = SPECIES[spawnCursor++ % SPECIES.length];
        const depth = -player.pos.y;
        let near = 0;
        for (const g of groups) if (g.sp === sp && !g.keep) near++;
        // only what lives within reach of this depth: the shallows stay stocked up top, the abyss down below
        const inReach = sp.band[0] < depth + NEAR_ABOVE_BELOW && sp.band[1] > depth - NEAR_ABOVE_BELOW;
        if (inReach && near < sp.groups && !(rest[sp.id] > 0)) {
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
        if (sp.quirk === 'bury') continue;                 // it lies where it lies
        if (sp.quirk === 'zip') {
          // straight legs, up and down the same line: a hover at each end, then back the way they came
          const darting = g.members.some((m) => m.state === 'dart');
          if (g.pauseT > 0 && !darting) { g.pauseT -= dt; continue; }
          const v = darting ? sp.sprint : sp.cruise, cx = Math.cos(g.dir), cz = Math.sin(g.dir);
          const ax = g.home.x + cx * 7, az = g.home.z + cz * 7;
          const blocked = Math.hypot(ax, az) > WORLD.radius - 10 || floorDepth(ax, az) < -g.home.y + 3 || (solids && solids.dist(ax, g.home.y, az) < 3);
          g.legT -= dt;
          if (darting) { if (!blocked) { g.home.x += cx * v * dt; g.home.z += cz * v * dt; } g.pauseT = 0; g.legT = Math.max(g.legT, 2); continue; }
          if (blocked || g.legT <= 0) { g.dir += Math.PI; g.pauseT = ZIP_PAUSE; g.legT = ZIP_LEG; continue; }
          g.home.x += cx * v * dt; g.home.z += cz * v * dt;
          continue;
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
        const sp2 = sp.cruise * 0.6, nx = g.home.x + Math.cos(g.dir) * sp2 * dt, nz = g.home.z + Math.sin(g.dir) * sp2 * dt;
        // a school keeps over a bottom that suits it: it turns back rather than drift up onto shallower ground than its kind
        // lives at (or, for the ones that keep near the bottom, out over deeper water than that)
        let turnBack = false;
        if (!g.under) {
          const lim0 = band[0] + (g.hug ?? sp.size + 1), lim1 = g.hug != null ? band[1] + g.hug : Infinity, fdN = floorDepth(nx, nz);
          if (fdN < lim0 || fdN > lim1) { const fdC = floorDepth(g.home.x, g.home.z); turnBack = (fdN < lim0 && fdN < fdC) || (fdN > lim1 && fdN > fdC); }
        }
        if (turnBack) g.dir += Math.PI;
        else { g.home.x = nx; g.home.z = nz; }
        const fy = -floorDepth(g.home.x, g.home.z) + 1 + sp.size;
        if (g.hug != null && !g.under) g.home.y = clamp(-floorDepth(g.home.x, g.home.z) + g.hug, -band[1], -band[0]);   // over the bottom, wherever the bottom goes
        else g.home.y = clamp(g.anchor.y + Math.sin(time * 0.25 + g.anchor.z) * 1.2, Math.max(fy, -band[1]), Math.max(fy, -band[0]));
      }

      // ---- each fish ----
      for (const m of meshes) m.n = 0;
      for (let i = fish.length - 1; i >= 0; i--) {
        const f = fish[i];
        if (f.dead) { fish[i] = fish[fish.length - 1]; fish.pop(); continue; }
        const sp = f.sp, g = f.group, quirk = sp.quirk;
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
        const squid = quirk === 'squid';

        if (squid && f.state !== 'stare' && f.state !== 'dizzy') {
          // ---- a squid: hover, square up, jet, glide ----
          f.quietT += dt;
          if (f.state === 'calm') {
            // glide, pulse, glide: a soft squeeze of the mantle every couple of seconds
            const a = time * 0.35 + f.phase, c = Math.cos(a * 0.6), s = Math.sin(a * 0.6);
            v3.set(g.home.x + f.off.x * c - f.off.z * s, g.home.y + f.off.y * 0.5 + Math.sin(a) * 0.25, g.home.z + f.off.x * s + f.off.z * c);
            if (g.hug != null && !g.under) overBottom(g, sp, v3, f.off.y * 0.3 + Math.sin(a) * 0.25);
            want.subVectors(v3, f.pos);
            const d = want.length(), beat = Math.max(0, Math.sin(time * 2.2 + f.phase)) ** 3;
            speed = clamp(d * 0.8, 0.12, sp.cruise * 1.5) * (0.3 + 1.6 * beat);
            if (d > 0.001) want.multiplyScalar(1 / d);
            f.pulse = lerp(f.pulse, beat * 0.55, damp(8, dt));
            const behind = dist > 0.01 && f.heading.dot(v1) / dist > 0.7;
            if (!player.ghost && (dist < sp.aware * (behind ? 0.6 : 1) || (player.dashing && dist < sp.aware * 1.35))) { f.state = 'alarm'; f.t = 0.34; f.quietT = 0; }
            else if (f.quietT > INK_RECHARGE) f.inks = sp.inks;      // left alone: its ink comes back
          } else if (f.state === 'alarm') {
            // caught out: it turns its arms to the diver, spreads them, and flashes
            f.t -= dt; speed = 0; rate = 6;
            face = dist > 0.01 ? v3.copy(v1).multiplyScalar(-1 / dist) : null;
            f.pulse = lerp(f.pulse, 0, damp(10, dt));
            if (f.t <= 0) startJet(f, player, dist);
          } else {
            // jet: a hard squeeze and it is gone; glide: it coasts, arms trailing, and this is when a dash can take it
            f.t -= dt;
            want.copy(f.jetDir); face = v3.copy(f.jetDir).multiplyScalar(-1);
            if (f.state === 'jet') { speed = f.jetSpeed; rate = 16; f.pulse = lerp(f.pulse, 1, damp(20, dt)); if (f.t <= 0) { f.state = 'glide'; f.t = f.inks <= 0 ? 2.0 : 1.4; } }
            else {
              speed = 0.9; rate = 5; f.pulse = lerp(f.pulse, 0.45, damp(3, dt));
              if (f.t <= 0) {
                if (!player.ghost && dist < sp.aware * 1.1) { f.state = 'alarm'; f.t = 0.2; }
                else { f.state = 'calm'; settle(f); }
              }
            }
          }
        } else if (quirk === 'bury' && f.state === 'calm') {
          // ---- a flatfish under the sand: it lies still until the diver is nearly on it ----
          speed = 0; rate = 10;
          if (!player.ghost && (dist < sp.aware || (player.dashing && dist < sp.aware * 1.3))) {
            f.alarmT += dt;
            if (f.alarmT > BURY_NOTICE) {
              f.alarmT = 0; f.state = 'flee'; f.t = sp.sprintT; f.fleeT = 0; f.origin.copy(f.pos); f.spread = f.jinkSign * 0.5;
              fx.spark(f.pos, 9, 0xe6d3a0, 2.2); emit('burst', f);
            }
          } else f.alarmT = Math.max(0, f.alarmT - dt);
        } else if (quirk === 'zip' && (f.state === 'calm' || f.state === 'dart')) {
          // ---- needles in a line: they hold their line, notice late, and go like arrows ----
          const cx = Math.cos(g.dir), cz = Math.sin(g.dir);
          if (f.state === 'dart') {
            f.t -= dt; want.copy(f.dartDir); speed = sp.sprint; rate = 10;
            if (f.t <= 0) { f.state = 'calm'; f.alarmT = 0; }
          } else {
            const back = f.slot * 1.15, side = (f.slot % 2 ? 0.4 : -0.4);
            v3.set(g.home.x - cx * back - cz * side, g.home.y + Math.sin(time * 0.9 + f.phase) * 0.12 + (f.slot % 3 - 1) * 0.25, g.home.z - cz * back + cx * side);
            want.subVectors(v3, f.pos);
            const d = want.length();
            speed = clamp(d * 1.6, 0.15, sp.cruise * 1.5); rate = 5;
            if (d > 0.001) want.multiplyScalar(1 / d);
            if (g.pauseT > 0) face = v3.set(cx, 0, cz);
            if (!player.ghost && (dist < sp.aware || (player.dashing && dist < sp.aware * 1.25))) {
              f.alarmT += dt;
              if (f.alarmT > ZIP_NOTICE) for (const m of g.members) { if (m.state !== 'calm') continue; m.state = 'dart'; m.t = 1.0; m.alarmT = 0; m.dartDir.set(cx, 0, cz); }
            } else f.alarmT = Math.max(0, f.alarmT - dt * 0.5);
          }
        } else if (f.state === 'calm') {
          const a = time * 0.35 + f.phase, c = Math.cos(a * 0.6), s = Math.sin(a * 0.6);
          v3.set(g.home.x + f.off.x * c - f.off.z * s, g.home.y + f.off.y + Math.sin(a) * 0.25, g.home.z + f.off.x * s + f.off.z * c);
          if (g.hug != null && !g.under && !g.vent) overBottom(g, sp, v3, f.off.y * 0.15 + Math.sin(a) * 0.2);
          else if (sp.group <= 2 && !g.under && floorDepth(v3.x, v3.z) < (g.band || sp.band)[0] + sp.size) { v3.x = g.home.x; v3.z = g.home.z; }   // (a big loner's wide circle must not take it up a slope, out of its depths)
          want.subVectors(v3, f.pos);
          const d = want.length();
          speed = clamp(d * 1.3, 0.4, sp.cruise * 2.2);
          if (d > 0.001) want.multiplyScalar(1 / d);
          if (quirk === 'blind') {
            // it cannot see the diver: it feels a dash, or fast water, or a bump on the nose
            if (!player.ghost && ((dist < sp.sense && (player.dashing || player.vel.lengthSq() > sp.feel * sp.feel)) || dist < 1.2)) {
              startle(f, player, true);
              // the rush of a dash reaches it before the diver does: it darts off to one side, so a dash from far off finds only
              // water, and one from close up (there is no time to dodge) still lands
              if (player.dashing) for (const m of g.members) if (m.state === 'flee') { m.spread = m.jinkSign * 1.35; m.jinkSign *= -1; }
            }
          } else {
            // notice the diver: half as far when approached from behind
            const behind = dist > 0.01 && f.heading.dot(v1) / dist > 0.7;
            const aware = sp.aware * (behind ? 0.5 : 1) * (player.dashing ? 1.25 : 1);
            if (dist < aware && !player.ghost) startle(f, player, player.dashing);
          }
        } else if (f.state === 'flee' || f.state === 'tired' || f.state === 'bolt') {
          f.t -= dt; f.fleeT += dt;
          const horiz = Math.hypot(v1.x, v1.z) || 1;
          want.set(v1.x, clamp(v1.y, -0.2 * horiz, 0.2 * horiz), v1.z);
          if (quirk === 'comet') want.y = -0.55 * horiz;
          let yawOff = f.spread;
          if ((quirk === 'zigzag' || (quirk === 'jink' && f.state !== 'tired'))) {
            f.jinkT -= dt;
            if (f.jinkT <= 0) { f.jinkSign *= -1; f.jinkT = quirk === 'zigzag' ? 0.5 : 0.7; }
            yawOff += f.jinkSign * (quirk === 'zigzag' ? 0.78 : 1.22) * 0.5;
          }
          want.normalize().applyAxisAngle(Y_AXIS, yawOff);
          if (quirk === 'arc') {            // curve back to where the chase began
            const k = clamp(f.fleeT / (sp.sprintT + sp.tiredT), 0, 1);
            v3.subVectors(f.origin, f.pos); v3.y *= 0.3;
            if (v3.lengthSq() > 1) want.lerp(v3.normalize(), k * k * 0.9).normalize();
          }
          if (quirk === 'home' || quirk === 'blind') {   // a grouper loops back to its rock, a dozer to its vent
            v3.subVectors(g.anchor, f.pos);
            const reach = quirk === 'home' ? 14 : 6, far = clamp((v3.length() - reach) / reach, 0, 0.75);
            if (far > 0) want.lerp(v3.normalize(), far).normalize();
          }
          if (quirk === 'glide') {          // a ray runs round its patch of sand, always the same way round
            v3.set(f.pos.x - g.anchor.x, 0, f.pos.z - g.anchor.z);
            const r = v3.length() || 1, pull = clamp((15 - r) * 0.14, -0.9, 0.9);
            want.set((-v3.z * f.jinkSign + v3.x * pull) / r, 0, (v3.x * f.jinkSign + v3.z * pull) / r).normalize();
          }
          if (quirk === 'bury') want.setY(0).normalize();
          else if (quirk !== 'glide') downhill(f, want);
          speed = f.state === 'bolt' ? BOLT_SPEED : f.state === 'flee' ? sp.sprint : sp.tired;
          rate = 7;
          if (f.t <= 0) {
            if (f.state === 'flee' || f.state === 'bolt') { f.state = f.state === 'bolt' ? 'flee' : 'tired'; f.t = f.state === 'flee' ? sp.sprintT : sp.tiredT; if (f.state === 'tired') fx.puff(f.pos, 3, sp.size); }
            else if (dist < sp.aware) { f.state = 'flee'; f.t = sp.sprintT; f.fleeT = 0; f.origin.copy(f.pos); }
            else {
              f.state = 'calm';
              if (g.scattered || quirk === 'bury') settle(f);
              if (quirk === 'bury') fx.spark(f.pos, 5, 0xe6d3a0, 1.2);     // a flick of sand as it digs back in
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
          if (squid) f.pulse = lerp(f.pulse, 0.15, damp(5, dt));
          if (f.t <= 0) {
            if (squid) { if (dist < sp.aware * 1.2 && !player.ghost) { f.state = 'alarm'; f.t = 0.3; } else { f.state = 'calm'; settle(f); } }
            else if (quirk === 'zip') { f.state = 'calm'; f.alarmT = 0; }
            else if (dist < sp.aware * 1.3) { f.state = 'flee'; f.t = sp.sprintT; f.fleeT = 0; f.origin.copy(f.pos); f.spread = (rng() - 0.5); }
            else { f.state = 'calm'; if (g.scattered || quirk === 'bury') settle(f); }
          }
        }

        // steer: stay inside the reef, the depth band and above the floor
        const r = Math.hypot(f.pos.x, f.pos.z);
        if (r > WORLD.radius - 6 && speed > 0) { want.x -= (f.pos.x / r) * 1.5; want.z -= (f.pos.z / r) * 1.5; want.normalize(); }
        if (quirk === 'glide' && speed > 0) want.y = clamp((-floorDepth(f.pos.x, f.pos.z) + g.hug - f.pos.y) * 0.5, -0.6, 0.6);   // a ray follows the bottom
        f.vel.lerp(want.multiplyScalar(speed), damp(rate, dt));
        f.pos.addScaledVector(f.vel, dt);
        if (quirk === 'bury') {
          // on the sand when it lies still, skimming just over it when it runs
          const lying = f.state === 'calm' || f.state === 'stare' || f.state === 'dizzy';
          f.pos.y = lerp(f.pos.y, drawnFloorY(f.pos.x, f.pos.z) + (lying ? 0.035 : 0.5), damp(lying ? 5 : 9, dt));
          if (solids) solids.push(f.pos, 0.3, f.vel);
        } else {
          const floorTop = g.under ? -1e9 : -floorDepth(f.pos.x, f.pos.z) + 0.35 + sp.size * 0.35;   // (cave fish live under the sea floor)
          const top = -f.band[0], bottom = Math.max(-f.band[1], floorTop);
          if (f.pos.y > top) { f.pos.y = lerp(f.pos.y, top, damp(6, dt)); if (f.vel.y > 0) f.vel.y = 0; }
          if (f.pos.y < bottom) { f.pos.y = lerp(f.pos.y, bottom, damp(10, dt)); if (f.vel.y < 0) f.vel.y = 0; }
          if (f.pos.y < floorTop - 0.3) f.pos.y = floorTop - 0.3;
          if (solids) {
            solids.push(f.pos, 0.3 + sp.size * 0.35, f.vel);   // cave walls and ice are solid to fish too
            if (f.pos.y < floorTop - 0.3) f.pos.y = floorTop - 0.3;   // (and a rock must not shove one down through the sand)
          }
        }

        // look where it's going
        const sp1 = f.vel.length();
        if (face) f.heading.lerp(face, damp(squid ? 9 : 6, dt)).normalize();
        else if (sp1 > 0.25) f.heading.lerp(v3.copy(f.vel).multiplyScalar(1 / sp1), damp(squid ? 3 : 9, dt)).normalize();
        f.wig += squid ? dt * 3.2 : dt * (3.5 + sp1 * 2.6) * (sp.tier === 'L' ? 0.6 : 1) * (quirk === 'bury' && sp1 < 0.3 ? 0 : 1);

        // quirks that show
        const puffTo = quirk === 'puff' && (f.state === 'tired' || f.state === 'stare' || f.state === 'dizzy') ? 2 : 1;
        f.puff = lerp(f.puff, puffTo, damp(5, dt));
        if (quirk === 'glass') {
          let seen = 0.06;
          if (player.lampOn) {
            v3.subVectors(f.pos, player.pos);
            const d = v3.length();
            if (d < 25 && v3.dot(player.fwd) / (d || 1) > 0.85) seen = 0.9;
          }
          if (f.state === 'stare' || f.state === 'dizzy') seen = Math.max(seen, 0.7);
          f.alpha = lerp(f.alpha, seen, damp(5, dt));
        }
        if (squid) {
          // camouflage: matched and all but gone when calm; the headlamp startles it out of it for a moment (and it never quite
          // settles while the beam is on it); alarm, a jet, a bubble ring and a daze strip it altogether
          let lit = false;
          if (player.lampOn && dist < 17 && v1.dot(player.fwd) / (dist || 1) > 0.9) {
            lit = true;
            if (f.litCd <= 0) f.reveal = 1;
            f.litCd = 3;
          } else f.litCd = Math.max(0, f.litCd - dt);
          f.reveal = Math.max(0, f.reveal - dt * 0.55);
          const calm = f.state === 'calm';
          const camoTo = calm ? 1 - Math.max(f.reveal, lit ? 0.3 : 0) : 0;
          f.camo = lerp(f.camo, camoTo, damp(camoTo < f.camo ? 9 : 1.1, dt));
          const flashTo = f.state === 'alarm' || f.state === 'jet' ? 1 : f.state === 'glide' ? (f.inks > 0 ? 0.6 : 0.2) : 0;
          f.flash = lerp(f.flash, flashTo, damp(flashTo > f.flash ? 18 : 3, dt));
          f.camT -= dt;
          if (f.camT <= 0) { f.camT = 0.35; camoColour(f, cTmp2); f.camCol.lerp(cTmp2, 0.5); }
        }
        if (quirk === 'comet' && sp1 > 4) {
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
          if (quirk === 'bury' && f.vel.lengthSq() < 4) {   // lying on the sand, it lies the way the sand slopes
            const x = f.pos.x, z = f.pos.z;
            v3.set((drawnFloorY(x - 0.4, z) - drawnFloorY(x + 0.4, z)) / 0.8, 1, (drawnFloorY(x, z - 0.4) - drawnFloorY(x, z + 0.4)) / 0.8).normalize();
            q.premultiply(q2.setFromUnitVectors(Y_AXIS, v3));
          }
          if (f.state === 'dizzy') q.multiply(q2.setFromAxisAngle(Y_AXIS, f.spin));
          const s = sp.size * f.scl * f.puff * (0.2 + 0.8 * f.grow) * (f.state === 'hide' ? 0.8 : 1);
          m4.compose(f.pos, q, scl.set(s, s, s));
          md.mesh.setMatrixAt(md.n, m4);
          md.fxAttr.setXY(md.n, f.wig, f.alpha * Math.min(1, f.grow * 1.5));
          if (squid) { md.camAttr.setXYZW(md.n, f.camCol.r, f.camCol.g, f.camCol.b, f.camo); md.sqAttr.setXY(md.n, f.flash, f.pulse); }
          md.n++;
        }
      }
      for (const md of meshes) {
        md.mesh.count = md.n;
        md.mesh.instanceMatrix.needsUpdate = true;
        md.fxAttr.needsUpdate = true;
        if (md.camAttr) { md.camAttr.needsUpdate = true; md.sqAttr.needsUpdate = true; }
      }
    },
  };
  return api;
}
