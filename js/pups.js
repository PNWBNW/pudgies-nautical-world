// Sawyer's Seal Pups (chapter two): seven true (earless) seal pups playing keep-away with the Shardbearer's four objects
// under the crowned berg on the Rime Coast. See docs/CHAPTER2.md (§2) and docs/CH2_CONTRACT.md for what this must do.
//
// The pups are cartoon in look and real in motion: each is one skinned mesh (head, neck, chest, belly, hips and tail
// bones, a jaw, two fore and two hind flippers) driven by a small swimming model. Thrust comes from the back: the hind
// flippers scull side to side and the rear body flexes with them in a travelling wave, then the pup glides. Turns are
// rate-limited and banked; the front flippers stay tucked and flare to brake and steer. Throws and catches are animated
// through the head and neck, and an object is always somewhere real: in a mouth, in the water, or in the satchel.
//
// One draw call per pup (7), one per object and its glow (2 each), one for Fizz's bubbles.
import * as THREE from '../vendor/three.module.min.js';
import { clamp, lerp, damp, smoothstep, mulberry32, mergeColored } from './util.js';
import { OBJECTS, PUPS } from './ch2state.js';

const TAU = Math.PI * 2;
const V = () => new THREE.Vector3();

// ---------- who is who: how each pup swims and plays ----------
// cruise/sprint m/s, turn rad/s at speed, stamina s of sprint, throwR: how close the diver comes before a holder passes,
// band: depths it plays in on the snorkel [min, max] (the scuba doubles the deep end), coat: its pattern and colours
const STYLE = {
  scoot: { react: 0.07, cruise: 4.4, sprint: 8.2, turn: 3.0, stamina: 5.2, throwR: 6.8, band: [1, 12], size: 1, windup: 0.36,
    coat: { pat: 1, base: 0x7d8a99, belly: 0xe9eef2, mark: 0x3a4452, ring: 0xc9d3dc, scale: 9, lift: 0.3 } },
  nook: { react: 0.12, cruise: 3.8, sprint: 7.0, turn: 2.7, stamina: 4.4, throwR: 7.5, band: [3, 16], size: 0.97, windup: 0.44,
    coat: { pat: 3, base: 0x4c5260, belly: 0xb9c0c9, mark: 0x23262e, ring: 0x8e96a3, scale: 16, lift: 0.34 } },
  tootles: { react: 0.1, cruise: 4.0, sprint: 7.2, turn: 3.2, stamina: 4.4, throwR: 8, band: [0.6, 9], size: 1, windup: 0.42,
    coat: { pat: 0, base: 0xe9dcc4, belly: 0xfbf6ec, mark: 0xb78d62, ring: 0xd8c09c, scale: 3.2, lift: 0.26 } },
  glimmer: { react: 0.12, cruise: 4.0, sprint: 7.2, turn: 2.8, stamina: 4.6, throwR: 8, band: [8, 22], size: 0.98, windup: 0.4,
    coat: { pat: 2, base: 0x9fb8c9, belly: 0xeef6fa, mark: 0x5c7a90, ring: 0xd6e6ef, scale: 7, lift: 0.42 } },
  puddle: { react: 0.22, cruise: 3.6, sprint: 6.6, turn: 2.6, stamina: 4.2, throwR: 7.5, band: [1, 14], size: 1.04, windup: 0.48,
    coat: { pat: 2, base: 0xa9967c, belly: 0xf1e8da, mark: 0x6f5d48, ring: 0xd2c2a8, scale: 5, lift: 0.28 } },
  fizz: { react: 0.1, cruise: 4.0, sprint: 7.0, turn: 3.1, stamina: 4.4, throwR: 7.5, band: [1, 13], size: 0.96, windup: 0.4,
    coat: { pat: 3, base: 0x8f93ad, belly: 0xeceaf6, mark: 0xf4f3fb, ring: 0x5b5f7a, scale: 12, lift: 0.32 } },
  pebble: { react: 0.14, cruise: 3.4, sprint: 6.6, turn: 3.0, stamina: 4.2, throwR: 7, band: [5, 21], size: 0.8, windup: 0.38,
    coat: { pat: 1, base: 0x5d6470, belly: 0xd7dde3, mark: 0x2c3039, ring: 0xaab3bd, scale: 11, lift: 0.34 } },
};

// ---------- the model ----------
// Rest pose: the pup faces +z, back up (+y), +x is its left. Bones (absolute rest positions):
const BONES = [
  ['chest', -1, [0, 0, 0.03]], ['neck', 0, [0, 0.01, 0.19]], ['head', 1, [0, 0.02, 0.28]], ['jaw', 2, [0, -0.05, 0.42]],
  ['belly', 0, [0, 0, -0.12]], ['hips', 4, [0, 0, -0.32]], ['tail', 5, [0, 0, -0.5]],
  ['foreL', 0, [0.215, -0.14, 0.08]], ['foreR', 0, [-0.215, -0.14, 0.08]], ['hindL', 6, [0.03, 0, -0.66]], ['hindR', 6, [-0.03, 0, -0.66]],
];
const B = Object.fromEntries(BONES.map((b, i) => [b[0], i]));
const MOUTH = new THREE.Vector3(0, -0.1, 0.35);   // where a held object sits, in the head bone's space
// parts (aPart; flippers carry their tip parameter in the fraction)
const PART = { body: 0, eye: 1, shine: 2, nose: 3, mouth: 4, flipper: 5, jaw: 6 };
// the body's profile from tail to nose: [z, radius, height scale, centre y]
const PROFILE = [
  [-0.74, 0, 0.8, 0], [-0.71, 0.038, 0.8, 0], [-0.64, 0.066, 0.82, 0], [-0.55, 0.1, 0.85, 0], [-0.44, 0.15, 0.88, 0], [-0.3, 0.205, 0.9, 0],
  [-0.15, 0.245, 0.9, -0.005], [0.0, 0.258, 0.9, -0.005], [0.12, 0.245, 0.92, 0], [0.21, 0.207, 0.95, 0.01], [0.27, 0.2, 0.97, 0.02],
  [0.34, 0.215, 0.97, 0.03], [0.41, 0.215, 0.96, 0.03], [0.47, 0.19, 0.93, 0.022], [0.515, 0.145, 0.84, 0.0], [0.555, 0.113, 0.8, -0.012],
  [0.59, 0.088, 0.78, -0.016], [0.615, 0.055, 0.8, -0.016], [0.628, 0, 0.8, -0.016],
];
function profileAt(t) {   // t 0..1 along the table, Catmull-Rom
  const n = PROFILE.length - 1, f = clamp(t, 0, 1) * n, i = Math.min(n - 1, Math.floor(f)), u = f - i;
  const g = (k) => PROFILE[clamp(k, 0, n)];
  const cr = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (-a + 3 * b - 3 * c + d) * u * u * u);
  const out = [];
  for (let c = 0; c < 4; c++) out.push(cr(g(i - 1)[c], g(i)[c], g(i + 1)[c], g(i + 2)[c]));
  out[1] = Math.max(0, out[1]);
  return out;
}

// spine skinning: which two bones a body vertex at rest z follows, and how much
const SPINE_FWD = [[0.19, B.neck, 0.05], [0.28, B.head, 0.04]];
const SPINE_BACK = [[-0.12, B.belly, 0.08], [-0.32, B.hips, 0.08], [-0.5, B.tail, 0.08]];
function spineWeights(z) {
  let bone = B.chest, prev = B.chest, k = 1;
  const chain = z >= 0.03 ? SPINE_FWD : SPINE_BACK;
  for (const [pz, b, w] of chain) {
    const s = z >= 0.03 ? smoothstep(pz - w, pz + w, z) : smoothstep(pz + w, pz - w, z);
    if (s <= 0) break;
    prev = bone; bone = b; k = s;
    if (s < 1) break;
  }
  if (k >= 1 || prev === bone) return [bone, prev, 1, 0];
  return [bone, prev, k, 1 - k];
}

function buildPupGeometry() {
  const pos = [], nrm = [], part = [], rest = [], si = [], sw = [], idx = [];
  let base = 0;
  const push = (p, n, pt, w) => { pos.push(p.x, p.y, p.z); nrm.push(n.x, n.y, n.z); rest.push(p.x, p.y, p.z); part.push(pt); si.push(w[0], w[1], 0, 0); sw.push(w[2], w[3], 0, 0); };
  // a (nu+1) x (nv+1) grid, closed around v when `wrap`; normals computed after
  const orient = [];   // [first index, last index, outward(p, out)]: each part is turned to face out (mirrored halves come wound inside out)
  function gridPart(nu, nv, fn, ptFn, wFn, out) {
    const p = V();
    const b0 = base, i0 = idx.length;
    for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) {
      fn(i / nu, j / nv, p);
      push(p, p, ptFn(i / nu, j / nv), wFn(p, i / nu, j / nv));
    }
    const w = nv + 1;
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
      const a = b0 + i * w + j, b = a + w, c = b + 1, d = a + 1;
      idx.push(a, b, d, b, c, d);
    }
    base += (nu + 1) * (nv + 1);
    orient.push([i0, idx.length, out || null, b0, base]);
    return [b0, base];
  }
  // body: a tube along z, rings round it
  (gridPart(46, 30, (u, v, out) => {
    const [z, r, ys, cy] = profileAt(u), th = v * TAU;
    out.set(Math.cos(th) * r, cy + Math.sin(th) * r * ys, z);
  }, () => PART.body, (p) => spineWeights(p.z), (p, o) => o.set(p.x, p.y - profileAt(clamp((p.z + 0.74) / 1.368, 0, 1))[3], 0)));
  // an ellipsoid part
  const ell = (c, r, pt, wFn, nu = 12, nv = 16) => (gridPart(nu, nv, (u, v, out) => {
    const a = (u - 0.5) * Math.PI, th = v * TAU;
    out.set(c[0] + Math.cos(a) * Math.cos(th) * r[0], c[1] + Math.cos(a) * Math.sin(th) * r[1], c[2] + Math.sin(a) * r[2]);
  }, () => pt, wFn, (p, o) => o.set(p.x - c[0], p.y - c[1], p.z - c[2])));
  const rigid = (b) => () => [b, 0, 1, 0];
  // the lower jaw, and the mouth between: its top follows the head, its bottom the jaw, so it opens like a mouth
  ell([0, -0.082, 0.51], [0.086, 0.05, 0.105], PART.jaw, rigid(B.jaw));
  ell([0, -0.064, 0.52], [0.072, 0.038, 0.095], PART.mouth, (p) => { const k = smoothstep(-0.045, -0.082, p.y); return [B.jaw, B.head, k, 1 - k]; });
  // eyes, with a catch of light in each; the nose
  const Hc = new THREE.Vector3(0, 0.035, 0.385);
  for (const s of [1, -1]) {
    const e = new THREE.Vector3(0.6 * s, 0.26, 0.76).normalize(), c = Hc.clone().addScaledVector(e, 0.172);
    ell([c.x, c.y, c.z], [0.06, 0.06, 0.06], PART.eye, rigid(B.head), 10, 14);
    const l = c.clone().addScaledVector(new THREE.Vector3(0.25 * s, 0.75, 0.6).normalize(), 0.05);
    ell([l.x, l.y, l.z], [0.016, 0.016, 0.016], PART.shine, rigid(B.head), 5, 7);
    const l2 = c.clone().addScaledVector(new THREE.Vector3(-0.2 * s, -0.35, 0.92).normalize(), 0.057);
    ell([l2.x, l2.y, l2.z], [0.007, 0.007, 0.007], PART.shine, rigid(B.head), 4, 6);
  }
  ell([0, 0.004, 0.62], [0.05, 0.032, 0.026], PART.nose, rigid(B.head), 8, 12);
  // front flippers: short paddles tucked along the chest, pointing back
  for (const s of [1, -1]) {
    const b = s > 0 ? B.foreL : B.foreR, px = 0.215 * s, py = -0.14, pz = 0.08;
    (gridPart(10, 14, (u, v, out) => {
      const L = 0.24, a = u, th = v * TAU, w = 0.07 * Math.sin(Math.PI * Math.pow(a * 0.92 + 0.04, 0.8)) + 0.012, t = 0.022 * (1 - a * 0.6);
      out.set(px + 0.02 * s + Math.cos(th) * t * s + a * 0.03 * s, py - 0.01 + Math.sin(th) * w, pz + 0.02 - a * L);
    }, (u) => PART.flipper + 0.9 * u, rigid(b), (p, o) => o.set(p.x - px - 0.02 * s, p.y - py + 0.01, 0)));
  }
  // hind flippers: two fans side by side behind the tail, broad edge up and down (they sweep sideways)
  for (const s of [1, -1]) {
    const b = s > 0 ? B.hindL : B.hindR, px = 0.03 * s, z0 = -0.64;
    for (const side of [1, -1]) (gridPart(9, 12, (u, v, out) => {
      const vv = v * 2 - 1, L = 0.3 * (0.8 + 0.2 * Math.abs(vv)) * (1 - 0.06 * (1 - Math.abs(Math.cos(vv * Math.PI * 2.5)))) * smoothstep(0, 0.12, 1.02 - Math.abs(vv) * 0.02 + 0.1);
      const half = 0.036 + 0.115 * Math.pow(u, 0.85), t = 0.024 * (1 - 0.7 * u) * Math.sqrt(Math.max(0, 1 - vv * vv)) * (u < 0.999 ? 1 : 0.2);
      out.set(px + side * t + u * 0.02 * s, vv * half, z0 - u * L);
    }, (u) => PART.flipper + 0.9 * u, rigid(b), (p, o) => o.set(side, 0, 0)));
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  geo.setAttribute('aRest', new THREE.Float32BufferAttribute(rest, 3));
  geo.setAttribute('aPart', new THREE.Float32BufferAttribute(part, 1));
  geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4));
  geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
  // turn each part to face out
  const pa = V(), pb = V(), pc = V(), n = V(), o = V();
  for (const [i0, i1, out] of orient) {
    if (!out) continue;
    let vote = 0;
    for (let i = i0; i < i1; i += 3) {
      pa.fromArray(pos, idx[i] * 3); pb.fromArray(pos, idx[i + 1] * 3); pc.fromArray(pos, idx[i + 2] * 3);
      n.subVectors(pb, pa).cross(o.subVectors(pc, pa));
      out(pa.add(pb).add(pc).multiplyScalar(1 / 3), o);
      vote += n.dot(o);
    }
    if (vote < 0) for (let i = i0; i < i1; i += 3) { const t = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = t; }
  }
  geo.setIndex(idx);
  geo.computeVertexNormals();
  // weld normals across seams and poles (same position)
  const P = geo.attributes.position, N = geo.attributes.normal, map = new Map();
  for (let i = 0; i < P.count; i++) {
    const k = Math.round(P.getX(i) * 5000) + ',' + Math.round(P.getY(i) * 5000) + ',' + Math.round(P.getZ(i) * 5000) + ',' + Math.floor(part[i]);
    let e = map.get(k); if (!e) map.set(k, e = [0, 0, 0, []]);
    e[0] += N.getX(i); e[1] += N.getY(i); e[2] += N.getZ(i); e[3].push(i);
  }
  for (const e of map.values()) { const l = Math.hypot(e[0], e[1], e[2]) || 1; for (const i of e[3]) N.setXYZ(i, e[0] / l, e[1] / l, e[2] / l); }
  geo.computeBoundingSphere();
  return geo;
}

// The coat: each pup its own pattern, painted in the shader from the rest position (so it rides the bending body)
const COAT_GLSL = /* glsl */ `
  uniform vec3 uBase; uniform vec3 uBelly; uniform vec3 uMark; uniform vec3 uRing; uniform float uPat; uniform float uScale; uniform vec3 uSeed;
  uniform float uLift; uniform float uGlowK;
  varying vec3 vRest; varying float vPart; varying float vRim;
  vec3 pupHash(vec3 p) { p = vec3(dot(p, vec3(127.1, 311.7, 74.7)), dot(p, vec3(269.5, 183.3, 246.1)), dot(p, vec3(113.5, 271.9, 124.6))); return fract(sin(p) * 43758.5453); }
  float pupVor(vec3 x) {
    vec3 p = floor(x), f = fract(x); float d1 = 8.0;
    for (int k = -1; k <= 1; k++) for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
      vec3 b = vec3(float(i), float(j), float(k)); vec3 r = b + pupHash(p + b) * 0.8 + 0.1 - f; d1 = min(d1, dot(r, r));
    }
    return sqrt(d1);
  }
  vec3 pupCoat(vec3 r, float part) {
    float pt = floor(part + 0.01), tip = fract(part + 0.01) / 0.9;
    if (pt > 0.5 && pt < 1.5) return vec3(0.035, 0.03, 0.04);       // eye
    if (pt > 1.5 && pt < 2.5) return vec3(1.0);                        // the light in it
    if (pt > 2.5 && pt < 3.5) return vec3(0.07, 0.055, 0.06);          // nose
    if (pt > 3.5 && pt < 4.5) return vec3(0.42, 0.13, 0.17);           // inside the mouth
    float belly = smoothstep(0.0, -0.16, r.y - 0.04 * smoothstep(0.32, 0.58, r.z));
    vec3 c = mix(uBase, uBelly, belly);
    float back = 1.0 - belly * 0.85;
    vec3 q = r * uScale + uSeed;
    float d = pupVor(q);
    if (uPat > 0.5 && uPat < 1.5) {          // ringed: dark spots, each in a pale ring
      float core = 1.0 - smoothstep(0.2, 0.25, d), ring = smoothstep(0.22, 0.27, d) * (1.0 - smoothstep(0.34, 0.41, d));
      c = mix(c, uRing, ring * back * 0.9); c = mix(c, uMark, core * back);
    } else if (uPat > 1.5 && uPat < 2.5) {   // dappled: soft round spots, more on the back
      float sp = 1.0 - smoothstep(0.24, 0.33, d + 0.06 * sin(q.x * 3.0 + q.y * 2.0));
      c = mix(c, uMark, sp * mix(0.35, 0.95, back));
    } else if (uPat > 2.5) {                 // speckled: small dense dots
      float sp = 1.0 - smoothstep(0.16, 0.22, d);
      c = mix(c, uMark, sp * mix(0.45, 0.9, back));
    } else {                                 // patched: a couple of big soft patches
      float n = pupVor(r * 2.6 + uSeed);
      c = mix(c, uMark, (1.0 - smoothstep(0.3, 0.48, n)) * back * 0.85);
    }
    // a pale muzzle, and dark whisker dots in rows on its sides
    float muz = smoothstep(0.48, 0.55, r.z);
    c = mix(c, mix(uBelly, vec3(1.0), 0.2), muz * 0.75);
    vec2 g = vec2((r.z - 0.525) / 0.022, (r.y + 0.062) / 0.018);
    vec2 cell = floor(g), fr = fract(g) - 0.5;
    float dots = step(0.04, abs(r.x)) * step(0.0, cell.x) * step(cell.x, 2.0) * step(0.0, cell.y) * step(cell.y, 2.0) * (1.0 - smoothstep(0.2, 0.3, length(fr)));
    c = mix(c, vec3(0.16, 0.12, 0.12), dots * muz);
    // brows: a soft darker smudge over each eye
    vec3 bp = vec3(abs(r.x) - 0.1, r.y - 0.15, r.z - 0.47);
    c = mix(c, uMark, (1.0 - smoothstep(0.02, 0.05, length(bp * vec3(1.0, 2.2, 1.0)))) * 0.5);
    if (pt > 4.5 && pt < 5.5) c = mix(c * 0.78, uMark * 0.7, smoothstep(0.55, 1.0, tip) * 0.8);   // flippers: darker to the tips
    if (pt > 5.5) c = mix(uBelly, c, 0.25);                                                        // chin
    return c;
  }`;

function makeCoatMaterial(coat, seed) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.55, metalness: 0 });
  const U = {
    uBase: { value: new THREE.Color(coat.base) }, uBelly: { value: new THREE.Color(coat.belly) }, uMark: { value: new THREE.Color(coat.mark) },
    uRing: { value: new THREE.Color(coat.ring) }, uPat: { value: coat.pat }, uScale: { value: coat.scale }, uSeed: { value: new THREE.Vector3(seed * 3.1, seed * 1.7, seed * 5.3) },
    uLift: { value: coat.lift }, uGlowK: { value: 0 },
  };
  m.userData.U = U;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 aRest; attribute float aPart; varying vec3 vRest; varying float vPart; varying float vRim;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvRest = aRest; vPart = aPart;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvRim = 1.0 - abs(dot(normalize(transformedNormal), normalize(-mvPosition.xyz)));');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\n' + COAT_GLSL)
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = pupCoat(vRest, vPart);')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nfloat pEye = step(0.5, vPart) * step(vPart, 3.5); roughnessFactor = mix(roughnessFactor, 0.18, pEye);')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float isShine = step(1.5, vPart) * step(vPart, 2.5);
        totalEmissiveRadiance += diffuseColor.rgb * (uLift + vRim * vRim * 0.35) * (1.0 - pEye) + vec3(isShine * 0.9) + diffuseColor.rgb * uGlowK;`);
  };
  m.customProgramCacheKey = () => 'pupcoat';
  return m;
}

// ---------- the four objects (and a pebble for after the chapter) ----------
function propGeometry(id) {
  const parts = [];
  const brass = 0xd9a441, brassDk = 0x9c6b22;
  if (id === 'compass') {
    parts.push({ geo: new THREE.CylinderGeometry(0.12, 0.125, 0.05, 28), color: brass });
    parts.push({ geo: new THREE.CylinderGeometry(0.1, 0.1, 0.012, 28), color: 0xfff6dc, pos: [0, 0.026, 0] });
    parts.push({ geo: new THREE.TorusGeometry(0.105, 0.012, 6, 28), color: brassDk, pos: [0, 0.03, 0], rot: [Math.PI / 2, 0, 0] });
    parts.push({ geo: new THREE.TorusGeometry(0.03, 0.01, 6, 14), color: brass, pos: [0.145, 0, 0], rot: [0, 0, Math.PI / 2] });
    // the star on the face, and the needle over it
    const star = new THREE.Shape();
    for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU + Math.PI / 2, r = i % 2 ? 0.032 : 0.082; const x = Math.cos(a) * r, y = Math.sin(a) * r; if (i) star.lineTo(x, y); else star.moveTo(x, y); }
    parts.push({ geo: new THREE.ExtrudeGeometry(star, { depth: 0.006, bevelEnabled: false }), color: 0xe7b53c, pos: [0, 0.034, 0], rot: [-Math.PI / 2, 0, 0] });
    parts.push({ geo: new THREE.ConeGeometry(0.016, 0.085, 4), color: 0xd8382e, pos: [0, 0.047, -0.042], rot: [-Math.PI / 2, 0, 0], scale: [1, 1, 0.35] });
    parts.push({ geo: new THREE.ConeGeometry(0.016, 0.085, 4), color: 0x3d5a80, pos: [0, 0.047, 0.042], rot: [Math.PI / 2, 0, 0], scale: [1, 1, 0.35] });
    parts.push({ geo: new THREE.SphereGeometry(0.012, 8, 6), color: brassDk, pos: [0, 0.05, 0] });
  } else if (id === 'tooth') {
    // a curved whale tooth, carved with waves (built below as a bent, tapering tube with the carving painted on)
    return toothGeometry();
  } else if (id === 'horn') {
    return hornGeometry();
  } else if (id === 'lens') {
    // a lantern's glass: a fat bright lens in a six-sided brass frame, a sun on each face
    parts.push({ geo: new THREE.SphereGeometry(0.115, 24, 16), color: 0xffe9a0, scale: [1, 1, 0.5] });
    parts.push({ geo: new THREE.TorusGeometry(0.122, 0.026, 6, 6), color: brassDk, rot: [0, 0, Math.PI / 6] });
    parts.push({ geo: new THREE.TorusGeometry(0.03, 0.01, 6, 14), color: brass, pos: [0, 0.16, 0] });
    for (const s of [1, -1]) {
      parts.push({ geo: new THREE.SphereGeometry(0.034, 14, 10), color: 0xff8a1a, pos: [0, 0, 0.052 * s], scale: [1, 1, 0.35] });
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * TAU;
        parts.push({ geo: new THREE.ConeGeometry(0.013, 0.04, 3), color: 0xff9f2a, pos: [Math.cos(a) * 0.058, Math.sin(a) * 0.058, 0.045 * s], rot: [0, 0, a - Math.PI / 2], scale: [1, 1, 0.3] });
      }
    }
  } else {   // a pebble
    parts.push({ geo: new THREE.SphereGeometry(0.075, 14, 10), color: 0x9aa3ab, scale: [1, 0.72, 0.9] });
  }
  return mergeColored(parts);
}
function toothGeometry() {
  const pos = [], col = [], idx = [], NU = 30, NV = 14, c = new THREE.Color(), ivory = new THREE.Color(0xf6ecd2), ink = new THREE.Color(0x24406e);
  for (let i = 0; i <= NU; i++) for (let j = 0; j <= NV; j++) {
    const t = i / NU, th = (j / NV) * TAU, a = -0.9 + t * 1.5, R = 0.2;
    const cx = Math.sin(a) * R, cy = -Math.cos(a) * R + 0.12;          // the curve of the tooth
    const r = 0.062 * Math.pow(1 - t, 0.62) + 0.004 + 0.01 * Math.sin(Math.PI * t);
    const nx = Math.sin(a), ny = -Math.cos(a);                           // across the curve
    pos.push(cx + nx * Math.cos(th) * r, cy + ny * Math.cos(th) * r, Math.sin(th) * r * 0.85);
    const wave = Math.sin(t * 34 + Math.sin(th * 2 + t * 6) * 1.8);
    const line = smoothstep(0.82, 0.95, Math.abs(wave)) * smoothstep(0.05, 0.15, t) * smoothstep(0.92, 0.78, t) * (Math.cos(th) > -0.2 ? 1 : 0.25);
    c.copy(ivory).lerp(ink, line * 0.9); if (t > 0.9) c.lerp(new THREE.Color(0xfffbf0), 0.6);
    col.push(c.r, c.g, c.b);
  }
  for (let i = 0; i < NU; i++) for (let j = 0; j < NV; j++) { const a = i * (NV + 1) + j, b = a + NV + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx);
  g.computeVertexNormals(); g.translate(0, -0.05, 0);
  return g.toNonIndexed();
}
function hornGeometry() {
  const pos = [], col = [], idx = [], NU = 40, NV = 18, c = new THREE.Color(), shell = new THREE.Color(0xf4a483), band = new THREE.Color(0xfff1e4), lip = new THREE.Color(0xffd6c4);
  for (let i = 0; i <= NU; i++) for (let j = 0; j <= NV; j++) {
    const t = i / NU, th = (j / NV) * TAU;
    const z = -0.17 + t * 0.34, base = 0.012 + 0.085 * Math.pow(t, 1.25) + (t > 0.93 ? (t - 0.93) * 0.9 : 0);
    const ridge = 1 + 0.16 * Math.max(0, Math.sin(th + t * 26));       // the spiral round it
    const r = base * ridge;
    pos.push(Math.cos(th) * r, Math.sin(th) * r, z);
    const s = Math.sin(th + t * 26);
    c.copy(shell).lerp(band, smoothstep(0.55, 0.9, s)); if (t > 0.92) c.copy(lip); if (t < 0.06) c.set(0xd9a441);
    col.push(c.r, c.g, c.b);
  }
  for (let i = 0; i < NU; i++) for (let j = 0; j < NV; j++) { const a = i * (NV + 1) + j, b = a + NV + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx);
  g.computeVertexNormals();
  g.rotateY(Math.PI / 2);   // lies across the mouth
  return g.toNonIndexed();
}
const PROP_GLOW = { compass: 0xffd36b, tooth: 0xfff2d6, horn: 0xffb39a, lens: 0xfff0a0, pebble: 0xdfe8f0 };

function glowTexture() {
  const cv = document.createElement('canvas'); cv.width = cv.height = 64;
  const g = cv.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,0.9)'); gr.addColorStop(0.35, 'rgba(255,255,255,0.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(cv);
}

// ---------- the module ----------
export function createPups(scene, world, fx, audio, ch2, opts = {}) {
  const L = world.landmarks, crown = L.crownBerg, clam = L.clam, pg = L.pupsPlayground;
  const rand = mulberry32(2604);
  const tmp = V(), tmp2 = V(), tmp3 = V(), tq = new THREE.Quaternion(), tq2 = new THREE.Quaternion(), tm = new THREE.Matrix4();
  const UP = new THREE.Vector3(0, 1, 0), ZAX = new THREE.Vector3(0, 0, 1), XAX = new THREE.Vector3(1, 0, 0);
  const floorY = (x, z) => (world.groundTop ? world.groundTop(x, z, 0.6) : -60);
  const SOL = world.solids.withRocks || world.solids;   // rock and ice, the big boulders too (js/solid.js)
  const solidDist = (p) => SOL.dist(p.x, p.y, p.z);
  const HOME = new THREE.Vector3(crown.x - 1, 0, crown.z + 1);   // the pod's middle: under the crowned berg
  const home = HOME.clone();
  const RAD = 23;
  let outfit = 'snorkel', T = 0, clamBias = 0;
  const say = opts.say || null;

  // ---- sound ----
  const synth = audio && audio.synth;
  let chirpCd = 0;
  const S = {
    near(p) { return P0 ? clamp(1.35 - p.distanceTo(P0.pos) / 26, 0, 1) : 0; },
    chirp(p, pitch = 1, n = 2) {
      if (!synth || chirpCd > 0) return; const k = S.near(p); if (k < 0.02) return; chirpCd = 0.12;
      for (let i = 0; i < n; i++) {
        const f = (1150 + rand() * 300) * pitch, d = i * 0.11;
        synth.tone({ freq: f, to: f * 1.45, dur: 0.07, type: 'sine', vol: 0.08 * k, delay: d, attack: 0.01 });
        synth.tone({ freq: f * 1.4, to: f * 1.05, dur: 0.08, type: 'sine', vol: 0.06 * k, delay: d + 0.06, attack: 0.01 });
      }
    },
    bark(p, pitch = 1) { if (!synth) return; const k = S.near(p); if (k < 0.02) return; synth.tone({ freq: 560 * pitch, to: 360 * pitch, dur: 0.13, type: 'triangle', vol: 0.11 * k, attack: 0.012 }); synth.noise({ dur: 0.1, vol: 0.05 * k, from: 900, to: 500, attack: 0.01 }); },
    giggle(p, pitch = 1) {
      if (!synth) return; const k = S.near(p); if (k < 0.02) return;
      for (let i = 0; i < 5; i++) synth.tone({ freq: (1500 - i * 110) * pitch, to: (1750 - i * 110) * pitch, dur: 0.06, type: 'sine', vol: 0.075 * k, delay: i * 0.075, attack: 0.008 });
    },
    splash(p) { if (!synth) return; const k = S.near(p); if (k < 0.02) return; synth.noise({ dur: 0.38, vol: 0.12 * k, from: 2600, to: 500, attack: 0.01 }); },
    snap(p) { if (!synth) return; const k = S.near(p); if (k < 0.02) return; synth.noise({ dur: 0.045, vol: 0.13 * k, from: 3200, to: 1600 }); synth.tone({ freq: 880, to: 620, dur: 0.06, type: 'triangle', vol: 0.06 * k }); },
    whoosh(p) { if (!synth) return; const k = S.near(p); if (k < 0.02) return; synth.noise({ dur: 0.22, vol: 0.09 * k, from: 500, to: 1900, attack: 0.03 }); },
    bonk(p) { if (!synth) return; synth.tone({ freq: 330, to: 210, dur: 0.12, type: 'sine', vol: 0.16 }); synth.noise({ dur: 0.08, vol: 0.12, from: 1200, to: 400 }); },
    win() { if (!synth) return; [0, 4, 7, 12, 16].forEach((s, i) => synth.tone({ freq: 523 * Math.pow(2, s / 12), dur: 0.3, type: 'triangle', vol: 0.15, delay: i * 0.065, attack: 0.01 })); synth.tone({ freq: 2093, dur: 0.6, type: 'sine', vol: 0.06, delay: 0.3, attack: 0.02 }); },
    // merge: the pod heard from afar (ch2story calls it about every 1-4 s within 45 m, at a volume it sets by the distance):
    // a run of chirps, now and then a bark, on the game's own audio (so mute and the hidden tab silence it too)
    call(vol) {
      if (!synth || !(vol > 0)) return; stats.calls = (stats.calls || 0) + 1; const v = vol * 1.45, r = rand();   // (x1.45: the master bus is 0.7)
      if (r < 0.75) { const n = 2 + ((rand() * 3) | 0), f = 1250 + rand() * 650; for (let i = 0; i < n; i++) synth.tone({ freq: f * (1 + i * 0.04), to: f * 1.45, dur: 0.12, type: 'sine', vol: v, delay: i * (0.09 + rand() * 0.05), attack: 0.012 }); }
      else { synth.tone({ freq: 560 + rand() * 120, to: 380, dur: 0.2, type: 'triangle', vol: v * 0.8, attack: 0.012 }); synth.tone({ freq: 540, to: 360, dur: 0.16, type: 'triangle', vol: v * 0.6, delay: 0.24, attack: 0.012 }); }
    },
    blow(p) { if (!synth) return; const k = S.near(p); if (k < 0.02) return; synth.noise({ dur: 0.7, vol: 0.12 * k, from: 400, to: 2200, attack: 0.05 }); for (let i = 0; i < 5; i++) synth.tone({ freq: 300 + rand() * 300, to: 700 + rand() * 400, dur: 0.08, type: 'sine', vol: 0.06 * k, delay: 0.1 + i * 0.09 }); },
  };
  let P0 = null;

  // ---- meshes ----
  const geo = buildPupGeometry();
  const group = new THREE.Group(); group.name = 'pups';
  group.userData.inkHero = true;   // ink: bold outline (the pups, and the treasures they carry; their glows and Fizz's bubbles are see-through: no lines)
  scene.add(group);
  const pups = PUPS.map((info, i) => {
    const st = STYLE[info.id];
    const mat = makeCoatMaterial(st.coat, i + 1);
    const bones = BONES.map(() => new THREE.Bone());
    BONES.forEach(([name, parent, p], k) => {
      bones[k].name = name;
      const pp = parent >= 0 ? BONES[parent][2] : [0, 0, 0];
      bones[k].position.set(p[0] - pp[0], p[1] - pp[1], p[2] - pp[2]);
      if (parent >= 0) bones[parent].add(bones[k]);
    });
    const mesh = new THREE.SkinnedMesh(geo, mat);
    mesh.add(bones[0]);
    mesh.updateMatrixWorld(true);
    mesh.bind(new THREE.Skeleton(bones));
    mesh.frustumCulled = false;
    const root = new THREE.Group();
    root.add(mesh); root.scale.setScalar(st.size * 1.18);
    group.add(root);
    const a = (i / 7) * TAU;
    const pup = {
      id: info.id, name: info.name, i, st, mat, mesh, root, bones,
      pos: new THREE.Vector3(HOME.x + Math.cos(a) * 14, -3 - rand() * 6, HOME.z + Math.sin(a) * 14),
      vel: V(), fwd: new THREE.Vector3(-Math.sin(a), 0, Math.cos(a)), speed: 2, roll: 0, rollT: 0, rollV: 0, spinT: 0, spinRate: 0,
      ph: rand() * TAU, amp: 0, stroking: false, yawRate: 0, pitchRate: 0, prevFwd: V(),
      lookYaw: 0, lookPitch: 0, lookAt: null, jaw: 0, jawT: 0, curl: 0, curlT: 0, shoulder: 0, shoulderT: 0, flare: 0, flareT: 0, flareSide: 0,
      stamina: st.stamina, breath: 25 + rand() * 40, mode: 'play', mt: 0, tgt: V(), want: st.cruise, planT: 0,
      holds: null, hits: 0, immune: 0, knockT: 0, throwCd: 1 + rand(), holdT: 9, followT: 0, giggleT: 0, toss: null, task: null, bellyUp: 0, flourishT: 4 + rand() * 6,
      surfaced: 0, breach: false, mouth: V(), headQ: new THREE.Quaternion(), fakeT: 0, cloudCd: 6, lastSeen: 0,
    };
    pup.tgt.copy(pup.pos); pup.prevFwd.copy(pup.fwd);
    return pup;
  });
  const byId = Object.fromEntries(pups.map((p) => [p.id, p]));

  // objects: their meshes and glows
  const propMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.38, metalness: 0.25 });
  propMat.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * 0.42;'); };
  propMat.customProgramCacheKey = () => 'pupprop';
  const gTex = glowTexture();
  const mkObj = (id) => {
    const mesh = new THREE.Mesh(propGeometry(id), propMat);
    mesh.scale.setScalar(1.05);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: gTex, color: PROP_GLOW[id], blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.5, fog: true }));
    glow.scale.setScalar(0.95); glow.renderOrder = 4;
    mesh.visible = glow.visible = false;
    group.add(mesh, glow);
    return { id, mesh, glow, state: 'won', pos: V(), vel: V(), spin: new THREE.Quaternion(), w: V(), holder: null, path: [], pathT: 0, thrower: null, target: null,
      free: 0, playerWin: 0, noGrab: 0, settle: V(), collect: 0, last: V(), gone: true, fumbled: false, tossBy: null, age: 0 };
  };
  const objs = OBJECTS.map(mkObj);
  const pebble = mkObj('pebble');
  const objById = Object.fromEntries(objs.map((o) => [o.id, o]));
  const live = () => (ch2.s.done ? [pebble] : objs);

  // Fizz's bubble clouds: one instanced mesh of soft bubbles
  const CLOUD_N = 120;
  const cloudMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(0.5, 10, 8), new THREE.MeshBasicMaterial({ color: 0xf2fdff, transparent: true, opacity: 0.5, depthWrite: false }), CLOUD_N);
  cloudMesh.frustumCulled = false; cloudMesh.renderOrder = 6; cloudMesh.count = 0; cloudMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  group.add(cloudMesh);
  const bubbles = [];
  function blowCloud(at, dir) {
    for (let i = 0; i < 72; i++) {
      if (bubbles.length >= CLOUD_N) bubbles.shift();
      const r = 0.6 + rand() * 1.6, a = rand() * TAU, b = (rand() - 0.5) * 2;
      bubbles.push({ p: at.clone().add(tmp.set(Math.cos(a) * r * 0.55, b * r * 0.45, Math.sin(a) * r * 0.55)), v: new THREE.Vector3(Math.cos(a) * r * 1.5 + dir.x * 1.1, 0.25 + rand() * 0.4 + b * r * 0.9 + dir.y * 0.5, Math.sin(a) * r * 1.5 + dir.z * 1.1), s: 0.26 + rand() * 0.5, age: 0, life: 3.6 + rand() * 1.6 });   // (billowing round, up and down as well as out: a cloud, not a stream)
    }
  }
  // how much of Fizz's cloud lies between two points (0 clear .. 1 hidden): the brain uses it to pick its moments
  function cloudBetween(a, b) {
    let k = 0;
    for (const q of bubbles) {
      tmp3.subVectors(b, a); const L2 = tmp3.lengthSq() || 1, t = clamp(tmp.subVectors(q.p, a).dot(tmp3) / L2, 0, 1);
      if (tmp.copy(a).addScaledVector(tmp3, t).distanceToSquared(q.p) < 1.2) k += 0.08;
    }
    return Math.min(1, k);
  }

  // ---------- helpers ----------
  const band = (p) => {
    const [a, b] = p.st.band, deep = outfit === 'scuba' ? 2 : 1;
    if (p.id === 'glimmer' && outfit === 'scuba') return [a * 2, 64];
    return [a, b * (deep > 1 ? 1.8 : 1)];
  };
  const regionCentre = (out) => out.copy(home).lerp(tmp2.set(clam.x, 0, clam.z + 3), clamBias * 0.75);
  function inRegion(x, z, m = 0) { regionCentre(tmp2); return Math.hypot(x - tmp2.x, z - tmp2.z) < RAD - m; }
  const mouthWorld = (p, out) => out.copy(MOUTH).applyMatrix4(p.bones[B.head].matrixWorld);
  const openPup = (p) => !p.holds && !p.task && p.mode !== 'follow' && p.mode !== 'giggle' && p.mode !== 'fumble';
  const playerNear = () => P0 && !P0.ghost && P0.pos.distanceTo(home) < 70;
  function setMode(p, m, t = 0) { p.mode = m; p.mt = t; }
  // under the sea-ice ceiling? the nearest breathing hole (within 45 m), else null
  const seaIce = world.landmarks && world.landmarks.seaIce;
  const roofed = (q) => !!(world.solids.roofOver && world.solids.roofOver(tmp2.set(q.x, -1.2, q.z)));
  function iceHoleFor(p) {
    if (!seaIce || p.pos.x < seaIce.x0 - 4 || p.pos.x > seaIce.x1 + 4) return null;
    if (!world.solids.roofOver || !world.solids.roofOver(tmp3.set(p.pos.x, Math.min(p.pos.y, -1.2), p.pos.z))) return null;   // (open water or in a hole already)
    let best = null, bd = 45;
    for (const h of seaIce.holes) { const d = Math.hypot(h.x - p.pos.x, h.z - p.pos.z); if (d < bd) { bd = d; best = h; } }
    return best;
  }

  // the best of a ring of candidate points round the pup, by a score
  const cands = []; for (let k = 0; k < 14; k++) cands.push(V());
  // hfix: the walls (and Nook's long look from the diver) are only checked for a candidate that could still come out best:
  // they only ever take points off, so one already beaten is skipped. The same point is chosen, with far fewer marches.
  const tmpD = V();
  let planBest = 0, planDir = 0;
  const planLoses = (v) => v + planDir <= planBest;   // (a score this low, before the walls, cannot win)
  function plan(p, dist, score) {
    let best = -1e9, bi = 0;
    for (let k = 0; k < 14; k++) {
      const a = (k / 14) * TAU + p.i, dy = ((k % 3) - 1) * 0.35;
      const c = cands[k].set(Math.cos(a), dy, Math.sin(a)).normalize().multiplyScalar(dist).add(p.pos);
      const [b0, b1] = band(p);
      c.y = clamp(c.y, -b1, -b0);
      const f = floorY(c.x, c.z); if (c.y < f + 1.5) c.y = f + 1.5;
      planBest = best; planDir = tmpD.subVectors(c, p.pos).normalize().dot(p.fwd) * 2.5;   // hfix: (the heading term below, worked out first)
      let s = score(c, k, planLoses);
      if (!inRegion(c.x, c.z)) s -= 30;
      if (s + planDir <= best) { tmp.subVectors(c, p.pos).normalize(); continue; }   // hfix: beaten already, walls or not
      if (solidDist(c) < 1.6) s -= 25;
      else if (SOL.clearTo(p.pos, c, 0.45) < 0.9) s -= 12;
      s += tmp.subVectors(c, p.pos).normalize().dot(p.fwd) * 2.5;   // (a body in motion: carry on rather than reverse)
      if (s > best) { best = s; bi = k; }
    }
    return cands[bi];
  }
  function hiddenFrom(eye, c) { return SOL.clearTo(eye, c, 0.3) < 0.85; }

  // ---------- the throw: who to, and how hard ----------
  function pickReceiver(p) {
    let best = null, bs = -1e9;
    for (const q of pups) {
      if (q === p || !openPup(q) || q.mode === 'breathe' && q.pos.y > -1.2) continue;
      const d = q.pos.distanceTo(p.pos);
      if (d < 4.5 || d > 13) continue;
      mouthWorld(p, tmp);
      if (SOL.clearTo(tmp, q.pos, 0.3) < 0.97) continue;
      let s = -Math.abs(d - 8.5) * 0.5 + rand() * 2;
      if (P0) {
        s += Math.min(q.pos.distanceTo(P0.pos), 20) * 0.6;
        tmp.subVectors(q.pos, p.pos).normalize(); tmp2.subVectors(P0.pos, p.pos).normalize();
        const toward = tmp.dot(tmp2);
        if (toward > 0.45) continue;                              // never toward the diver
        s -= toward * 6;                                          // away from the diver
        // (not straight past the diver's beak)
        tmp3.subVectors(q.pos, p.pos); const t = clamp(tmp2.copy(P0.pos).sub(p.pos).dot(tmp3) / tmp3.lengthSq(), 0, 1);
        if (tmp3.multiplyScalar(t).add(p.pos).distanceTo(P0.pos) < 2.2) s -= 8;
      }
      if (q.id === 'pebble' && clamBias > 0.3) s += 2;
      if (s > bs) { bs = s; best = q; }
    }
    return best;
  }
  // simulate a thrown object; fills `out` with points every 1/30 s (a flying object: drag and a gentle sink)
  const FLY = { drag: 0.06, sink: 1.4 }, DRIFT = { drag: 0.9, sink: 0.75 };
  function stepObj(pos, vel, dt, k) {
    const sp = vel.length();
    vel.multiplyScalar(Math.max(0, 1 - k.drag * sp * dt));
    vel.y -= k.sink * dt;
    if (k === DRIFT) vel.y = Math.max(vel.y, -k.sink * 1.1);
    pos.addScaledVector(vel, dt);
  }
  function simulate(from, v0, out, n = 90) {
    const p = tmp3.copy(from), v = tmp2.copy(v0);
    out.length = 0;
    for (let i = 0; i < n; i++) { stepObj(p, v, 1 / 30, FLY); out.push(p.clone()); }
    return out;
  }
  const pathScratch = [];
  const aimTo = V();
  function solveThrow(from, target0, outV) {
    const target = aimTo.copy(target0);   // (the caller's vector may be one of the scratch ones)
    const D = from.distanceTo(target);
    let s = clamp(4 + D * 0.8, 7, 15);
    const dir = tmp.subVectors(target, from).normalize();
    dir.y += 0.04 + D * 0.012; dir.normalize();
    for (let it = 0; it < 4; it++) {
      outV.copy(dir).multiplyScalar(s);
      simulate(from, outV, pathScratch, 75);
      let bd = 1e9, bi = 0;
      for (let i = 0; i < pathScratch.length; i++) { const d = pathScratch[i].distanceToSquared(target); if (d < bd) { bd = d; bi = i; } }
      if (bi >= pathScratch.length - 2) s *= 1.15;
      const err = tmp3.subVectors(target, pathScratch[bi]);
      dir.addScaledVector(err, 1 / Math.max(D, 1)).normalize();
    }
    outV.copy(dir).multiplyScalar(s);
    return outV;
  }

  // ---------- holding, throwing, catching ----------
  function give(p, o, instant = false) {
    o.state = 'held'; o.holder = p; o.thrower = null; o.target = null; o.gone = false; o.fumbled = false; o.tossBy = null; o.noGrab = 0;
    p.holds = o; p.holdT = 0; p.throwCd = Math.max(p.throwCd, p.id === 'tootles' ? 2.2 : 1.5);
    if (instant) { mouthWorld(p, o.pos); o.settle.set(0, 0, 0); }
    else o.settle.subVectors(o.pos, mouthWorld(p, tmp));   // eases into the mouth: no jump
    o.mesh.visible = o.glow.visible = true;
  }
  function release(p, vel, state = 'flying') {
    const o = p.holds; if (!o) return null;
    p.holds = null; o.holder = null; o.state = state; o.vel.copy(vel); o.settle.set(0, 0, 0); o.age = 0; o.noGrab = 0; o.stealTried = false;
    mouthWorld(p, o.pos);
    o.w.set(rand() - 0.5, rand() - 0.5, rand() - 0.5).normalize().multiplyScalar(state === 'flying' ? 7 + rand() * 5 : 4 + rand() * 3);
    return o;
  }
  function startThrow(p, q) {
    const urgent = P0 && !P0.ghost && (P0.charging || P0.dashing) && P0.pos.distanceTo(p.pos) < 12;
    p.task = { kind: 'throw', to: q, t: 0, wind: urgent ? 0.35 : p.st.windup, look: urgent ? 0.1 : 0.22, fake: !p.holds };
    setMode(p, 'eye');
    if (q) { q.task = { kind: 'receive', from: p, obj: p.holds, t: 0 }; setMode(q, 'receive'); }
    const fz = byId.fizz;
    if (p.holds && fz.cloudCd <= 0 && (fz === p || (fz.pos.distanceTo(p.pos) < 11 && openPup(fz) && rand() < 0.8))) fizzCloud(p);
    podPassCd = 1.8;
  }
  function tossUp(p) {   // Tootles: up it goes, a flick of the head, and catch it again
    const o = release(p, tmp.copy(p.fwd).setY(0).normalize().multiplyScalar(Math.max(p.speed, 2) * 0.95 + 0.3).add(tmp2.set(0, 2.1, 0)), 'flying');   // (a flick: about a metre up, coming down a little ahead)
    o.thrower = p; o.target = p; o.tossBy = p; o.pathT = 0; simulate(o.pos, o.vel, o.path); o.rel = null;
    p.task = { kind: 'toss', obj: o, t: 0, y0: p.pos.y }; p.jawT = 0.7; p.curlT = 0.4; S.chirp(p.pos, 1.25, 1);
    return o;
  }
  function fizzCloud(near) {
    const f = byId.fizz; if (f.cloudCd > 0) return;
    f.cloudCd = 9; f.blowT = 0.6;
    // between the diver and the thrower
    const at = tmp.copy(near.pos);
    if (P0) at.lerp(P0.pos, 0.35);
    f.cloudAt = at.clone();
    if (f === near) { blowCloud(f.cloudAt.lerp(f.mouth, 0.5), f.fwd); S.blow(f.pos); stats.clouds++; }
    else { f.task = { kind: 'blow', t: 0 }; setMode(f, 'blow'); }
  }
  function cancelTask(p) {
    const t = p.task; p.task = null;
    if (t && t.kind === 'throw' && t.to && t.to.task && t.to.task.from === p && !(t.to.task.obj && t.to.task.obj.state === 'flying')) { t.to.task = null; setMode(t.to, 'open'); }   // (a pass already on its way still gets caught)
    if (t && t.kind === 'receive' && t.from && t.from.task && t.from.task.to === p) t.from.task.to = null;
    p.curlT = 0; p.jawT = p.holds ? 0.12 : 0;
  }
  function doCatch(p, o) {
    // Puddle fumbles about one in three: a nose bump knocks it loose, tumbling
    if (p.id === 'puddle' && !o.fumbled && (api._.forceFumble ?? rand() < 0.36)) {   // (forceFumble: a test hook)
      o.fumbled = true; o.state = 'drifting'; o.free = 1.1; o.playerWin = 0;
      o.vel.copy(p.vel).multiplyScalar(0.25).add(tmp.set((rand() - 0.5) * 2.4, 3.2, (rand() - 0.5) * 2.4));   // (bumped up off the nose; the pup's own way on carries it past)
      p.speed *= 0.5; p.vel.multiplyScalar(0.5);
      o.w.set(rand() - 0.5, rand() - 0.5, rand() - 0.5).normalize().multiplyScalar(9);
      p.task = null; setMode(p, 'fumble', 0.9); p.curlT = -0.5; p.jawT = 0.2;
      S.bark(p.pos, 1.2); fx.bubbles(o.pos, 5, 0.08, 0.3);
      return false;
    }
    give(p, o);
    p.task = null; p.jaw = Math.min(p.jaw, 0.5); p.jawT = 0.12; p.curl = lerp(p.curl, -0.45, 0.45); p.curlT = 0; p.speed *= 0.72;   // (the recoil: head snaps back with it)
    S.snap(o.pos); S.chirp(p.pos, 1.1, 1);
    fx.bubbles(o.pos, 4, 0.07, 0.25);
    setMode(p, rand() < 0.55 && p.id !== 'nook' ? 'victory' : 'flee', 0.8);
    return true;
  }

  // ---------- the diver ----------
  let lastDashT = 0, dashId = 0, dashUsed = -1, prevDashing = false, aimPup = null;
  function diverWins(o, how) {
    if (ch2.s.done) {   // after the chapter: the pebble just bounces off the beak, and the pups giggle
      if (o.bounceT > T) return; o.bounceT = T + 1.2;
      o.state = 'drifting'; o.vel.copy(P0.vel).multiplyScalar(0.4).add(tmp.set(0, 1.6, 0)); o.free = 0.8;
      for (const p of pups) if (p.pos.distanceTo(P0.pos) < 12) S.giggle(p.pos, 1 + p.i * 0.04);
      return;
    }
    const was = o.thrower;
    o.state = 'won'; o.holder = null; o.collect = 0.4; o.last.copy(o.pos); o.thrower = null; o.target = null;
    for (const p of pups) if (p.task && (p.task.obj === o)) { p.task = null; setMode(p, 'open'); }
    fx.burst(o.pos, PROP_GLOW[o.id]); fx.spark(o.pos, how === 'intercept' ? 30 : 18, 0xfff2a8, how === 'intercept' ? 8 : 5);
    S.win();
    if (how === 'intercept') {
      opts.slowMo?.(0.55);
      for (const p of pups) if (p.pos.distanceTo(o.pos) < 20) { S.bark(p.pos, 1.3); if (p !== was) { p.surprise = 0.6; p.lookAt = P0.pos; } }
    }
    stats.wins.push({ id: o.id, how, t: +T.toFixed(1), age: +o.age.toFixed(2), rel: how === 'intercept' ? o.rel || null : undefined, toss: !!o.tossBy || undefined });
    ch2.win(o.id);
  }
  function diverHits(p) {
    p.immune = 0.7;
    // knocked along and aside (out of the diver's way: a bump, not a pass-through)
    tmp2.subVectors(p.pos, P0.pos); tmp2.addScaledVector(P0.dashDir, -tmp2.dot(P0.dashDir)); if (tmp2.lengthSq() < 1e-4) tmp2.set(-P0.dashDir.z, 0.3, P0.dashDir.x); tmp2.normalize();
    tmp.copy(P0.dashDir).multiplyScalar(2.6).addScaledVector(tmp2, 3.2); p.vel.add(tmp); p.speed += 1.5; p.knockT = 0.45; p.flare = 1;
    if (p.holds && !(ch2.s.done)) {
      p.hits++;
      stats.hits++; const hm = p.task ? p.task.kind + ':' + p.mode : p.mode + (p.dodge ? '+dodge' : '') + (p.stamina < 0.6 ? '+tired' : ''); stats.hitWhile[hm] = (stats.hitWhile[hm] || 0) + 1;
      fx.spark(p.pos, 14, 0xffffff, 4); S.bonk(p.pos); S.bark(p.pos, 0.9);
      if (p.task) cancelTask(p);
      if (p.hits >= 2) {   // lets go: the object drifts free, and the diver has a moment to swim through it
        const o = release(p, tmp.copy(P0.dashDir).multiplyScalar(1.6).add(tmp2.set(0, 1.4, 0)), 'drifting');
        o.free = 4; o.playerWin = 4; p.hits = 0;
        setMode(p, 'follow', 14); p.followT = 14; S.chirp(p.pos, 0.95, 3);
        opts.toast?.('Let go! <small>Grab it before a pup does</small>');
      } else { setMode(p, 'bolt', 1.5); p.stamina = Math.max(p.stamina, 2.2); opts.toast?.(`${p.name} wobbles! <small>One more</small>`); }
    } else {   // nothing in its mouth (or a fake): a giggle and a flip away
      setMode(p, 'giggle', 1.3); p.spinT = TAU * (rand() < 0.5 ? 1 : -1); S.giggle(p.pos, 1 + p.i * 0.03);
      if (p.task) cancelTask(p);
      if (p.id === 'fizz' && p.fakeT > 0) { p.fakeT = 0; opts.toast?.('Fooled! <small>Fizz had nothing</small>'); }
    }
  }
  // the beak against a pup's body (head, chest and hips spheres)
  function bodyDist(p, b) {
    let best = 1e9;
    for (const [k, r] of [[0.42, 0.21], [0.03, 0.27], [-0.34, 0.21]]) {
      tmp.copy(p.fwd).multiplyScalar(k * p.st.size * 1.18).add(p.pos);
      best = Math.min(best, tmp.distanceTo(b) - r * p.st.size * 1.18);
    }
    return best;
  }

  // ---------- one pup's swimming: steer to tgt at `want`, with inertia, strokes and glides ----------
  const desire = V(), avoid = V(), ax = V();
  function swim(p, dt) {
    const st = p.st;
    // where to: the target, pushed off walls, the floor, the others and the diver
    desire.subVectors(p.tgt, p.pos);
    const dist = desire.length();
    if (dist > 1e-4) desire.divideScalar(dist); else desire.copy(p.fwd);
    avoid.set(0, 0, 0);
    const look = tmp.copy(p.fwd).multiplyScalar(1.2 + p.speed * 0.45).add(p.pos);
    const sd = solidDist(look);
    if (sd < 2.2) {
      const e = 0.3;
      ax.set(SOL.dist(look.x + e, look.y, look.z) - SOL.dist(look.x - e, look.y, look.z),
        SOL.dist(look.x, look.y + e, look.z) - SOL.dist(look.x, look.y - e, look.z),
        SOL.dist(look.x, look.y, look.z + e) - SOL.dist(look.x, look.y, look.z - e)).normalize();
      avoid.addScaledVector(ax, (2.2 - sd) * 1.4);
    }
    const fy = floorY(p.pos.x, p.pos.z), fyA = floorY(look.x, look.z);
    if (look.y < fyA + 1.6) avoid.y += (fyA + 1.6 - look.y) * 0.8;
    for (const q of pups) {
      if (q === p) continue;
      const d = p.pos.distanceTo(q.pos);
      if (d < 1.6 && d > 1e-3) avoid.addScaledVector(tmp.subVectors(p.pos, q.pos), (1.6 - d) / d * 1.2);
    }
    if (P0 && !P0.ghost && p.mode !== 'follow' && !(p.task && p.task.kind === 'receive' && p.task.obj && p.task.obj.state === 'flying')) {
      const d = p.pos.distanceTo(P0.pos);
      if (d < 2.4 && d > 1e-3) avoid.addScaledVector(tmp.subVectors(p.pos, P0.pos), (2.4 - d) / d * 1.6);
    }
    const chasing = p.task && (p.task.kind === 'receive' || p.task.kind === 'fetch' || p.task.kind === 'toss');
    regionCentre(tmp2); const out = Math.hypot(p.pos.x - tmp2.x, p.pos.z - tmp2.z) - RAD - (chasing ? 14 : p.mode === 'follow' ? 60 : p.mode === 'breathe' ? 1e4 : 0);   // (a follower goes where the diver goes; a breath comes first, wherever the hole is)
    if (out > 0) {
      tmp.set(tmp2.x - p.pos.x, 0, tmp2.z - p.pos.z).normalize();
      // (ice or rock in the way home, near the top: down and under it first, not pressed against it)
      if (p.pos.y > -6 && SOL.clearTo(p.pos, tmp3.copy(p.pos).addScaledVector(tmp, 3), 0.45) < 0.9) tmp.y = -1.2;
      avoid.add(tmp.multiplyScalar(Math.min(3, out * 0.4)));
    }
    desire.add(avoid).normalize();
    let dodging = false;
    if (p.dodge) {
      if (p.dodge.t > 0) p.dodge.t -= dt;
      else { dodging = true; desire.copy(p.dodge.dir); if (!p.dodge.go) { p.dodge.go = true; p.speed += 1.5; p.vel.addScaledVector(p.dodge.dir, p.dodge.kick); p.stamina -= 0.8; p.flare = 1; S.chirp(p.pos, 1.3, 1); stats.dodges++; } p.dodge.left -= dt; if (p.dodge.left <= 0) p.dodge = null; }
    }
    if (!p.breach && p.mode !== 'breathe') desire.y = clamp(desire.y, -0.8, 0.8);
    // turn toward it, no faster than the body allows (quicker when slow, quicker with the flippers out)
    const ang = p.fwd.angleTo(desire);
    const maxTurn0 = st.turn * (dodging ? 2.6 : 1) * (1 + p.flare * 0.9) * (1.35 - 0.35 * smoothstep(1, st.sprint, p.speed)) * (p.breach ? 0.3 : 1), maxTurn = Math.min(maxTurn0, 6.5);   // (never faster than a real whip-round)
    p.prevFwd.copy(p.fwd);
    if (ang > 1e-4) {
      ax.crossVectors(p.fwd, desire);
      if (ax.lengthSq() < 1e-8) ax.set(0, 1, 0);
      ax.normalize();
      p.fwd.applyAxisAngle(ax, Math.min(ang, maxTurn * dt)).normalize();
    }
    // the turn as the body feels it: yaw about its own back, pitch about its own side
    const right = tmp.crossVectors(UP, p.fwd); if (right.lengthSq() < 1e-6) right.set(1, 0, 0); right.normalize();
    const dYaw = Math.atan2(tmp2.crossVectors(p.prevFwd, p.fwd).y, p.prevFwd.dot(p.fwd));
    p.yawRate = lerp(p.yawRate, dt > 0 ? dYaw / dt : 0, damp(10, dt));
    p.pitchRate = lerp(p.pitchRate, dt > 0 ? (p.fwd.y - p.prevFwd.y) / dt : 0, damp(10, dt));
    // speed: stroke while too slow, glide once fast enough (the glide is what makes it look like a seal)
    let want = p.want;
    if (p.mode !== 'breathe' && p.mode !== 'flee' && p.mode !== 'bolt' && !(p.task && (p.task.kind === 'receive' || p.task.kind === 'fetch' || p.task.kind === 'toss'))) want *= clamp(dist / 3, 0.25, 1);
    if (ang > 1.2 && p.speed > st.cruise * 0.8) want = Math.min(want, st.cruise * 0.8);   // (slows into a tight turn)
    const sprinting = want > st.cruise * 1.15;
    if (sprinting && p.stamina <= 0) want = st.cruise * 1.12;
    const chase = p.task && (p.task.kind === 'receive' || p.task.kind === 'fetch' || p.task.kind === 'toss');   // (after a ball, a pup runs on its excitement)
    p.stamina = clamp(p.stamina + (sprinting && p.speed > st.cruise * 1.1 ? -dt * (chase ? 0.35 : 1) : dt * 0.8), -0.5, st.stamina);
    if (p.speed < want * 0.86) p.stroking = true;
    else if (p.speed > want * 1.04) p.stroking = false;
    p.amp = lerp(p.amp, p.stroking ? clamp(0.55 + (want - p.speed) * 0.25, 0.55, 1) : 0, damp(p.stroking ? 6 : 3, dt));
    const hz = lerp(1.15, 2.6, clamp(want / st.sprint, 0, 1));
    p.ph += TAU * hz * dt * (0.35 + 0.65 * p.amp);
    const acc = 7.5 * (st.sprint / 7.5), drag = (acc * 1.15) / (st.sprint * st.sprint);
    const pulse = 0.45 + 1.15 * Math.abs(Math.sin(p.ph));
    p.flareT = smoothstep(0.6, 2, p.speed - want) + smoothstep(1.4, 2.6, Math.abs(p.yawRate)) * 0.7;
    if (p.mode === 'giggle' || p.mode === 'fumble') p.flareT = 0.8;
    p.flare = lerp(p.flare, clamp(p.flareT, 0, 1), damp(8, dt));
    p.flareSide = lerp(p.flareSide, clamp(p.yawRate * 0.5, -1, 1), damp(6, dt));
    p.speed += (acc * p.amp * pulse - drag * p.speed * p.speed * (1 + p.flare * 2.5) - (p.stroking ? 0 : 0.12)) * dt;
    if (p.lunge > 0) { p.speed += 9 * dt; p.lunge -= dt; }
    p.speed = clamp(p.speed, 0, st.sprint * 1.25);
    // velocity carries some way before it follows the body (no instant changes)
    tmp.copy(p.fwd).multiplyScalar(p.speed);
    if (p.breach) { p.vel.y -= 9.8 * dt; p.vel.x = lerp(p.vel.x, tmp.x, damp(0.5, dt)); p.vel.z = lerp(p.vel.z, tmp.z, damp(0.5, dt)); }
    else p.vel.lerp(tmp, damp(p.dodge && p.dodge.go || p.knockT > 0 ? 1.2 : 5.5, dt));
    p.knockT -= dt;
    if (!p.breach) { const vl = p.vel.length(), vmax = st.sprint * 1.4; if (vl > vmax) p.vel.multiplyScalar(vmax / vl); }   // (a dart, never a blink)
    p.pos.addScaledVector(p.vel, dt);
    // the surface: out in a little arc (porpoising) when fast and steep, otherwise held just under it
    if (!p.breach && p.pos.y > -0.12 && p.mode === 'breathe' && p.vel.y > 2.2) {
      p.breach = true; S.splash(p.pos); fx.bubbles(p.pos, 10, 0.12, 0.6);
    }
    if (p.breach) {
      { const v = tmp.copy(p.vel).normalize(), a = p.fwd.angleTo(v); if (a > 1e-3) { ax.crossVectors(p.fwd, v); if (ax.lengthSq() > 1e-8) p.fwd.applyAxisAngle(ax.normalize(), Math.min(a, 4 * dt)).normalize(); } }   // (the nose follows the arc over)
      if (p.pos.y < -0.25 && p.vel.y < 0) { p.breach = false; S.splash(p.pos); fx.bubbles(p.pos, 14, 0.12, 0.7); p.speed = p.vel.length(); p.breath = 30 + rand() * 40; }
    } else {
      const top = p.mode === 'breathe' || p.mode === 'tease' ? 0.04 : -0.3;
      if (p.pos.y > top) { p.pos.y = top; if (p.vel.y > 0) p.vel.y *= 0.3; if (p.fwd.y > 0.1) { p.fwd.y = lerp(p.fwd.y, 0.1, damp(5, dt)); p.fwd.normalize(); } }
    }
    // walls and the floor
    if (!p.breach) {
      SOL.push(p.pos, 0.42 * st.size * 1.18, p.vel);
      const f2 = floorY(p.pos.x, p.pos.z);
      if (p.pos.y < f2 + 0.6) { p.pos.y = f2 + 0.6; if (p.vel.y < 0) p.vel.y = 0; }
    }
    void fy;
  }

  // ---------- posing: the skeleton follows the swimming ----------
  const eul = new THREE.Euler(0, 0, 0, 'YXZ'), basis = new THREE.Matrix4(), bx = V(), by = V(), bz = V();
  function pose(p, dt) {
    // body orientation: forward, back up (rolled)
    const rollRate = 4.5;
    let rt = p.rollT + clamp(-p.yawRate * p.speed * 0.11, -1.1, 1.1);
    if (p.spinT !== 0) { const s = Math.sign(p.spinT) * Math.min(Math.abs(p.spinT), 9 * dt); p.roll += s; p.spinT -= s; }
    else {
      const d = Math.atan2(Math.sin(rt - p.roll), Math.cos(rt - p.roll));
      p.rollV = lerp(p.rollV, clamp(d * 6, -rollRate, rollRate), damp(8, dt));
      p.roll += p.rollV * dt;
    }
    p.roll = Math.atan2(Math.sin(p.roll), Math.cos(p.roll));
    bz.copy(p.fwd);
    // the back stays up, but carried smoothly through steep climbs (no flip when the nose passes straight up)
    if (!p.bx) p.bx = new THREE.Vector3(1, 0, 0);
    bx.copy(p.bx).addScaledVector(bz, -p.bx.dot(bz)); if (bx.lengthSq() < 1e-6) bx.set(-bz.z, 0, bz.x); bx.normalize();
    by.crossVectors(UP, bz); const hz = by.length();
    if (hz > 0.2) { by.multiplyScalar(1 / hz); bx.lerp(by, damp(5 * hz, dt)); if (bx.lengthSq() < 1e-4) bx.copy(by); bx.addScaledVector(bz, -bx.dot(bz)).normalize(); }
    p.bx.copy(bx);
    by.crossVectors(bz, bx);
    basis.makeBasis(bx, by, bz);
    p.root.quaternion.setFromRotationMatrix(basis);
    tq.setFromAxisAngle(ZAX, p.roll); p.root.quaternion.multiply(tq);
    p.root.position.copy(p.pos);
    const b = p.bones, A = p.amp, ph = p.ph;
    // the travelling wave down the back half, and the curl into a turn (the tail swings wide)
    const curl = clamp(p.yawRate * 0.11, -0.32, 0.32), arch = clamp(-p.pitchRate * 0.12, -0.25, 0.25);
    const w = A * (0.55 + 0.45 * smoothstep(0, 6, p.speed));
    b[B.chest].rotation.set(arch * 0.2, Math.sin(ph + 0.9) * w * 0.05 + p.shoulder * 0.45, 0);
    b[B.belly].rotation.set(arch * 0.3, Math.sin(ph) * w * 0.16 - curl * 0.5, 0);
    b[B.hips].rotation.set(arch * 0.4, Math.sin(ph - 0.8) * w * 0.32 - curl * 0.7, 0);
    b[B.tail].rotation.set(arch * 0.4, Math.sin(ph - 1.6) * w * 0.46 - curl * 0.6, 0);
    const sweep = Math.sin(ph - 2.3) * w * 0.6;
    // the hind flippers scull: the leading one spreads its webbing on its stroke, the other folds
    const sL = Math.max(0, Math.sin(ph - 2.3)), sR = Math.max(0, -Math.sin(ph - 2.3));
    b[B.hindL].rotation.set(0, sweep + 0.1 + (1 - A) * -0.06, 0); b[B.hindL].scale.set(1, 0.82 + (0.42 * sL - 0.12 * sR) * w + (1 - w) * 0.05, 1);
    b[B.hindR].rotation.set(0, sweep - 0.1 + (1 - A) * 0.06, 0); b[B.hindR].scale.set(1, 0.82 + (0.42 * sR - 0.12 * sL) * w + (1 - w) * 0.05, 1);
    // front flippers: tucked; out to brake and steer (the inside one more), a little paddle while out
    const fl = p.flare, paddle = Math.sin(T * 7 + p.i) * 0.15 * fl;
    const inL = clamp(fl + p.flareSide * 0.5, 0, 1), inR = clamp(fl - p.flareSide * 0.5, 0, 1);
    b[B.foreL].rotation.set(0.1 + paddle, 0.08 + inL * 1.05, -0.15 - inL * 0.45);
    b[B.foreR].rotation.set(0.1 - paddle, -0.08 - inR * 1.05, 0.15 + inR * 0.45);
    // the head: looks where it wants (steadied against the wave), curls back for a throw, thrusts for a catch
    let ly = 0, lp = 0;
    if (p.lookAt) {
      tmp.copy(p.lookAt).sub(p.pos);
      tq2.copy(p.root.quaternion).invert(); tmp.applyQuaternion(tq2);
      ly = clamp(Math.atan2(tmp.x, tmp.z), -1.1, 1.1); lp = clamp(-Math.atan2(tmp.y, Math.hypot(tmp.x, tmp.z)), -0.75, 0.75);
      if (tmp.z < -0.5) { ly = Math.sign(p.lookYaw || ly || 1) * 1.1; }   // (behind: over the shoulder it already looks over)
    }
    { const mx = 4.5 * dt; p.lookYaw += clamp((ly - p.lookYaw) * damp(7, dt), -mx, mx); p.lookPitch += clamp((lp - p.lookPitch) * damp(7, dt), -mx, mx); }   // (a quick look, never a snap)
    p.curl = lerp(p.curl, p.curlT, damp(p.curlT < p.curl ? 7 : 18, dt));
    const steady = -Math.sin(ph) * w * 0.07;
    b[B.neck].rotation.set(p.lookPitch * 0.4 + p.curl * 0.55 + arch * 0.1, p.lookYaw * 0.4 + steady + curl * 0.3 + p.shoulder * 0.35, 0);
    b[B.head].rotation.set(p.lookPitch * 0.6 + p.curl * 0.45, p.lookYaw * 0.6 + steady, Math.sin(T * 2 + p.i) * 0.04 + (p.tilt || 0));
    p.jaw = lerp(p.jaw, p.jawT, damp(p.jawT < p.jaw ? 22 : 12, dt));
    b[B.jaw].rotation.set(p.jaw * 0.62, 0, 0);
    p.root.updateMatrixWorld(true);
    mouthWorld(p, p.mouth);
  }

  // ---------- the brain ----------
  let podPassCd = 2;
  const stats = { hitWhile: {}, dodges: 0, passes: 0, catches: 0, fumbles: 0, hits: 0, wins: [], tosses: 0, clouds: 0, fakes: 0, breaths: 0, breaches: 0 };
  function think(p, dt) {
    const st = p.st, pl = P0 && !P0.ghost ? P0.pos : null, dP = pl ? p.pos.distanceTo(pl) : 1e9;
    p.mt -= dt; p.throwCd -= dt; p.holdT += dt; p.immune -= dt; p.breath -= dt; p.flourishT -= dt; p.fakeT -= dt;
    p.lookAt = null; p.rollT = p.bellyUp > 0 ? Math.PI : 0; p.bellyUp = Math.max(0, p.bellyUp - dt);
    p.shoulderT = 0; p.tilt = lerp(p.tilt || 0, 0, damp(3, dt));
    if (p.surprise > 0) { p.surprise -= dt; p.tilt = 0.35; }
    if (!p.task || p.task.kind !== 'throw') { p.curlT = p.mode === 'recoil' ? -0.3 : 0; }
    if (!p.task || p.task.kind === 'blow') p.jawT = p.holds ? 0.14 : (p.id === 'fizz' && p.fakeT > 0 ? 0.08 : 0);
    const t = p.task;
    // --- a throw in progress: a look at the diver, the wind-up, the whip, the follow-through
    if (t && t.kind === 'throw') {
      t.t += dt;
      const q = t.to;
      if (q && q.task && q.task.from === p) { tmp.copy(q.pos).addScaledVector(q.vel, 0.4); }
      else if (!t.fake) { cancelTask(p); setMode(p, 'flee'); return; }
      else tmp.copy(p.pos).addScaledVector(p.fwd, 6);
      if (p.mode === 'eye') {   // a look back at the diver first
        p.lookAt = pl || tmp; p.want = st.cruise * 0.9; p.tgt.copy(p.pos).addScaledVector(p.fwd, 4);
        if (t.t > t.look) { setMode(p, 'windup'); t.t = 0; S.chirp(p.pos, 1.2, 1); }
      } else if (p.mode === 'windup') {   // head and shoulders turn to the catcher, the neck curls back
        p.lookAt = tmp.clone(); p.want = st.cruise * 0.55;
        p.tgt.copy(p.pos).addScaledVector(p.fwd, 3).lerp(tmp, p.pos.distanceTo(tmp) > 7 ? 0.5 : 0.15);   // (turns its head and shoulders to the catcher, keeps its line)
        tmp2.subVectors(tmp, p.pos); tq2.copy(p.root.quaternion).invert(); tmp2.applyQuaternion(tq2);
        p.shoulderT = clamp(Math.atan2(tmp2.x, tmp2.z), -0.7, 0.7); p.shoulder = lerp(p.shoulder, p.shoulderT, damp(6, dt));
        p.curlT = -1.05 * smoothstep(0, t.wind, t.t);
        if (t.t >= t.wind) { setMode(p, 'whip'); t.t = 0; }
      } else if (p.mode === 'whip') {   // whip forward, let go at the end of it
        p.lookAt = tmp.clone(); p.tgt.copy(tmp); p.want = st.cruise;
        p.curlT = 0.55; p.shoulder = lerp(p.shoulder, 0, damp(10, dt));
        if (t.t >= 0.15) {
          if (t.fake) { p.jawT = 0.5; S.chirp(p.pos, 1.3, 2); stats.fakes++; }
          else if (p.holds) {
            const o = p.holds, aim = tmp.copy(q.pos).addScaledVector(q.vel, 0.9);
            const v = solveThrow(p.mouth, aim, tmp2);
            v.addScaledVector(p.vel, 0.35);
            release(p, v, 'flying');
            o.thrower = p; o.target = q; o.pathT = 0; simulate(o.pos, o.vel, o.path);
            if (P0) { o.rel = { d: +P0.pos.distanceTo(o.pos).toFixed(1), ang: +(tmp.subVectors(P0.pos, o.pos).angleTo(o.vel) * 57.3).toFixed(0), to: +q.pos.distanceTo(o.pos).toFixed(1) }; }
            if (q.task) q.task.obj = o;
            p.jawT = 0.8; S.whoosh(o.pos); stats.passes++;
            p.throwCd = 2.4;
          }
          setMode(p, 'after'); t.t = 0;
        }
      } else {   // follow-through
        p.curlT = 0; p.lookAt = q ? q.pos : null; p.want = st.cruise; p.tgt.copy(p.pos).addScaledVector(p.fwd, 5);
        if (t.t > 0.35) { p.task = null; setMode(p, t.fake ? 'flee' : 'play'); p.jawT = 0; if (t.fake) p.fakeT = 0; }
      }
      return;
    }
    // --- catching: track it with the head, line up, open wide, lunge the last metre, snap
    if (t && (t.kind === 'receive' || t.kind === 'fetch' || t.kind === 'toss')) {
      const o = t.obj;
      t.t += dt;
      const waiting = t.kind === 'receive' && t.from && o && o.state === 'held' && o.holder === t.from && t.from.task && t.from.task.to === p;
      if (!o || o.state === 'won' || o.state === 'held' && o.holder !== p && !waiting) { p.task = null; setMode(p, 'open'); return; }
      if (o.state === 'held' && !waiting) { p.task = null; return; }
      if (waiting) {   // still in the thrower's mouth: face the thrower, ready
        const f = t.from; if (!f) { p.task = null; return; }
        // (face the thrower and hold a passing distance: drift back if it's closing, come in a little if far)
        const fd = p.pos.distanceTo(f.pos); tmp.subVectors(f.pos, p.pos).normalize();
        p.lookAt = f.pos; p.want = fd < 7 ? st.cruise * 0.7 : fd > 11 ? st.cruise * 0.5 : 0.7;
        p.tgt.copy(p.pos).addScaledVector(tmp, fd < 7 ? -3 : 1.5);
        p.tgt.y = clamp(p.tgt.y, -band(p)[1], -0.5);
        if (t.t > 3) { p.task = null; setMode(p, 'open'); }
        return;
      }
      p.lookAt = o.pos;
      const md = p.mouth.distanceTo(o.pos);
      // where can the body meet it? along its predicted path, the first point it can reach in time
      if (t.kind === 'toss' && o.state === 'flying' && o.vel.y > 0.35) {   // a toss: keep swimming along beneath it, eyes up, while it rises (then up to snap it at the top)
        p.tgt.set(o.pos.x + o.vel.x * 0.8, Math.max(t.y0 ?? p.pos.y, o.pos.y - 0.75), o.pos.z + o.vel.z * 0.8);   // (rising under it, a little below: ready to snap it at the top)
        p.want = Math.max(1.2, Math.hypot(o.vel.x, o.vel.z) + 0.4); p.curlT = -0.35; p.jawT = 0.3;
        if (p.speed > p.want + 0.4) p.speed = lerp(p.speed, p.want + 0.4, damp(4, dt));   // (eases off, flippers out, so as not to swim out from under it)
      } else if (o.state === 'flying') {
        // the first point on its path the pup can get its mouth to in time (allowing for the turn), then wait there facing it
        let aim = null, ti = 0;
        for (let i = 0; i < o.path.length; i += 2) {
          const tk = i / 30 - o.pathT; if (tk < 0) continue;
          const to = tmp.subVectors(o.path[i], p.mouth), dd = to.length(), turn = p.fwd.angleTo(to) / (st.turn * 1.6);
          if (dd / (st.sprint * 0.9) + turn * 0.5 <= tk + 0.05) { aim = o.path[i]; ti = tk; break; }
        }
        p.tgt.copy(aim || o.path[o.path.length - 1] || o.pos);
        const gap = p.mouth.distanceTo(p.tgt);
        p.want = aim && gap < 1.2 && ti > 0.25 ? 0.6 : st.sprint;
        if (aim && gap < 1.6 && ti > 0.2) { p.tgt.copy(p.pos).addScaledVector(tmp.copy(o.vel).normalize(), -2); p.tgt.add(tmp2.subVectors(aim, p.mouth)); }   // (lined up: face the ball)
      } else {
        p.tgt.copy(o.pos); p.want = md > 6 ? st.sprint : lerp(st.cruise * 0.6, st.sprint, md / 6);
        const off = p.fwd.angleTo(tmp.subVectors(o.pos, p.mouth));   // (close and not in front: brake and turn, don't circle it)
        if (md < 4 && off > 0.5) p.want = Math.min(p.want, lerp(2.4, 0.8, clamp((off - 0.5) / 1.2, 0, 1)));
      }
      p.tgt.addScaledVector(p.fwd, -0.55);
      if (md < 1.5 && !(t.kind === 'toss' && o.vel.y > 0.5)) { p.jawT = 1; p.curlT = 0.35; if (!p.lunged) { p.lunged = true; p.lunge = 0.22; } p.tgt.copy(o.pos); }
      else { p.jawT = md < 3 ? 0.5 : 0.1; p.lunged = false; }
      const reach = 0.5 + (o.state === 'drifting' ? 0.08 : 0);
      if (md < reach && !(t.kind === 'toss' && (o.age < 0.3 || o.vel.y > 0.5))) { p.lunged = false; if (doCatch(p, o)) { stats.catches++; if (t.kind === 'toss') stats.tosses++; } else stats.fumbles++; }   // (a toss: only once it's on the way down)
      if (t.t > 7) { p.task = null; setMode(p, 'open'); }
      return;
    }
    if (t && t.kind === 'blow') {   // Fizz blows a cloud: a puff of the cheeks, a stream of bubbles
      t.t += dt; p.lookAt = pl; p.want = st.cruise * 0.4; p.tgt.copy(p.pos).addScaledVector(p.fwd, 2);
      p.jawT = 0.45; p.curlT = -0.2;
      if (t.t > 0.25 && !t.done) { t.done = true; blowCloud(p.cloudAt || p.mouth, p.fwd); S.blow(p.pos); stats.clouds++; }
      if (t.t > 0.7) { p.task = null; setMode(p, 'play'); }
      return;
    }

    // --- moods that run their time
    if (p.mode === 'giggle') {   // dashed with an empty mouth: giggles, flips, darts off
      p.want = st.sprint; if (pl) p.tgt.copy(p.pos).add(tmp.subVectors(p.pos, pl).setY(0.3).normalize().multiplyScalar(8)); p.lookAt = pl; p.jawT = 0.35;
      if (p.mt <= 0) setMode(p, 'play');
      return;
    }
    if (p.mode === 'fumble') {   // a bobble: shakes its head, then goes after it
      p.want = st.cruise * 0.5; p.tilt = Math.sin(T * 18) * 0.3; p.jawT = 0.4;
      const o = live().find((x) => x.state === 'drifting'); if (o) p.lookAt = o.pos;
      if (p.mt <= 0) setMode(p, 'play');
      return;
    }
    if (p.mode === 'victory') {   // a little roll after a catch
      if (p.mt > 0.75) p.spinT = TAU * (p.i % 2 ? 1 : -1);
      p.want = st.cruise; p.tgt.copy(p.pos).addScaledVector(p.fwd, 5);
      if (p.mt <= 0) setMode(p, p.holds ? 'flee' : 'play');
      return;
    }
    if (p.mode === 'bolt') {   // hit once: off at a sprint (and rid of the prize, if the diver comes again)
      if (p.holds && pl && dP < 9 && p.mt < 1.1 && podPassCd <= 0.8) { const q = pickReceiver(p); if (q) { startThrow(p, q); return; } }
      p.want = st.sprint; if (pl) { const c = plan(p, 9, (c) => c.distanceTo(pl)); p.tgt.copy(c); } p.lookAt = pl;
      if (p.mt <= 0) setMode(p, 'flee');
      return;
    }
    if (p.mode === 'follow') {   // lost its object: chirps and tags along beside the diver for a while
      p.followT -= dt;
      if (!pl || p.followT <= 0 || dP > 40) { setMode(p, 'play'); return; }
      tmp.set(Math.sin(T * 0.7 + p.i) * 3.2, 1 + Math.sin(T * 1.1 + p.i) * 0.8, Math.cos(T * 0.7 + p.i) * 3.2);
      p.tgt.copy(pl).add(tmp); p.tgt.y = Math.min(p.tgt.y, -0.6);
      p.want = clamp(dP * 0.9, 1, st.sprint); p.lookAt = pl;
      if (rand() < dt * 0.6) S.chirp(p.pos, 1.05, 2);
      if (rand() < dt * 0.25) p.spinT = TAU;
      return;
    }
    // --- breathing (and teasing): up to the surface, a porpoise or a pop of the head
    if (p.mode === 'breathe') {
      p.want = st.cruise * 1.15; p.lookAt = pl && dP < 14 ? pl : null;
      if (p.surfaced <= 0) {
        // up at a slant along its way (from the level heading, so the climb doesn't steepen itself into a cork's bob)
        { let hx = p.fwd.x, hz = p.fwd.z; if (hx * hx + hz * hz < 0.02) { hx = p.vel.x; hz = p.vel.z; } const hl = Math.hypot(hx, hz) || 1, ahead = 3 + Math.min(-p.pos.y, 12) * 0.8;
          p.tgt.set(p.pos.x + (hx / hl) * ahead, 1.2, p.pos.z + (hz / hl) * ahead); }
        const hole = iceHoleFor(p);
        if (hole) {   // under the sea ice: along beneath it to the nearest breathing hole, then straight up through it
          const hd = Math.hypot(hole.x - p.pos.x, hole.z - p.pos.z), under = hole.r * 0.55 + 1.5;
          p.tgt.set(hole.x, hd > under ? Math.min(p.pos.y, -3) : 1.2, hole.z);   // (under it, then up the shaft)
          p.want = st.cruise * clamp(hd / 7, 0.55, 1.15);                       // (slows to line up under the hole: no overshooting it)
        } else if (solidDist(tmp.set(p.tgt.x, -0.6, p.tgt.z)) < 2.5 || world.surfaceAt && world.surfaceAt(tmp) !== 0 || roofed(tmp)) {   // (no ice overhead: find open water)
          for (let k = 0; k < 12; k++) { const a = (k / 12) * TAU; tmp.set(p.pos.x + Math.cos(a) * 6, -0.6, p.pos.z + Math.sin(a) * 6); if (solidDist(tmp) > 2.5 && (!world.surfaceAt || world.surfaceAt(tmp) === 0) && !roofed(tmp)) { p.tgt.set(tmp.x, 1.2, tmp.z); break; } if (k === 11) p.tgt.set(p.pos.x + p.fwd.x * 0.6, 1.2, p.pos.z + p.fwd.z * 0.6); }   // (nothing round about: straight up, as in a hole)
        }
        if (p.pos.y > -0.4 && !p.breach) { p.surfaced = 1.4 + rand(); stats.breaths++; S.splash(p.pos); fx.bubbles(p.pos, 6, 0.1, 0.4); S.chirp(p.pos, 0.9, 1); }
        if (p.breach) stats.breaches += dt > 0 && !p._br ? 1 : 0;
        p._br = p.breach;
      } else {
        // head up out of the water a moment, looking round (tease)
        p.surfaced -= dt; p.want = 0.4; p.tgt.copy(p.pos).add(tmp.set(p.fwd.x, 0.5, p.fwd.z)); p.pos.y = lerp(p.pos.y, 0.0, damp(4, dt));
        p.curlT = -0.5;
        if (p.surfaced <= 0) { p.breath = 28 + rand() * 40; setMode(p, p.holds ? 'flee' : 'play'); p.surfaced = 0; if (seaIce && p.pos.x > seaIce.x0 - 4 && p.pos.x < seaIce.x1 + 4 && roofed(tmp.set(p.pos.x + 5, 0, p.pos.z)) + roofed(tmp.set(p.pos.x - 5, 0, p.pos.z)) + roofed(tmp.set(p.pos.x, 0, p.pos.z + 5)) + roofed(tmp.set(p.pos.x, 0, p.pos.z - 5)) >= 2) { p.tgt.set(p.pos.x, -7, p.pos.z); p.planT = 1.4; } }   // (in a breathing hole: back down the shaft first)
      }
      return;
    }
    if (p.breath <= 0 || (p.mode === 'tease' && p.mt <= 0)) { setMode(p, 'breathe'); p.surfaced = 0; return; }

    // --- a holder: keep away from the diver, pass when it gets close
    if (p.holds && !ch2.s.done) {
      const threat = pl ? smoothstep(17, 5, dP) : 0;
      // pass?
      const alarm = pl && (P0.charging && dP < 11 || p.stamina < 1 && dP < 12);
      // the diver will be this close by the time the throw leaves the mouth (it takes about 0.75 s)
      const closing = pl ? Math.max(0, -tmp.subVectors(pl, p.pos).normalize().dot(tmp2.subVectors(P0.vel, p.vel))) : 0;
      const atRelease = dP - closing * (st.windup + 0.4);
      if (pl && (atRelease < st.throwR || alarm) && p.throwCd <= 0 && p.holdT > (p.id === 'tootles' ? 1.8 : 1.2) && podPassCd <= 0) {
        const q = pickReceiver(p);
        if (q) { startThrow(p, q); return; }
      }
      // Tootles shows off: tosses it up and catches it again when the diver isn't close
      if (p.id === 'tootles' && dP > 16 && p.holdT > 2.5 && rand() < dt * 0.45 && Math.abs(p.fwd.y) < 0.35 && p.pos.y < -1.5 && solidDist(tmp.copy(p.pos).add(tmp2.set(p.fwd.x * 1.5, 1.6, p.fwd.z * 1.5))) > 1.2) {   // (level, with water over its head: not into the surface or a berg's underside)
        tossUp(p);
        return;
      }
      // Pebble keeps near the clam even with something in its mouth
      p.want = lerp(st.cruise, st.sprint, threat);
      p.lookAt = threat > 0.2 && rand() < 0.5 ? pl : null;
      if (p.planT <= 0 || p.tgt.distanceTo(p.pos) < 2) {
        p.planT = 0.35 + rand() * 0.25;
        const c = plan(p, 6 + threat * 4, (c, k, loses) => {
          let s = pl ? Math.min(c.distanceTo(pl), 24) * (0.6 + threat) : 0;
          if (p.id === 'nook' && pl && !loses(s + 9 - Math.abs(Math.hypot(c.x - crown.x, c.z - crown.z) - crown.r - 3) * 0.6) && hiddenFrom(pl, c)) s += 9;   // behind the ice   // hfix: (looked for only where hiding could make it the best)
          if (p.id === 'nook') s -= Math.abs(Math.hypot(c.x - crown.x, c.z - crown.z) - crown.r - 3) * 0.6;   // close round the berg
          if (p.id === 'glimmer') s += -c.y * 0.35;                                       // deep
          if (p.id === 'tootles') s += c.y * 0.3;                                          // high and showy
          if (p.id === 'scoot') s += tmp.subVectors(c, p.pos).normalize().dot(p.fwd) * 3; // straight lines
          if (p.id === 'pebble') s -= Math.hypot(c.x - clam.x, c.z - clam.z) * 0.6 + Math.abs(c.y + 14) * 0.2;
          return s;
        });
        p.tgt.copy(c);
        if (p.id === 'scoot' && threat > 0.4) p.tgt.sub(p.pos).multiplyScalar(1.8).add(p.pos);
      }
      // flourishes when unhurried: belly-up cruising, a corkscrew (Tootles: loops and barrel rolls)
      if (threat < 0.3 && p.flourishT <= 0) {
        p.flourishT = (p.id === 'tootles' ? 2 : 5) + rand() * 5;
        if (rand() < 0.5) p.bellyUp = 2 + rand() * 2; else p.spinT = TAU * (rand() < 0.5 ? 1 : -1) * (p.id === 'tootles' ? 2 : 1);
      }
      // a tease: the diver is up at the surface for air, and the holder pops up nearby with its prize
      if (pl && pl.y > -1.6 && dP < 15 && dP > 7 && rand() < dt * 0.25) { setMode(p, 'breathe'); p.surfaced = 0; return; }
      setMode(p, 'flee');
      return;
    }

    // --- an empty mouth: play, and be open for a pass
    p.mode = p.mode === 'flee' ? 'play' : p.mode;
    // fetch anything drifting free (after the diver's moment)
    for (const o of live()) {
      if (o.state !== 'drifting' || o.free > 0) continue;
      // someone already on it? only take over when clearly nearer (a missed catch: the nearest pup goes)
      const on = pups.find((q) => q !== p && q.task && q.task.obj === o);
      if (on && on.mouth.distanceTo(o.pos) < p.pos.distanceTo(o.pos) + 3) continue;
      // the nearest open pup goes (Pebble for anything near the clam)
      let best = null, bd = 1e9;
      for (const q of pups) { if (!openPup(q)) continue; let d = q.pos.distanceTo(o.pos); if (q.id === 'pebble' && Math.hypot(o.pos.x - clam.x, o.pos.z - clam.z) < 13) d *= 0.4; if (d < bd) { bd = d; best = q; } }
      if (best === p) { if (on) { on.task = null; setMode(on, 'open'); } p.task = { kind: 'fetch', obj: o, t: 0 }; S.chirp(p.pos, 1.1, 1); return; }
    }
    // Pebble the goalkeeper: snaps at passes flying near the clam
    if (p.id === 'pebble') for (const o of live()) {
      if (o.state !== 'flying' || o.target === p || o.tossBy || o.stealTried) continue;
      const near = o.path.some((q, i) => i % 3 === 0 && q.distanceTo(p.pos) < 6.5);
      o.stealTried = true;
      if (near && rand() < 0.55) { p.task = { kind: 'receive', obj: o, t: 0, steal: true }; S.chirp(p.pos, 1.3, 1); return; }
    }
    // Fizz fakes: swims in front of the diver with its mouth shut tight on nothing, and winds up a throw at nobody
    if (p.id === 'fizz' && pl && dP < 12 && p.fakeT <= -6 && !ch2.s.done && rand() < dt * 0.4) { p.fakeT = 5; }
    if (p.id === 'fizz' && p.fakeT > 0 && pl) {
      p.jawT = 0.06; p.tilt = Math.sin(T * 9) * 0.15;
      if (dP < 7 && !p.task && rand() < dt * 1.5) { startThrow(p, null); return; }
      const c = plan(p, 6, (c) => Math.min(c.distanceTo(pl), 12) - Math.abs(c.distanceTo(pl) - 8) * 1.5);
      p.tgt.copy(c); p.want = st.cruise * 1.1; p.lookAt = pl; return;
    }
    if (p.id === 'fizz') p.cloudCd -= dt;
    // be open: a spot about ten metres from a holder, away from the diver, not on top of the other open pups
    const holders = pups.filter((q) => q.holds);
    const near = pl && dP < 30;
    if (p.planT <= 0 || p.tgt.distanceTo(p.pos) < 1.5) {
      p.planT = 0.7 + rand() * 0.6;
      const c = plan(p, 7, (c) => {
        let s = rand() * 1.5;
        let hd = 1e9; for (const h of holders) hd = Math.min(hd, h.pos.distanceTo(c));
        if (holders.length) s -= Math.abs(hd - 10) * 0.5;
        if (near) s += Math.min(c.distanceTo(pl), 16) * 0.4;
        for (const q of pups) if (q !== p && !q.holds && q.pos.distanceTo(c) < 4) s -= 4;
        if (p.id === 'pebble') s -= Math.hypot(c.x - clam.x, c.z - clam.z) * 0.9 + Math.abs(c.y + 15) * 0.3;
        s += c.y * 0.15;
        return s;
      });
      p.tgt.copy(c);
    }
    p.want = near ? st.cruise : st.cruise * 0.75;
    p.lookAt = pl && dP < 12 ? pl : (holders[0] && rand() < 0.3 ? holders[0].pos : null);
    if (p.flourishT <= 0) { p.flourishT = 4 + rand() * 6; if (rand() < 0.5) p.bellyUp = 1.5 + rand() * 2.5; else p.spinT = TAU * (rand() < 0.5 ? 1 : -1); }
    if (pl && dP < 4.5 && rand() < dt * 0.8) S.chirp(p.pos, 1 + p.i * 0.03, 2);
  }

  // after the chapter: the pod passes a pebble about just for fun
  function playForFun(p, dt) {
    if (p.holds && p.holdT > 2.4 && !p.task && rand() < dt * 0.8) {
      let best = null, bs = -1e9;
      for (const q of pups) { if (q === p || q.task || q.holds) continue; const d = q.pos.distanceTo(p.pos); if (d < 4 || d > 14) continue; const s = -Math.abs(d - 8) + rand() * 3; if (s > bs) { bs = s; best = q; } }
      if (best) startThrow(p, best);
    }
  }

  // ---------- objects in the water ----------
  const on = V();
  function updateObj(o, dt) {
    o.age += dt;
    if (o.state === 'won') {
      if (o.collect > 0 && P0) {   // into the satchel: flies to the penguin and goes in
        o.collect -= dt;
        const k = 1 - clamp(o.collect / 0.4, 0, 1);
        o.pos.lerpVectors(o.last, P0.pos, k * k);
        o.mesh.scale.setScalar(1.05 * (1 - k * 0.8));
        if (o.collect <= 0) { o.mesh.visible = o.glow.visible = false; o.mesh.scale.setScalar(1.05); }
      } else { o.mesh.visible = o.glow.visible = false; }
      return;
    }
    if (o.state === 'held') {
      const p = o.holder;
      o.settle.multiplyScalar(1 - damp(14, dt));
      tmp.copy(p.mouth).add(o.settle);
      o.vel.copy(tmp).sub(o.pos).divideScalar(Math.max(dt, 1e-4));
      o.pos.copy(tmp);
      // crosswise in the mouth, turning with the head
      p.bones[B.head].getWorldQuaternion(tq);
      o.spin.copy(tq);
      return;
    }
    if (o.state === 'flying' || o.state === 'drifting') {
      const k = o.state === 'flying' ? FLY : DRIFT;
      if (o.state === 'flying') { o.pathT += dt; if ((Math.hypot(o.vel.x, o.vel.z) < 2.2 && o.age > 0.6 && !o.tossBy) || o.age > 2.2) { o.state = 'drifting'; o.free = Math.max(o.free, 0.6); } }
      o.free -= dt; o.playerWin -= dt; if (o.noGrab > 0) o.noGrab -= dt;
      stepObj(o.pos, o.vel, dt, k);
      // never through rock or ice, never under the floor
      const d = solidDist(o.pos);
      if (d < 0.14) {
        const e = 0.2;
        on.set(SOL.dist(o.pos.x + e, o.pos.y, o.pos.z) - SOL.dist(o.pos.x - e, o.pos.y, o.pos.z),
          SOL.dist(o.pos.x, o.pos.y + e, o.pos.z) - SOL.dist(o.pos.x, o.pos.y - e, o.pos.z),
          SOL.dist(o.pos.x, o.pos.y, o.pos.z + e) - SOL.dist(o.pos.x, o.pos.y, o.pos.z - e)).normalize();
        o.pos.addScaledVector(on, 0.14 - d);
        const into = o.vel.dot(on); if (into < 0) o.vel.addScaledVector(on, -into * 1.4);
        o.vel.multiplyScalar(0.6);
        if (o.state === 'flying') { o.state = 'drifting'; o.free = Math.max(o.free, 0.5); }
      }
      const f = floorY(o.pos.x, o.pos.z) + 0.12;
      if (o.pos.y < f) { o.pos.y = f; if (o.vel.y < 0) o.vel.y = -o.vel.y * 0.25; o.vel.x *= 0.9; o.vel.z *= 0.9; o.w.multiplyScalar(0.9); }
      if (o.pos.y > -0.15) { o.pos.y = -0.15; if (o.vel.y > 0) o.vel.y = 0; }
      // tumbling
      const wl = o.w.length();
      if (wl > 1e-3) { tq.setFromAxisAngle(tmp.copy(o.w).divideScalar(wl), wl * dt); o.spin.premultiply(tq); }
      if (o.state === 'drifting') o.w.multiplyScalar(1 - damp(0.6, dt));
    }
  }
  function drawObj(o) {
    if (o.state === 'won' && o.collect <= 0) return;
    o.mesh.position.copy(o.pos); o.mesh.quaternion.copy(o.spin);
    if (o.state === 'held') { tq.setFromAxisAngle(UP, Math.PI / 2); if (o.id === 'compass' || o.id === 'lens') tq2.setFromAxisAngle(XAX, o.id === 'compass' ? 1.25 : 0); else tq2.identity(); o.mesh.quaternion.multiply(tq).multiply(tq2); }
    o.glow.position.copy(o.pos);
    const pulse = 0.9 + 0.1 * Math.sin(T * 3 + o.id.length);
    o.glow.scale.setScalar((o.state === 'held' ? 0.9 : 1.25) * pulse);
    o.glow.material.opacity = o.state === 'held' ? 0.42 : 0.62;
  }

  // ---------- the pod: each frame ----------
  let hidden = false, wasDone = false;
  function update(dt, P, time) {
    P0 = P;
    if (!(dt > 0)) return;
    T += dt; chirpCd -= dt; podPassCd -= dt; clamBias = Math.max(0, clamBias - dt / 70);
    if (P) outfit = P.outfit || outfit;
    // far away: nobody draws them, and they idle (a cheap tick)
    const far = !P || P.pos.distanceTo(home) > 150;
    if (far !== hidden) { hidden = far; group.visible = !far; }
    if (ch2.s.done !== wasDone) { wasDone = ch2.s.done; resync(); }
    if (far) return;
    if (api._.freeze) { for (const p of pups) { p.root.position.copy(p.pos); pose(p, dt); } for (const o of live()) { if (o.state === 'held') updateObj(o, dt); drawObj(o); } return; }   // (tests: hold still for a portrait)
    const step = Math.min(dt, 1 / 20);
    // the diver: dashing into a pup, swimming through a loose object
    if (P && !P.ghost) {
      const dashing = !!P.dashing;
      if (dashing && (!prevDashing || P.dashT > lastDashT + 1e-3)) {
        dashId++; aimPup = null;
        // the pups see it coming: anyone in its path darts aside (if it has the puff left, and isn't busy with a throw or a catch)
        for (const p of pups) {
          tmp.subVectors(p.pos, P.pos); const dd = tmp.length();
          if (dd > 11 || dd < 0.3) continue;
          const c = tmp.dot(P.dashDir) / dd;
          if (c < Math.cos(0.65)) continue;
          const busy = p.task && (p.task.kind === 'throw' && (p.mode === 'whip' || p.mode === 'after') || (p.task.kind === 'receive' || p.task.kind === 'fetch' || p.task.kind === 'toss') && p.lunged) || p.mode === 'victory' || p.mode === 'fumble' || p.breach;
          const keen = p.holds || p.id === 'fizz' && p.fakeT > 0 ? 1 : 0.4;
          if (busy || p.stamina < 0.6 || rand() > keen) continue;
          const side = tmp2.crossVectors(P.dashDir, UP); if (side.lengthSq() < 1e-6) side.set(1, 0, 0); side.normalize();
          if (side.dot(tmp) < 0) side.negate();
          side.y += (rand() - 0.5) * 0.6;
          // how long until the dash gets here, and how hard a kick sideways clears it (too close: no time)
          const react = p.st.react * (0.8 + rand() * 0.5), arrive = (dd - 0.6) / Math.max(P.dashSpeed || 14, 1);
          if (arrive - react < 0.03) continue;
          if (p.task && p.task.kind === 'throw') cancelTask(p);   // (a flinch: the throw is off)
          p.dodge = { t: react, dir: side.normalize().clone(), left: 0.5, kick: clamp(1.15 / (arrive - react), 3.5, 11) };
        }
      }
      prevDashing = dashing; lastDashT = P.dashT || 0;
      const beak = tmp3.copy(P.pos).addScaledVector(P.head || P.fwd, 0.95);
      if (dashing) {
        // a little aim help: a dash at a holder (or a flying object) bends toward it, like the dash does for fish
        if (!P.dashTarget) {
          if (!aimPup) {
            let bs = 0.55;
            for (const p of pups) { if (!p.holds && !(p.id === 'fizz' && p.fakeT > 0)) continue; tmp.subVectors(p.pos, P.pos); const d = tmp.length(); if (d > 10) continue; const c = tmp.dot(P.dashDir) / d; if (c > Math.cos(0.5) && c * (1 - d / 14) > bs) { bs = c * (1 - d / 14); aimPup = p; } }
          }
          if (aimPup) { tmp.copy(aimPup.pos).addScaledVector(aimPup.vel, 0.12).sub(P.pos).normalize(); const a = P.dashDir.angleTo(tmp); if (a < 0.9 && a > 1e-3) P.dashDir.lerp(tmp, Math.min(1, ((aimPup.dodge && aimPup.dodge.go ? 0.25 : 0.8) * dt) / a)).normalize(); }   // (less help against a pup that has seen it and darted)
        }
        if (dashUsed !== dashId) for (const p of pups) {
          if (p.immune > 0 || p.breach) continue;
          if (bodyDist(p, beak) < 0.38) { dashUsed = dashId; diverHits(p); break; }
        }
      }
      for (const o of live()) {
        if (o.state !== 'flying' && o.state !== 'drifting') continue;
        if (o.noGrab > 0) continue;   // just spat out by the clam: the pups get first go (6 s, or until one has it)
        const r = dashing ? 1.25 : 0.95;
        if (o.pos.distanceTo(beak) < r || o.pos.distanceTo(P.pos) < r * 0.8) diverWins(o, o.state === 'flying' && o.thrower && !o.tossBy && o.age < 2.5 ? 'intercept' : o.state === 'flying' ? 'intercept' : 'grab');
      }
    }
    // the pups think and swim (in small steps, so nothing tunnels)
    for (let left = dt; left > 1e-6; left -= step) {
      const h = Math.min(step, left);
      for (const p of pups) {
        if (ch2.s.done) playForFun(p, h);
        think(p, h);
        swim(p, h);
      }
    }
    for (const p of pups) pose(p, dt);
    // a mouth that meets a loose object it is going for (handled in think) / a flying object that hits a pup's body bounces
    for (const o of live()) updateObj(o, dt);
    for (const o of live()) if (o.state === 'flying') for (const p of pups) {
      if (p.task && p.task.obj === o) continue; if (o.thrower === p && o.age < 0.4) continue;
      if (bodyDist(p, o.pos) < 0.05) { o.vel.multiplyScalar(-0.3).add(tmp.set(0, 1, 0)); o.state = 'drifting'; o.free = 0.8; S.bark(p.pos, 1.1); }
    }
    for (const o of objs) drawObj(o); drawObj(pebble);
    if (!ch2.s.done) { pebble.mesh.visible = pebble.glow.visible = false; }
    // Fizz's bubbles rise, spread and pop
    let n = 0;
    for (let i = bubbles.length - 1; i >= 0; i--) {
      const b = bubbles[i]; b.age += dt;
      if (b.age > b.life || b.p.y > -0.1) { bubbles.splice(i, 1); continue; }
      b.v.multiplyScalar(1 - damp(1.6, dt)); b.v.y += 0.5 * dt; b.p.addScaledVector(b.v, dt);
    }
    for (const b of bubbles) {
      const s = b.s * (0.5 + 0.5 * smoothstep(0, 0.5, b.age)) * (1 - smoothstep(b.life - 0.6, b.life, b.age));
      tm.makeScale(s, s, s).setPosition(b.p.x + Math.sin(T * 3 + b.life) * 0.05, b.p.y, b.p.z);
      cloudMesh.setMatrixAt(n++, tm);
    }
    cloudMesh.count = n; cloudMesh.instanceMatrix.needsUpdate = true;
    // Glimmer's lantern-like shimmer in the deep (her coat catches what light there is)
    byId.glimmer.mat.userData.U.uGlowK.value = 0.12 + 0.25 * smoothstep(8, 30, -byId.glimmer.pos.y);
  }

  // ---------- giving out and taking back ----------
  function resync() {
    const done = ch2.s.done, keep = new Set(done ? [] : ch2.withPups());
    for (const p of pups) if (p.task) cancelTask(p);
    for (const o of [pebble, ...objs]) {   // (the pebble first: given back or taken back before the objects are handed out)
      const want = o === pebble ? done : keep.has(o.id);
      if (!want) {
        if (o.holder) o.holder.holds = null;
        o.holder = null; o.state = 'won'; o.collect = 0; o.gone = true; o.mesh.visible = o.glow.visible = false;
        continue;
      }
      if (o.state === 'held' || o.state === 'flying' || o.state === 'drifting') continue;
      // give it to the pup that starts with it, or to any open one
      const first = PUPS.find((x) => x.holds === o.id);
      let p = first && !byId[first.id].holds ? byId[first.id] : pups.find((q) => !q.holds && q.id !== 'fizz' && q.id !== 'puddle') || pups.find((q) => !q.holds);
      if (o === pebble) p = byId.tootles.holds ? pups.find((q) => !q.holds) : byId.tootles;
      give(p, o, true);
    }
  }
  function scatter(list, from) {
    clamBias = 1;
    const f = from ? from.clone() : new THREE.Vector3(clam.x, clam.y + 1.5, clam.z);
    let k = 0;
    const away = P0 ? Math.atan2(f.z - P0.pos.z, f.x - P0.pos.x) : rand() * TAU;
    for (const id of list || []) {
      const o = objById[id]; if (!o) continue;
      if (o.holder) o.holder.holds = null;
      o.holder = null; o.state = 'drifting'; o.gone = false; o.collect = 0;
      o.pos.copy(f).add(tmp.set((rand() - 0.5) * 0.6, 0.3, (rand() - 0.5) * 0.6));
      // a fan away from the diver (who hovers at the tray in front of the clam), not back into the satchel
      const a = away + ((k++ + 0.5) / Math.max(1, list.length) - 0.5) * 2.4 + (rand() - 0.5) * 0.4;
      o.vel.set(Math.cos(a) * (2.4 + rand()), 3.2 + rand() * 1.4, Math.sin(a) * (2.4 + rand()));
      o.w.set(rand() - 0.5, rand() - 0.5, rand() - 0.5).normalize().multiplyScalar(10);
      o.free = 0.5; o.playerWin = 0; o.noGrab = 6; o.age = 0; o.mesh.visible = o.glow.visible = true; o.mesh.scale.setScalar(1.05);
      fx.spark(o.pos, 10, PROP_GLOW[o.id], 4);
    }
    // the pod darts in, chirping happily
    for (const p of pups) { if (p.task) cancelTask(p); p.planT = 0; if (p.mode === 'follow') setMode(p, 'play'); S.chirp(p.pos, 1.15, 3); p.stamina = p.st.stamina; }
  }
  resync();

  const api = {
    update, scatter, resync,
    onDash() {},   // (not needed: the dash is read from P each frame)
    call(vol) { S.call(vol); },   // merge: the pod heard from afar (ch2story: "Listen for the pups", about 45 m)
    near(P) { let d = Infinity; for (const p of pups) d = Math.min(d, p.pos.distanceTo(P.pos)); return d; },
    get list() { return pups.map((p) => ({ id: p.id, name: p.name, pos: p.pos.clone(), holds: p.holds ? p.holds.id : null, mode: p.task ? p.task.kind + ':' + p.mode : p.mode, hits: p.hits, speed: +p.speed.toFixed(2), fwd: p.fwd.clone(), roll: +p.roll.toFixed(2) })); },
    get objects() { return live().map((o) => ({ id: o.id, state: o.state, pos: o.pos.clone(), holder: o.holder ? o.holder.id : null })); },
    get stats() { return stats; },
    group,
    // for tests and tuning (not part of the contract)
    _: { freeze: false, pickReceiver, pups, objs, byId, objById, pebble, bubbles, STYLE, home, blowCloud, startThrow, release, give, setMode, simulate, mouthWorld, fizzCloud, tossUp, iceHoleFor, forceFumble: null },
  };
  return api;
}
