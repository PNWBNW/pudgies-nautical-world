// The ranch folk of Waterville (build-plan part 4; docs/CHAPTER3.md "Characters", "Arriving at Waterville"): Ma Hattie
// on the pier, Dusty in the Wet Barn (by its air pocket), Hollis and the kids on Saddle Key's porch, and three riders
// out training on set loops (Sunny, Rosa, Little Abe). Barnaby and Jinx are built too and wait, hidden, for mending
// day and the derby. They are the same species as you: each is the player's own pudgy penguin (js/penguin.js
// createPenguin), stood up, sat in a saddle or in Hollis's rocking chair, baked once into two meshes (its own skin, and
// one vertex-coloured mesh for beak, eyes, feet, hat, bandana and what they carry), with a cowboy hat in their colours
// and a bandana; see "the body" below. Nothing is added to the scene after the page has loaded, and there are no lights.
//   createCowboys(C) -> { begin, end, update, folk, riders, where(id), place(id, spot|null), setIdle(id, kind),
//                         setMount(id, h|null), TUNE }
// Each of them is a row in js/talk.js's table (TALK within 6 m, a speech mark over the hat); what they say is
// js/ch3story.js's. A rider whose card is open reins in alongside you; talking never moves you or the camera.
import * as THREE from '../vendor/three.module.min.js';
import { mergeColored, clamp, damp, lerp } from './util.js';
import { createPenguin, LOOKS } from './penguin.js';

const TAU = Math.PI * 2;

// ---------- the body: the player's own pudgy penguin (js/penguin.js), baked ----------
// The folk are the same species as you: each is built from createPenguin(), stood up (or sat in a saddle or a chair),
// and baked, so it has exactly the hero's egg, face and belly. Two pieces each, both moved as a whole:
//   the skin: the penguin's own skin mesh, untouched in its own space (its white face-and-belly is painted by the
//     penguin's skin shader from that space, so it keeps its crisp widow's-peak face flowing into the belly and its
//     self-lit white), with the flippers merged in; a copy of the penguin's skin material per person (their colour;
//     one shader program for all, the player's). Far off, half the rings of the same surface (a quarter of the
//     triangles; the same vertices).
//   the rest: beak, eyes, feet, the hat (in their colours), bandana and whatever they carry, ONE merged vertex-coloured
//     mesh in one material shared by all the folk (a per-vertex lift, as the penguin's beak, feet and hat glow).
// Unit: one penguin tall from the soles to the crown (hat on top), facing +z; standing, the soles are at y 0; sat, the
// underside is (a rider on the saddle, Hollis on his chair's seat).
const LEAN_BACK = 0.05;                   // a little proud, as the player stands up to tread water
const HAT_KEY = [0xff0000, 0x00ff00, 0x0000ff];   // brim, crown, band while baking: swapped for each person's colours
const FAR = 12;                           // metres from the camera: past this the skin is the half-ring one
const _m = new THREE.Matrix4(), _m2 = new THREE.Matrix4(), _v = new THREE.Vector3(), _col = new THREE.Color();
const shownIn = (o) => { for (let q = o; q; q = q.parent) if (!q.visible) return false; return true; };
const liftOf = (m) => (m.isMeshBasicMaterial ? 1 : m.isMeshLambertMaterial ? 0.3 : clamp(m.emissiveIntensity ?? 0, 0, 0.7));

// a penguin in a pose, its root at the origin: 'stand' (on its feet), 'sit' (in a saddle: penguin.update's ride)
function posed(pose) {
  const p = createPenguin({ ...LOOKS.ranchHand, color: 0x808080, tuft: false, satchel: false, outfit: 'none', hatOn: true,
    hat: { brim: HAT_KEY[0], crown: HAT_KEY[1], band: HAT_KEY[2], shells: false, scale: 1.06 } });
  p.root.rotation.set(-Math.PI / 2 + LEAN_BACK, 0, 0);
  for (let i = 0; i < 150; i++) p.update(1 / 60, pose === 'sit' ? { ride: 1 } : {});
  p.body.rotation.set(0, 0, 0);   // (no waddle caught in the picture)
  p.root.updateMatrixWorld(true);
  return p;
}
// the meshes that show, sorted: the skin, the flippers (the plain skin), and the rest
function sortOut(p) {
  let skin = null; const flips = [], rest = [];
  p.root.traverse((o) => {
    if (!o.isMesh || !shownIn(o)) return;
    if (o.userData.eggRatio) skin = o;
    else if (o.material.customProgramCacheKey?.() === 'pg-skin4-plain') flips.push(o);
    else rest.push(o);
  });
  return { skin, flips, rest };
}
// the unit space of the standing penguin: K metres per root unit, soles at 0 (for 'sit', the same K, the underside at 0)
function unitOf(p, sit) {
  const { skin, rest } = sortOut(p);
  let lo = 1e9, hi = -1e9, slo = 1e9;
  const scan = (o, f) => { const a = o.geometry.attributes.position; for (let i = 0; i < a.count; i++) { _v.fromBufferAttribute(a, i).applyMatrix4(o.matrixWorld); f(_v.y); } };
  scan(skin, (y) => { hi = Math.max(hi, y); slo = Math.min(slo, y); lo = Math.min(lo, y); });
  for (const o of rest) if (!o.material.isMeshLambertMaterial) scan(o, (y) => { lo = Math.min(lo, y); });   // (feet; not the hat)
  return { k: 1 / (hi - lo), lo: sit ? slo : lo };
}
// bake one pose: { skinGeo (skin space, flippers in), full/half index, skinMat (the template), skinM (skin -> unit),
// rest { pos, nor, col, lift, hat (0..2 brim/crown/band, -1) }, hatAt (unit), probe {...} }
function bake(p, U) {
  const N = new THREE.Matrix4().makeScale(U.k, U.k, U.k).multiply(_m.makeTranslation(0, -U.lo, 0));
  const { skin, flips, rest } = sortOut(p);
  const out = { skinMat: skin.material, skinM: new THREE.Matrix4().multiplyMatrices(N, skin.matrixWorld) };
  // the skin and the flippers, in the skin's own space
  const inv = new THREE.Matrix4().copy(skin.matrixWorld).invert();
  const sg = skin.geometry, nSkin = sg.attributes.position.count;
  const pos = Array.from(sg.attributes.position.array), nor = Array.from(sg.attributes.normal.array), full = Array.from(sg.index.array);
  const flipIdx = [], tips = [];
  for (const f of flips) {
    const g = f.geometry.clone().applyMatrix4(_m2.multiplyMatrices(inv, f.matrixWorld)), base = pos.length / 3;
    pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array);
    for (const i of g.index.array) flipIdx.push(i + base);
    // its tip, in unit space: the point furthest from the shoulder
    const sh = new THREE.Vector3().setFromMatrixPosition(f.parent.matrixWorld).applyMatrix4(N);
    let best = null, bd = -1; const a = f.geometry.attributes.position;
    for (let i = 0; i < a.count; i++) { _v.fromBufferAttribute(a, i).applyMatrix4(f.matrixWorld).applyMatrix4(N); const d = _v.distanceToSquared(sh); if (d > bd) { bd = d; best = _v.clone(); } }
    tips.push(best);
    g.dispose();
  }
  // half the rings: the skin is a (61 x 49) grid of the egg's surface (penguin.js grid(60, 48)); every other row and
  // column of it is the same surface, coarser
  let half = null;
  const NU = 60, NV = 48, W = NV + 1;
  if (nSkin === (NU + 1) * W) {
    half = [];
    const flip = full[1] !== full[0] + 1;
    for (let i = 0; i < NU; i += 2) for (let j = 0; j < NV; j += 2) {
      const a0 = i * W + j, b0 = a0 + 2 * W, d0 = a0 + 2, e0 = b0 + 2;
      if (flip) half.push(a0, b0, d0, d0, b0, e0); else half.push(a0, d0, b0, d0, e0, b0);
    }
    half.push(...flipIdx);
  }
  full.push(...flipIdx);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  out.full = full; out.half = half || full; out.skinPos = geo.attributes.position; out.skinNor = geo.attributes.normal;
  // everything else, in unit space, its colours baked (the hat's marked by its key colours)
  const R = { pos: [], nor: [], col: [], lift: [], hat: [] }, keys = HAT_KEY.map((h) => new THREE.Color(h));
  const eyes = [[], []], beak = []; let hatAt = null;
  for (const o of rest) {
    const g = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(_m2.multiplyMatrices(N, o.matrixWorld));
    const P = g.attributes.position, Nn = g.attributes.normal, C0 = g.attributes.color, m = o.material, lift = liftOf(m);
    const isHat = m.isMeshLambertMaterial, isEye = m.color && m.color.getHex() === 0x10131f, isBeak = !!m.vertexColors && m.isMeshStandardMaterial;
    if (isHat) hatAt = new THREE.Vector3().setFromMatrixPosition(o.matrixWorld).applyMatrix4(N);
    for (let i = 0; i < P.count; i++) {
      R.pos.push(P.getX(i), P.getY(i), P.getZ(i)); R.nor.push(Nn.getX(i), Nn.getY(i), Nn.getZ(i));
      if (C0) _col.fromBufferAttribute(C0, i); else _col.copy(m.color);
      if (m.vertexColors && C0 && m.color) _col.multiply(m.color);
      R.col.push(_col.r, _col.g, _col.b); R.lift.push(lift);
      let hk = -1; if (isHat) for (let k = 0; k < 3; k++) if (Math.abs(_col.r - keys[k].r) + Math.abs(_col.g - keys[k].g) + Math.abs(_col.b - keys[k].b) < 0.02) hk = k;
      R.hat.push(hk);
      if (isEye) eyes[P.getX(i) > 0 ? 1 : 0].push(new THREE.Vector3(P.getX(i), P.getY(i), P.getZ(i)));
      if (isBeak) beak.push(new THREE.Vector3(P.getX(i), P.getY(i), P.getZ(i)));
    }
    g.dispose();
  }
  out.rest = R; out.hatAt = hatAt || new THREE.Vector3(0, 1, 0);
  // where things are, for what the folk wear and carry: the eyes, the beak, the flipper tips, the heels, and the skin's
  // radius round the vertical axis at any height (a = 0 to the front)
  const box = (vs) => new THREE.Box3().setFromPoints(vs.length ? vs : [new THREE.Vector3()]);
  const S = []; { const a = out.skinPos; for (let i = 0; i < nSkin; i++) S.push(_v.fromBufferAttribute(a, i).applyMatrix4(out.skinM).clone()); }
  const sb = box(S);
  const rAt = (a, y) => {
    let r = 0;
    for (const q of S) {
      if (Math.abs(q.y - y) > 0.03) continue;
      let d = Math.atan2(q.x, q.z) - a; d -= Math.round(d / TAU) * TAU;
      if (Math.abs(d) < 0.16) r = Math.max(r, Math.hypot(q.x, q.z));
    }
    return r || Math.max(sb.max.x, sb.max.z) * 0.8;
  };
  const eb = eyes.map(box), bb = box(beak);
  out.probe = {
    eyes: eb.map((b) => ({ c: b.getCenter(new THREE.Vector3()), rx: (b.max.x - b.min.x) / 2, ry: (b.max.y - b.min.y) / 2 })),
    beak: { c: bb.getCenter(new THREE.Vector3()), lo: bb.min.y, front: bb.max.z, w: (bb.max.x - bb.min.x) / 2 },
    tips: tips.sort((p0, p1) => p0.x - p1.x),
    width: sb.max.x, back: sb.min.z, front: sb.max.z, under: sb.min.y, top: sb.max.y, rAt,
  };
  return out;
}
let BAKED = null;   // { stand, wave, sit }: baked once, the first time the folk are made
function bakeAll() {
  if (BAKED) return BAKED;
  const st = posed('stand'), U = unitOf(st, false), si = posed('sit'), Us = { k: U.k, lo: unitOf(si, true).lo };
  const stand = bake(st, U);
  // Ma Hattie waving you over: the right flipper up and out (on its pivot: twist, sweep, flap)
  const fl = sortOut(st).flips.filter((f) => f.parent.position.x > 0).map((f) => f.parent);
  for (const pv of fl) pv.rotation.set(0.5, -0.75, 0.25);
  st.root.updateMatrixWorld(true);
  const wave = bake(st, U);
  BAKED = { stand, wave, sit: bake(si, Us) };
  return BAKED;
}
// a person's own copy of the penguin's skin material: their colour, the same shader (one program for all of them)
function skinFor(tpl, color) {
  const m = tpl.clone();
  m.onBeforeCompile = tpl.onBeforeCompile; m.customProgramCacheKey = tpl.customProgramCacheKey; m.userData = {};
  m.color.set(color); m.emissive.copy(m.color); m.emissiveIntensity = tpl.emissiveIntensity;
  return m;
}
// the folk's shared material for everything but the skin: vertex colours, each vertex lit a little by itself (pgLift)
function restMaterial() {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float pgLift;\nvarying float vPgLift;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPgLift = pgLift;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vPgLift;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vColor * vPgLift;');
  };
  m.customProgramCacheKey = () => 'ch3-folk-1';
  return m;
}
// a sheet over f(u, v, out), u and v in 0..1; normals by differences on f itself, so two sheets cut from one
// surface shade as one (the white front and the coloured back meet with no crease)
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _d = new THREE.Vector3(), _n = new THREE.Vector3();
const fromAxis = (p, u, v, n) => n.x * p.x + n.z * p.z < -1e-6;   // (a normal pointing in at the body's axis: turn it)
function sheet(nu, nv, f, inward = fromAxis) {
  const pos = [], nor = [], idx = [], e = 1e-3;
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const u = i / nu, v = j / nv;
    f(u, v, _a); pos.push(_a.x, _a.y, _a.z);
    f(Math.min(1, u + e), v, _b); f(Math.max(0, u - e), v, _c); _b.sub(_c);
    f(u, Math.min(1, v + e), _c); f(u, Math.max(0, v - e), _d); _c.sub(_d);
    _n.crossVectors(_b, _c);
    if (_n.lengthSq() < 1e-14) _n.set(0, _a.y > 0.5 ? 1 : -1, 0);
    _n.normalize();
    if (inward(_a, u, v, _n)) _n.negate();
    nor.push(_n.x, _n.y, _n.z);
  }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; idx.push(a, b, d, a, d, c); }
  // wind the faces to agree with the normals
  { let s = 0; for (let k = 0; k < idx.length; k += 3) { const i0 = idx[k] * 3, i1 = idx[k + 1] * 3, i2 = idx[k + 2] * 3;
    _a.set(pos[i1] - pos[i0], pos[i1 + 1] - pos[i0 + 1], pos[i1 + 2] - pos[i0 + 2]); _b.set(pos[i2] - pos[i0], pos[i2 + 1] - pos[i0 + 1], pos[i2 + 2] - pos[i0 + 2]);
    _c.crossVectors(_a, _b); s += _c.x * nor[i0] + _c.y * nor[i0 + 1] + _c.z * nor[i0 + 2]; }
  if (s < 0) for (let k = 0; k < idx.length; k += 3) { const t = idx[k + 1]; idx[k + 1] = idx[k + 2]; idx[k + 2] = t; } }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setIndex(idx);
  return g;
}
const ball = (seg = 6, rings = 4) => new THREE.SphereGeometry(1, seg, rings);
function tri(p0, p1, p2) {   // one flat triangle, seen from both sides
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([...p0, ...p1, ...p2, ...p0, ...p2, ...p1], 3));
  g.computeVertexNormals();
  return g;
}
// one person: { geo (the rest, unit space), skin: { mat, geo near, geo far, M }, top }
function personGeo(o, B) {
  const hc = [new THREE.Color(o.hat).multiplyScalar(0.92), new THREE.Color(o.hat), new THREE.Color(o.band)];
  const R = B.rest, n = R.pos.length / 3, hs = o.hatScale ?? 1, Q = B.probe;
  const pos = R.pos.slice(), col = R.col.slice(), nor = R.nor, lift = R.lift.slice();
  for (let i = 0; i < n; i++) {
    const k = R.hat[i]; if (k < 0) continue;
    col[i * 3] = hc[k].r; col[i * 3 + 1] = hc[k].g; col[i * 3 + 2] = hc[k].b;
    if (hs !== 1) for (let c = 0; c < 3; c++) pos[i * 3 + c] = B.hatAt.getComponent(c) + (pos[i * 3 + c] - B.hatAt.getComponent(c)) * hs;
  }
  // the bandana round where a neck would be, its corner hanging in front, and whatever else they wear or carry
  const parts = [];
  const yN = Q.beak.lo - 0.065, y0 = yN - 0.026, y1 = yN + 0.026;
  const at = (a, y, k = 1.04) => { const r = Q.rAt(a, y) * k + 0.004; return [Math.sin(a) * r, y, Math.cos(a) * r]; };
  parts.push({ geo: sheet(22, 1, (u, t, out) => out.set(...at(u * TAU, lerp(y0, y1, t)))), color: o.bandana });
  parts.push({ geo: tri(at(-0.36, y0 + 0.01, 1.05), at(0.36, y0 + 0.01, 1.05), at(0, y0 - 0.095, 1.08)), color: o.bandana });
  o.extras?.(parts, Q);
  // (merged a group per lift: a part may glow a little more, as Hollis's white moustache does)
  const groups = new Map();
  for (const q of parts) { const k = q.lift ?? 0.22; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(q); }
  const mine = [...groups].map(([k, ps]) => ({ k, g: mergeColored(ps) }));
  const m = mine.reduce((a, q) => a + q.g.attributes.position.count, 0);
  const P = new Float32Array((n + m) * 3), Nn = new Float32Array((n + m) * 3), Cc = new Float32Array((n + m) * 3), Lf = new Float32Array(n + m);
  P.set(pos); Nn.set(nor); Cc.set(col); Lf.set(lift);
  let o0 = n;
  for (const { k, g } of mine) {
    const c = g.attributes.position.count;
    P.set(g.attributes.position.array, o0 * 3); Nn.set(g.attributes.normal.array, o0 * 3); Cc.set(g.attributes.color.array, o0 * 3); Lf.fill(k, o0, o0 + c);
    o0 += c; g.dispose();
  }
  const raise = o.raise || 0;   // (Hollis: up by his chair's seat)
  if (raise) for (let i = 1; i < P.length; i += 3) P[i] += raise;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(Nn, 3));
  g.setAttribute('color', new THREE.BufferAttribute(Cc, 3)); g.setAttribute('pgLift', new THREE.BufferAttribute(Lf, 1));
  g.computeBoundingSphere(); g.computeBoundingBox();
  g.userData.triangles = (n + m) / 3;
  const M = B.skinM.clone(); if (raise) M.premultiply(_m.makeTranslation(0, raise, 0));
  return { geo: g, M, top: Math.max(g.boundingBox.max.y, Q.top + raise) };
}
// the skin geometries of a pose (shared by everyone in that pose): all the rings, and half of them
function skinGeos(B) {
  if (B.geos) return B.geos;
  const mk = (idx) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', B.skinPos); g.setAttribute('normal', B.skinNor); g.setIndex(idx); g.computeBoundingSphere(); return g; };
  B.geos = { near: mk(B.full), far: mk(B.half) };
  return B.geos;
}

// ---------- who they are (looks: docs/CHAPTER3.md "Characters"; colours ours) ----------
// pose: 'stand' | 'wave' | 'sit'. extras(parts, Q): Q is where things are on the baked penguin (bake()'s probe), so
// what they wear sits on the hero's own shape. hatScale: Abe's hat is a size too big. wide: across, against the hero.
const out3 = (c, n, d) => [c.x + n.x * d, c.y + n.y * d, c.z + n.z * d];
const flat = (c) => new THREE.Vector3(c.x, 0, c.z).normalize();   // a horizontal way out from the body's axis
const CAST = {
  hattie: { h: 1.75, body: '#7388d8', hat: '#f3e3b6', band: '#c8473d', bandana: '#d9483e', pose: 'wave',
    extras(parts, Q) {   // glasses on a cord
      for (const e of Q.eyes) {
        const n = flat(e.c), r = Math.max(e.rx, e.ry) * 1.02;
        parts.push({ geo: new THREE.TorusGeometry(r, 0.008, 4, 12), pos: out3(e.c, n, 0.025), rot: [0, Math.atan2(n.x, n.z), 0], color: '#e7b84a' });
        const s = Math.sign(e.c.x), side = Q.rAt(1.1 * s, e.c.y);
        parts.push({ geo: new THREE.BoxGeometry(0.01, 0.2, 0.01), pos: [Math.sin(1.1 * s) * side * 1.03, e.c.y - 0.1, Math.cos(1.1 * s) * side * 1.03], rot: [0.15, 0, 0.1 * s], color: '#7a5a3c' });
      }
      const [l, r] = Q.eyes, mid = l.c.clone().add(r.c).multiplyScalar(0.5);
      parts.push({ geo: new THREE.BoxGeometry(Math.abs(r.c.x - l.c.x) * 0.45, 0.012, 0.012), pos: [mid.x, mid.y + 0.01, mid.z + 0.03], color: '#e7b84a' });
    } },
  dusty: { h: 1.6, body: '#7fa0ea', hat: '#e6c873', band: '#8a6a4c', bandana: '#4fae6a',
    extras(parts, Q) {   // a straw in the beak, big work gloves
      const b = Q.beak;
      parts.push({ geo: new THREE.CylinderGeometry(0.007, 0.007, 0.26, 3), pos: [b.c.x + b.w + 0.07, b.c.y - 0.01, b.front - 0.01], rot: [0.4, 0, -1.25], color: '#f0d98a' });
      for (const t of Q.tips) parts.push({ geo: ball(6, 4), pos: [t.x, t.y, t.z], scale: [0.075, 0.085, 0.09], color: '#c9a26a' });
    } },
  hollis: { h: 1.6, body: '#7b84a2', hat: '#8a5a34', band: '#3b2a1c', bandana: '#2f4f86', pose: 'sit', sit: true, raise: 0.3,
    extras(parts, Q) {   // long moustache feathers, and the rocking chair (its seat under him: the body is raised by it)
      const b = Q.beak;
      for (const s of [-1, 1]) parts.push({ geo: ball(6, 4), pos: [b.c.x + s * (b.w + 0.025), b.lo - 0.015, b.front - 0.035], rot: [0.25, 0, 0.6 * s], scale: [0.022, 0.075, 0.016], color: '#ffffff', lift: 0.6 });
      const wood = '#8a5f3a', w = Q.width * 2.4, d = (Q.front - Q.back) * 1.05, zc = (Q.front + Q.back) / 2 - 0.04;
      parts.push({ geo: new THREE.BoxGeometry(w, 0.045, d), pos: [0, -0.022, zc], color: wood });                                            // the seat
      parts.push({ geo: new THREE.BoxGeometry(w, 0.8, 0.05), pos: [0, 0.38, Q.back - 0.06], rot: [-0.1, 0, 0], color: wood });                // its back
      for (const s of [-1, 1]) parts.push({ geo: new THREE.BoxGeometry(0.05, 0.05, d * 1.5), pos: [w / 2 * 0.9 * s, -0.275, zc], color: '#6f4a2c' });   // the rockers
      for (const s of [-1, 1]) for (const z of [zc - d * 0.4, zc + d * 0.4]) parts.push({ geo: new THREE.BoxGeometry(0.045, 0.25, 0.045), pos: [w / 2 * 0.9 * s, -0.15, z], color: wood });
    } },
  pip: { h: 0.95, body: '#86aaf5', hat: '#ef7fa8', band: '#ffffff', bandana: '#ffd23f' },
  tumble: { h: 1.0, body: '#58c0c8', hat: '#7fcf6a', band: '#ffffff', bandana: '#ff8a3a' },
  sunny: { h: 1.6, body: '#6f8fe6', hat: '#ffd23f', band: '#ff8a3a', bandana: '#7fd0f0', pose: 'sit' },
  rosa: { h: 1.6, body: '#9478d6', hat: '#e0607e', band: '#f4e7c8', bandana: '#f4e7c8', pose: 'sit' },
  abe: { h: 1.25, body: '#6fb0ea', hat: '#8fd0f4', band: '#3a6ad0', bandana: '#d9483e', pose: 'sit', hatScale: 1.18 },   // the hat is a size too big
  barnaby: { h: 1.75, body: '#8794ac', hat: '#a9a294', band: '#5e4a3a', bandana: '#8a5a34', wide: 1.06 },
  jinx: { h: 1.75, body: '#5c6690', hat: '#1c1c26', band: '#c9d2e0', bandana: '#6a5aa8', wide: 0.88,   // lean
    extras(parts, Q) {   // a reed in the beak; silver spurs that only jingle
      const b = Q.beak;
      parts.push({ geo: new THREE.CylinderGeometry(0.007, 0.007, 0.3, 3), pos: [b.c.x - b.w - 0.08, b.c.y - 0.01, b.front - 0.01], rot: [0.4, 0, 1.3], color: '#8fbf6a' });
      for (const s of [-1, 1]) parts.push({ geo: new THREE.ConeGeometry(0.03, 0.08, 5), pos: [0.15 * s, 0.04, Q.back + 0.12], rot: [-1.4, 0, 0], color: '#dfe6f0' });
    } },
};
const ORDER = ['hattie', 'dusty', 'hollis', 'pip', 'tumble', 'sunny', 'rosa', 'abe', 'barnaby', 'jinx'];
const NAMES = { hattie: 'Ma Hattie Marlow', dusty: 'Dusty Reed', hollis: 'Hollis Quill', pip: 'Pip', tumble: 'Tumble', sunny: 'Sunny Marlow', rosa: 'Rosa Driftwood', abe: 'Little Abe Sprocket', barnaby: 'Barnaby Gale', jinx: 'Jinx Tanner' };

// ---------- a plain tide stallion for the riders, until js/stallion.js is here (unit: one stallion tall, facing +z) ----------
function mountGeo(coat, pale) {
  const pts = [[0.02, 0.13], [-0.07, 0.04], [0.03, 0.0], [0.09, 0.08], [0.02, 0.2], [-0.04, 0.34], [0.0, 0.5], [0.07, 0.66], [0.02, 0.8], [0.05, 0.9], [0.2, 0.89], [0.36, 0.82]].map(([z, y]) => new THREE.Vector3(0, y, z));
  const curve = new THREE.CatmullRomCurve3(pts);
  const rad = (u) => (u < 0.3 ? lerp(0.022, 0.07, u / 0.3) : u < 0.55 ? lerp(0.07, 0.135, (u - 0.3) / 0.25) : u < 0.74 ? lerp(0.135, 0.085, (u - 0.55) / 0.19) : u < 0.86 ? lerp(0.085, 0.1, (u - 0.74) / 0.12) : lerp(0.1, 0.03, (u - 0.86) / 0.14));
  const c = new THREE.Vector3(), t = new THREE.Vector3(), n = new THREE.Vector3(), X = new THREE.Vector3(1, 0, 0);
  const body = sheet(20, 8, (u, w, out) => {
    curve.getPoint(u, c); curve.getTangent(u, t); n.crossVectors(t, X).normalize();
    const r = rad(u), a = w * TAU;
    out.copy(c).addScaledVector(X, Math.cos(a) * r * 0.8).addScaledVector(n, Math.sin(a) * r);
  }, (p, u, w, nn) => { curve.getPoint(u, c); return nn.x * (p.x - c.x) + nn.y * (p.y - c.y) + nn.z * (p.z - c.z) < 0; });   // (normals: outward from the spine)
  const parts = [{ geo: body, color: coat }];
  // the crest fin like a mane, the fluttering fin on the back, a pale belly plate, eyes
  parts.push({ geo: tri([0, 0.97, 0.06], [0, 0.93, -0.12], [0, 0.72, -0.07]), color: pale });
  parts.push({ geo: tri([0, 0.97, 0.06], [0, 1.02, -0.04], [0, 0.93, -0.12]), color: pale });
  parts.push({ geo: tri([0, 0.6, -0.1], [0, 0.5, -0.27], [0, 0.38, -0.14]), color: pale });
  for (const s of [-1, 1]) parts.push({ geo: ball(5, 3), pos: [0.07 * s, 0.9, 0.1], scale: [0.018, 0.026, 0.026], color: '#10131f' });
  const g = mergeColored(parts);
  g.setAttribute('pgLift', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count).fill(0.2), 1));
  g.userData.triangles = g.attributes.position.count / 3;
  return g;
}
const SEAT = { y: 0.52, z: -0.24 };   // where a rider sits: on its back, behind the neck (in stallion units)
const MOUNT_H = 2.5;                  // about a penguin and a half tall

export function createCowboys(C) {
  const { scene, world, ch3, hooks } = C;
  const L = C.L || {};
  const TUNE = {
    REACH: 6,            // metres: TALK and the speech mark
    SEE: 80,             // metres from the camera: further off they are not drawn
    RIDE: 3.2, WALK: 1.1, SLOW_R: 13,   // a rider's pace, and the walk it drops to while you are this near
    STOP: 7,             // seconds a rider rests at a corral each lap
    REIN: 2.4,           // metres: where a rider whose card is open pulls up beside you
    LINGER: 2.5,         // seconds they stay there once the card is shut, before riding on (from there)
  };
  const mat = restMaterial();   // (beaks, eyes, feet, hats, bandanas and the riders' stand-in stallions: one material)
  const B = bakeAll();
  const fyAt = (x, z) => -(world.floorDepth ? world.floorDepth(x, z) : 4);
  const folk = {}, list = [], riders = [];

  // ---------- where they stand ----------
  const pier = L.pier, barn = L.wetBarn, key = L.saddleKey, spawn = L.spawn || { x: -98, z: -130 };
  const SPOTS = {};
  if (pier) { const x = pier.x0 - 12, z = pier.z - 0.75; SPOTS.hattie = { x, y: 0.88, z, yaw: Math.atan2(spawn.x - x, spawn.z - z), at: { x, y: -0.3, z: z - 1 }, turn: true }; }
  if (barn) { const x = barn.x1 - 5.2, z = barn.z + 1.1; SPOTS.dusty = { x, y: Math.max(fyAt(x, z), barn.y - 0.6), z, yaw: -Math.PI / 2, turn: true }; }
  if (key) {
    const z = key.z - 1.9, shore = { y: -0.3, z: key.z - 6 };   // the porch faces south; you talk from the water off it
    SPOTS.hollis = { x: key.x + 0.2, y: 1.0, z: z + 0.25, yaw: Math.PI, at: { x: key.x + 0.2, ...shore }, air: true };
    SPOTS.pip = { x: key.x - 1.7, y: 1.0, z: z - 0.1, yaw: Math.PI - 0.25, at: { x: key.x - 1.7, ...shore }, air: true, turn: true };
    SPOTS.tumble = { x: key.x - 2.75, y: 1.0, z: z + 0.1, yaw: Math.PI + 0.2, at: { x: key.x - 2.75, ...shore }, air: true, turn: true };
  }

  for (const id of ORDER) {
    const o = CAST[id], bk = B[o.pose || 'stand'], pg = personGeo(o, bk), sg = skinGeos(bk), skinMat = skinFor(bk.skinMat, o.body);
    const mesh = new THREE.Mesh(pg.geo, mat);
    const near = new THREE.Mesh(sg.near, skinMat), far = new THREE.Mesh(sg.far, skinMat);
    for (const sk of [near, far]) { sk.matrixAutoUpdate = false; sk.matrix.copy(pg.M); sk.userData.inkHero = true; mesh.add(sk); }
    far.visible = false;
    mesh.userData.inkHero = true;   // ink: bold outline, as the penguin and the fish
    mesh.scale.set(o.h * (o.wide || 1), o.h, o.h);
    mesh.visible = false; mesh.frustumCulled = true;
    scene.add(mesh);
    const f = { id, name: NAMES[id], mesh, near, far, h: o.h, wide: o.wide || 1, top: pg.top, sit: !!o.sit, on: false, air: false, turn: false, idle: 'stand',
      shown: false, room: null, pos: new THREE.Vector3(), at: new THREE.Vector3(), yaw: 0, yaw0: 0, ph: list.length * 1.7, rider: null, row: null };
    folk[id] = f; list.push(f);
  }
  // the hat's top over each of them, for the speech mark
  const markAt = (f, out) => out.set(f.mesh.position.x, f.mesh.position.y + f.h * f.top + 0.2, f.mesh.position.z);
  function place(id, spot) {
    const f = folk[id]; if (!f) return null;
    if (!spot) { f.on = false; f.mesh.visible = false; return f; }
    f.on = true; f.pos.set(spot.x, spot.y, spot.z); f.yaw = f.yaw0 = spot.yaw || 0; f.air = !!spot.air; f.turn = !!spot.turn;
    if (spot.at) f.at.set(spot.at.x, spot.at.y, spot.at.z); else f.at.set(spot.x, spot.y + f.h * 0.5, spot.z);
    f.mesh.position.copy(f.pos); f.mesh.rotation.set(0, f.yaw, 0);
    return f;
  }
  for (const id of Object.keys(SPOTS)) place(id, SPOTS[id]);
  // the same room: nobody is talked to through the Wet Barn's walls or roof (Dusty from outside it, anyone outside from
  // in it). In it = inside its footprint and under its eaves (the air pocket is; the door is further than talking reach)
  const inBarn = (p) => p.x > barn.x0 - 0.5 && p.x < barn.x1 && p.z > barn.z0 && p.z < barn.z1 && p.y < -1.95;
  if (barn) for (const f of list) f.room = (P) => inBarn(P.pos) === inBarn(f.pos);

  // ---------- the riders out training: set loops, a rest at a corral each lap ----------
  // (x, z) round the ranch; `under`: this one rides under the water, the others with the stallion under and the rider's
  // head in the air. Each loop passes a corral's gate, where the rider stops a while with the stallions.
  const LOOPS = {
    sunny: { coat: '#f2a65a', pale: '#ffe2a8', pts: [[-58, -70], [-40, -82.5], [-27, -92], [-33, -106], [-50, -104], [-60, -88]], stop: 1, s0: 0.55 },
    rosa: { coat: '#b48be0', pale: '#f0dcff', under: true, pts: [[-20, 40], [-12, 58], [8, 61], [24, 47], [26.5, 34], [22, 20], [9, 21.5], [-10, 24]], stop: 6, s0: 0.2 },
    abe: { coat: '#6fcfc0', pale: '#d8fff2', pts: [[30, -80], [42, -82.5], [55, -84], [58, -98], [46, -108], [30, -102]], stop: 1, s0: 0.7, wobble: true },
  };
  for (const id of Object.keys(LOOPS)) {
    const lp = LOOPS[id], f = folk[id];
    const curve = new THREE.CatmullRomCurve3(lp.pts.map(([x, z]) => new THREE.Vector3(x, 0, z)), true, 'catmullrom', 0.5);
    const len = curve.getLength(), n = Math.max(16, Math.ceil(len / 0.5));
    const px = new Float32Array(n), pz = new Float32Array(n), py = new Float32Array(n), p = new THREE.Vector3();
    for (let i = 0; i < n; i++) {
      curve.getPointAt(i / n, p); px[i] = p.x; pz[i] = p.z;
      const depth = -fyAt(p.x, p.z);
      // the rider's seat: a surface rider's head and hat are out and the stallion under; one under water rides as deep as the floor allows (to 2.6 m)
      py[i] = lp.under ? -clamp(depth - 1.5, 1.6, 2.6) : -clamp(depth - 1.45, 0.3, 1.05);
    }
    for (let k = 0; k < 3; k++) for (let i = 0; i < n; i++) py[i] = (py[(i + n - 1) % n] + py[i] * 2 + py[(i + 1) % n]) / 4;   // (no steps in the ride's height)
    const mount = new THREE.Mesh(mountGeo(lp.coat, lp.pale), mat);
    mount.userData.inkHero = true;
    mount.scale.setScalar(MOUNT_H); mount.visible = false;
    scene.add(mount);
    let stopS = 0; { let bd = 1e9; for (let i = 0; i < n; i++) { const d = (px[i] - lp.pts[lp.stop][0]) ** 2 + (pz[i] - lp.pts[lp.stop][1]) ** 2; if (d < bd) { bd = d; stopS = (i / n) * len; } } }
    const r = { id, f, len, n, px, pz, py, mount, real: null, s: lp.s0 * len, v: TUNE.RIDE, stopS, rest: 0, rested: false, rein: 0, talked: false, linger: 0, y0: 0, wobble: !!lp.wobble, under: !!lp.under,
      pos: new THREE.Vector3(), yaw: 0, hx: 0, hy: 0, hz: 0 };
    f.rider = r; f.on = true; riders.push(r);
  }

  // ---------- TALK ----------
  for (const f of list) {
    f.row = {
      id: 'talk-' + f.id, word: 'TALK', label: 'Talk to ' + f.name, glyph: 'talk',
      near(P) {
        if (!f.on || !f.shown || (f.room && !f.room(P))) return null;
        const dx = P.pos.x - f.at.x, dy = P.pos.y - f.at.y, dz = P.pos.z - f.at.z, d2 = dx * dx + dy * dy + dz * dz;
        return d2 < TUNE.REACH * TUNE.REACH ? Math.sqrt(d2) : null;
      },
      run() { C.parts.story?.talkTo(f.id); },
      mark(out) { if (!f.mesh.visible) return false; markAt(f, out); return true; },   // (no mark over someone not drawn: the porch from under the water)
    };
  }

  let active = false, rowsIn = false;
  const cam = new THREE.Vector3();
  const turnTo = (cur, want, k) => { let d = want - cur; d -= Math.round(d / TAU) * TAU; return cur + d * k; };

  // ch3 part 7: a rider parked (mending day): off the loop, still in the saddle, turned to whoever they are talking to,
  // working from the saddle if their idle is 'work'
  function parked(r, dt, P, time, calm, speaker) {
    const f = r.f, k = r.park, talking = speaker === f.id;
    const want = talking ? Math.atan2(P.pos.x - k.x, P.pos.z - k.z) : k.yaw;
    r.yaw = turnTo(r.yaw, want, damp(3, dt)); r.v = 0;
    const bob = calm ? 0 : Math.sin(time * 1.6 + f.ph) * 0.05, work = !calm && f.idle === 'work' && !talking ? 0.1 + Math.sin(time * 2.4 + f.ph) * 0.1 : 0;
    r.pos.set(k.x, k.y + bob, k.z); r.y0 = k.y;
    if (r.real) { r.real.pos.set(k.x, k.y + bob, k.z); r.real.yaw = r.yaw; r.real.pitch = 0.08; }
    else { const kk = -SEAT.z * MOUNT_H; r.mount.position.set(k.x + Math.sin(r.yaw) * kk, k.y + bob - SEAT.y * MOUNT_H, k.z + Math.cos(r.yaw) * kk); r.mount.rotation.set(0.08, r.yaw, 0, 'YXZ'); }
    f.pos.set(k.x, k.y + bob, k.z); f.yaw = r.yaw;
    f.mesh.position.copy(f.pos); f.mesh.rotation.set(0.04 + work, f.yaw, 0, 'YXZ');
    f.at.set(k.x, k.y + bob + f.h * 0.5, k.z);
  }
  function ride(r, dt, P, time, calm, speaker) {
    if (r.park) { parked(r, dt, P, time, calm, speaker); return; }   // ch3 part 7:
    const f = r.f, n = r.n;
    // pace: a walk while you are near (so a thumb can catch the mark), a rest at the corral, still while talking
    const dxp = P.pos.x - r.pos.x, dzp = P.pos.z - r.pos.z, nearYou = dxp * dxp + dzp * dzp < TUNE.SLOW_R * TUNE.SLOW_R;
    const talking = speaker === f.id;
    if (talking) r.talked = true;
    else if (r.talked) {
      // their card has just shut: they stay a moment where they reined in, then ride on from beside you, picking their
      // loop up at its nearest point (not sliding back to where they were on it)
      r.talked = false; r.linger = TUNE.LINGER; r.v = 0;
      r.hx = r.pos.x; r.hz = r.pos.z; r.hy = r.y0;
      let bi = 0, bd = Infinity;
      for (let i = 0; i < n; i++) { const d = (r.px[i] - r.hx) ** 2 + (r.pz[i] - r.hz) ** 2; if (d < bd) { bd = d; bi = i; } }
      r.s = (bi / n) * r.len;
    }
    if (r.linger > 0) r.linger -= dt;
    const held = talking || r.linger > 0;
    let want = held ? 0 : nearYou ? TUNE.WALK : TUNE.RIDE;
    if (r.rest > 0) { r.rest -= dt; want = 0; if (r.rest <= 0) r.rested = true; }
    else if (!r.rested && !held) { let ahead = r.stopS - r.s; if (ahead < 0) ahead += r.len; if (ahead < 0.6) r.rest = TUNE.STOP; else if (ahead < 5) want = Math.min(want, 0.5 + ahead * 0.5); }
    if (r.rested) { let past = r.s - r.stopS; if (past < 0) past += r.len; if (past > 10 && past < r.len - 10) r.rested = false; }
    r.v = lerp(r.v, want, damp(2.2, dt));
    r.s = (r.s + r.v * dt) % r.len;
    const fi = (r.s / r.len) * n, i0 = Math.floor(fi) % n, i1 = (i0 + 1) % n, t = fi - Math.floor(fi);
    let x = lerp(r.px[i0], r.px[i1], t), z = lerp(r.pz[i0], r.pz[i1], t), y = lerp(r.py[i0], r.py[i1], t);
    let yaw = Math.atan2(r.px[i1] - r.px[i0], r.pz[i1] - r.pz[i0]);
    // reined in alongside you while their card is open (they come to you: you are never moved)
    r.rein = lerp(r.rein, held ? 1 : 0, damp(talking ? 3 : held ? 6 : 0.9, dt));
    if (r.rein > 0.002) {
      if (talking) {
        const sy = Math.sin(P.yaw), cy = Math.cos(P.yaw);   // to your right, a little ahead
        r.hx = P.pos.x + cy * -TUNE.REIN + sy * 1.2; r.hz = P.pos.z + sy * TUNE.REIN + cy * 1.2;
        r.hy = r.under ? clamp(P.pos.y - 0.2, -2.6, -1.4) : y;
      }
      x = lerp(x, r.hx, r.rein); z = lerp(z, r.hz, r.rein); y = lerp(y, r.hy, r.rein);
      yaw = turnTo(yaw, Math.atan2(P.pos.x - x, P.pos.z - z), r.rein * 0.85);
    }
    r.yaw = turnTo(r.yaw, yaw, damp(5, dt));
    const bob = calm ? 0 : Math.sin(time * (2 + r.v * 0.9) + f.ph) * (0.05 + 0.02 * r.v);
    const wob = r.wobble && !calm ? Math.sin(time * 2.3 + f.ph) * 0.09 * Math.min(1, r.v) : 0;
    r.pos.set(x, y + bob, z); r.y0 = y;
    // the stallion (its feet-point 'SEAT' below the rider), leaning into its swim; then the rider on its back
    const lean = 0.1 + 0.06 * r.v;
    if (r.real) { r.real.pos.set(x, y + bob, z); r.real.yaw = r.yaw + wob; r.real.pitch = lean; }
    else { const k = -SEAT.z * MOUNT_H; r.mount.position.set(x + Math.sin(r.yaw) * k, y + bob - SEAT.y * MOUNT_H, z + Math.cos(r.yaw) * k); r.mount.rotation.set(lean, r.yaw + wob, 0, 'YXZ'); }
    f.pos.set(x, y + bob, z); f.yaw = r.yaw + wob;
    f.mesh.position.copy(f.pos); f.mesh.rotation.set(lean * 0.5, f.yaw, wob * 0.6, 'YXZ');
    f.at.set(x, y + bob + f.h * 0.5, z);
  }

  const api = {
    TUNE, folk, list, riders, CAST, LOOPS, SPOTS,
    // where one of them is now ({ x, y, z }), or null if they are not out
    where(id) { const f = folk[id]; return f && f.on ? f.pos : null; },
    place,                                             // (id, { x, y, z, yaw, at?, air?, turn? } | null): stand them somewhere, or put them away
    setIdle(id, kind) { if (folk[id]) folk[id].idle = kind; },   // 'stand' | 'wave' | 'hop' | 'work' | 'hard' | 'grumble' (mending day's)
    // a real stallion for a rider (js/stallion.js's handle: pos, yaw, pitch), or null for the plain one
    setMount(id, h) { const r = folk[id]?.rider; if (r) { r.real = h || null; if (h) r.mount.visible = false; } },
    // ch3 part 7: park a rider at { x, y (the seat), z, yaw } off their loop (mending day), or null: ride on from there,
    // picking the loop up at its nearest point
    park(id, spot) {
      const r = folk[id]?.rider; if (!r) return;
      if (spot) { r.park = { x: spot.x, y: spot.y, z: spot.z, yaw: spot.yaw || 0 }; r.yaw = r.park.yaw; r.rein = 0; r.linger = 0; r.talked = false; return; }
      if (!r.park) return;
      r.park = null; r.v = 0; r.rest = 0; r.rested = true;
      let bi = 0, bd = Infinity;
      for (let i = 0; i < r.n; i++) { const d = (r.px[i] - r.pos.x) ** 2 + (r.pz[i] - r.pos.z) ** 2; if (d < bd) { bd = d; bi = i; } }
      r.s = (bi / r.n) * r.len;
    },
    parked: (id) => !!folk[id]?.rider?.park,
    begin() {
      active = true;
      if (!rowsIn) { rowsIn = true; for (const f of list) C.act.add(f.row); }
      for (const r of riders) ride(r, 0, C.P, 0, true, null);
    },
    end() { active = false; for (const f of list) { f.mesh.visible = false; f.shown = false; } for (const r of riders) r.mount.visible = false; },
    update(dt, P, time, camera) {
      if (!active) return;
      const calm = C.calm(), speaker = C.parts.story?.speaker || null;
      if (camera) cam.copy(camera.position); else cam.copy(P.pos);
      const see2 = TUNE.SEE * TUNE.SEE;
      const helloDue = !ch3.s.talked.includes('hello');
      for (const r of riders) ride(r, dt, P, time, calm, speaker);
      // the porch folk stand on Saddle Key, whose top is only drawn from above the water (js/surface.js's topside): from
      // under it they are not drawn either (nor their marks), though TALK still reaches them from the water off the porch
      const ts = hooks.topside, under = ts?.waveY ? cam.y <= ts.waveY(cam.x, cam.z) + 0.02 : cam.y <= 0;
      for (const f of list) {
        if (!f.on) { f.shown = false; if (f.mesh.visible) f.mesh.visible = false; continue; }
        const dx = cam.x - f.pos.x, dy = cam.y - f.pos.y, dz = cam.z - f.pos.z, c2 = dx * dx + dy * dy + dz * dz;
        f.shown = c2 < see2;
        const vis = f.shown && !(f.air && under);
        if (vis !== f.mesh.visible) f.mesh.visible = vis;
        const far = c2 > FAR * FAR;   // (the half-ring skin)
        if (f.far.visible !== far) { f.far.visible = far; f.near.visible = !far; }
        if (f.rider) { if (!f.rider.real && f.rider.mount.visible !== vis) f.rider.mount.visible = vis; continue; }
        if (!vis) continue;
        // on their feet: they turn to you when you are near, breathe, and wave or hop a little
        const px = P.pos.x - f.pos.x, pz = P.pos.z - f.pos.z, d2 = px * px + pz * pz;
        if (f.turn) f.yaw = turnTo(f.yaw, d2 < 30 * 30 ? Math.atan2(px, pz) : f.yaw0, damp(3, dt));
        const kind = f.id === 'hattie' && helloDue && d2 < 45 * 45 ? 'wave' : f.idle;
        const m = f.mesh, t = time + f.ph;
        let y = f.pos.y, rz = 0, rx = 0, sy = 1;
        if (!calm) {
          sy = 1 + Math.sin(t * 1.7) * 0.012;
          if (f.sit) rx = Math.sin(t * 1.3) * 0.09;                                     // the rocking chair
          else if (kind === 'wave') { rz = Math.sin(t * 7) * 0.1; y += Math.abs(Math.sin(t * 3.5)) * 0.09; }
          else if (kind === 'hop' || f.h < 1.1) { const k = Math.max(0, Math.sin(t * 1.1)) ** 8; y += k * 0.16; rz = Math.sin(t * 2.2) * 0.04; }
          else if (kind === 'work') { rx = 0.16 + Math.sin(t * 2.4) * 0.12; }
          else if (kind === 'hard') { rx = 0.24 + Math.sin(t * 4.2) * 0.2; y += Math.abs(Math.sin(t * 2.1)) * 0.05; }   // ch3 part 7: working hardest (Jinx, mending day)
          else if (kind === 'grumble') { rz = Math.sin(t * 0.7) * 0.05; rx = -0.06; }   // ch3 part 7: arms folded, grumbling, leaning back
          else rz = Math.sin(t * 0.9) * 0.025;
        }
        m.position.set(f.pos.x, y, f.pos.z);
        m.rotation.set(rx, f.yaw, rz, 'YXZ');
        m.scale.set(f.h * f.wide, f.h * sy, f.h);
      }
    },
  };
  return api;
}
