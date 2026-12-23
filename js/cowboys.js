// The ranch folk of Waterville (build-plan parts 4 and 7c; docs/CHAPTER3.md "Characters", "Arriving at Waterville",
// "Decided" 10): penguins in the water swim, and nobody stands on the sea floor, a pier, a porch or an island. Ma Hattie
// treads water off the pier, Hollis off Saddle Key's porch; Dusty swims about the Wet Barn, and Pip and Tumble play in
// the water by the porch, and each of them comes up to the surface to talk when you are near the top close by. Three
// riders are out training on set loops (Sunny, Rosa, Little Abe), seated on their stallions; one whose card is open
// reins in alongside you at the surface. Barnaby and Jinx are built too and wait, hidden, for mending day and the derby.
// They are the same species as you: each is the player's own pudgy penguin (js/penguin.js createPenguin), treading
// water as you do at the surface (upright, the root pitched -PI/2, flippers sculling), swimming (prone, flippers
// stroking), or sat in a saddle, baked once into two meshes (its own skin, and one vertex-coloured mesh for beak, eyes,
// feet, hat, bandana and what they carry), with a cowboy hat in their colours and a bandana; see "the body" below. The
// strokes are two morph targets on those same meshes (the first harmonic of the stroke, so any phase is one cos/sin
// pair of influences): no extra draw calls, nothing added to the scene after the page has loaded, and no lights.
//   createCowboys(C) -> { begin, end, update, folk, riders, where(id), place(id, spot|null), setIdle(id, kind),
//                         setMount(id, h|null), park(id, spot|null), parked(id), holdAt(id, out), TUNE }
// Each of them is a row in js/talk.js's table (TALK within 6 m, a speech mark over the hat); what they say is
// js/ch3story.js's. A rider whose card is open reins in alongside you; talking never moves you or the camera.
import * as THREE from '../vendor/three.module.min.js';
import { mergeColored, clamp, damp, lerp } from './util.js';
import { createPenguin, LOOKS } from './penguin.js';

const TAU = Math.PI * 2;

// ---------- the body: the player's own pudgy penguin (js/penguin.js), baked ----------
// The folk are the same species as you: each is built from createPenguin(), in a pose, and baked, so it has exactly the
// hero's egg, face and belly. Two pieces each, both moved as a whole:
//   the skin: the penguin's own skin mesh, untouched in its own space (its white face-and-belly is painted by the
//     penguin's skin shader from that space, so it keeps its crisp widow's-peak face flowing into the belly and its
//     self-lit white), with the flippers merged in; a copy of the penguin's skin material per person (their colour;
//     one shader program for all, the player's). Far off, half the rings of the same surface (a quarter of the
//     triangles; the same vertices).
//   the rest: beak, eyes, feet, the hat (in their colours), bandana and whatever they carry, ONE merged vertex-coloured
//     mesh in one material shared by all the folk (a per-vertex lift, as the penguin's beak, feet and hat glow).
// Unit: one standing penguin tall from the soles to the crown (hat on top). The poses:
//   'tread'  upright in the water as you tread it at the surface (penguin.update's tread), origin at the egg's middle;
//            `waterAt` is where the waterline crosses it (as on you: 0.18 above the root, at the chest)
//   'twave'  the same, Ma Hattie's right flipper up, waving you over
//   'swim'   prone, facing +z, flippers stroking together and the feet kicking (penguin.update's swim), origin at the
//            egg's middle (pitch the mesh to hover nose-up, to rise, to dive)
//   'sit'    in a saddle (penguin.update's ride), the underside at y 0 (the riders)
// The moving poses carry two morph targets (position offsets): influences (cos p, sin p) give the stroke at phase p.
const LEAN_BACK = 0.05;                   // a little proud, as the player stands up to tread water
const HAT_KEY = [0xff0000, 0x00ff00, 0x0000ff];   // brim, crown, band while baking: swapped for each person's colours
const FAR = 12;                           // metres from the camera: past this the skin is the half-ring one
const TIE = 0.007;                       // a bandana's ring over the skin, unit space (under 2 cm on any of them)
const WATER_ROOT = 0.18;                  // the player treads with the water this far over its root (js/main.js placePenguin)
const _m = new THREE.Matrix4(), _m2 = new THREE.Matrix4(), _v = new THREE.Vector3(), _col = new THREE.Color();
const shownIn = (o) => { for (let q = o; q; q = q.parent) if (!q.visible) return false; return true; };
const liftOf = (m) => (m.isMeshBasicMaterial ? 1 : m.isMeshLambertMaterial ? 0.3 : clamp(m.emissiveIntensity ?? 0, 0, 0.7));

// a penguin in a pose, its root at the origin
function posed(pose) {
  const p = createPenguin({ ...LOOKS.ranchHand, color: 0x808080, tuft: false, satchel: false, outfit: 'none', hatOn: true,
    hat: { brim: HAT_KEY[0], crown: HAT_KEY[1], band: HAT_KEY[2], shells: false, scale: 1.06 } });
  if (pose === 'swim') p.root.rotation.set(0, 0, 0);   // prone, the crown ahead (+z), the belly down
  else p.root.rotation.set(-Math.PI / 2 + LEAN_BACK, 0, 0);
  const o = pose === 'sit' ? { ride: 1 } : pose === 'swim' ? { speed: 2.4 } : pose === 'stand' ? {} : { tread: 1 };
  for (let i = 0; i < 150; i++) p.update(1 / 60, o);
  p.body.rotation.set(pose === 'swim' ? p.body.rotation.x : 0, 0, 0);   // (no waddle caught in the picture; the swimmer's nose-up lean kept)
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
// the flippers' and the feet's pivots, and a stroke at phase `ph` set on them (the formulas are penguin.update's own:
// tread sculling, the swimmer's strokes together at a cruise; the feet paddle at the strokes' own beat)
function pivotsOf(p) {
  const fl = sortOut(p).flips.map((f) => ({ pv: f.parent, s: Math.sign(f.parent.position.x) || 1 }));
  const ft = p.body.children.filter((c) => c.isGroup && Math.abs(Math.abs(c.position.x) - 0.235) < 0.06 && c.position.y < 0).map((pv) => ({ pv, s: Math.sign(pv.position.x) || 1 }));
  return { fl, ft, lean: p.lean };
}
function stroke(pose, P, ph) {
  for (const { pv, s } of P.fl) {
    if (pose === 'swim') { const c = Math.cos(ph), sn = Math.sin(ph); pv.rotation.set(c * 0.4, (0.42 + 0.24 * c) * s, (sn * 0.55 - 0.08) * s); continue; }
    if (pose === 'twave' && s > 0) { pv.rotation.set(0.45 + 0.12 * Math.cos(ph), -0.8 + 0.1 * Math.sin(ph), 0.3 + 0.32 * Math.cos(ph)); continue; }   // (up and out, waving)
    const tp = ph + (s > 0 ? 0 : Math.PI);
    pv.rotation.set(1.1 + 0.25 * Math.cos(tp), (1.08 + 0.1 * Math.sin(tp)) * s, (0.06 + 0.14 * Math.sin(tp)) * s);
  }
  for (const { pv, s } of P.ft) {
    const k = Math.sin(ph + (s > 0 ? 0 : Math.PI));
    if (pose === 'swim') pv.rotation.set(1.72 - 0.55 * P.lean + k * 0.34, 0.55 * s, 0.12 * s);
    else pv.rotation.set(0.3 + k * 0.62, 0, 0.2 * s);   // ch3 part 9: (treading: the feet paddle, big enough to see; was 0.34)
  }
}
// the unit space: K metres per root unit (from the standing penguin, the same for every pose), and the offset taken
// off first: the egg's middle (or, `under`, the egg's underside on y 0, as the riders sit)
function unitOf(p, k = null, under = false) {
  const { skin, rest } = sortOut(p);
  const b = new THREE.Box3(); let lo = 1e9;
  const scan = (o, f) => { const a = o.geometry.attributes.position; for (let i = 0; i < a.count; i++) { _v.fromBufferAttribute(a, i).applyMatrix4(o.matrixWorld); f(_v); } };
  scan(skin, (v) => b.expandByPoint(v));
  for (const o of rest) if (!o.material.isMeshLambertMaterial) scan(o, (v) => { lo = Math.min(lo, v.y); });   // (feet; not the hat)
  if (k === null) return { k: 1 / (b.max.y - Math.min(lo, b.min.y)), off: new THREE.Vector3(0, Math.min(lo, b.min.y), 0) };   // (standing: the soles at 0)
  return { k, off: under ? new THREE.Vector3(0, b.min.y, 0) : b.getCenter(new THREE.Vector3()) };
}
const unitM = (U) => new THREE.Matrix4().makeScale(U.k, U.k, U.k).multiply(_m.makeTranslation(-U.off.x, -U.off.y, -U.off.z));
// where every vertex bake() keeps is, as it is posed now: the skin and flippers in the skin's own space, the rest in unit
// space (the same order as bake's)
function sample(p, U) {
  const N = unitM(U), { skin, flips, rest } = sortOut(p);
  const inv = new THREE.Matrix4().copy(skin.matrixWorld).invert();
  const sk = Array.from(skin.geometry.attributes.position.array);
  for (const f of flips) { const g = f.geometry.clone().applyMatrix4(_m2.multiplyMatrices(inv, f.matrixWorld)); sk.push(...g.attributes.position.array); g.dispose(); }
  const re = [];
  for (const o of rest) { const g = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(_m2.multiplyMatrices(N, o.matrixWorld)); re.push(...g.attributes.position.array); g.dispose(); }
  return { sk: Float32Array.from(sk), re: Float32Array.from(re) };
}
// bake one pose: { skinGeo (skin space, flippers in), full/half index, skinMat (the template), skinM (skin -> unit),
// rest { pos, nor, col, lift, hat (0..2 brim/crown/band, -1) }, hatAt (unit), probe {...} }
function bake(p, U) {
  const N = unitM(U);
  const { skin, flips, rest } = sortOut(p);
  const out = { skinMat: skin.material, skinM: new THREE.Matrix4().multiplyMatrices(N, skin.matrixWorld) };
  out.skinI = out.skinM.clone().invert(); out.ratio = skin.userData.eggRatio;   // (is a point in unit space under the skin: skinOut)
  // the skin and the flippers, in the skin's own space
  const inv = new THREE.Matrix4().copy(skin.matrixWorld).invert();
  const sg = skin.geometry, nSkin = sg.attributes.position.count;
  const pos = Array.from(sg.attributes.position.array), nor = Array.from(sg.attributes.normal.array), full = Array.from(sg.index.array);
  const flipIdx = [], tips = [];
  out.nSkin = nSkin;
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
  const eyes = [[], []], beak = [], heels = [], feetV = []; let hatAt = null;
  for (const o of rest) {
    const g = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(_m2.multiplyMatrices(N, o.matrixWorld));
    const P = g.attributes.position, Nn = g.attributes.normal, C0 = g.attributes.color, m = o.material, lift = liftOf(m);
    const isHat = m.isMeshLambertMaterial, isEye = m.color && m.color.getHex() === 0x10131f, isBeak = !!m.vertexColors && m.isMeshStandardMaterial;
    if (Math.abs(Math.abs(o.parent.position.x) - 0.235) < 0.2 && o.parent.position.z < -0.5) {   // a foot: the outer back of its heel, where a spur sits, and the way the spur points (back, a little out and down: clear of the belly all through a paddle, where the heel's own back goes up under it)
      const M = _m2.multiplyMatrices(N, o.matrixWorld), s = Math.sign(o.parent.position.x) || 1, at = new THREE.Vector3(0.105 * s, 0.08, -0.055).applyMatrix4(M);
      heels.push({ at, n: new THREE.Vector3(0.455 * s, 0.7, -0.7).applyMatrix4(M).sub(at).normalize() });
      for (let i = 0; i < P.count; i++) feetV.push(R.pos.length / 3 + i);
    }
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
  out.rest = R; out.feetV = feetV; out.hatAt = hatAt || new THREE.Vector3(0, 1, 0);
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
    tips: tips.sort((p0, p1) => p0.x - p1.x), heels: heels.sort((p0, p1) => p0.at.x - p1.at.x),
    width: sb.max.x, back: sb.min.z, front: sb.max.z, under: sb.min.y, top: sb.max.y, rAt,
  };
  // the root's origin (and, treading, the waterline over it) in unit space
  out.rootAt = new THREE.Vector3().applyMatrix4(N);
  out.waterAt = out.rootAt.y + WATER_ROOT * U.k;
  return out;
}
// a moving pose: bake() at its middle, and the stroke as two morph targets. Four strokes sampled a quarter-turn apart
// give the stroke's first harmonic exactly: pos(p) = mid + cos(p) A + sin(p) B, in each mesh's own space
function bakeMoving(p, pose, U) {
  const P = pivotsOf(p), S = [];
  for (let k = 0; k < 4; k++) { stroke(pose, P, (k * Math.PI) / 2); p.root.updateMatrixWorld(true); S.push(sample(p, U)); }
  stroke(pose, P, 0); p.root.updateMatrixWorld(true);
  const out = bake(p, U);
  const fourier = (key) => {
    const n = S[0][key].length, mid = new Float32Array(n), A = new Float32Array(n), B = new Float32Array(n);
    for (let i = 0; i < n; i++) { const a = S[0][key][i], b = S[1][key][i], c = S[2][key][i], d = S[3][key][i]; mid[i] = (a + b + c + d) / 4; A[i] = (a - c) / 2; B[i] = (b - d) / 2; }
    return { mid, A, B };
  };
  const sk = fourier('sk'), re = fourier('re');
  out.skinPos.array.set(sk.mid); out.skinPos.needsUpdate = true;
  out.skinA = sk.A; out.skinB = sk.B;
  out.rest.pos = Array.from(re.mid); out.rest.A = re.A; out.rest.B = re.B;
  // the flippers' own vertices (unit space, and their stroke), for anything worn on a flipper tip (Dusty's gloves), and
  // the feet's, for what is worn on a heel (Jinx's spurs)
  const L = out.skinM, lin = new THREE.Matrix3().setFromMatrix4(L), q = new THREE.Vector3();
  out.flipU = [];
  for (let i = out.nSkin; i < sk.mid.length / 3; i++) {
    const at = new THREE.Vector3(sk.mid[i * 3], sk.mid[i * 3 + 1], sk.mid[i * 3 + 2]).applyMatrix4(L);
    out.flipU.push({ at, A: q.set(sk.A[i * 3], sk.A[i * 3 + 1], sk.A[i * 3 + 2]).applyMatrix3(lin).toArray(), B: q.set(sk.B[i * 3], sk.B[i * 3 + 1], sk.B[i * 3 + 2]).applyMatrix3(lin).toArray() });
  }
  for (const i of out.feetV) out.flipU.push({ at: new THREE.Vector3().fromArray(re.mid, i * 3), A: Array.from(re.A.subarray(i * 3, i * 3 + 3)), B: Array.from(re.B.subarray(i * 3, i * 3 + 3)) });
  out.moving = true;
  return out;
}
let BAKED = null;   // { tread, twave, swim, sit }: baked once, the first time the folk are made
function bakeAll() {
  if (BAKED) return BAKED;
  const k = unitOf(posed('stand')).k;
  const tr = posed('tread'), Ut = unitOf(tr, k);
  const tread = bakeMoving(tr, 'tread', Ut);
  const twave = bakeMoving(tr, 'twave', Ut);   // (the same frame as tread's: the swap between them doesn't jump)
  const sw = posed('swim'), swim = bakeMoving(sw, 'swim', unitOf(sw, k));
  const si = posed('sit'), sit = bake(si, unitOf(si, k, true));
  BAKED = { tread, twave, swim, sit, k };
  return BAKED;
}
// a person's own copy of the penguin's skin material: their colour, the same shader (one program for all of them)
function skinFor(tpl, color) {
  const m = tpl.clone();
  // (where the face is painted, their own copy: a swimmer's face slides from the crown to the front as they come up to
  // tread, so setPose sets it again; the same shader and program)
  const own = {}; for (const k in tpl.userData.pgU) own[k] = { value: tpl.userData.pgU[k].value.clone() };
  m.onBeforeCompile = (sh, r) => { tpl.onBeforeCompile(sh, r); Object.assign(sh.uniforms, own); };
  m.customProgramCacheKey = tpl.customProgramCacheKey; m.userData = { pgU: own };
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
// a corner of cloth lying on something round, seen from the front only: from the left and right of its top edge, over the
// middle of that edge, to its tip (as many triangles as tri)
function corner(l, r, m, tip) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([...l, ...tip, ...m, ...m, ...tip, ...r], 3));
  g.computeVertexNormals();
  return g;
}
// one person in one pose: { geo (the rest, unit space; with the stroke's two morph targets if the pose moves), M, top }
function personGeo(o, B) {
  const hc = [new THREE.Color(o.hat).multiplyScalar(0.92), new THREE.Color(o.hat), new THREE.Color(o.band)];
  const R = B.rest, n = R.pos.length / 3, hs = o.hatScale ?? 1, Q = B.probe;
  const pos = R.pos.slice(), col = R.col.slice(), nor = R.nor, lift = R.lift.slice();
  for (let i = 0; i < n; i++) {
    const k = R.hat[i]; if (k < 0) continue;
    col[i * 3] = hc[k].r; col[i * 3 + 1] = hc[k].g; col[i * 3 + 2] = hc[k].b;
    if (hs !== 1) for (let c = 0; c < 3; c++) pos[i * 3 + c] = B.hatAt.getComponent(c) + (pos[i * 3 + c] - B.hatAt.getComponent(c)) * hs;
  }
  // the bandana round where a neck would be, its corner hanging in front, and whatever else they wear or carry. The ring
  // lies on the skin all the way round (TIE off it), and is shaded as the plain round band it is (`round`)
  const parts = [];
  const yN = Q.beak.lo - 0.065, y0 = yN - 0.026, y1 = yN + 0.026;
  const at = (a, y, off = TIE) => { const s = Math.sin(a), c = Math.cos(a), r = skinOut(B, 0, y, 0, s, 0, c) + off; return [s * r, y, c * r]; };
  if (B === BAKED.swim) {   // (prone: the neck runs along z; the bandana is a ring round the body just behind the face)
    const zN = Q.beak.c.z - 0.11, yM = midAt(B, zN), ring = (u, t, out) => { const a = u * TAU, z = zN + (t - 0.5) * 0.052; const s = Math.sin(a), c = Math.cos(a), r = skinOut(B, 0, yM, z, s, c, 0) + TIE; out.set(s * r, c * r + yM, z); };
    parts.push({ geo: round(sheet(22, 1, ring, (p, u, v, nn) => nn.x * p.x + nn.y * (p.y - yM) < 0), (p, n) => n.set(p.x, p.y - yM, 0)), color: o.bandana });
    const c0 = [], c1 = [], c2 = []; ring(0.47, 0.5, _a); c0.push(_a.x, _a.y, _a.z); ring(0.53, 0.5, _a); c1.push(_a.x, _a.y, _a.z); ring(0.5, 0.5, _a); c2.push(_a.x, _a.y - 0.09, _a.z - 0.03);
    parts.push({ geo: tri(c0, c1, c2), color: o.bandana });
  } else {
    parts.push({ geo: round(sheet(22, 1, (u, t, out) => out.set(...at(u * TAU, lerp(y0, y1, t)))), (p, n) => n.set(p.x, 0, p.z)), color: o.bandana });
    const e = 2 * TIE;   // (over the ring, its top edge bent round with it)
    parts.push({ geo: round(corner(at(-0.36, y0 + 0.01, e), at(0.36, y0 + 0.01, e), at(0, y0 + 0.01, e), at(0, y0 - 0.095, 0.024)), (p, n) => n.set(p.x, 0, p.z)), color: o.bandana });
  }
  o.extras?.(parts, Q, B);
  // (merged a group per lift: a part may glow a little more, as Hollis's white moustache does; a part that rides a
  // flipper tip or a heel (`follow`) takes its stroke)
  const groups = new Map();
  for (const q of parts) {
    const k = q.lift ?? 0.22; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(q);
    q.count = q.geo.index ? q.geo.index.count : q.geo.attributes.position.count;
    q.mA = null;
    if (q.follow && B.flipU) {
      let best = null, bd = Infinity;
      for (const f of B.flipU) { const d = (f.at.x + f.A[0] - q.pos[0]) ** 2 + (f.at.y + f.A[1] - q.pos[1]) ** 2 + (f.at.z + f.A[2] - q.pos[2]) ** 2; if (d < bd) { bd = d; best = f; } }
      if (best) { q.pos = [q.pos[0] - best.A[0], q.pos[1] - best.A[1], q.pos[2] - best.A[2]]; q.mA = best.A; q.mB = best.B; }
    }
  }
  const mine = [...groups].map(([k, ps]) => ({ k, ps: ps.map((q) => ({ count: q.count, mA: q.mA, mB: q.mB })), g: mergeColored(ps) }));
  const m = mine.reduce((a, q) => a + q.g.attributes.position.count, 0);
  const P = new Float32Array((n + m) * 3), Nn = new Float32Array((n + m) * 3), Cc = new Float32Array((n + m) * 3), Lf = new Float32Array(n + m);
  const MA = B.moving ? new Float32Array((n + m) * 3) : null, MB = B.moving ? new Float32Array((n + m) * 3) : null;
  P.set(pos); Nn.set(nor); Cc.set(col); Lf.set(lift);
  if (MA) { MA.set(R.A); MB.set(R.B); }
  let o0 = n;
  for (const { k, ps, g } of mine) {
    const c = g.attributes.position.count;
    P.set(g.attributes.position.array, o0 * 3); Nn.set(g.attributes.normal.array, o0 * 3); Cc.set(g.attributes.color.array, o0 * 3); Lf.fill(k, o0, o0 + c);
    if (MA) { let j = o0; for (const q of ps) { if (q.mA) for (let i = 0; i < q.count; i++) { MA.set(q.mA, (j + i) * 3); MB.set(q.mB, (j + i) * 3); } j += q.count; } }
    o0 += c; g.dispose();
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(Nn, 3));
  g.setAttribute('color', new THREE.BufferAttribute(Cc, 3)); g.setAttribute('pgLift', new THREE.BufferAttribute(Lf, 1));
  if (MA) { g.morphAttributes.position = [new THREE.BufferAttribute(MA, 3), new THREE.BufferAttribute(MB, 3)]; g.morphTargetsRelative = true; }
  g.computeBoundingSphere(); g.computeBoundingBox();
  g.userData.triangles = (n + m) / 3;
  return { geo: g, M: B.skinM.clone(), top: Math.max(g.boundingBox.max.y, Q.top), bottom: Math.min(g.boundingBox.min.y, Q.under) };
}
// how far the skin is from a point inside it (unit space) along a unit direction: found on the egg's own surface
// (penguin.js eggRatio), so what is laid on it follows it however the egg lies
function skinOut(B, x, y, z, dx, dy, dz) {
  let lo = 0, hi = 0.8;
  for (let i = 0; i < 20; i++) { const r = (lo + hi) / 2; _v.set(x + dx * r, y + dy * r, z + dz * r).applyMatrix4(B.skinI); if (B.ratio(_v.x, _v.y, _v.z) < 1) lo = r; else hi = r; }
  return (lo + hi) / 2;
}
// a swimmer's body is long along z: the height of its middle at depth z (halfway from its belly to its back there)
function midAt(B, z) {
  let lo = 1e9, hi = -1e9;
  for (let i = 0; i <= 60; i++) { const y = -0.6 + i * 0.02; _v.set(0, y, z).applyMatrix4(B.skinI); if (B.ratio(_v.x, _v.y, _v.z) < 1) { lo = Math.min(lo, y); hi = Math.max(hi, y); } }
  return lo < hi ? (lo + hi) / 2 : 0;
}
// a band's normals made plainly round: straight out from its middle (out(p, n) sets n), so no facet of it shades darker
function round(g, out) {
  const P = g.attributes.position, N = g.attributes.normal;
  for (let i = 0; i < P.count; i++) { out(_a.fromBufferAttribute(P, i), _n); _n.normalize(); N.setXYZ(i, _n.x, _n.y, _n.z); }
  return g;
}
// the skin geometries of a pose (shared by everyone in that pose): all the rings, and half of them; the stroke's two
// morph targets on both
function skinGeos(B) {
  if (B.geos) return B.geos;
  const morph = B.moving ? [new THREE.BufferAttribute(B.skinA, 3), new THREE.BufferAttribute(B.skinB, 3)] : null;
  const mk = (idx) => {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', B.skinPos); g.setAttribute('normal', B.skinNor); g.setIndex(idx);
    if (morph) { g.morphAttributes.position = morph; g.morphTargetsRelative = true; }
    g.computeBoundingSphere(); return g;
  };
  B.geos = { near: mk(B.full), far: mk(B.half) };
  return B.geos;
}

// ---------- who they are (looks: docs/CHAPTER3.md "Characters"; colours ours) ----------
// kind: 'tread' (waits at the surface, treading water), 'swim' (swims about below, comes up to talk), 'ride' (in a
// saddle). extras(parts, Q, B): Q is where things are on the baked penguin (bake()'s probe), so what they wear sits on
// the hero's own shape (B: the pose, for what sits differently on a swimmer). hatScale: Abe's hat is a size too big.
// wide: across, against the hero.
const out3 = (c, n, d) => [c.x + n.x * d, c.y + n.y * d, c.z + n.z * d];
const flat = (c) => new THREE.Vector3(c.x, 0, c.z).normalize();   // a horizontal way out from the body's axis
const CAST = {
  hattie: { h: 1.75, body: '#7388d8', hat: '#f3e3b6', band: '#c8473d', bandana: '#d9483e', kind: 'tread', wave: true,
    extras(parts, Q, B) {   // glasses on a cord (it lies down the cheek and under the bandana)
      for (const e of Q.eyes) {
        const n = flat(e.c), r = Math.max(e.rx, e.ry) * 1.02;
        parts.push({ geo: new THREE.TorusGeometry(r, 0.008, 4, 12), pos: out3(e.c, n, 0.025), rot: [0, Math.atan2(n.x, n.z), 0], color: '#e7b84a' });
        const s = Math.sign(e.c.x), side = skinOut(B, 0, e.c.y - 0.09, 0, Math.sin(1.1 * s), 0, Math.cos(1.1 * s)) + 0.002;
        parts.push({ geo: new THREE.BoxGeometry(0.01, 0.185, 0.01), pos: [Math.sin(1.1 * s) * side, e.c.y - 0.09, Math.cos(1.1 * s) * side], rot: [0.02, 0, 0.02 * s], color: '#7a5a3c' });
      }
      const [l, r] = Q.eyes, mid = l.c.clone().add(r.c).multiplyScalar(0.5);
      parts.push({ geo: new THREE.BoxGeometry(Math.abs(r.c.x - l.c.x) * 0.45, 0.012, 0.012), pos: [mid.x, mid.y + 0.01, mid.z + 0.03], color: '#e7b84a' });
    } },
  dusty: { h: 1.6, body: '#7fa0ea', hat: '#e6c873', band: '#8a6a4c', bandana: '#4fae6a', kind: 'swim',
    extras(parts, Q, B) {   // a straw in the beak, big work gloves (on the flipper tips: they stroke with them)
      const b = Q.beak, sw = B === BAKED.swim;
      parts.push({ geo: new THREE.CylinderGeometry(0.007, 0.007, 0.26, 3), pos: sw ? [b.c.x + b.w + 0.07, b.c.y - 0.02, b.c.z + 0.02] : [b.c.x + b.w + 0.07, b.c.y - 0.01, b.front - 0.01], rot: sw ? [0, 0.35, -1.57] : [0.4, 0, -1.25], color: '#f0d98a' });
      for (const t of Q.tips) parts.push({ geo: ball(6, 4), pos: [t.x, t.y, t.z], scale: [0.075, 0.085, 0.09], color: '#c9a26a', follow: true });
    } },
  hollis: { h: 1.6, body: '#7b84a2', hat: '#8a5a34', band: '#3b2a1c', bandana: '#2f4f86', kind: 'tread',
    extras(parts, Q) {   // long moustache feathers
      const b = Q.beak;
      for (const s of [-1, 1]) parts.push({ geo: ball(6, 4), pos: [b.c.x + s * (b.w + 0.025), b.lo - 0.015, b.front - 0.035], rot: [0.25, 0, 0.6 * s], scale: [0.022, 0.075, 0.016], color: '#ffffff', lift: 0.6 });
    } },
  pip: { h: 0.95, body: '#86aaf5', hat: '#ef7fa8', band: '#ffffff', bandana: '#ffd23f', kind: 'swim', play: true },
  tumble: { h: 1.0, body: '#58c0c8', hat: '#7fcf6a', band: '#ffffff', bandana: '#ff8a3a', kind: 'swim', play: true },
  sunny: { h: 1.6, body: '#6f8fe6', hat: '#ffd23f', band: '#ff8a3a', bandana: '#7fd0f0', kind: 'ride' },
  rosa: { h: 1.6, body: '#9478d6', hat: '#e0607e', band: '#f4e7c8', bandana: '#f4e7c8', kind: 'ride' },
  abe: { h: 1.25, body: '#6fb0ea', hat: '#8fd0f4', band: '#3a6ad0', bandana: '#d9483e', kind: 'ride', hatScale: 1.18 },   // the hat is a size too big
  barnaby: { h: 1.75, body: '#8794ac', hat: '#a9a294', band: '#5e4a3a', bandana: '#8a5a34', wide: 1.06, kind: 'swim', derby: true },   // ch3 part 8: (derby: also sits a saddle, in the Coral Derby)
  jinx: { h: 1.75, body: '#5c6690', hat: '#1c1c26', band: '#c9d2e0', bandana: '#6a5aa8', wide: 0.92, kind: 'swim', derby: true,   // lean (0.88 on the first, fatter egg: eased so Jinx stays lean and never skinny)
    extras(parts, Q, B) {   // a reed in the beak; silver spurs that only jingle (on the heels: they kick with the feet)
      const b = Q.beak, sw = B === BAKED.swim;
      parts.push({ geo: new THREE.CylinderGeometry(0.007, 0.007, 0.3, 3), pos: sw ? [b.c.x - b.w - 0.08, b.c.y - 0.02, b.c.z + 0.02] : [b.c.x - b.w - 0.08, b.c.y - 0.01, b.front - 0.01], rot: sw ? [0, -0.35, 1.57] : [0.4, 0, 1.3], color: '#8fbf6a' });
      if (sw) for (const s of [-1, 1]) parts.push({ geo: new THREE.ConeGeometry(0.03, 0.08, 5), pos: [0.138 * s, Q.under + 0.146, Q.back + 0.02], rot: [-1.4, 0, 0], color: '#dfe6f0', follow: true });   // (swimming, the heels are up under the body: on the backs of the feet)
      else for (const { at, n } of Q.heels) { const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(_a.set(0, 1, 0), n)); parts.push({ geo: new THREE.ConeGeometry(0.03, 0.08, 5), pos: out3(at, n, 0.042), rot: [e.x, e.y, e.z], color: '#dfe6f0', follow: true }); }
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
    // ch3 part 7c: in the water
    RISE_R: 8, SINK_R: 12,   // metres (across) from their spot at the surface: a swimmer comes up when you are this near the top, goes back down past SINK_R
    TOP_BAND: 1.6,       // ... "near the top": within this many metres under the water's surface (and down to 3 m while they are up)
    CLOSE_R: 3.5,        // ... or when you swim right up to them, at any depth (not while they work on mending day)
    RISE: 0.9,           // a swimmer's rise to the top (and back down) per second, 0..1
    CLEAR: 0.55,         // metres: a swimmer's lowest point keeps at least this far off the sea floor
    BOB: 0.035,          // metres: treading water, a gentle bob over the waves
    TREAD_RATE: 3.9, SWIM_RATE: 4.6,   // the strokes' beat, rad/s (penguin.update's tread; a slow cruise) (ch3 part 9: tread 3.9, was 3.2)
  };
  const mat = restMaterial();   // (beaks, eyes, feet, hats, bandanas and the riders' stand-in stallions: one material)
  const B = bakeAll();
  const fyAt = (x, z) => -(world.floorDepth ? world.floorDepth(x, z) : 4);
  const _w = new THREE.Vector3();
  const waterAt = (x, y, z) => { const s = world.surfaceAt ? world.surfaceAt(_w.set(x, y, z)) : 0; return s ?? 0; };
  const ts = () => hooks.topside;
  const waveAt = (x, z) => { const t = ts(); return t?.waveY ? t.waveY(x, z) : 0; };
  const folk = {}, list = [], riders = [];

  // ---------- where they are ----------
  // a spot: { x, z, yaw, turn }: their place at the surface (treading water there, or coming up there to talk); a
  // swimmer's also { hx, hy, hz } (where they swim about below; hy: how deep) and `wander` (metres: how far about)
  const pier = L.pier, barn = L.wetBarn, key = L.saddleKey, spawn = L.spawn || { x: -98, z: -130 };
  const SPOTS = {};
  if (pier) { const x = pier.x0 - 12, z = pier.z - 2.8; SPOTS.hattie = { x, z, yaw: Math.atan2(spawn.x - x, spawn.z - z), turn: true }; }   // in the water off the pier, south of it
  if (barn) {   // swimming about by the stalls, under the air pocket; up into the pocket to talk
    const x = barn.x1 - 5.6, z = barn.z + 2.6;   // (up in the pocket or down below, clear of the stall's front, where you do the jobs)
    SPOTS.dusty = { x, z, yaw: -Math.PI / 2, turn: true, hx: x - 0.6, hy: barn.y + 1.75, hz: z + 0.4, wander: 0.8 };
  }
  if (key) {   // in the water off Saddle Key's porch (the porch faces south), where it is deep enough to tread
    // ch3 part 9: out where the water is 3.5 m deep (about 20 m off the porch, south of Rosa's loop round the key), so
    // there is open water under their paddling feet from wherever you come (it was 2 m, and they read as standing)
    const z = key.z - 22.5;
    SPOTS.hollis = { x: key.x - 1, z, yaw: Math.PI, turn: true };
    SPOTS.pip = { x: key.x - 3.6, z: z - 0.9, yaw: Math.PI - 0.25, turn: true, hx: key.x - 5.4, hy: -1.15, hz: z - 3.8, wander: 1.5 };
    SPOTS.tumble = { x: key.x - 5.6, z: z + 0.5, yaw: Math.PI + 0.2, turn: true, hx: key.x - 1.6, hy: -1.2, hz: z - 4.6, wander: 1.4 };
  }

  for (const id of ORDER) {
    const o = CAST[id], kind = o.kind;
    const poseNames = kind === 'ride' ? ['sit'] : kind === 'swim' ? ['swim', 'tread', ...(o.derby ? ['sit'] : [])] : o.wave ? ['tread', 'twave'] : ['tread'];   // ch3 part 8: (+ the derby riders' saddle)
    const skinMat = skinFor(B[poseNames[0]].skinMat, o.body);
    const poses = {};
    for (const nm of poseNames) { const bk = B[nm], pg = personGeo(o, bk), sg = skinGeos(bk); poses[nm] = { geo: pg.geo, M: pg.M, top: pg.top, bottom: pg.bottom, near: sg.near, far: sg.far, face: bk.skinMat.userData.pgU }; }
    const q0 = poses[poseNames[0]];
    const mesh = new THREE.Mesh(q0.geo, mat);
    const near = new THREE.Mesh(q0.near, skinMat), far = new THREE.Mesh(q0.far, skinMat);
    for (const sk of [near, far]) { sk.matrixAutoUpdate = false; sk.matrix.copy(q0.M); sk.userData.inkHero = true; mesh.add(sk); }
    far.visible = false;
    mesh.userData.inkHero = true;   // ink: bold outline, as the penguin and the fish
    mesh.scale.set(o.h * (o.wide || 1), o.h, o.h);
    mesh.visible = false; mesh.frustumCulled = true;
    // (the strokes: one pair of influences shared by the skin and the rest)
    const infl = kind === 'ride' ? null : [0, 0];
    if (infl) { mesh.morphTargetInfluences = infl; near.morphTargetInfluences = infl; far.morphTargetInfluences = infl; }
    scene.add(mesh);
    const f = { id, name: NAMES[id], kind, mesh, near, far, poses, pose: poseNames[0], infl, h: o.h, wide: o.wide || 1, top: q0.top, sit: kind === 'ride', play: !!o.play,
      on: false, air: false, turn: false, idle: 'stand', shown: false, room: null, pos: new THREE.Vector3(), at: new THREE.Vector3(), yaw: 0, yaw0: 0, pitch: 0,
      ph: list.length * 1.7, stroke: list.length * 0.9, rider: null, row: null,
      spot: { x: 0, z: 0 }, home: new THREE.Vector3(), wander: 0, u: kind === 'tread' ? 1 : 0, up: false, water: 0,
      pose0: poseNames[0], driven: false, drivenVis: false, talkOK: false, wantSpot: undefined };   // ch3 part 8: (driven: js/derby.js places them)
    folk[id] = f; list.push(f);
  }
  function setPose(f, nm) {
    if (f.pose === nm || !f.poses[nm]) return;
    const q = f.poses[nm]; f.pose = nm;
    f.mesh.geometry = q.geo; f.near.geometry = q.near; f.far.geometry = q.far;
    f.near.matrix.copy(q.M); f.far.matrix.copy(q.M); f.top = q.top;
    const u = f.near.material.userData.pgU; for (const k in q.face) u[k].value.copy(q.face[k].value);   // (the face paint goes with the face)
  }
  // the hat's top over each of them, for the speech mark
  const markAt = (f, out) => out.set(f.mesh.position.x, f.mesh.position.y + f.h * f.top + 0.2, f.mesh.position.z);
  // the treading body's middle, for a waterline at `wy` (the water at the chest, as yours)
  const treadY = (f, wy) => wy - B.tread.waterAt * f.h;
  // how deep a swimmer may swim here: its lowest point (pitched as it hovers, nose up a little) clear of the sand
  const hoverMin = (f, x, z) => {
    let fy = fyAt(x, z); for (let a = 0; a < 6; a++) fy = Math.max(fy, fyAt(x + Math.cos(a * 1.047) * 0.8, z + Math.sin(a * 1.047) * 0.8));
    return fy + TUNE.CLEAR + f.h * 0.62;
  };
  function place(id, spot) {
    const f = folk[id]; if (!f) return null;
    if (f.driven) { f.wantSpot = spot; return f; }   // ch3 part 8: (the derby has them: where to go once it lets them go)
    if (!spot) { f.on = false; f.mesh.visible = false; return f; }
    f.on = true; f.yaw = f.yaw0 = spot.yaw || 0; f.turn = !!spot.turn; f.air = false;
    f.spot.x = spot.x; f.spot.z = spot.z;
    if (f.kind === 'swim') {
      const hx = spot.hx ?? spot.x, hz = spot.hz ?? spot.z;
      f.water = waterAt(spot.x, spot.hy ?? -2, spot.z);
      const deep = Math.max(hoverMin(f, hx, hz), Math.min(spot.hy ?? (f.water - 1.8), f.water - 1.2));
      f.home.set(hx, deep, hz); f.wander = spot.wander ?? 0.4;
      f.u = 0; f.up = false; setPose(f, 'swim');
      f.pos.copy(f.home);
    } else {
      f.water = waterAt(spot.x, -0.5, spot.z);
      f.u = 1; setPose(f, 'tread');
      f.pos.set(spot.x, treadY(f, f.water), spot.z);
    }
    f.at.set(spot.x, f.water - 0.3, spot.z);   // (talking: from the water by their spot at the surface)
    f.mesh.position.copy(f.pos); f.mesh.rotation.set(0, f.yaw, 0, 'YXZ');
    return f;
  }
  for (const id of Object.keys(SPOTS)) place(id, SPOTS[id]);
  // the same room: nobody is talked to through the Wet Barn's walls or roof (Dusty from outside it, anyone outside from
  // in it). In it = inside its footprint and under its eaves (the air pocket is; the door is further than talking reach)
  const inBarn = (p) => p.x > barn.x0 - 0.5 && p.x < barn.x1 && p.z > barn.z0 && p.z < barn.z1 && p.y < -1.95;
  if (barn) for (const f of list) f.room = (P) => inBarn(P.pos) === inBarn(f.kind === 'swim' ? f.home : f.pos);

  // ---------- the riders out training: set loops, a rest at a corral each lap ----------
  // (x, z) round the ranch; `under`: this one rides under the water, the others with the stallion under and the rider's
  // head in the air. Each loop passes a corral's gate, where the rider stops a while with the stallions.
  const LOOPS = {
    sunny: { coat: '#f2a65a', pale: '#ffe2a8', pts: [[-58, -70], [-40, -82.5], [-27, -92], [-33, -106], [-50, -104], [-60, -88]], stop: 1, s0: 0.55 },
    rosa: { coat: '#b48be0', pale: '#f0dcff', under: true, pts: [[-20.5, 41], [-10, 61], [8, 59], [17.5, 48], [26.5, 34], [22, 20.5], [9.5, 22.5], [-12.5, 23]], stop: 6, s0: 0.2 },
    abe: { coat: '#6fcfc0', pale: '#d8fff2', pts: [[30, -80], [42, -82.5], [55, -84], [58, -98], [46, -108], [30, -102]], stop: 1, s0: 0.7, wobble: true },
  };
  // ch3 part 7c: a rider reined in (or parked) sits at the surface: the seat this far under the water, so the rider's
  // middle is just under the waterline, head and shoulders out (never so low the rider's feet near the sand)
  // (fix: never so low the stand-in stallion under them reaches the sand: the seat at least MOUNT_CLEAR over the floor
  // anywhere under the stallion)
  const midOf = (f) => (B.sit.probe.top + B.sit.probe.under) * 0.5 * f.h;   // seat -> the rider's middle
  const topSeat = (f) => -0.12 - midOf(f);                                   // the seat that puts that middle just under the waterline
  const MOUNT_CLEAR = SEAT.y * MOUNT_H + 0.3;
  const floorUnder = (x, z) => { let fy = fyAt(x, z); for (let a = 0; a < 6; a++) fy = Math.max(fy, fyAt(x + Math.cos(a * 1.047) * 1.1, z + Math.sin(a * 1.047) * 1.1)); return fy; };
  const seatTop = (f, x, z) => Math.max(topSeat(f), floorUnder(x, z) + MOUNT_CLEAR);
  // a rider is talked to only at the surface: their middle within this of the waterline (the exit criterion's 0.6, less a margin)
  const TALK_BAND = 0.48;
  // where a rider whose card is open may rein in: water deep enough for the stallion under them at the surface seat, and
  // nothing solid (an island, a cave's rock, a boulder) within a metre of rider or stallion
  const _q = new THREE.Vector3();
  function reinOk(f, x, z) {
    const seat = topSeat(f);
    if (floorUnder(x, z) + MOUNT_CLEAR > seat + 0.3) return false;
    if (world.solidDist) for (const dy of [0.5, 0, -0.7, -1.3]) if (world.solidDist(_q.set(x, seat + dy, z)) < 1.1) return false;
    for (const c of world.colliders || []) {
      const dx = x - c.x, dz = z - c.z;
      if (c.y !== undefined) { const dy = seat - 0.65 - c.y; if (dx * dx + dy * dy + dz * dz < (c.r + 1.6) ** 2) return false; }
      else if (dx * dx + dz * dz < (c.r + 1.1) ** 2) return false;
    }
    return true;
  }
  // [side (1 = your right), metres to the side, metres ahead]: the first that is clear wins
  const REIN_TRY = [[1, 2.4, 1.2], [-1, 2.4, 1.2], [1, 3.4, -0.6], [-1, 3.4, -0.6], [1, 2.2, 3], [-1, 2.2, 3], [1, 4.5, 1.2], [-1, 4.5, 1.2], [0, 0, 4], [0, 0, -3.5]];
  for (const id of Object.keys(LOOPS)) {
    const lp = LOOPS[id], f = folk[id];
    const curve = new THREE.CatmullRomCurve3(lp.pts.map(([x, z]) => new THREE.Vector3(x, 0, z)), true, 'catmullrom', 0.5);
    const len = curve.getLength(), n = Math.max(16, Math.ceil(len / 0.5));
    const px = new Float32Array(n), pz = new Float32Array(n), py = new Float32Array(n), p = new THREE.Vector3();
    for (let i = 0; i < n; i++) {
      curve.getPointAt(i / n, p); px[i] = p.x; pz[i] = p.z;
      const depth = -fyAt(p.x, p.z);
      // the rider's seat: a surface rider's head and hat are out and the stallion under; one under water rides as deep as the floor allows (to 2.6 m)
      // (fix: a surface rider's middle never more than ~0.3 m under the waterline: small Abe's seat is not as deep as Sunny's)
      py[i] = lp.under ? -clamp(depth - 2.1, 1.4, 2.6) :   // (the stallion under her reaches 1.6 m down: clear of the seabed's things)
        -clamp(depth - 1.45, 0.3, Math.min(1.05, midOf(f) + 0.3));
    }
    for (let k = 0; k < 3; k++) for (let i = 0; i < n; i++) py[i] = (py[(i + n - 1) % n] + py[i] * 2 + py[(i + 1) % n]) / 4;   // (no steps in the ride's height)
    const mount = new THREE.Mesh(mountGeo(lp.coat, lp.pale), mat);
    mount.userData.inkHero = true;
    mount.scale.setScalar(MOUNT_H); mount.visible = false;
    scene.add(mount);
    let stopS = 0; { let bd = 1e9; for (let i = 0; i < n; i++) { const d = (px[i] - lp.pts[lp.stop][0]) ** 2 + (pz[i] - lp.pts[lp.stop][1]) ** 2; if (d < bd) { bd = d; stopS = (i / n) * len; } } }
    const r = { id, f, len, n, px, pz, py, mount, real: null, s: lp.s0 * len, v: TUNE.RIDE, stopS, rest: 0, rested: false, rein: 0, talked: false, linger: 0, y0: 0, u: 0, up: false, pkx: NaN, pkz: 0, wobble: !!lp.wobble, under: !!lp.under,
      pos: new THREE.Vector3(), yaw: 0, hx: 0, hy: 0, hz: 0 };
    f.rider = r; f.on = true; riders.push(r);
  }

  // ---------- TALK ----------
  for (const f of list) {
    f.row = {
      id: 'talk-' + f.id, word: 'TALK', label: 'Talk to ' + f.name, glyph: 'talk',
      near(P) {
        if (f.driven) { if (!f.talkOK || !f.shown) return null; const dx = P.pos.x - f.at.x, dy = P.pos.y - f.at.y, dz = P.pos.z - f.at.z, d2 = dx * dx + dy * dy + dz * dz; return d2 < TUNE.REACH * TUNE.REACH ? Math.sqrt(d2) : null; }   // ch3 part 8: (the derby's riders: talked to while they wait at the line)
        if (!f.on || !f.shown || (f.room && !f.room(P))) return null;
        if (f.kind === 'swim' && f.u < 0.92 && C.parts.story?.speaker !== f.id) return null;   // (a swimmer talks once up at the surface)
        if (f.rider && !(C.parts.story?.speaker === f.id && f.rider.rein > 0.9) && Math.abs(f.pos.y + midOf(f) - waveAt(f.pos.x, f.pos.z)) > TALK_BAND) return null;   // (a rider too: TALK, and the mark, only once up)
        const dx = P.pos.x - f.at.x, dy = P.pos.y - f.at.y, dz = P.pos.z - f.at.z, d2 = dx * dx + dy * dy + dz * dz;
        return d2 < TUNE.REACH * TUNE.REACH ? Math.sqrt(d2) : null;
      },
      run() { C.parts.story?.talkTo(f.id); },
      mark(out) { if (!f.mesh.visible) return false; markAt(f, out); return true; },
    };
  }

  let active = false, rowsIn = false;
  const cam = new THREE.Vector3();
  // ch3 part 9: the little ripple ring at the waterline round anyone treading at the top (yours is drawn in the sea's
  // own shader, js/surface.js: the same foam collar and rings going out, here on one instanced quad each)
  const RING = { R: 2.4, SEE: 60 };
  const ringGeo = new THREE.PlaneGeometry(RING.R * 2, RING.R * 2); ringGeo.rotateX(-Math.PI / 2);
  const ringK = new THREE.InstancedBufferAttribute(new Float32Array(list.length || 1), 1); ringK.setUsage(THREE.DynamicDrawUsage);
  ringGeo.setAttribute('aK', ringK);
  const ringU = { uTime: { value: 0 } };
  const ringMat = new THREE.ShaderMaterial({
    uniforms: ringU, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: 'attribute float aK; varying vec2 vP; varying float vK; void main() { vP = position.xz; vK = aK; gl_Position = projectionMatrix * viewMatrix * modelMatrix * instanceMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float uTime; varying vec2 vP; varying float vK; void main() {
      float d = length(vP);
      float collar = smoothstep(0.38, 0.55, d) * (1.0 - smoothstep(0.62, 0.9, d));
      float rings = smoothstep(0.55, 1.0, sin((d - uTime * 0.9) * 6.5)) * exp(-d * 0.9) * smoothstep(0.5, 0.8, d);
      float a = clamp(collar * 0.75 + rings * 0.5, 0.0, 1.0) * vK * (1.0 - smoothstep(${(RING.R - 0.6).toFixed(1)}, ${RING.R.toFixed(1)}, d));
      if (a < 0.01) discard;
      gl_FragColor = vec4(0.96, 1.0, 1.0, a * 0.85); }`,
  });
  ringMat.userData.inkKind = 0;
  const rings = new THREE.InstancedMesh(ringGeo, ringMat, list.length || 1);
  rings.name = 'ch3-folk-ripples'; rings.frustumCulled = false; rings.renderOrder = 6; rings.count = 0;
  rings.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  scene.add(rings);
  const _rq = new THREE.Quaternion(), _rs = new THREE.Vector3(), _rp = new THREE.Vector3(), _rm = new THREE.Matrix4();
  function ripples(time, calm) {
    if (!calm) ringU.uTime.value = time;
    let n = 0;
    for (const f of list) {
      if (!f.on || !f.shown || f.driven || f.rider) continue;
      const top = f.kind === 'swim' ? sstep(0.8, 1, f.u) : 1;
      if (top <= 0.01) continue;
      if ((f.pos.x - cam.x) ** 2 + (f.pos.z - cam.z) ** 2 > RING.SEE * RING.SEE) continue;
      const wy = f.pos.y + B.tread.waterAt * f.h;   // (treadY's other way round: the waterline on them)
      _rm.compose(_rp.set(f.pos.x, wy + 0.012, f.pos.z), _rq, _rs.setScalar(f.h * 0.66 * (CAST[f.id].wide || 1)));
      rings.setMatrixAt(n, _rm); ringK.array[n] = top; n++;
    }
    rings.count = n;
    rings.instanceMatrix.needsUpdate = true; ringK.needsUpdate = true;
  }
  const turnTo = (cur, want, k) => { let d = want - cur; d -= Math.round(d / TAU) * TAU; return cur + d * k; };

  // ch3 part 7: a rider parked (mending day): off the loop, still in the saddle at the surface, turned to whoever they
  // are talking to, working from the saddle if their idle is 'work'
  function parked(r, dt, P, time, calm, speaker) {
    const f = r.f, k = r.park, talking = speaker === f.id;
    const want = talking ? Math.atan2(P.pos.x - k.x, P.pos.z - k.z) : k.yaw;
    r.yaw = turnTo(r.yaw, want, damp(3, dt)); r.v = 0;
    const y0 = seatTop(f, k.x, k.z) + (calm ? 0 : waveAt(k.x, k.z) * 0.8);
    const bob = calm ? 0 : Math.sin(time * 1.6 + f.ph) * 0.05, work = !calm && f.idle === 'work' && !talking ? 0.1 + Math.sin(time * 2.4 + f.ph) * 0.1 : 0;
    r.pos.set(k.x, y0 + bob, k.z); r.y0 = y0;
    { const kk = -SEAT.z * MOUNT_H; r.mount.position.set(k.x + Math.sin(r.yaw) * kk, y0 + bob - SEAT.y * MOUNT_H, k.z + Math.cos(r.yaw) * kk); r.mount.rotation.set(0.08, r.yaw, 0, 'YXZ'); }
    f.pos.set(k.x, y0 + bob, k.z); f.yaw = r.yaw;
    f.mesh.position.copy(f.pos); f.mesh.rotation.set(0.04 + work, f.yaw, 0, 'YXZ');
    f.at.set(k.x, y0 + bob + f.h * 0.5, k.z);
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
    // ch3 part 7c fix: they come up as the swimmers do: while you are near the top close by, they ride at the surface
    // (Rosa, who rides under the water, rises to it), and go back to their own height once you have gone
    const across = Math.hypot(P.pos.x - r.pos.x, P.pos.z - r.pos.z), pu = -P.pos.y;
    if (!r.up) r.up = across < TUNE.RISE_R && pu < TUNE.TOP_BAND;
    else r.up = across < TUNE.SINK_R && pu < TUNE.TOP_BAND + 0.9;
    r.u = clamp(r.u + (r.up ? 1 : -1) * TUNE.RISE * dt * (calm ? 1.6 : 1), 0, 1);
    if (r.u > 0) y = lerp(y, Math.max(y, topSeat(f)), sstep(0, 1, r.u));   // (only ever up: further off the sand)
    // reined in alongside you while their card is open (they come to you: you are never moved), up at the surface
    r.rein = lerp(r.rein, held ? 1 : 0, damp(talking ? 3 : held ? 6 : 0.9, dt));
    if (!talking) r.pkx = NaN;
    if (r.rein > 0.002) {
      // where: to your right, a little ahead, where the water is deep and clear (else the other side, or further out);
      // worked out as the card opens and again only if you swim off from there (turning doesn't swing them round)
      if (talking && !((P.pos.x - r.pkx) ** 2 + (P.pos.z - r.pkz) ** 2 < 1.5 * 1.5)) {
        const first = Number.isNaN(r.pkx);
        r.pkx = P.pos.x; r.pkz = P.pos.z;
        const sy = Math.sin(P.yaw), cy = Math.cos(P.yaw);
        let ok = false;
        for (const [sd, side, ahead] of REIN_TRY) {
          const hx = P.pos.x - cy * side * sd + sy * ahead, hz = P.pos.z + sy * side * sd + cy * ahead;
          if (reinOk(f, hx, hz)) { r.hx = hx; r.hz = hz; ok = true; break; }
        }
        for (let k = 0; !ok && k < 36; k++) {   // (else anywhere round you out to 6 m, nearest first)
          const a = (k % 12) * 0.5236, d = 3 + Math.floor(k / 12) * 1.5, hx = P.pos.x + Math.sin(a) * d, hz = P.pos.z + Math.cos(a) * d;
          if (reinOk(f, hx, hz)) { r.hx = hx; r.hz = hz; ok = true; }
        }
        if (!ok && first) { r.hx = x; r.hz = z; }   // (nowhere clear near you, as in the shallows: they stop where they are, on their loop; or stay where they reined in)
      }
      if (talking) r.hy = seatTop(f, r.hx, r.hz);
      x = lerp(x, r.hx, r.rein); z = lerp(z, r.hz, r.rein); y = lerp(y, r.hy, r.rein);
      yaw = turnTo(yaw, Math.atan2(P.pos.x - x, P.pos.z - z), r.rein * 0.85);
    }
    r.yaw = turnTo(r.yaw, yaw, damp(5, dt));
    const bob = calm ? 0 : Math.sin(time * (2 + r.v * 0.9) + f.ph) * (0.05 + 0.02 * r.v);
    const wob = r.wobble && !calm ? Math.sin(time * 2.3 + f.ph) * 0.09 * Math.min(1, r.v) : 0;
    r.pos.set(x, y + bob, z); r.y0 = y;
    // the stallion (its feet-point 'SEAT' below the rider), leaning into its swim; then the rider on its back
    const lean = 0.1 + 0.06 * r.v;
    { const k = -SEAT.z * MOUNT_H; r.mount.position.set(x + Math.sin(r.yaw) * k, y + bob - SEAT.y * MOUNT_H, z + Math.cos(r.yaw) * k); r.mount.rotation.set(lean, r.yaw + wob, 0, 'YXZ'); }
    f.pos.set(x, y + bob, z); f.yaw = r.yaw + wob;
    f.mesh.position.copy(f.pos); f.mesh.rotation.set(lean * 0.5, f.yaw, wob * 0.6, 'YXZ');
    f.at.set(x, y + bob + f.h * 0.5, z);
  }

  // ---------- ch3 part 7c: in the water ----------
  const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const strokes = (f, rate, amp, dt, calm) => {
    if (calm) { f.infl[0] = 0; f.infl[1] = 0; return; }   // (reduced motion: a still float, the flippers at rest)
    f.stroke += dt * rate;
    f.infl[0] = Math.cos(f.stroke) * amp; f.infl[1] = Math.sin(f.stroke) * amp;
  };
  // treading water at their spot: riding the waves with a gentle bob, turned to you when you are near
  function tread(f, dt, P, time, calm, kind) {
    const x = f.spot.x, z = f.spot.z, wy = f.water + (calm ? 0 : (f.water > -0.01 ? waveAt(x, z) : 0) + Math.sin(time * 1.4 + f.ph) * TUNE.BOB);
    setPose(f, kind === 'wave' ? 'twave' : 'tread');
    strokes(f, kind === 'wave' ? 7 : TUNE.TREAD_RATE, 1, dt, calm);
    f.pos.set(x, treadY(f, wy), z);
    const px = P.pos.x - x, pz = P.pos.z - z;
    if (f.turn) f.yaw = turnTo(f.yaw, px * px + pz * pz < 30 * 30 ? Math.atan2(px, pz) : f.yaw0, damp(3, dt));
    let rx = 0, rz = 0;
    if (!calm) {
      rz = kind === 'wave' ? Math.sin(time * 3.5 + f.ph) * 0.06 : Math.sin(time * 0.9 + f.ph) * 0.03;
      rx = Math.sin(time * 0.7 + f.ph) * 0.03;
      if (kind === 'grumble') { rx -= 0.08; rz = Math.sin(time * 0.6 + f.ph) * 0.05; }
    }
    f.pitch = rx;
    f.mesh.position.copy(f.pos); f.mesh.rotation.set(rx, f.yaw, rz, 'YXZ');
  }
  // a swimmer: swims about below, comes up to the surface to talk while you are near the top close by (or talking to
  // them), and goes back down once you have gone. u: 0 below .. 1 treading at the top
  const _h = new THREE.Vector3();
  function swimmer(f, dt, P, time, calm, speaker) {
    const sx = f.spot.x, sz = f.spot.z, talking = speaker === f.id;
    const ddx = P.pos.x - sx, ddz = P.pos.z - sz, across = Math.hypot(ddx, ddz), under = f.water - P.pos.y;
    const sameRoom = !f.room || f.room(P);
    const work = f.idle === 'work' || f.idle === 'hard' || f.idle === 'grumble';   // (at work on mending day: up only for someone at the top)
    const dd = work || !sameRoom ? Infinity : P.pos.distanceToSquared(f.u > 0.5 ? f.home : f.pos);
    if (!f.up) f.up = talking || dd < TUNE.CLOSE_R ** 2 || (sameRoom && across < TUNE.RISE_R && under < TUNE.TOP_BAND);
    else f.up = talking || dd < (TUNE.CLOSE_R + 2) ** 2 || (sameRoom && across < TUNE.SINK_R && under < TUNE.TOP_BAND + 0.9);
    const was = f.u;
    f.u = clamp(f.u + (f.up ? 1 : -1) * TUNE.RISE * dt * (calm ? 1.6 : 1), 0, 1);
    const rising = f.u >= was;
    // below: about their spot, slowly round a little loop (the kids: livelier), strokes as they go
    const t = time * (f.play ? 0.55 : 0.3) + f.ph, w = calm ? 0 : f.wander;
    _h.set(f.home.x + Math.cos(t) * w, f.home.y + (calm ? 0 : Math.sin(t * 2.1) * (f.play ? 0.22 : 0.1)), f.home.z + Math.sin(t) * w);
    let yawB = w > 0.05 ? Math.atan2(-Math.sin(t), Math.cos(t)) : f.yaw0;   // (along the loop)
    let pitchB = calm ? -0.18 : -0.18 + Math.sin(t * 2.1 + 0.8) * 0.12;
    if (f.idle === 'work') { pitchB = calm ? 0.2 : 0.2 + Math.sin(time * 2.4 + f.ph) * 0.18; yawB = f.yaw0; }
    else if (f.idle === 'hard') { pitchB = calm ? 0.3 : 0.3 + Math.sin(time * 4.2 + f.ph) * 0.22; yawB = f.yaw0; }
    else if (f.idle === 'grumble') { pitchB = -0.5; yawB = f.yaw0 + (calm ? 0 : Math.sin(time * 0.5 + f.ph) * 0.3); }
    // up: treading at their spot at the surface
    const wy = f.water + (calm ? 0 : (f.water > -0.01 ? waveAt(sx, sz) : 0) + Math.sin(time * 1.4 + f.ph) * TUNE.BOB);   // (the Wet Barn's pocket has no waves)
    const k = sstep(0, 1, f.u);
    const topY = treadY(f, wy);
    f.pos.set(lerp(_h.x, sx, k), lerp(_h.y, topY, k), lerp(_h.z, sz, k));
    const px = P.pos.x - f.pos.x, pz = P.pos.z - f.pos.z;
    if (f.u >= 0.97) {   // at the top: treading, turned to you
      setPose(f, 'tread');
      strokes(f, TUNE.TREAD_RATE, 1, dt, calm);
      f.yaw = turnTo(f.yaw, Math.atan2(px, pz), damp(3, dt)); f.pitch = 0;
      const rz = calm ? 0 : Math.sin(time * 0.9 + f.ph) * 0.03;
      f.mesh.position.copy(f.pos); f.mesh.rotation.set(0, f.yaw, rz, 'YXZ');
      return;
    }
    setPose(f, 'swim');
    // on the way: nose up to rise (upright at the top), nose down to go back below; facing where they go, or you
    let pitch;
    if (f.u <= 0.001) pitch = pitchB;
    else if (rising) pitch = lerp(pitchB, -Math.PI / 2 + 0.05, sstep(0, 0.9, f.u));
    else pitch = lerp(pitchB, -Math.PI / 2 + 0.05, sstep(0.75, 1, f.u)) + 0.9 * Math.sin(Math.PI * clamp(f.u / 0.8, 0, 1));
    const yawT = f.u > 0.001 ? (rising ? Math.atan2(px, pz) : Math.atan2(_h.x - f.pos.x, _h.z - f.pos.z)) : yawB;
    f.yaw = turnTo(f.yaw, yawT, damp(f.u > 0.001 ? 3 : 1.5, dt)); f.pitch = pitch;
    const busy = f.idle === 'hard' ? 1.5 : f.idle === 'grumble' ? 0.55 : 1;
    strokes(f, TUNE.SWIM_RATE * busy * (f.play ? 1.2 : 1), 1, dt, calm);
    f.mesh.position.copy(f.pos); f.mesh.rotation.set(pitch, f.yaw, 0, 'YXZ');
  }
  // where a worker carries a coral piece (js/mend.js): in front of the flippers, whatever their pose
  const HOLD = { swim: new THREE.Vector3(0.12, -0.2, 0.36), tread: new THREE.Vector3(0.22, 0.02, 0.3), twave: new THREE.Vector3(0.22, 0.02, 0.3), sit: new THREE.Vector3(0, 0.62, 0.38) };
  function holdAt(id, out) {
    const f = folk[id]; if (!f) return null;
    f.mesh.updateMatrixWorld();
    return f.mesh.localToWorld(out.copy(HOLD[f.pose] || HOLD.tread));
  }

  // their own stallion (js/stallion.js) under a rider near enough to see it well: put so that its saddle is where the
  // rider sits. Further off, the plain one.
  const REAL_SEE = 45, _sw = new THREE.Vector3();
  function underRider(r) {
    const h = r.real, m = r.f.mesh;
    h.yaw = m.rotation.y; h.pitch = -0.2 * (r.under ? r.u : 1) + 0.03 * r.v; h.roll = m.rotation.z; h.speed = clamp(r.v / 6, 0, 1); h.moodName = 'happy'; h.look = null;
    h.group.rotation.set(h.pitch, h.yaw, h.roll); h.group.updateMatrixWorld(true);
    h.s.seatAnchor.getWorldPosition(_sw); h.pos.sub(_sw).add(m.position);
  }

  const api = {
    TUNE, folk, list, riders, CAST, LOOPS, SPOTS, B,
    // where one of them is now ({ x, y, z }), or null if they are not out
    where(id) { const f = folk[id]; return f && f.on ? f.pos : null; },
    place,                                             // (id, { x, z, yaw, turn?, hx?, hy?, hz?, wander? } | null): their place in the water, or put them away
    setIdle(id, kind) { if (folk[id]) folk[id].idle = kind; },   // 'stand' | 'wave' | 'hop' | 'work' | 'hard' | 'grumble' (mending day's)
    holdAt,                                            // (id, outVec3): where they carry something (mending day's coral)
    // a real stallion for a rider (js/stallions.js's handle), or null for the plain one
    setMount(id, h) { const r = folk[id]?.rider; if (r) { r.real = h || null; } },
    // ch3 part 7: park a rider at { x, y (the seat), z, yaw } off their loop (mending day), or null: ride on from there,
    // picking the loop up at its nearest point (7c: a parked rider sits at the surface, whatever y says)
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
    // ch3 part 8: js/derby.js takes a rider over (on) or gives them back (off). Taken, they are in the saddle ('sit'),
    // shown while drivenVis, talked to while talkOK (from f.at), and placed by the derby (f.mesh, f.pos, f.at, f.yaw);
    // their loop, their spot and mending day's place wait (a place() meanwhile is kept for when they are let go)
    drive(id, on) {
      const f = folk[id]; if (!f) return; on = !!on;
      if (f.driven === on) return;
      f.driven = on;
      if (on) {
        f.on = true; f.drivenVis = false; f.talkOK = false; f.wantSpot = undefined;
        if (f.rider) f.rider.mount.visible = false;
        if (f.infl) { f.infl[0] = 0; f.infl[1] = 0; }
        if (f.poses.sit) setPose(f, 'sit');
        return;
      }
      f.talkOK = false;
      setPose(f, f.pose0);
      if (f.rider) { const r = f.rider; r.park = null; r.v = 0; r.rest = 0; r.rested = true; r.talked = false; r.rein = 0; let bi = 0, bd = Infinity; for (let i = 0; i < r.n; i++) { const d = (r.px[i] - f.pos.x) ** 2 + (r.pz[i] - f.pos.z) ** 2; if (d < bd) { bd = d; bi = i; } } r.s = (bi / r.n) * r.len; r.pos.copy(f.pos); r.yaw = f.yaw; }
      else { const w = f.wantSpot; f.wantSpot = undefined; place(id, w === undefined ? (SPOTS[id] || null) : w); }
    },
    driven: (id) => !!folk[id]?.driven,
    begin() {
      active = true;
      if (!rowsIn) { rowsIn = true; for (const f of list) C.act.add(f.row); }
      for (const r of riders) { const own = C.parts.derby?.riders?.find((q) => q.id === r.id); if (own?.h) api.setMount(r.id, own.h); ride(r, 0, C.P, 0, true, null); }   // (out training they ride the stallion they race)
      for (const f of list) if (f.kind === 'swim' && f.on) { f.u = 0; f.up = false; }
    },
    end() { active = false; for (const f of list) { f.mesh.visible = false; f.shown = false; } for (const r of riders) r.mount.visible = false; rings.count = 0; },   // ch3 part 9: (+ the ripples)
    update(dt, P, time, camera) {
      if (!active) return;
      const calm = C.calm(), speaker = C.parts.story?.speaker || null;
      if (camera) cam.copy(camera.position); else cam.copy(P.pos);
      const see2 = TUNE.SEE * TUNE.SEE;
      const helloDue = !ch3.s.talked.includes('hello');
      for (const r of riders) if (!r.f.driven) ride(r, dt, P, time, calm, speaker);   // ch3 part 8: (not the derby's)
      for (const f of list) {
        if (f.driven) {   // ch3 part 8: the derby places them; here only whether they show, and the near or far skin
          const dx = cam.x - f.mesh.position.x, dy = cam.y - f.mesh.position.y, dz = cam.z - f.mesh.position.z, c2 = dx * dx + dy * dy + dz * dz;
          f.shown = f.drivenVis && c2 < see2;
          if (f.shown !== f.mesh.visible) f.mesh.visible = f.shown;
          const far = c2 > FAR * FAR; if (f.far.visible !== far) { f.far.visible = far; f.near.visible = !far; }
          continue;
        }
        if (!f.on) { f.shown = false; if (f.mesh.visible) f.mesh.visible = false; continue; }
        const dx = cam.x - f.pos.x, dy = cam.y - f.pos.y, dz = cam.z - f.pos.z, c2 = dx * dx + dy * dy + dz * dz;
        f.shown = c2 < see2;
        const vis = f.shown;
        if (vis !== f.mesh.visible) f.mesh.visible = vis;
        const far = c2 > FAR * FAR;   // (the half-ring skin)
        if (f.far.visible !== far) { f.far.visible = far; f.near.visible = !far; }
        if (f.rider) {
          const r = f.rider, real = !!r.real && vis && c2 < REAL_SEE * REAL_SEE;
          if (r.real) { r.real.visible = real; if (real) underRider(r); }
          r.mount.visible = vis && !real; continue;
        }
        if (f.kind === 'swim') { swimmer(f, dt, P, time, calm, speaker); continue; }
        if (!vis) continue;
        const px = P.pos.x - f.spot.x, pz = P.pos.z - f.spot.z, d2 = px * px + pz * pz;
        const kind = f.id === 'hattie' && helloDue && d2 < 45 * 45 ? 'wave' : f.idle;
        tread(f, dt, P, time, calm, kind);
      }
      ripples(time, calm);   // ch3 part 9
    },
  };
  return api;
}
