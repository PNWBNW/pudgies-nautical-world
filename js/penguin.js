// The diver: an original cartoon penguin, smooth and round, with two outfits.
// Model faces +Z, belly down (it swims horizontally).
import * as THREE from '../vendor/three.module.min.js';

const TAU = Math.PI * 2;
const lerpN = (a, b, t) => a + (b - a) * t;
const lerpRot = (r, x, y, z, t) => r.set(lerpN(r.x, x, t), lerpN(r.y, y, t), lerpN(r.z, z, t));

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

const smax = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.max(a, b) + h * h * k * 0.25; };
const sstep = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

// ---------- the body's silhouette: half-widths and centre height along Z ----------
const Z0 = -1.04, Z1 = 0.98;
const HEAD = { c: new THREE.Vector3(0, 0.1, 0.62), r: new THREE.Vector3(0.37, 0.35, 0.36) };
function profile(z) {
  const eb = Math.sqrt(Math.max(0, 1 - (z / 0.65) ** 2));               // torso
  const eh = Math.sqrt(Math.max(0, 1 - ((z - 0.62) / 0.36) ** 2));      // head
  // the tail: a flat wedge that leaves the body low, tapers to a blunt point and sweeps upward, so that
  // from behind it stands clear of the round body as a tail (and not as a dimple in it)
  const tt = Math.max(0, Math.min(1, (z - Z0) / 0.5));
  const et = Math.pow(tt, 0.8) * (1 - sstep(-0.66, -0.4, z));
  let rx = smax(0.43 * eb, 0.37 * eh, 0.16), ry = smax(0.4 * eb, 0.35 * eh, 0.16);
  rx = smax(rx, 0.21 * et, 0.12); ry = smax(ry, 0.06 * et, 0.08);
  const cap = Math.min(1, Math.sqrt(Math.max(0, z - Z0) / 0.1), (Z1 - z) / 0.015);   // a round tail tip, a closed front
  const sweep = Math.pow(1 - sstep(Z0, -0.5, z), 1.35);
  return { rx: rx * Math.max(0, cap), ry: ry * Math.max(0, cap), cy: 0.1 * sstep(0.18, 0.6, z) + 0.13 * sweep };
}
// Front surface of the head at (x, y): what the mask sits on.
function headFront(x, y) {
  const k = 1 - (x / HEAD.r.x) ** 2 - ((y - HEAD.c.y) / HEAD.r.y) ** 2;
  return HEAD.c.z + HEAD.r.z * Math.sqrt(Math.max(0.1, k));
}

// ---------- materials ----------
// Skin: a lit material whose white patches, blush and soft rim are painted in the shader,
// so their edges stay crisp and round at any distance without extra triangles.
function skinMaterial(key, maskGLSL) {
  const m = new THREE.MeshStandardMaterial({ color: 0x33407a, roughness: 0.52, metalness: 0, emissive: 0x1a2350, emissiveIntensity: 0.62 });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vPgP;\nvarying vec3 vPgN;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPgP = position;\nvPgN = normal;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 vPgP;
        varying vec3 vPgN;
        float pgE(vec3 p, vec3 c, vec3 r) { return (length((p - c) / r) - 1.0) * min(r.x, min(r.y, r.z)); }
        float pgMin(float a, float b, float k) { float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0); return mix(b, a, h) - k * h * (1.0 - h); }
        ${maskGLSL}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec2 pgM = pgMask(vPgP, normalize(vPgN));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.985, 0.975, 0.94), pgM.x);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0, 0.5, 0.62), pgM.y);`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        totalEmissiveRadiance = mix(totalEmissiveRadiance, vec3(0.11, 0.12, 0.14), pgM.x) + vec3(0.3, 0.1, 0.14) * pgM.y;
        float pgRim = pow(1.0 - saturate(dot(normalize(normal), normalize(vViewPosition))), 3.0);
        totalEmissiveRadiance += mix(vec3(0.22, 0.36, 0.7), vec3(0.2, 0.24, 0.3), pgM.x) * pgRim * 0.55;`);
  };
  m.customProgramCacheKey = () => 'pg-skin-' + key;
  return m;
}

const BODY_MASK = /* glsl */ `
vec2 pgMask(vec3 p, vec3 n) {
  vec3 q = vec3(abs(p.x), p.y, p.z);
  float d = pgE(q, vec3(0.0, -0.3, 0.04), vec3(0.37, 0.43, 0.6));               // belly
  d = pgMin(d, pgE(q, vec3(0.0, -0.1, 0.7), vec3(0.27, 0.27, 0.3)), 0.07);       // chin and throat
  d = pgMin(d, length(q - vec3(0.125, 0.15, 0.85)) - 0.205, 0.035);              // face, one lobe per eye
  float blush = 1.0 - smoothstep(0.035, 0.09, length(q - vec3(0.25, -0.07, 0.82)));
  return vec2(1.0 - smoothstep(-0.005, 0.005, d), blush * 0.8);
}`;
const FLIPPER_MASK = /* glsl */ `
vec2 pgMask(vec3 p, vec3 n) {
  return vec2(smoothstep(0.5, 0.72, -n.y) * smoothstep(0.1, 0.2, abs(p.x)) * 0.92, 0.0);
}`;

export function createPenguin() {
  const root = new THREE.Group();      // world position + heading
  const necked = [];                   // the meshes that bend at the neck (see NECK below)
  const body = new THREE.Group();      // bank / wobble / squash
  root.add(body);

  const mat = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.5, metalness: 0, ...extra });
  const lift = (color, k = 0.22) => ({ emissive: color, emissiveIntensity: k });
  const skin = skinMaterial('body', BODY_MASK);
  const flipperSkin = skinMaterial('flipper', FLIPPER_MASK);
  const white = mat(0xfbfaf3, lift(0x6a7078));
  const orange = mat(0xffa02e, lift(0xff7a10, 0.3));
  const black = mat(0x10131f, { roughness: 0.25, ...lift(0x1a2238, 0.5) });

  const add = (geo, m, pos, scale, rot, parent = body) => {
    const mesh = new THREE.Mesh(geo, m);
    if (pos) mesh.position.set(...pos);
    if (scale) mesh.scale.set(...scale);
    if (rot) mesh.rotation.set(...rot);
    parent.add(mesh);
    return mesh;
  };
  const sphere = new THREE.SphereGeometry(0.5, 20, 14);
  const ball = new THREE.SphereGeometry(0.5, 12, 8);   // for very small things

  // one continuous skin: tail, torso, neck and head
  add(grid(46, 36, (u, v, o) => {
    const z = Z0 + (Z1 - Z0) * (0.5 - 0.5 * Math.cos(Math.PI * u));
    const pr = profile(z), a = v * TAU - Math.PI / 2;
    o.set(pr.rx * Math.cos(a), pr.cy + pr.ry * Math.sin(a), z);
  }), skin);

  // beak: a rounded, slightly flattened cone, warmer at the base and lighter at the tip
  const cA = new THREE.Color(0xff8a1c), cB = new THREE.Color(0xffc45a);
  const beakMat = mat(0xffffff, { vertexColors: true, roughness: 0.4, ...lift(0xff8a1c, 0.28) });
  add(grid(14, 22, (u, v, o) => {
    const a = v * TAU, r = 0.118 * Math.sqrt(Math.max(0, 1 - Math.pow(u, 1.7)));
    const sy = Math.sin(a);
    o.set(r * Math.cos(a), -0.015 - 0.035 * u + r * sy * (sy > 0 ? 0.62 : 0.8), 0.92 + 0.3 * u);
  }, (u, v, c) => { c.copy(cA).lerp(cB, u * 0.9); if (Math.sin(v * TAU) < -0.35) c.multiplyScalar(0.86); }), beakMat);

  // eyes: white, a big dark pupil and a highlight
  const shine = new THREE.MeshBasicMaterial({ color: 0xffffff });
  for (const s of [-1, 1]) {
    const eye = new THREE.Group();
    eye.position.set(0.152 * s, 0.165, 0.928);
    eye.rotation.set(-0.16, 0.42 * s, 0);
    body.add(eye);
    add(sphere, white, null, [0.168, 0.2, 0.07], null, eye);
    add(sphere, black, [-0.012 * s, -0.004, 0.02], [0.118, 0.148, 0.05], null, eye);
    add(ball, shine, [-0.012 * s + 0.022, 0.03, 0.04], [0.04, 0.046, 0.02], null, eye);
    add(ball, shine, [-0.012 * s - 0.02, -0.032, 0.041], [0.018, 0.02, 0.01], null, eye);
  }

  // flippers on pivots so they can flap: tapered, swept back, with real thickness
  const flippers = [];
  for (const s of [-1, 1]) {
    const pivot = new THREE.Group();
    pivot.position.set(0.38 * s, 0.02, 0.2);
    body.add(pivot);
    add(blob(14, 22, (o) => {
      const t = (o.x + 1) / 2;
      o.set(s * (-0.05 + 0.69 * t), o.y * (0.062 - 0.026 * t) - 0.035 * t * t, o.z * (0.185 - 0.07 * t) - 0.05 - 0.15 * t * t);
    }), flipperSkin, null, null, null, pivot);
    flippers.push({ pivot, s });
  }
  // feet: three soft webbed toes
  const feet = [];
  const feetMat = mat(0xffa02e, lift(0xff7a10, 0.3));
  const toe = (ang, len, wid) => blob(8, 12, (o) => {
    const x = o.x * wid * (0.75 + 0.25 * -o.z), z = -0.02 - (o.z * -0.5 + 0.5) * len;
    o.set(x * Math.cos(ang) - z * Math.sin(ang), o.y * 0.034, x * Math.sin(ang) + z * Math.cos(ang));
  });
  const footGeo = mergeGeos([toe(0, 0.32, 0.062), toe(0.42, 0.29, 0.056), toe(-0.42, 0.29, 0.056),
    blob(8, 12, (o) => o.set(o.x * 0.105, o.y * 0.03, o.z * 0.12 - 0.15))]);
  for (const s of [-1, 1]) {
    const pivot = new THREE.Group();
    pivot.position.set(0.17 * s, -0.08, -0.62);
    body.add(pivot);
    add(footGeo, feetMat, null, null, null, pivot);
    feet.push({ pivot, s });
  }

  // ---------- shared outfit pieces ----------
  // A one-window mask that hugs the head: a rounded frame, a domed lens and a glint.
  function buildMask(group, frameMat, lensMat, a, b, cy) {
    const path = (u, o) => {
      const t = u * TAU, c = Math.cos(t), s = Math.sin(t), e = 2 / 3.2;
      const x = a * Math.sign(c) * Math.pow(Math.abs(c), e);
      let y = b * Math.sign(s) * Math.pow(Math.abs(s), e);
      if (s < 0) y += 0.05 * Math.exp(-((x / 0.075) ** 2)) * -s;   // a notch over the beak
      return o.set(x, cy + y, 0);
    };
    const q = new THREE.Vector3();
    add(ribbon(48, 8, 0.034, 0.05, (u, p, n, bb) => {
      path(u, p); p.z = headFront(p.x, p.y) + 0.04;
      path(u + 0.004, q).sub(path(u - 0.004, bb)).normalize();
      bb.set(q.y, -q.x, 0); n.set(0, 0, 1);
    }), frameMat, null, null, null, group);
    add(grid(5, 32, (u, v, o) => {
      path(v, o); o.x *= u; o.y = cy + (o.y - cy) * u;
      o.z = headFront(o.x, o.y) + 0.072 + 0.02 * (1 - u * u);
    }), lensMat, null, null, null, group);
    const gl = add(ball, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.7 }), null, [0.11, 0.03, 0.012], [0, 0.3, 0.55], group);
    gl.position.set(-a * 0.52, cy + b * 0.42, headFront(-a * 0.52, cy + b * 0.42) + 0.092);
    gl.renderOrder = 3;
  }
  // The strap: from the sides of the mask up over the back of the crown.
  function buildStrap(group, m, halfW) {
    const o = new THREE.Vector3(0, 0.15, 0.8), w = new THREE.Vector3(0, 0.72, -0.7).normalize(), d = new THREE.Vector3();
    const hit = (u, p) => {
      const ph = u * Math.PI;
      d.set(Math.cos(ph), 0, 0).addScaledVector(w, Math.sin(ph));
      // ray from o along d against the head ellipsoid
      const r = HEAD.r, ox = (o.x - HEAD.c.x) / r.x, oy = (o.y - HEAD.c.y) / r.y, oz = (o.z - HEAD.c.z) / r.z;
      const dx = d.x / r.x, dy = d.y / r.y, dz = d.z / r.z;
      const A = dx * dx + dy * dy + dz * dz, B = 2 * (ox * dx + oy * dy + oz * dz), C = ox * ox + oy * oy + oz * oz - 1;
      const t = (-B + Math.sqrt(Math.max(0, B * B - 4 * A * C))) / (2 * A);
      return p.copy(o).addScaledVector(d, t);
    };
    const q1 = new THREE.Vector3(), q2 = new THREE.Vector3();
    add(ribbon(30, 6, halfW, 0.016, (u, p, n, b) => {
      hit(u, p);
      n.set((p.x - HEAD.c.x) / HEAD.r.x ** 2, (p.y - HEAD.c.y) / HEAD.r.y ** 2, (p.z - HEAD.c.z) / HEAD.r.z ** 2).normalize();
      hit(Math.min(1, u + 0.01), q1).sub(hit(Math.max(0, u - 0.01), q2)).normalize();
      b.crossVectors(n, q1).normalize();
      p.addScaledVector(n, 0.008);
    }), m, null, null, null, group);
  }
  const tube = (pts, radius, tubular, m, group) => {
    const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), tubular, radius, 8);
    add(g, m, null, null, null, group);
    for (const p of [pts[0], pts[pts.length - 1]]) add(ball, m, p, [radius * 2, radius * 2, radius * 2], null, group); // round the ends
  };
  const lathe = (pts, seg = 24) => new THREE.LatheGeometry(new THREE.SplineCurve(pts.map((p) => new THREE.Vector2(...p))).getPoints(18), seg).rotateX(Math.PI / 2);

  // ---------- snorkel outfit ----------
  const snorkel = new THREE.Group();
  body.add(snorkel);
  const lensProps = { transparent: true, roughness: 0.12, side: THREE.DoubleSide, depthWrite: false };
  const lens = mat(0x7fe3ff, { ...lensProps, opacity: 0.4, emissive: 0x2a8fb5, emissiveIntensity: 0.4 });
  const pink = mat(0xff5fa2, { roughness: 0.42, ...lift(0xff2f86, 0.25) });
  buildStrap(snorkel, pink, 0.04);
  buildMask(snorkel, pink, lens, 0.285, 0.125, 0.155);
  tube([[0.07, -0.05, 1.03], [0.2, -0.06, 1.0], [0.36, 0.0, 0.9], [0.43, 0.2, 0.76], [0.435, 0.55, 0.6], [0.42, 0.88, 0.5]], 0.042, 34, pink, snorkel);
  add(lathe([[0.0, -0.07], [0.058, -0.065], [0.062, 0], [0.062, 0.05], [0.045, 0.075], [0, 0.08]], 16), white, [0.42, 0.93, 0.49], null, [-Math.PI / 2 + 0.25, 0, 0], snorkel);
  add(sphere, pink, [0.395, 0.2, 0.74], [0.13, 0.12, 0.13], null, snorkel); // clip on the strap

  // ---------- scuba outfit ----------
  const scuba = new THREE.Group();
  body.add(scuba);
  const suitYellow = mat(0xffd23f, { roughness: 0.38, ...lift(0xd99a10, 0.28) });
  const suitTeal = mat(0x17c3b2, lift(0x0b8f84, 0.3));
  const grey = mat(0x9aa7b5, { roughness: 0.35, metalness: 0.25, ...lift(0x4a5562, 0.3) });
  const lens2 = mat(0x9ff0ff, { ...lensProps, opacity: 0.38, emissive: 0x2a8fb5, emissiveIntensity: 0.5 });
  // tank: rounded base, shoulders and a neck, with two bands
  add(lathe([[0, -0.47], [0.09, -0.455], [0.155, -0.4], [0.172, -0.32], [0.172, 0.14], [0.155, 0.23], [0.09, 0.29], [0.06, 0.31]], 24), suitYellow, [0, 0.47, 0], null, null, scuba);
  for (const z of [-0.24, 0.1]) add(new THREE.TorusGeometry(0.172, 0.02, 6, 24), suitTeal, [0, 0.47, z], [1, 1, 1.6], null, scuba);
  add(new THREE.CapsuleGeometry(0.055, 0.07, 5, 14), grey, [0, 0.47, 0.35], null, [Math.PI / 2, 0, 0], scuba);     // valve
  add(new THREE.CapsuleGeometry(0.03, 0.12, 4, 10), grey, [0, 0.47, 0.37], null, [0, 0, Math.PI / 2], scuba);       // its knob
  // harness: two bands that follow the body
  for (const z of [0.12, -0.3]) {
    const pr = profile(z);
    add(ribbon(40, 6, 0.045, 0.02, (u, p, n, b) => {
      const a = u * TAU;
      p.set(pr.rx * Math.cos(a), pr.cy + pr.ry * Math.sin(a), z);
      n.set(Math.cos(a) / pr.rx, Math.sin(a) / pr.ry, 0).normalize();
      b.set(0, 0, 1); p.addScaledVector(n, 0.01);
    }), suitTeal, null, null, null, scuba);
  }
  buildStrap(scuba, suitTeal, 0.042);
  buildMask(scuba, suitYellow, lens2, 0.295, 0.132, 0.158);
  tube([[0.06, 0.5, 0.36], [0.3, 0.5, 0.52], [0.44, 0.22, 0.8], [0.34, -0.02, 1.04], [0.1, -0.06, 1.2]], 0.03, 24, black, scuba);
  add(sphere, grey, [0, -0.055, 1.21], [0.2, 0.17, 0.13], null, scuba);                       // regulator
  add(sphere, black, [0, -0.055, 1.27], [0.09, 0.08, 0.03], null, scuba);
  add(lathe([[0, -0.07], [0.06, -0.06], [0.075, -0.02], [0.088, 0.05], [0.08, 0.065], [0.06, 0.06]], 18), grey, [0, 0.43, 0.78], null, null, scuba); // headlamp
  const lampGlow = add(sphere, new THREE.MeshBasicMaterial({ color: 0xfff6c9 }), [0, 0.43, 0.835], [0.14, 0.14, 0.04], null, scuba);
  // long fins: a foot pocket that widens into a soft blade
  const finMat = mat(0xffd23f, { roughness: 0.4, ...lift(0xd99a10, 0.28) });
  const finGeo = blob(12, 20, (o) => {
    const t = (1 - o.z) / 2, sq = Math.sign(o.x) * Math.pow(Math.abs(o.x), 0.75);
    const zz = Math.sign(o.z) * Math.pow(Math.abs(o.z), 0.8);
    o.set(sq * (0.085 + 0.115 * sstep(0.1, 0.9, t)), o.y * (0.05 - 0.03 * sstep(0.15, 0.6, t)), -0.42 + 0.39 * zz);
  });
  const fins = [];
  for (const f of feet) fins.push(add(finGeo, finMat, null, null, null, f.pivot));

  // ---------- the neck: bent forward when the penguin floats upright at the surface ----------
  // One morph target per mesh: everything from the shoulders up bends round toward the belly, so a penguin standing
  // upright in the water looks ahead instead of at the sky. The flippers and feet (on their own pivots) stay as they are.
  // Body space: the bend runs from z = NECK.z0 to z = NECK.z1 about a line near the throat (y = NECK.yc), by NECK.angle.
  const NECK = { z0: 0.16, z1: 0.56, yc: -0.22, angle: 1.3 };
  {
    const N = 64, spine = [];   // the bent spine: [y, z, angle] at evenly spaced z from z0 to z1
    let sy = NECK.yc, sz = NECK.z0;
    const ang = (z) => NECK.angle * sstep(NECK.z0, NECK.z1, z);
    for (let i = 0; i <= N; i++) {
      const z = NECK.z0 + (NECK.z1 - NECK.z0) * (i / N), a = ang(z);
      spine.push([sy, sz, a]);
      const dz = (NECK.z1 - NECK.z0) / N, am = ang(z + dz * 0.5);
      sy -= Math.sin(am) * dz; sz += Math.cos(am) * dz;
    }
    const bend = (v, n) => {
      if (v.z <= NECK.z0) return;
      let cy, cz, a, along = 0;
      if (v.z >= NECK.z1) { [cy, cz, a] = spine[N]; along = v.z - NECK.z1; }
      else { const f = ((v.z - NECK.z0) / (NECK.z1 - NECK.z0)) * N, i = Math.min(N - 1, Math.floor(f)), t = f - i; cy = lerpN(spine[i][0], spine[i + 1][0], t); cz = lerpN(spine[i][1], spine[i + 1][1], t); a = lerpN(spine[i][2], spine[i + 1][2], t); }
      const c = Math.cos(a), s = Math.sin(a), dy = v.y - NECK.yc;
      v.set(v.x, cy - s * along + c * dy, cz + c * along + s * dy);
      if (n) { const ny = n.y, nz = n.z; n.set(n.x, c * ny - s * nz, s * ny + c * nz); }
    };
    root.updateMatrixWorld(true);
    const skip = new Set([...flippers.map((f) => f.pivot), ...feet.map((f) => f.pivot)]);
    const inv = new THREE.Matrix4(), nm = new THREE.Matrix3(), nmInv = new THREE.Matrix3(), v = new THREE.Vector3(), n = new THREE.Vector3();
    body.traverse((o) => {
      if (!o.isMesh) return;
      for (let q = o.parent; q; q = q.parent) if (skip.has(q)) return;
      const g = o.geometry = o.geometry.clone();   // (spheres and the like are shared between meshes: each gets its own copy)
      const P = g.attributes.position, Nn = g.attributes.normal;
      const M = o.matrixWorld; inv.copy(M).invert(); nm.getNormalMatrix(M); nmInv.getNormalMatrix(inv);
      const mp = new Float32Array(P.count * 3), mn = Nn ? new Float32Array(P.count * 3) : null;
      for (let i = 0; i < P.count; i++) {
        v.fromBufferAttribute(P, i).applyMatrix4(M);
        if (Nn) n.fromBufferAttribute(Nn, i).applyMatrix3(nm).normalize();
        bend(v, Nn ? n : null);
        v.applyMatrix4(inv); mp[i * 3] = v.x; mp[i * 3 + 1] = v.y; mp[i * 3 + 2] = v.z;
        if (Nn) { n.applyMatrix3(nmInv).normalize(); mn[i * 3] = n.x; mn[i * 3 + 1] = n.y; mn[i * 3 + 2] = n.z; }
      }
      g.morphAttributes.position = [new THREE.Float32BufferAttribute(mp, 3)];
      if (Nn) g.morphAttributes.normal = [new THREE.Float32BufferAttribute(mn, 3)];
      o.updateMorphTargets();
      o.morphTargetInfluences[0] = 0;
      necked.push(o);
    });
  }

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

  let outfit = 'snorkel';
  function setOutfit(name) {
    outfit = name;
    snorkel.visible = name === 'snorkel';
    scuba.visible = name === 'scuba';
    for (const f of fins) f.visible = name === 'scuba';
    skin.color.set(name === 'scuba' ? 0x2a3350 : 0x33407a);
    flipperSkin.color.copy(skin.color);
  }
  setOutfit('snorkel');

  let flap = 0, shake = 0, pop = 0, lampK = 0;
  // speed in m/s, turn = signed yaw rate, charge 0..1
  let stunK = 0, stunPh = 0;
  // tread 0..1: upright at the surface, treading water (neck bent, flippers sculling, feet kicking below);
  // leap 0..1: in the air on a leap (flippers swept back tight, feet together)
  let neckK = 0, treadPh = 0;
  function update(dt, { speed = 0, turn = 0, dashing = false, charge = 0, lampOn = false, stunned = false, lampPower = 1, tread = 0, leap = 0 }) {
    stunK += ((stunned ? 1 : 0) - stunK) * Math.min(1, dt * 6); stunPh += dt;
    const rate = dashing ? 20 : 3.5 + Math.min(speed, 8) * 1.15;
    flap += dt * rate;
    const amp = dashing ? 0.25 : 0.35 + Math.min(speed, 7) * 0.06;
    for (const f of flippers) {
      const a = dashing ? -1.15 : Math.sin(flap) * amp - 0.15 - charge * 0.9;
      f.pivot.rotation.set(0, (dashing ? 0.9 : 0.15 + charge * 0.5) * -f.s, a * f.s);
    }
    for (const f of feet) f.pivot.rotation.x = Math.sin(flap * 1.6 + f.s) * (0.25 + Math.min(speed, 8) * 0.03);
    // bank into turns, wiggle a little, squash on charge, stretch on dash
    const bank = THREE.MathUtils.clamp(-turn * 0.35, -0.6, 0.6);
    body.rotation.z += (bank - body.rotation.z) * Math.min(1, dt * 6);
    body.rotation.y = Math.sin(flap * 0.5) * 0.05 + (shake > 0 ? Math.sin(shake * 38) * 0.5 * Math.min(1, shake * 2) : 0);
    body.rotation.x = Math.sin(flap) * 0.025 + stunK * (0.5 + Math.sin(stunPh * 2.2) * 0.25);
    body.rotation.z += stunK * Math.sin(stunPh * 3.1) * 0.9 * Math.min(1, dt * 6);
    body.rotation.y += stunK * Math.sin(stunPh * 9) * 0.25;
    if (stunK > 0.05) for (const f of flippers) f.pivot.rotation.z = (Math.sin(stunPh * 14 + f.s) * 0.5 + 0.6) * f.s * stunK + f.pivot.rotation.z * (1 - stunK);
    // treading water: the flippers scull out at the sides, the feet kick in turn, no banking
    treadPh += dt * (3.2 + Math.min(speed, 6) * 0.5);
    if (tread > 0.001) {
      for (const f of flippers) {
        const sw = Math.sin(treadPh + (f.s > 0 ? 0 : Math.PI)) * 0.55;
        lerpRot(f.pivot.rotation, 0.25 * Math.sin(treadPh * 2 + f.s), (0.05 + sw) * -f.s, 0.42 * f.s, tread);
      }
      for (const f of feet) f.pivot.rotation.x = lerpN(f.pivot.rotation.x, Math.sin(treadPh * 1.3 + (f.s > 0 ? 0 : Math.PI)) * 0.75 - 0.25, tread);
      body.rotation.z *= 1 - tread;
      body.rotation.x = lerpN(body.rotation.x, Math.sin(treadPh * 0.5) * 0.04, tread);
    }
    if (leap > 0.001) {
      for (const f of flippers) lerpRot(f.pivot.rotation, 0, 1.0 * -f.s, -0.35 * f.s, leap);
      for (const f of feet) f.pivot.rotation.x = lerpN(f.pivot.rotation.x, 0.15, leap);
    }
    neckK += (tread - neckK) * Math.min(1, dt * 7);
    if (Math.abs(necked[0].morphTargetInfluences[0] - neckK) > 1e-4) for (const m of necked) m.morphTargetInfluences[0] = neckK;
    shake = Math.max(0, shake - dt);
    pop = Math.max(0, pop - dt * 3.2);
    const sz = dashing ? 1.16 : 1 - charge * 0.16;
    const sx = (dashing ? 0.92 : 1 + charge * 0.1) * (1 + pop * 0.22);
    body.scale.set(sx, sx, sz * (1 + pop * 0.1));
    lampK += ((lampOn ? 1 : 0) - lampK) * Math.min(1, dt * 4);
    lamp.intensity = lampK * 31 * lampPower;   // it burns brighter, wider and further as the dark closes in
    lamp.distance = 34 + (lampPower - 1) * 16; lamp.angle = 0.55 + (lampPower - 1) * 0.14;
    cone.visible = false;
    lampGlow.visible = outfit === 'scuba';
  }

  return {
    root, body,
    setOutfit,
    get outfit() { return outfit; },
    update,
    headShake() { shake = 0.7; },
    get neck() { return neckK; },
    gulp() { pop = 1; },
  };
}
