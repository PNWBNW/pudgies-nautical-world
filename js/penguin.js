// The diver: a pudgy egg of a penguin, after the Pudgy World penguin and the painted story pictures, with two outfits.
//
// Body space: the long axis of the egg is Z (crown at +Z, feet at -Z), the belly is on -Y, the back on +Y. The root's
// +Z is still the heading, as every caller expects. Head and body are ONE smooth skin: there is no neck. The top of
// the egg is a ball (radius RH about (0, 0, ZH)), its crown a little flattened, and everything on the head (eyes, beak,
// tuft, mask, snorkel, headlamp, regulator, hat) is one rigid group, `head`, that turns about that ball's centre, so
// the face slides over the dome like a face on a ball. The white of the face is painted in the skin shader and slides
// with it (uniforms pgHead, pgSl); the white of the throat stretches between the belly and the face, so it stays one
// patch. The mask straps and the scuba hose are worked out again each frame so they lie on the skin in every pose.
//   upright (treading water, in a saddle: the caller pitches the root -PI/2): the face is on the front of the egg,
//     exactly the standing penguin;
//   swimming (prone): the face slides up toward the crown so it looks ahead, and the body leans its nose up a little.
import * as THREE from '../vendor/three.module.min.js';
import { mergeColored } from './util.js';   // ch3: (the hat)

const TAU = Math.PI * 2;
const lerpN = (a, b, t) => a + (b - a) * t;

// ---------- geometry helpers ----------

// Smooth normals, then average them across vertices that share a position (seams, poles).
function weldNormals(geo) {
  geo.computeVertexNormals();
  const p = geo.attributes.position, n = geo.attributes.normal, map = new Map();
  for (let i = 0; i < p.count; i++) {
    const k = Math.round(p.getX(i) * 4000) + ',' + Math.round(p.getY(i) * 4000) + ',' + Math.round(p.getZ(i) * 4000);
    let e = map.get(k);
    if (!e) map.set(k, e = { x: 0, y: 0, z: 0, ids: [] });
    e.x += n.getX(i); e.y += n.getY(i); e.z += n.getZ(i); e.ids.push(i);
  }
  for (const e of map.values()) {
    const l = Math.hypot(e.x, e.y, e.z) || 1;
    for (const i of e.ids) n.setXYZ(i, e.x / l, e.y / l, e.z / l);
  }
  return geo;
}

// A (nu x nv) grid surface from fn(u, v, out) with u, v in 0..1. Closed shapes are wound outward.
// colorFn(u, v, outColor) optionally bakes vertex colours.
function grid(nu, nv, fn, colorFn) {
  const pos = [], col = [], idx = [];
  const v3 = new THREE.Vector3(), c = new THREE.Color();
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) {
    fn(i / nu, j / nv, v3);
    pos.push(v3.x, v3.y, v3.z);
    if (colorFn) { colorFn(i / nu, j / nv, c); col.push(c.r, c.g, c.b); }
  }
  const w = nv + 1;
  let vol = 0;
  const P = (k) => [pos[k * 3], pos[k * 3 + 1], pos[k * 3 + 2]];
  const tri = (a, b, d) => {
    const A = P(a), B = P(b), C = P(d);
    vol += A[0] * (B[1] * C[2] - B[2] * C[1]) + A[1] * (B[2] * C[0] - B[0] * C[2]) + A[2] * (B[0] * C[1] - B[1] * C[0]);
    idx.push(a, b, d);
  };
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
    const a = i * w + j, b = a + w, d = a + 1, e = b + 1;
    tri(a, d, b); tri(d, e, b);
  }
  if (vol < 0) for (let i = 0; i < idx.length; i += 3) { const t = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = t; }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  if (colorFn) geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.setIndex(idx);
  return weldNormals(geo);
}

// A deformed sphere: fn receives a point on the unit sphere (poles on Y) and reshapes it in place.
function blob(nu, nv, fn) {
  return grid(nu, nv, (u, v, o) => {
    const th = u * Math.PI, ph = v * TAU, s = Math.sin(th);
    o.set(s * Math.cos(ph), Math.cos(th), s * Math.sin(ph));
    fn(o);
  });
}

// A band with a rounded cross-section swept along frame(u, p, n, b): centre p, half-width along b, half-thickness along n.
function ribbon(nu, nv, halfW, halfT, frame) {
  const p = new THREE.Vector3(), n = new THREE.Vector3(), b = new THREE.Vector3();
  return grid(nu, nv, (u, v, o) => {
    frame(u, p, n, b);
    const a = v * TAU;
    o.copy(p).addScaledVector(b, Math.cos(a) * halfW).addScaledVector(n, Math.sin(a) * halfT);
  });
}

function mergeGeos(geos) {
  const pos = [], nor = [], idx = [];
  let base = 0;
  for (const g of geos) {
    pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array);
    for (const i of g.index.array) idx.push(i + base);
    base += g.attributes.position.count;
    g.dispose();
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  geo.setIndex(idx);
  return geo;
}

const clampN = (v, a, b) => Math.min(b, Math.max(a, v));
const sstep = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

// ---------- the body's silhouette: one tall egg, widest low at the belly, a round ball of a head on top ----------
const Z0 = -0.86, ZC = -0.38;                     // underside, the widest ring
// (release: the pick of three weights, "C": a fifth less volume than the first pudgy egg, a tenth less width, at the
// same height, docs "Decided" 11. Most of it came off the belly and the hips, less off the head, so it is still a ball
// of a head running into a round belly. The first egg's girths, RH0 and RX0, are what the face and belly paint were
// drawn for: the shader stretches by the difference.)
const RH = 0.437, ZH = 0.355, CV = 0.44;           // the head dome: radius RH about (0, 0, ZH), its top flattened to CV
const Z1 = ZH + CV;                               // the crown (height : width about 1.66)
const RX = 0.4985, RF = 0.5105, RB = 0.451;         // belly: half-width, depth of the belly side, depth of the back
const RH0 = 0.47, RX0 = 0.56;
const GK = RH / RH0;                               // what is worn is narrower with the head by this much, so nothing looks a size too big
// Half-extent at height z of a profile whose belly half-extent is R.
function prof(z, R) {
  if (z >= ZH) { const t = Math.min(1, (z - ZH) / CV); return RH * Math.sqrt(Math.max(0, 1 - t * t)); }
  if (z >= ZC) { const t = (ZH - z) / (ZH - ZC); return RH + (R - RH) * (0.5 - 0.5 * Math.cos(Math.PI * Math.pow(t, 1.25))); }   // (1.25: the chest runs on from the head before it rounds out)
  const t = Math.min(1, (ZC - z) / (ZC - Z0));
  return R * Math.pow(Math.max(0, 1 - t * t), 0.62);
}
// A point on the skin: a = angle round the long axis (0 = the +X side, -PI/2 = the belly, +PI/2 = the back).
function surf(a, z, out) {
  const s = Math.sin(a);
  return out.set(prof(z, RX) * Math.cos(a), prof(z, s < 0 ? RF : RB) * s, z);
}
// The same with its outward normal (by differences: the gear only needs it roughly).
const _sa = new THREE.Vector3(), _sb = new THREE.Vector3(), _sc = new THREE.Vector3();
function surfN(a, z, p, n) {
  const zz = Math.min(Z1 - 0.03, Math.max(Z0 + 0.03, z));
  surf(a, zz, p);
  surf(a + 0.02, zz, _sa).sub(surf(a - 0.02, zz, _sb));
  surf(a, zz + 0.02, _sb).sub(surf(a, zz - 0.02, _sc));
  n.crossVectors(_sa, _sb).normalize();
  return p;
}
// How far a body-space point is from the axis, as a fraction of the skin's own extent there (< 1: under the skin).
function eggRatio(x, y, z) {
  const rx = prof(z, RX), ry = prof(z, y < 0 ? RF : RB);
  return rx <= 0 ? 9 : Math.hypot(x / rx, y / ry);
}
// Push a body-space point out to `off` above the skin if it is any closer (the strap and the hose lie on the egg).
function onSkin(p, off) {
  if (p.z >= Z1 - 0.005 || p.z <= Z0 + 0.005) return p;
  const rx = prof(p.z, RX), ry = prof(p.z, p.y < 0 ? RF : RB);
  const r = Math.hypot(p.x / (rx + off), p.y / (ry + off));
  if (r < 1 && r > 1e-4) { p.x /= r; p.y /= r; }
  return p;
}
// The same for anything on the head too: on the dome (above ZH) out along the line from its centre, below as onSkin.
function pushOut(p, off) {
  const cz = p.z - ZH;
  if (cz <= 0) return onSkin(p, off);
  const r = Math.hypot(p.x / (RH + off), p.y / (RH + off), cz / (CV + off));
  if (r < 1 && r > 1e-4) { p.x /= r; p.y /= r; p.z = ZH + cz / r; }
  return p;
}
// The skin's outward normal near a body-space point (by differences of a function whose level 1 is the skin).
function eggF(x, y, z) { return z >= ZH ? Math.hypot(x / RH, y / RH, (z - ZH) / CV) : eggRatio(x, y, z); }
function eggNormal(p, n) {
  const e = 0.01;
  return n.set(eggF(p.x + e, p.y, p.z) - eggF(p.x - e, p.y, p.z), eggF(p.x, p.y + e, p.z) - eggF(p.x, p.y - e, p.z), eggF(p.x, p.y, p.z + e) - eggF(p.x, p.y, p.z - e)).normalize();
}
// In the head group's own space (origin at the dome's centre, the face toward -Y, the crown +Z): the point of the
// dome in front of (x, z), and its normal.
function headN(x, z, p, n) {
  n.set(x, -Math.sqrt(Math.max(0.0025, RH * RH - x * x - z * z)), z).normalize();
  return p.copy(n).multiplyScalar(RH);
}

// ---------- materials ----------
// Skin: a lit material whose white face-and-belly, its ink line and the belly's shadow are painted in the shader,
// so their edges stay crisp and round at any distance without extra triangles. pgMask returns
// (white 0..1, ink line 0..1, shadow on the white 0..1) from the object-space position.
function skinMaterial(key, maskGLSL, uniforms) {
  const m = new THREE.MeshStandardMaterial({ color: 0x6a7ac4, roughness: 0.6, metalness: 0, emissive: 0x6a7ac4, emissiveIntensity: 0.42 });
  m.onBeforeCompile = (sh) => {
    if (uniforms) Object.assign(sh.uniforms, uniforms);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vPgP;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPgP = position;');
    sh.fragmentShader = sh.fragmentShader
      // (the light chunks written out here, so the ink pass finds nothing to band: a soft, plain egg, no stepped band
      // wandering over the back)
      .replace('#include <lights_pars_begin>', THREE.ShaderChunk.lights_pars_begin)
      .replace('#include <lights_physical_pars_fragment>', THREE.ShaderChunk.lights_physical_pars_fragment)
      .replace('#include <common>', `#include <common>
        varying vec3 vPgP;
        float pgMin(float a, float b, float k) { float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0); return mix(b, a, h) - k * h * (1.0 - h); }
        float pgMax(float a, float b, float k) { return -pgMin(-a, -b, k); }
        float pgBox(vec2 p, vec2 c, vec2 b, float r) { vec2 q = abs(p - c) - b + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
        ${maskGLSL}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 pgM = pgMask(vPgP);
        diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.2, 0.2, 0.2), vec3(0.17, 0.165, 0.195), pgM.z), pgM.x);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.04, 0.045, 0.1), pgM.y);`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float pgAmb = 1.0;   // (the white is nearly all its own light, so it stays flat: it dims with the daylight as the water darkens)
        #if NUM_HEMI_LIGHTS > 0
          pgAmb = clamp(0.36 + 0.64 * dot(hemisphereLights[0].skyColor, vec3(0.3333)), 0.36, 1.0);
        #endif
        totalEmissiveRadiance = mix(totalEmissiveRadiance, mix(vec3(0.79, 0.795, 0.79), vec3(0.635, 0.62, 0.725), pgM.z) * pgAmb, pgM.x) * (1.0 - pgM.y);
        float pgRim = pow(1.0 - saturate(dot(normalize(normal), normalize(vViewPosition))), 3.0);
        totalEmissiveRadiance += diffuse * 0.5 * pgRim * 0.4 * (1.0 - pgM.x) * (1.0 - pgM.y);`)
      // (the ink pass hatches the darkest band just before this chunk: the penguin stays flat, as the stallion does)
      .replace('#include <opaque_fragment>', 'vec3 pgFlat = outgoingLight;\n#include <opaque_fragment>\ngl_FragColor.rgb = pgFlat;');
  };
  m.customProgramCacheKey = () => 'pg-skin4-' + key;
  m.userData.pgU = uniforms;   // (where the face is painted: js/cowboys.js keeps a copy per person, changed with their pose)
  return m;
}

// One piece of white, seen from the front (x across, z up the body): a tall belly with round shoulders, and a face
// whose top is a soft M: a round shoulder over each eye, dipping gently to a soft point above the beak. The face is
// worked out in the head group's space (pgHead turns a body-space point into it), so it slides with the head; pgSl =
// (how far the head is turned back from upright, in radians; the same as 0..1). Its edge carries only a hairline of
// ink, about a pixel wide at any distance (the silhouette keeps the ink pass's bold outline).
const BODY_MASK = /* glsl */ `
uniform mat3 pgHead;
uniform vec2 pgSl;
vec3 pgMask(vec3 p) {
  // (only the egg is painted: the ranch folk's flippers are baked into the same skin, and a rider's reach out in front of
  // the belly; prof() again, with a hair to spare)
  float pt = 0.5 - 0.5 * cos(3.14159 * pow(clamp((${ZH.toFixed(3)} - p.z) / ${(ZH - ZC).toFixed(3)}, 0.0, 1.0), 1.25));
  if (length(p.xy / (${RH.toFixed(4)} + vec2(${(RX - RH).toFixed(4)}, p.y < 0.0 ? ${(RF - RH).toFixed(4)} : ${(RB - RH).toFixed(4)}) * pt)) > 1.02) return vec3(0.0);
  vec3 c = p - vec3(0.0, 0.0, ${ZH.toFixed(3)});
  p.xy *= mix(${(RX0 / RX).toFixed(4)}, ${(RH0 / RH).toFixed(4)}, smoothstep(${ZC.toFixed(3)}, ${ZH.toFixed(3)}, p.z));   // (the paint is drawn for the first egg's girth: stretched to this one's)
  float ax = sqrt(p.x * p.x + 0.0009);
  float d = pgBox(vec2(ax, p.z), vec2(0.0, -0.225), vec2(0.5, 0.63), 0.43);       // belly
  d = pgMax(d, p.y + 0.2, 0.08);                                               // (the belly side only: it stops short of the underside)
  for (int i = 1; i <= 2; i++) {                                               // throat: between the belly and the face
    float a = pgSl.x * float(i) / 3.0, cs = cos(a), sn = sin(a);
    vec3 m = vec3(c.x, c.y * cs - c.z * sn, c.y * sn + c.z * cs); m.xy *= ${(RH0 / RH).toFixed(4)};
    d = pgMin(d, max(length(vec2(m.x, m.z + 0.04)) - 0.34, m.y + 0.1), 0.1);
  }
  vec3 h = pgHead * c; h.xy *= ${(RH0 / RH).toFixed(4)};
  float hx = sqrt(h.x * h.x + 0.0009), k = pgSl.y;
  float f = length(vec2(hx, h.z) - vec2(0.14, 0.065 - 0.1 * k)) - (0.265 - 0.03 * k);   // the face's sides, one lobe per eye
  float q = clamp(1.0 - hx / 0.16, 0.0, 1.0), o = max(hx - 0.16, 0.0);           // its top: the soft M, round shoulders
  float zt = 0.235 - 0.06 * k + 0.1 * (1.0 - q * q) - 6.5 * o * o;                //   falling away to the temples
  d = pgMin(d, max(f, h.y + 0.1), 0.12);
  d = pgMax(d, min((h.z - zt) * 0.78, -h.y), 0.03);
  float g = max(length(vec2(dFdx(d), dFdy(d))), 0.0001);
  float w = 1.0 - smoothstep(-0.7 * g, 0.7 * g, d);
  float line = (1.0 - smoothstep(0.0, 0.9 * g, abs(d) - 0.2 * g)) * 0.5;
  float sh = smoothstep(0.0, 1.4 * g + 0.004, length(vec2(p.x + 0.1, (p.z + 0.14) * 0.84)) - 0.5) * (1.0 - smoothstep(-0.02, -0.01, p.z));
  return vec3(w, line, sh);
}`;
const PLAIN_MASK = /* glsl */ `
vec3 pgMask(vec3 p) { return vec3(0.0); }`;

// ---------- looks: other penguins from the same builder ----------
// createPenguin() is the player. createPenguin(LOOKS.tom), or any object with some of these keys, is somebody else:
//   color        the body colour (periwinkle); scubaColor: the body in the scuba outfit (a shade deeper by default)
//   beak, feet   their colours (the player's oranges)
//   tuft         the three feathers on the crown (true; hidden under a hat)
//   satchel      the brown cross-body satchel (true; setSatchel() shows and hides it)
//   hat          the hat's colours and fit: { brim, crown, band, shells (false = a plain band), scale }
//   hatOn        wear the hat from the start (false)
//   outfit       'snorkel' | 'scuba' | 'none' to start in ('snorkel')
export const LOOKS = {
  player: {},
  tom: { color: 0x27315c, tuft: false, satchel: false, outfit: 'none', hatOn: true, hat: { brim: 0xc9a26a, crown: 0xd6b27c, band: 0x6b4226, shells: false, scale: 1.16 } },   // Tom Finley: navy, tan cowboy hat
  ranchHand: { color: 0x3b4a86, tuft: false, satchel: false, outfit: 'none', hatOn: true, hat: { brim: 0xb98a52, crown: 0xc79a62, band: 0x5a3a22, shells: false } },
  ranchKid: { color: 0x5a8fc4, tuft: true, satchel: false, outfit: 'none' },
  ranchElder: { color: 0x566079, tuft: false, satchel: true, outfit: 'none', hatOn: true, hat: { brim: 0xd8c9a8, crown: 0xe2d5b8, band: 0x7a4a2c, shells: false } },
};

// How the swimmer holds itself: the nose-up lean of the body from its heading (hanging still, at a cruise, on a dash),
// how far below straight ahead the face looks, and the furthest the head turns back from upright.
const LEAN = { idle: 0.5, cruise: 0.26, dash: 0.06 }, LOOK_DOWN = 0.26, PHI_MAX = 1.08;

export function createPenguin(opts = {}) {
  const bodyColor = new THREE.Color(opts.color ?? 0x6a7ac4);
  const scubaColor = opts.scubaColor != null ? new THREE.Color(opts.scubaColor) : bodyColor.clone().multiplyScalar(opts.color != null ? 1 : 0.86);
  const root = new THREE.Group();      // world position + heading
  const body = new THREE.Group();      // lean / bank / wobble / squash and stretch
  root.add(body);
  const head = new THREE.Group();      // the face and everything worn on the head: turns about the dome's centre
  head.name = 'head';
  head.position.set(0, 0, ZH);
  head.rotation.order = 'XZY';         // (x: back from upright, toward the crown; z: a glance to one side)
  body.add(head);
  const headU = { pgHead: { value: new THREE.Matrix3() }, pgSl: { value: new THREE.Vector2() } };

  const mat = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.5, metalness: 0, ...extra });
  const lift = (color, k = 0.22) => ({ emissive: color, emissiveIntensity: k });
  const skin = skinMaterial('body', BODY_MASK, headU);
  const flipperSkin = skinMaterial('plain', PLAIN_MASK);   // flippers and tuft: the body colour, no white
  const white = mat(0xfbfaf3, lift(0x6a7078));
  const black = mat(0x10131f, { roughness: 0.25, ...lift(0x1a2238, 0.5) });   // (story.js knows the pupils by this colour)

  // A mesh that is not in the scene yet: bake() welds a list of them into one mesh per material.
  const part = (geo, m, pos, scale, rot) => {
    const mesh = new THREE.Mesh(geo, m);
    if (pos) mesh.position.set(...pos);
    if (scale) mesh.scale.set(...scale);
    if (rot) { if (rot.isQuaternion) mesh.quaternion.copy(rot); else mesh.rotation.set(...rot); }
    return mesh;
  };
  const add = (geo, m, pos, scale, rot, parent = body) => { const mesh = part(geo, m, pos, scale, rot); parent.add(mesh); return mesh; };
  const bake = (parts, parent) => {
    const by = new Map();
    for (const p of parts) {
      p.updateMatrix();
      let g = p.geometry.clone().applyMatrix4(p.matrix);
      if (!g.index) { const n = g.attributes.position.count, ix = []; for (let i = 0; i < n; i++) ix.push(i); g.setIndex(ix); }
      if (!by.has(p.material)) by.set(p.material, []);
      by.get(p.material).push(g);
    }
    const out = [];
    for (const [m, geos] of by) { const mesh = new THREE.Mesh(mergeGeos(geos), m); parent.add(mesh); out.push(mesh); }
    return out;
  };
  const sphere = new THREE.SphereGeometry(0.5, 20, 14);
  const ball = new THREE.SphereGeometry(0.5, 12, 8);   // for very small things
  const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3();
  const onto = (n) => new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), n);   // local -Y -> n
  // On the head dome, in the head group's space: az round from the face (-Y) toward +X, el up toward the crown.
  const HS = (az, el, off = 0) => { const c = Math.cos(el) * (RH + off); return [Math.sin(az) * c, -Math.cos(az) * c, Math.sin(el) * (RH + off)]; };

  // one continuous skin: a plain egg (userData.eggRatio: for checks that something is on it, not under it)
  const skinMesh = add(grid(60, 48, (u, v, o) => surf(v * TAU - Math.PI / 2, Z0 + (Z1 - Z0) * (0.5 - 0.5 * Math.cos(Math.PI * u)), o)), skin);
  skinMesh.userData.eggRatio = eggRatio;

  // the tuft: three small round feathers on the crown (its own mesh, so the hat can hide it)
  const feather = (lean, len, wid) => blob(10, 12, (o) => {
    const t = (o.y + 1) / 2, w = Math.sqrt(Math.max(0, Math.sin(Math.PI * Math.pow(t, 1.35)))) * wid;
    const x = o.x * w, y = o.z * w * 0.62, z = len * t;
    const a = lean * (0.55 + 0.5 * t), c = Math.cos(a), s = Math.sin(a);
    o.set(x * c + z * s, y + 0.05 * t * t, CV - 0.014 + z * c - x * s);
  });
  const tuft = add(mergeGeos([feather(0, 0.25, 0.085), feather(0.95, 0.21, 0.075), feather(-0.95, 0.21, 0.075)]), flipperSkin, null, null, null, head);
  const tuftOn = opts.tuft !== false;

  // beak: small, short and flat, a rounded wedge on the face; a lighter top, a deeper underside
  const BEAK_Z = -0.085;
  const cA = new THREE.Color(opts.beak ?? 0xffb04a), cB = cA.clone().multiplyScalar(0.86);
  const beakMat = mat(0xffffff, { vertexColors: true, roughness: 0.45, ...lift(0xff8a1c, 0.34) });
  {
    const m = add(blob(12, 18, (o) => {
      const up = o.z, out = o.y;
      o.set(o.x * 0.098 * (1 - 0.2 * up) * (1 - 0.35 * Math.max(0, out)), -RH + 0.035 - 0.105 * out, BEAK_Z + up * 0.056 * (1 - 0.3 * o.x * o.x) - 0.02 * Math.max(0, out));
    }), beakMat, null, null, null, head);
    const g = m.geometry, p = g.attributes.position, col = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) { const c = p.getZ(i) > BEAK_Z - 0.012 ? cA : cB; col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  }

  // eyes: solid black ovals set wide and fairly high, one small highlight each (both eyes are one mesh)
  const EYE = { x: 0.2 * GK, z: 0.035 };
  const shine = new THREE.MeshBasicMaterial({ color: 0xffffff });
  {
    const parts = [];
    for (const s of [-1, 1]) {
      headN(EYE.x * s, EYE.z, v1, v2);
      const q = onto(v2);
      parts.push(part(ball, black, [v1.x + v2.x * 0.0045, v1.y + v2.y * 0.0045, v1.z + v2.z * 0.0045], [0.112, 0.034, 0.168], q));
      v3.copy(v1).addScaledVector(v2, 0.0215);
      parts.push(part(ball, shine, [v3.x - 0.012, v3.y, v3.z + 0.044], [0.036, 0.014, 0.042], q));
    }
    bake(parts, head);
  }

  // flippers on pivots at the shoulders: short, thin paddles. Built pointing straight out to the side, flat in XZ.
  // Their pivots turn in the order twist (about the flipper's own length), then flap (z), then sweep back (y).
  const flippers = [];
  for (const s of [-1, 1]) {
    const pivot = new THREE.Group();
    pivot.position.set((prof(0.1, RX) - 0.024) * s, 0.0, 0.1);   // (its root just under the skin)
    pivot.rotation.order = 'YZX';
    body.add(pivot);
    add(blob(12, 18, (o) => {
      const t = (Math.sign(o.x) * Math.pow(Math.abs(o.x), 0.72) + 1) / 2;
      o.set(s * (-0.05 + 0.6 * t), o.y * (0.06 - 0.025 * t), o.z * (0.14 - 0.045 * t) - 0.015 - 0.045 * t * t);
    }), flipperSkin, null, null, null, pivot);
    flippers.push({ pivot, s });
  }
  // feet: big soft orange ovals. Built with the toes pointing to the belly side (-Y), as it stands.
  const feet = [];
  const FOOT = { x: 0.212, y: -0.07, z: Z0 + 0.045 };
  const feetMat = mat(opts.feet ?? 0xffa238, lift(opts.feet ?? 0xff9422, 0.66));
  const footGeo = blob(12, 16, (o) => {
    const f = o.z, k = f * 0.5 + 0.5;
    o.set(o.x * (0.15 + 0.022 * k), -0.1 - 0.26 * f, -0.045 + o.y * (o.y < 0 ? 0.04 : 0.076) * (1 - 0.3 * Math.max(0, f)));
  });
  for (const s of [-1, 1]) {
    const pivot = new THREE.Group();
    pivot.position.set(FOOT.x * s, FOOT.y, FOOT.z);
    body.add(pivot);
    add(footGeo, feetMat, null, null, null, pivot);
    feet.push({ pivot, s });
  }

  // ---------- shared outfit pieces ----------
  // A band round the body at height z, from angle a0 to a1 (see surf), lying on the skin.
  const ring = (z, a0, a1, nu, halfW, halfT, off = 0.008) => ribbon(nu, 6, halfW, halfT, (u, p, n, b) => {
    surfN(a0 + (a1 - a0) * u, z, p, n); p.addScaledVector(n, off);
    b.set(0, 0, 1).addScaledVector(n, -n.z).normalize();
  });
  // A one-window mask that hugs the face: a rounded frame, a domed lens and a glint. Returns the frame part.
  const MASK_Z = EYE.z + 0.005;
  function buildMask(group, frameMat, lensMat, a, b) {
    const path = (u, o) => {
      const t = u * TAU, c = Math.cos(t), s = Math.sin(t), e = 2 / 3.2;
      const x = a * Math.sign(c) * Math.pow(Math.abs(c), e);
      let z = b * Math.sign(s) * Math.pow(Math.abs(s), e);
      if (s < 0) z += 0.04 * Math.exp(-((x / 0.09) ** 2)) * -s;   // a notch over the beak
      return o.set(x, 0, MASK_Z + z);
    };
    const q = new THREE.Vector3(), q2 = new THREE.Vector3();
    const at = (u, p, n) => { path(u, q); headN(q.x, q.z, p, n); return p.addScaledVector(n, 0.028); };
    const frame = ribbon(48, 8, 0.027, 0.04, (u, p, n, bb) => {
      at(u + 0.004, q2, n); const t1 = q2.clone(); at(u - 0.004, q2, n);
      t1.sub(q2).normalize(); at(u, p, n);
      bb.crossVectors(n, t1).normalize();
    });
    add(grid(5, 32, (u, v, o) => {
      path(v, q); q.x *= u; q.z = MASK_Z + (q.z - MASK_Z) * u;
      headN(q.x, q.z, o, q2); o.addScaledVector(q2, 0.05 + 0.018 * (1 - u * u));
    }), lensMat, null, null, null, group);
    headN(-a * 0.7, MASK_Z + b * 0.5, v1, v2);
    const gl = add(ball, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.7 }), null, [0.07, 0.012, 0.024], onto(v2), group);
    gl.position.copy(v1).addScaledVector(v2, 0.072); gl.rotateY(0.5);
    gl.renderOrder = 3;
    return part(frame, frameMat);
  }
  const strapEnds = (a, z) => -Math.acos(Math.min(0.99, (a - 0.02) / Math.sqrt(RH * RH - z * z)));   // where the mask's side meets the band
  const tube = (pts, radius, tubular, m) => {
    const out = [part(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), tubular, radius, 8), m)];
    for (const p of [pts[0], pts[pts.length - 1]]) out.push(part(ball, m, p, [radius * 2, radius * 2, radius * 2])); // round the ends
    return out;
  };
  // Live bands: a strap or a hose whose centre line is worked out again every frame in body space (line(C) fills
  // C[0..nu]), pushed out onto the skin, then written into the first vertices of its merged mesh in the head group's
  // space. So they lie on the egg in every pose, however far the face has slid, and the hose still meets the valve.
  const lives = [];
  const _t = new THREE.Vector3(), _n = new THREE.Vector3(), _b = new THREE.Vector3(), _q = new THREE.Vector3(), _hm = new THREE.Matrix4(), _nm = new THREE.Matrix3();
  function liveFill(L, out, nrm) {
    const { nu, nv, hw, ht, C } = L;
    for (let i = 0; i <= nu; i++) {
      _t.subVectors(C[Math.min(nu, i + 1)], C[Math.max(0, i - 1)]).normalize();
      eggNormal(C[i], _n); _b.crossVectors(_t, _n).normalize(); _n.crossVectors(_b, _t).normalize();
      for (let j = 0; j <= nv; j++) {
        const a = (j / nv) * TAU, c = Math.cos(a), s = -Math.sin(a), k = (i * (nv + 1) + j) * 3;   // (wound outward)
        _q.copy(C[i]).addScaledVector(_b, c * hw).addScaledVector(_n, s * ht);
        out[k] = _q.x; out[k + 1] = _q.y; out[k + 2] = _q.z;
        if (nrm) { _q.copy(_b).multiplyScalar(c * ht).addScaledVector(_n, s * hw).normalize(); nrm[k] = _q.x; nrm[k + 1] = _q.y; nrm[k + 2] = _q.z; }
      }
    }
  }
  function liveBand(nu, nv, hw, ht, m, line) {
    const L = { nu, nv, hw, ht, line, m, C: Array.from({ length: nu + 1 }, () => new THREE.Vector3()), mesh: null };
    line(L.C);
    const tmp = new Float32Array((nu + 1) * (nv + 1) * 3);
    liveFill(L, tmp, null);
    lives.push(L);
    // (the head group is at rest while it is built: its space is body space less (0, 0, ZH))
    const p = part(grid(nu, nv, (u, v, o) => { const k = (Math.round(u * nu) * (nv + 1) + Math.round(v * nv)) * 3; o.set(tmp[k], tmp[k + 1], tmp[k + 2] - ZH); }), m);
    p.userData.live = L;
    return p;
  }
  // A strap round the back of the head at the mask's height (head space z), from one side of the mask to the other.
  const strapLine = (A, z, off) => {
    const a0 = strapEnds(A, z), r = Math.sqrt(RH * RH - z * z), v = new THREE.Vector3();
    return (C) => {
      const nu = C.length - 1;
      for (let i = 0; i <= nu; i++) {
        const a = a0 + (Math.PI - 2 * a0) * (i / nu);
        v.set(r * Math.cos(a), r * Math.sin(a), z).multiplyScalar((RH + off) / RH);
        pushOut(headToBody(v, 1 - 0.55 * Math.max(0, Math.sin(a)), C[i]), off);
      }
    };
  };
  function liveUpdate() {
    head.updateMatrix(); _hm.copy(head.matrix).invert(); _nm.getNormalMatrix(_hm);
    for (const L of lives) {
      if (!L.mesh) continue;
      let vis = true; for (let q = L.mesh; q && q !== body; q = q.parent) if (!q.visible) vis = false;
      if (!vis) continue;
      L.line(L.C);
      const pa = L.mesh.geometry.attributes.position, na = L.mesh.geometry.attributes.normal;
      liveFill(L, pa.array, na.array);
      const n = (L.nu + 1) * (L.nv + 1);
      for (let i = 0; i < n; i++) {
        _q.fromArray(pa.array, i * 3).applyMatrix4(_hm).toArray(pa.array, i * 3);
        _q.fromArray(na.array, i * 3).applyMatrix3(_nm).normalize().toArray(na.array, i * 3);
      }
      pa.needsUpdate = true; na.needsUpdate = true;
    }
  }
  // Where a head-space point is in body space if the head were turned back only part of the way (k of phi): the far
  // end of a strap or hose stays lower on the back of the head as the face slides up, instead of swinging into the body.
  const _e = new THREE.Euler(0, 0, 0, 'XZY');
  const headToBody = (v, k, out) => { _e.set(head.rotation.x * k, 0, head.rotation.z); return out.copy(v).applyEuler(_e).add(head.position); };
  const findLive = (meshes, livePart) => { const L = livePart.userData.live; L.mesh = meshes.find((x) => x.material === L.m); L.mesh.frustumCulled = false; };
  const lathe = (pts, seg = 24) => new THREE.LatheGeometry(new THREE.SplineCurve(pts.map((p) => new THREE.Vector2(...p))).getPoints(18), seg).rotateX(Math.PI / 2);

  // ---------- snorkel outfit (all of it on the head) ----------
  const snorkel = new THREE.Group();
  head.add(snorkel);
  const lensProps = { transparent: true, roughness: 0.12, side: THREE.DoubleSide, depthWrite: false };
  const lens = mat(0x7fe3ff, { ...lensProps, opacity: 0.36, emissive: 0x2a8fb5, emissiveIntensity: 0.4 });
  const pink = mat(0xff5fa2, { roughness: 0.42, ...lift(0xff2f86, 0.25) });
  {
    const A = 0.315 * GK, B = 0.135, SZ = MASK_Z + 0.01;
    const strap = liveBand(40, 6, 0.028, 0.012, pink, strapLine(A, SZ, 0.022));                     // the strap, round the back of the head
    const parts = [strap, buildMask(snorkel, pink, lens, A, B)];
    // the tube: a mouthpiece from under the beak, low round the cheek, then straight up beside the head, clear of a hat's brim
    parts.push(...tube([HS(0.26, -0.3, 0.035), HS(0.8, -0.33, 0.045), HS(1.3, -0.18, 0.046), HS(1.5, 0.12, 0.054), [RH + 0.082, 0.04, 0.32], [RH + 0.096, 0.09, 0.6]], 0.04, 32, pink));
    parts.push(part(lathe([[0.0, -0.07], [0.056, -0.065], [0.06, 0], [0.06, 0.05], [0.044, 0.075], [0, 0.08]], 16), white, [RH + 0.098, 0.1, 0.65], null, [-0.16, 0, 0]));
    findLive(bake(parts, snorkel), strap);
  }

  // ---------- scuba outfit: tank and harness on the body; mask, lamp, regulator and hose on the head ----------
  const scuba = new THREE.Group(), scubaHead = new THREE.Group();
  body.add(scuba); head.add(scubaHead);
  const suitYellow = mat(0xffd23f, { roughness: 0.38, ...lift(0xd99a10, 0.28) });
  const suitTeal = mat(0x17c3b2, lift(0x0b8f84, 0.3));
  const grey = mat(0x9aa7b5, { roughness: 0.35, metalness: 0.25, ...lift(0x4a5562, 0.3) });
  const lens2 = mat(0x9ff0ff, { ...lensProps, opacity: 0.36, emissive: 0x2a8fb5, emissiveIntensity: 0.5 });
  let lampGlow;
  {
    const TY = RB + 0.143, TZ = -0.2, parts = [];
    // tank on the back: rounded base, shoulders and a neck, with two bands
    parts.push(part(lathe([[0, -0.47], [0.09, -0.455], [0.155, -0.4], [0.172, -0.32], [0.172, 0.14], [0.155, 0.23], [0.09, 0.29], [0.06, 0.31]], 24), suitYellow, [0, TY, TZ], [GK, GK, 1]));
    for (const z of [-0.24, 0.1]) parts.push(part(new THREE.TorusGeometry(0.172, 0.02, 6, 24), suitTeal, [0, TY, TZ + z], [GK, GK, 1.6]));
    parts.push(part(new THREE.CapsuleGeometry(0.055, 0.07, 5, 14), grey, [0, TY, TZ + 0.35], null, [Math.PI / 2, 0, 0]));     // valve
    parts.push(part(new THREE.CapsuleGeometry(0.03, 0.12, 4, 10), grey, [0, TY, TZ + 0.37], null, [0, 0, Math.PI / 2]));       // its knob
    // harness: two bands round the belly, and the pads the tank rides on
    for (const z of [-0.05, -0.45]) {
      parts.push(part(ring(z, 0, TAU, 44, 0.036, 0.018, 0.01), suitTeal));
      parts.push(part(sphere, suitTeal, [0, prof(z, RB) + 0.03, z], [0.26 * GK, 0.1, 0.12]));
    }
    bake(parts, scuba);
    // on the head
    const A = 0.32 * GK, B = 0.14, SZ = MASK_Z + 0.01;
    const strap = liveBand(40, 6, 0.03, 0.012, suitTeal, strapLine(A, SZ, 0.022));
    // the regulator sits under the beak (the beak shows above it); its hose runs low round the cheek to the back of the
    // head and on to the tank's valve (it never crosses the chest). Its far end belongs to the tank, not the head: as
    // the face slides up, the hose bends to follow it and stays on the skin.
    const mouth = HS(0, -0.36, 0.032);
    const hose = liveBand(32, 8, 0.024, 0.024, black, (() => {
      const P = [[0.07, mouth[1] + 0.005, mouth[2]], HS(0.5, -0.4, 0.04), HS(1.2, -0.34, 0.045), HS(2.0, -0.28, 0.05), HS(2.75, -0.2, 0.06)].map((q) => new THREE.Vector3(...q));
      const K = [1, 1, 0.8, 0.55, 0.35], W = [...P.map(() => new THREE.Vector3()), new THREE.Vector3(0.05, TY - 0.02, TZ + 0.38)];
      const curve = new THREE.CatmullRomCurve3(W);
      return (C) => {
        for (let i = 0; i < P.length; i++) pushOut(headToBody(P[i], K[i], W[i]), 0.05);
        for (let i = 0, nu = C.length - 1; i <= nu; i++) pushOut(curve.getPoint(i / nu, C[i]), 0.03);
      };
    })());
    const hp = [strap, hose, buildMask(scubaHead, suitYellow, lens2, A, B)];
    hp.push(part(sphere, grey, mouth, [0.16, 0.1, 0.105]));                         // regulator
    hp.push(part(sphere, black, [mouth[0], mouth[1] - 0.05, mouth[2]], [0.075, 0.026, 0.06]));
    // headlamp on the brow
    const LZ = 0.285, tilt = 0.62;   // (between the mask and the hat's brim, clear of both)
    headN(0, LZ, v1, v2);
    const ly = v1.y - 0.054, tip = [0, -Math.sin(Math.PI / 2 - tilt), Math.cos(Math.PI / 2 - tilt)];
    hp.push(part(lathe([[0, -0.07], [0.06, -0.06], [0.075, -0.02], [0.088, 0.05], [0.08, 0.065], [0.06, 0.06]], 18), grey, [0, ly, LZ], null, [Math.PI / 2 - tilt, 0, 0]));
    const hm = bake(hp, scubaHead);
    findLive(hm, strap); findLive(hm, hose);
    lampGlow = add(sphere, new THREE.MeshBasicMaterial({ color: 0xfff6c9 }), [0, ly + tip[1] * 0.055, LZ + tip[2] * 0.055], [0.14, 0.14, 0.04], [Math.PI / 2 - tilt, 0, 0], scubaHead);
  }
  // fins: a foot pocket that widens into a short soft blade, along the toes
  const finMat = mat(0xffd23f, { roughness: 0.4, ...lift(0xd99a10, 0.28) });
  const finGeo = blob(12, 20, (o) => {
    const t = (1 - o.z) / 2, sq = Math.sign(o.x) * Math.pow(Math.abs(o.x), 0.75);
    const zz = Math.sign(o.z) * Math.pow(Math.abs(o.z), 0.8);
    o.set(sq * (0.14 + 0.075 * sstep(0.1, 0.9, t)), -0.36 + 0.31 * zz, -0.045 + o.y * (0.075 - 0.05 * sstep(0.15, 0.6, t)));
  });
  const fins = [];
  for (const f of feet) fins.push(add(finGeo, finMat, null, null, null, f.pivot));

  const leather = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x4a2c16, emissiveIntensity: 0.9 });   // the satchel and the hat share it
  // ---------- the satchel: a brown strap from one shoulder to a bag on the other hip, flap and clasp to the front ----------
  const satchel = (() => {
    const zAt = (a) => { let z = 0; for (let i = 0; i < 5; i++) z = -0.09 - 0.57 * prof(z, RX) * Math.cos(a); return z; };
    const strap = ribbon(56, 4, 0.036, 0.012, (u, p, n, b) => {
      const a = u * TAU;
      surfN(a + 0.02, zAt(a + 0.02), v3, n); surfN(a - 0.02, zAt(a - 0.02), p, n); v3.sub(p).normalize();
      surfN(a, zAt(a), p, n); p.addScaledVector(n, 0.016);
      b.crossVectors(n, v3).normalize();
    });
    const ab = -0.62, zb = zAt(ab) - 0.1;
    surfN(ab, zb, v1, v2);
    const q = onto(v2), at = (o) => [v1.x + v2.x * o, v1.y + v2.y * o, v1.z + v2.z * o];
    const box = (w, d, h) => blob(8, 10, (o) => { const k = (c) => Math.sign(c) * Math.pow(Math.abs(c), 0.55); o.set(k(o.x) * w, k(o.y) * d, k(o.z) * h); });
    const e = new THREE.Euler().setFromQuaternion(q);
    const rot = [e.x, e.y, e.z];
    const m = new THREE.Mesh(mergeColored([
      { geo: strap, color: 0x8a5630 },
      { geo: box(0.15 * GK, 0.07, 0.125 * GK), pos: at(0.07), rot, color: 0xa9683a },                         // the bag
      { geo: box(0.158 * GK, 0.03, 0.07 * GK), pos: [at(0.13)[0], at(0.13)[1], at(0.13)[2] + 0.061], rot, color: 0x7d4a28 },   // its flap
      { geo: new THREE.SphereGeometry(0.026, 6, 4), pos: [at(0.147)[0], at(0.147)[1], at(0.147)[2] + 0.005], rot, scale: [1, 0.6, 1.2], color: 0xe6c468 },   // the clasp
    ]), leather);
    body.add(m);
    return m;
  })();
  // (worn with a diving outfit by default; with no outfit only when asked for: opts.satchel === true or setSatchel(true))
  let satchelOn = opts.satchel !== false, satchelBare = opts.satchel === true;

  // ---------- ch3: the Shardbearer's hat ----------
  // A battered cowboy hat sat back on the crown, over the snorkel strap or the scuba strap: one merged,
  // vertex-coloured mesh (about 550 triangles), built now and hidden until setHat(true), so the shader warm-up compiles
  // it with the rest. It is in the head group, so it stays a hat on a head whichever way the face is turned, and it
  // hides the tuft. Other penguins from this builder can have their own colours (opts.hat).
  const HAT_Z = { snorkel: 0.39, scuba: 0.405 };   // over the snorkel strap; a touch higher over the scuba lamp
  const hat = (() => {
    const hc = { brim: 0x8a5a2e, crown: 0xb98247, band: 0x4a2e1d, shells: true, scale: 1.06, ...(opts.hat || {}) };
    const brim = new THREE.CylinderGeometry(0.45, 0.45, 0.026, 28, 1);
    { // the sides curl up, the front and back dip a little
      const p = brim.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x, z);
        if (r < 0.24) continue;
        const k = (r - 0.24) / 0.21, side = (x / Math.max(r, 1e-6)) ** 2;
        p.setY(i, p.getY(i) + k * k * (0.11 * side - 0.025 * (1 - side)));
      }
    }
    const crown = new THREE.CylinderGeometry(0.18, 0.235, 0.22, 16, 3);   // (as wide as the head where it sits: no dome showing round it)
    { // a pinched top with a dent down the middle, a little lopsided (battered)
      const p = crown.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), y = p.getY(i), z = p.getZ(i), t = (y + 0.11) / 0.22;
        p.setX(i, x * (1 - 0.18 * t * t)); p.setZ(i, z * (1 - 0.05 * t));
        if (t > 0.99) p.setY(i, y - 0.05 * Math.exp(-((x / 0.07) ** 2)) - 0.012 * (z > 0 ? 1 : 0));
        p.setY(i, p.getY(i) + 0.012 * Math.sin(x * 9) * t);
      }
    }
    const band = new THREE.CylinderGeometry(0.237, 0.241, 0.045, 16, 1, true);
    const shell = new THREE.SphereGeometry(0.026, 6, 4);
    const parts = [
      { geo: brim, color: hc.brim, flat: true },
      { geo: crown, pos: [0, 0.115, 0], color: hc.crown, flat: true },
      { geo: band, pos: [0, 0.035, 0], color: hc.band, flat: true },
    ];
    const tints = [0xf6e3d0, 0xffb6a6, 0xffd9a0];
    if (hc.shells) for (let k = 0; k < 7; k++) {   // the band of tiny shells, round the front
      const a = -1.25 + k * (2.5 / 6);
      parts.push({ geo: shell.clone(), pos: [Math.sin(a) * 0.245, 0.035, Math.cos(a) * 0.245], scale: [1, 0.8, 0.7], rot: [0, a, 0], color: tints[k % 3], flat: true });
    }
    shell.dispose();
    const m = new THREE.Mesh(mergeColored(parts), leather);
    m.scale.set(hc.scale * GK, hc.scale, hc.scale * GK);   // (as tall as ever, as wide as the head it sits on)
    m.rotation.set(Math.PI / 2 - 0.06, 0, 0, 'YXZ'); m.rotateZ(0.06);   // its top to the crown (+Z), its front to the face; tipped back and a touch to one side
    m.position.set(0, 0.03, HAT_Z.snorkel);
    m.visible = false;
    head.add(m);
    return m;
  })();

  // headlamp light (only lit when deep in scuba)
  // a gentle fall-off with distance: it reaches as far as it ever did, without whiting out a wall right in front of it
  const lamp = new THREE.SpotLight(0xfff2c2, 0, 34, 0.55, 0.7, 0.35);
  lamp.position.set(0, 0.42, 0.9);
  const lampTarget = new THREE.Object3D();
  lampTarget.position.set(0, 0.1, 12);
  root.add(lamp, lampTarget);
  lamp.target = lampTarget;
  // a soft visible cone so the beam reads even with nothing in it
  const coneGeo = new THREE.ConeGeometry(4.2, 14, 20, 1, true).rotateX(-Math.PI / 2).translate(0, 0, 7.4);
  const coneMat = new THREE.MeshBasicMaterial({ color: 0xfff2c2, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
  const cone = new THREE.Mesh(coneGeo, coneMat);
  cone.position.set(0, 0.42, 0.5);
  cone.renderOrder = 4;
  root.add(cone);

  const _fd = new THREE.Vector3(), _hp = new THREE.Vector3();
  const domeAt = (d) => (d.z > 0 ? 1 / Math.hypot(Math.hypot(d.x, d.y) / RH, d.z / CV) : RH);   // centre to skin along d
  const hatAxis = new THREE.Vector3(0, 1, 0).applyQuaternion(hat.quaternion), hatBase = hat.position.clone(), hatR0 = domeAt(hatAxis);
  let outfit = 'snorkel';
  const dress = () => {
    const geared = outfit === 'snorkel' || outfit === 'scuba';
    satchel.visible = satchelOn && (geared || satchelBare);
    tuft.visible = tuftOn && !hat.visible;
  };
  // 'snorkel', 'scuba', or anything else for the bare penguin (the story's ghost, the townsfolk): no gear, and no
  // satchel either unless it was asked for (opts.satchel: true, or setSatchel(true)).
  function setOutfit(name) {
    outfit = name;
    snorkel.visible = name === 'snorkel';
    scuba.visible = scubaHead.visible = name === 'scuba';
    for (const f of fins) f.visible = name === 'scuba';
    hatBase.z = HAT_Z[name] ?? HAT_Z.snorkel; hat.position.copy(hatBase);   // ch3: (setHead lifts it from there)
    liveUpdate();
    skin.color.copy(name === 'scuba' ? scubaColor : bodyColor);
    skin.emissive.copy(skin.color);
    flipperSkin.color.copy(skin.color).multiplyScalar(0.9); flipperSkin.emissive.copy(flipperSkin.color);
    dress();
  }
  hat.visible = !!opts.hatOn;
  setOutfit(opts.outfit ?? 'snorkel');

  let phi = 0, headYaw = 0;
  function setHead(p, yaw) {
    head.rotation.set(-p, 0, yaw);
    // (the crown is a little flatter than the ball the face slides on: the head group comes in along the way the face
    // looks, so the face stays on the skin however far it has slid up)
    _fd.set(0, -0.997, 0.075).applyEuler(head.rotation);
    const r = _fd.z > 0 ? 1 / Math.hypot(Math.hypot(_fd.x, _fd.y) / RH, _fd.z / CV) : RH;
    head.position.set(0, 0, ZH).addScaledVector(_fd, r - RH);
    head.updateMatrix();
    headU.pgHead.value.setFromMatrix4(head.matrix).transpose();
    headU.pgSl.value.set(p, clampN(p / PHI_MAX, 0, 1));
    // the hat rides out along its own axis by as much as the skin under it is further out than it is upright (the
    // crown is flatter than the sides of the head), so neither the dome nor the back ever comes up through the brim
    _fd.copy(hatAxis).applyEuler(head.rotation);
    const lift = domeAt(_fd) - hatR0 - _fd.dot(_hp.copy(head.position).setZ(head.position.z - ZH));
    hat.position.copy(hatBase).addScaledVector(hatAxis, Math.max(0, lift));
    liveUpdate();
  }
  setHead(0, 0);

  let flap = 0, shake = 0, pop = 0, lampK = 0;
  let stunK = 0, stunPh = 0;
  let neckK = 0, treadPh = 0, leanK = LEAN.idle, rideK = 0, stretch = 1, stretchV = 0, first = true;
  const fwd = new THREE.Vector3();
  const fl = [0, 0, 0], ft = [0, 0, 0];
  const mix3 = (o, x, y, z, t) => { o[0] = lerpN(o[0], x, t); o[1] = lerpN(o[1], y, t); o[2] = lerpN(o[2], z, t); };
  // update(dt, pose). Every input is optional:
  //   speed    m/s                         turn     signed yaw rate, rad/s (the body banks, the face glances into it)
  //   dashing  true while dashing          charge   0..1 while a dash is being wound up (the body squashes)
  //   lampOn, lampPower                    stunned  true while stunned (it tumbles)
  //   tread    0..1  upright at the surface, treading water (the caller pitches the root -PI/2): the flippers hang at
  //                  its sides and scull, the feet paddle under it, toes forward
  //   leap     0..1  in the air on a leap (flat out, flippers swept back tight, feet together)
  //   ride     0..1  SEATED in a saddle, default 0. The caller stands the root upright as for tread (rotation.x =
  //                  -PI/2, plus any lean of the seat) and puts the root's origin RIDE_SEAT (0.56) above the saddle's
  //                  top: the underside of the egg then rests on it. The flippers come forward as if holding reins,
  //                  the big feet stick out in front to either side, soles showing, and nothing leans, banks or
  //                  sculls; `speed` only gives a little bounce in the saddle. `tread` is ignored while riding.
  //   lean     -1..1 while riding: tips the rider sideways (toward its own +X when positive), default 0
  function update(dt, { speed = 0, turn = 0, dashing = false, charge = 0, lampOn = false, stunned = false, lampPower = 1, tread = 0, leap = 0, ride = 0, lean = 0 } = {}) {
    stunK += ((stunned ? 1 : 0) - stunK) * Math.min(1, dt * 6); stunPh += dt;
    rideK = clampN(ride, 0, 1);
    const free = 1 - rideK; tread = clampN(tread, 0, 1) * free;
    const cruise = Math.min(speed, 8) / 8;
    const rate = dashing ? 20 : 4.2 + Math.min(speed, 8) * 1.0;
    flap += dt * rate;
    treadPh += dt * (3.2 + Math.min(speed, 6) * 0.5);
    // how upright the heading itself is (floating up, the surface, the saddle): 0 level .. 1 straight up
    const upv = fwd.set(0, 0, 1).applyQuaternion(root.quaternion).y;
    const upK = Math.max(clampN(upv * 1.15, 0, 1), rideK);
    // the lean: how far the egg tips its nose up from the heading when it swims
    let leanT = dashing ? LEAN.dash : lerpN(LEAN.idle, LEAN.cruise, sstep(0.3, 5.5, speed)) * (1 - 0.45 * charge);
    leanT *= (1 - upK) * (1 - tread) * (1 - leap) * free;
    leanK = first ? leanT : leanK + (leanT - leanK) * Math.min(1, dt * (dashing ? 12 : 5));
    // the face: it slides up the dome so that it looks a little below straight ahead, however the egg is pitched
    const pitch = Math.asin(clampN(upv, -1, 1));
    const phiT = clampN(Math.PI / 2 - pitch - leanK - LOOK_DOWN * (1 - upK) * (1 - tread), -0.06, PHI_MAX) * free;
    phi = first ? phiT : phi + (phiT - phi) * Math.min(1, dt * 8);
    shake = Math.max(0, shake - dt);
    const yawT = clampN(turn * 0.26, -0.42, 0.42) * (1 - stunK) + (shake > 0 ? Math.sin(shake * 38) * 0.45 * Math.min(1, shake * 2) : 0);
    headYaw += (yawT - headYaw) * Math.min(1, dt * (shake > 0 ? 30 : 5));
    setHead(phi, headYaw);
    first = false;
    // flippers (twist, sweep back, flap): paddling in turn at a dawdle, together at speed, feathering as they go
    const amp = 0.46 + Math.min(speed, 7) * 0.04, sync = sstep(3.5, 7, speed);
    const post = Math.sin(treadPh * 2) * Math.min(1, speed / 4);   // the bounce in the saddle
    for (const f of flippers) {
      const ph = flap + (f.s > 0 ? 0 : Math.PI * (1 - sync));
      if (dashing) { fl[0] = 0.15; fl[1] = 1.0; fl[2] = 0.14; }   // (swept back along the sides, an edge still showing)
      else { fl[0] = Math.cos(ph) * 0.4; fl[1] = 0.42 + 0.24 * Math.cos(ph) + charge * 0.5; fl[2] = Math.sin(ph) * amp - 0.08 - charge * 0.6; }   // (wound up: the tip just clear of the satchel)
      if (stunK > 0.05) fl[2] = lerpN(fl[2], Math.sin(stunPh * 14 + f.s) * 0.5 + 0.6, stunK);
      if (upK > 0.001) mix3(fl, 1.1, 1.12, 0.05, upK * (1 - tread));                                     // hanging at its sides when it stands
      if (tread > 0.001) { const tp = treadPh + (f.s > 0 ? 0 : Math.PI); mix3(fl, 1.1 + 0.25 * Math.cos(tp), 1.08 + 0.1 * Math.sin(tp), 0.06 + 0.14 * Math.sin(tp), tread); }
      if (leap > 0.001) mix3(fl, 0.15, 1.02, 0.12, leap);
      if (rideK > 0.001) mix3(fl, 0.15, 0.34 + 0.04 * post, -1.46 + 0.05 * post, rideK);   // (a little out to the sides, to the reins)
      f.pivot.rotation.set(fl[0], fl[1] * f.s, fl[2] * f.s);
    }
    // feet: trailing behind and kicking when it swims, flat under it with the toes forward when it stands or treads,
    // out in front to either side with the soles showing in the saddle
    for (const f of feet) {
      const kick = Math.sin(flap * 1.3 + (f.s > 0 ? 0 : Math.PI));
      // (swimming, they trail a little smaller and turned on their edges, not two big soles held up to the camera)
      ft[0] = lerpN(1.72 - 0.55 * leanK + kick * (dashing ? 0.12 : 0.3 + Math.min(speed, 8) * 0.02), 0.22 + kick * 0.1, upK); ft[1] = 0.55 * (1 - upK); ft[2] = 0.12;
      if (tread > 0.001) mix3(ft, 0.3 + Math.sin(treadPh * 1.3 + (f.s > 0 ? 0 : Math.PI)) * 0.34, 0, 0.2, tread);
      if (leap > 0.001) mix3(ft, 1.6, 0.4, 0, leap);
      if (rideK > 0.001) mix3(ft, -0.95 - 0.06 * post, 0, 0.62, rideK);
      f.pivot.rotation.set(ft[0], ft[1] * f.s, ft[2] * f.s);
      f.pivot.position.set((FOOT.x + 0.17 * rideK) * f.s, FOOT.y - 0.17 * rideK, FOOT.z + 0.12 * rideK);
      f.pivot.scale.setScalar(lerpN(0.8, 1, Math.max(upK, tread)));
    }
    // bank into turns, waddle and wiggle
    const calm = (1 - tread) * free;
    const bank = THREE.MathUtils.clamp(-turn * 0.35, -0.6, 0.6) * calm;
    body.rotation.z += (bank + Math.sin(flap) * 0.07 * (1 - sync) * calm * (dashing ? 0 : 1) - body.rotation.z) * Math.min(1, dt * 6);
    body.rotation.y = Math.sin(flap * 0.5) * 0.06 * (1 - 0.6 * tread) * free + clampN(lean, -1, 1) * 0.3 * rideK;
    body.rotation.x = -leanK + lerpN(Math.sin(flap) * 0.03, Math.sin(treadPh * 0.5) * 0.04, tread) * free + 0.02 * post * rideK + stunK * (0.5 + Math.sin(stunPh * 2.2) * 0.25);
    body.rotation.z += stunK * Math.sin(stunPh * 3.1) * 0.9 * Math.min(1, dt * 6);
    body.rotation.y += stunK * Math.sin(stunPh * 9) * 0.25;
    neckK += (tread - neckK) * Math.min(1, dt * 7);
    // standing in the water it rides a little higher (the waterline at the chest); in the saddle it sits on its underside.
    // squash and stretch, volume kept, on a soft spring: a fat egg at rest and upright, a little longer at a cruise,
    // longer still on a dash, squashed while a dash is wound up, a pulse with each stroke, a bounce in the saddle
    const pulse = Math.sin(flap - 0.7) * 0.016 * (1 - upK) + Math.sin(treadPh) * 0.012 * tread - 0.03 * post * rideK;
    const want = (dashing ? 1.1 : 0.975 + 0.06 * cruise * (1 - upK)) * (1 - charge * 0.15) + pulse;
    const h = Math.min(dt, 0.05);
    stretchV += ((want - stretch) * 190 - stretchV * 17) * h; stretch = clampN(stretch + stretchV * h, 0.8, 1.18);
    pop = Math.max(0, pop - dt * 3.2);
    const sx = (1 / Math.sqrt(stretch)) * (1 + pop * 0.2);
    body.scale.set(sx, sx, stretch * (1 + pop * 0.08));
    body.position.z = lerpN(TREAD_RISE * tread, -RIDE_SEAT - Z0 * body.scale.z, rideK);   // (the underside stays on the saddle as it bounces)
    // in the saddle the satchel swings round to the hip, clear of the big feet out in front (a hair out from the skin
    // as it goes, where the egg is fuller at the side than at the back)
    satchel.rotation.z = 0.62 * rideK; satchel.scale.set(1 + 0.03 * rideK, 1 + 0.03 * rideK, 1);
    lampK += ((lampOn ? 1 : 0) - lampK) * Math.min(1, dt * 4);
    lamp.intensity = lampK * 31 * lampPower;   // it burns brighter, wider and further as the dark closes in
    lamp.distance = 34 + (lampPower - 1) * 16; lamp.angle = 0.55 + (lampPower - 1) * 0.14;
    cone.visible = false;
    lampGlow.visible = outfit === 'scuba';
  }

  return {
    root, body, head,
    setOutfit,
    get outfit() { return outfit; },
    setHat(on) { hat.visible = !!on; dress(); },   // ch3: the Shardbearer's hat (main.js: held, and the Hat toggle on)
    get hat() { return hat; },
    setSatchel(on) { satchelOn = !!on; satchelBare = satchelOn; dress(); },
    get satchel() { return satchel; },
    update,
    headShake() { shake = 0.7; },   // (it shakes its face, not its whole body)
    get neck() { return neckK; },   // (kept: 0..1 as it stands up to tread; there is no neck to bend any more)
    get lean() { return leanK; },
    gulp() { pop = 1; },
  };
}
// The saddle: with update's ride = 1 the egg's underside is this far below the root's origin (see update).
export const RIDE_SEAT = 0.56;
const TREAD_RISE = 0.24;
