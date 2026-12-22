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
    else pv.rotation.set(0.3 + k * 0.34, 0, 0.2 * s);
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
  // the flippers' own vertices (unit space, and their stroke), for anything worn on a flipper tip (Dusty's gloves)
  const L = out.skinM, lin = new THREE.Matrix3().setFromMatrix4(L), q = new THREE.Vector3();
  out.flipU = [];
  for (let i = out.nSkin; i < sk.mid.length / 3; i++) {
    const at = new THREE.Vector3(sk.mid[i * 3], sk.mid[i * 3 + 1], sk.mid[i * 3 + 2]).applyMatrix4(L);
    out.flipU.push({ at, A: q.set(sk.A[i * 3], sk.A[i * 3 + 1], sk.A[i * 3 + 2]).applyMatrix3(lin).toArray(), B: q.set(sk.B[i * 3], sk.B[i * 3 + 1], sk.B[i * 3 + 2]).applyMatrix3(lin).toArray() });
  }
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
