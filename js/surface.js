// Topside: the world above the water, seen when the diver comes up for air (or leaps out).
// A sky, the sea's surface from above (gentle waves, a ring of ripples round the diver), the bergs and shores on the
// horizon, a splash for leaps. Everything here is hidden while the camera is under the water, and the world's own
// underside of the surface, its water dome and its drifting specks are hidden while it is above (they would look wrong
// in the air). Cheap on purpose: a handful of draw calls, a few thousand triangles, no textures.
import * as THREE from '../vendor/three.module.min.js';
import { clamp, lerp, damp, smoothstep, mulberry32, noiseGLSL, noiseUniform } from './util.js';
import { inkFlatDepth, inkShaded } from './inkstyle.js';   // ink:

// The sea's waves: the same three in the shader and here, so the diver bobs with the water it is drawn on.
const WAVES = [
  // [dir x, dir z, wavenumber, speed, height]
  [0.8, 0.6, 0.45, 1.1, 0.075],
  [-0.5, 0.866, 0.7, 1.5, 0.05],
  [0.2, -0.98, 1.3, 2.1, 0.025],
];
export function waveY(x, z, t) {
  let h = 0;
  for (const [dx, dz, k, w, a] of WAVES) h += a * Math.sin(k * (dx * x + dz * z) + w * t);
  return h;
}
const WAVE_GLSL = /* glsl */ `
  vec3 seaWave(vec2 p, float t) {   // (height, d/dx, d/dz)
    vec3 r = vec3(0.0);
    ${WAVES.map(([dx, dz, k, w, a]) => `{ float ph = ${k.toFixed(3)} * (${dx.toFixed(3)} * p.x + ${dz.toFixed(3)} * p.y) + ${w.toFixed(3)} * t;
      r += vec3(${a.toFixed(3)} * sin(ph), ${(a * k * dx).toFixed(5)} * cos(ph), ${(a * k * dz).toFixed(5)} * cos(ph)); }`).join('\n    ')}
    return r;
  }`;

// The look of each map from above.
const LOOK = {
  reef: { horizon: 0xdff6ff, zenith: 0x47aef0, sun: 0xfff1c8, sunDir: [0.35, 0.55, 0.62], clouds: 0.55, fog: 0.0036,
    shallow: 0x3fd6e6, deep: 0x1593c4, glint: 1.0 },
  rime: { horizon: 0xd4dee4, zenith: 0x86a9c0, sun: 0xfff6e6, sunDir: [-0.45, 0.34, -0.6], clouds: 0.85, fog: 0.0052,
    shallow: 0x6fa9b4, deep: 0x3d7489, glint: 0.6 },
  // ch3: Waterville: a golden horizon under a high blue sky, a low warm sun, turquoise water
  waterville: { horizon: 0xffe4b0, zenith: 0x4fb0ee, sun: 0xffd9a0, sunDir: [-0.5, 0.3, -0.45], clouds: 0.45, fog: 0.0034,
    shallow: 0x5fe3e0, deep: 0x22a6d2, glint: 0.45 },
};

export function createTopside(scene, world, mapId) {
  const L = LOOK[mapId] || LOOK.reef;
  const time = { value: 0 };
  const sunDir = new THREE.Vector3(...L.sunDir).normalize();
  const horizon = new THREE.Color(L.horizon), zenith = new THREE.Color(L.zenith);
  const group = new THREE.Group();
  group.visible = false;
  scene.add(group);

  // ---------- the sky: a gradient, the sun and soft round clouds, all in one shader ----------
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false,
    uniforms: { uH: { value: horizon }, uZ: { value: zenith }, uSun: { value: sunDir }, uSunC: { value: new THREE.Color(L.sun) }, uClouds: { value: L.clouds }, uTime: time },
    vertexShader: 'varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: /* glsl */ `
      uniform vec3 uH; uniform vec3 uZ; uniform vec3 uSun; uniform vec3 uSunC; uniform float uClouds; uniform float uTime;
      varying vec3 vDir;
      float hsh(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hsh(i), hsh(i + vec2(1, 0)), f.x), mix(hsh(i + vec2(0, 1)), hsh(i + vec2(1, 1)), f.x), f.y); }
      void main() {
        vec3 d = normalize(vDir);
        float y = d.y;
        vec3 col = mix(uH, uZ, smoothstep(0.0, 0.6, y));
        float s = max(dot(d, uSun), 0.0);
        col += uSunC * (smoothstep(0.9985, 0.9993, s) * 0.9 + pow(s, 14.0) * 0.22);
        // clouds: big soft puffs on a flat sky-plane, fading toward the horizon and the zenith
        vec2 uv = d.xz / (y + 0.18) * 1.6 + vec2(uTime * 0.012, 0.0);
        float n = vn(uv * 0.55) * 0.6 + vn(uv * 1.3 + 7.0) * 0.28 + vn(uv * 3.1 - 3.0) * 0.12;
        float c = smoothstep(0.62 - uClouds * 0.12, 0.74 - uClouds * 0.1, n) * smoothstep(0.02, 0.16, y) * (1.0 - smoothstep(0.55, 0.92, y));
        vec3 cc = mix(vec3(1.0), uH * 0.92, smoothstep(0.75, 0.95, n) * 0.0 + (1.0 - smoothstep(0.6, 0.85, n)) * 0.25);
        col = mix(col, cc, c * 0.92);
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }`,
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(200, 24, 14), skyMat);
  sky.renderOrder = -9; sky.frustumCulled = false;
  group.add(sky);

  // ---------- the sea, from above ----------
  // A disc of rings, dense in the middle and sparse at the edge, that follows the camera; the waves are worked out in
  // world space, so they do not slide with it. Fades to the haze at the horizon, so its rim never shows.
  const SEA_R = 240, RINGS = 40, SEGS = 72;
  const seaGeo = (() => {
    const pos = [0, 0, 0], idx = [];
    for (let i = 1; i <= RINGS; i++) {
      const r = SEA_R * Math.pow(i / RINGS, 2.2);
      for (let j = 0; j < SEGS; j++) { const a = (j / SEGS) * Math.PI * 2; pos.push(Math.cos(a) * r, 0, Math.sin(a) * r); }
    }
    for (let j = 0; j < SEGS; j++) idx.push(0, 1 + ((j + 1) % SEGS), 1 + j);
    for (let i = 1; i < RINGS; i++) for (let j = 0; j < SEGS; j++) {
      const a = 1 + (i - 1) * SEGS + j, b = 1 + (i - 1) * SEGS + ((j + 1) % SEGS), c = a + SEGS, d = b + SEGS;
      idx.push(a, b, c, b, d, c);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), SEA_R);
    return g;
  })();
  const seaU = {
    uTime: time, uSun: { value: sunDir }, uH: { value: horizon }, uShallow: { value: new THREE.Color(L.shallow) }, uDeep: { value: new THREE.Color(L.deep) },
    uFog: { value: L.fog }, uGlint: { value: L.glint }, uDiver: { value: new THREE.Vector3(0, 0, 0) },   // (x, z, how much of a ring: 0 none)
  };
  // ch3: Waterville's "clear shallows": the sea from above turns see-through (setClear), so a camera up in the air sees
  // the sand, the coral and whoever is swimming. Only Waterville's shader has it: the other maps' text is unchanged.
  const WV = mapId === 'waterville';
  if (WV) seaU.uClear = { value: 0 };
  const CLEAR_GLSL = !WV ? '' : `
        col = mix(col, mix(col, uShallow, 0.55), uClear * 0.5);
        a = mix(a, max(0.12 + fres * 0.55, f), uClear);`;
  const seaMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: true, fog: false, uniforms: seaU,
    vertexShader: /* glsl */ `
      uniform float uTime; varying vec3 vW; varying vec2 vD;
      ${WAVE_GLSL}
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vec3 w = seaWave(wp.xz, uTime);
        wp.y += w.x; vW = wp.xyz; vD = w.yz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }`,
    fragmentShader: /* glsl */ `
      uniform float uTime; uniform vec3 uSun; uniform vec3 uH; uniform vec3 uShallow; uniform vec3 uDeep; uniform float uFog; uniform float uGlint; uniform vec3 uDiver;${WV ? ' uniform float uClear;' : ''}
      varying vec3 vW; varying vec2 vD;
      void main() {
        vec3 N = normalize(vec3(-vD.x, 1.0, -vD.y));
        vec3 toCam = cameraPosition - vW; float dist = length(toCam); vec3 V = toCam / dist;
        float fres = pow(1.0 - max(dot(N, V), 0.0), 3.0);
        vec3 col = mix(uShallow, uDeep, smoothstep(0.15, 0.9, 1.0 - V.y));
        col = mix(col, uH, fres * 0.75);
        float g = max(dot(reflect(-V, N), uSun), 0.0);
        col += ${WV ? 'vec3(1.0, 0.84, 0.58)' : 'vec3(1.0, 0.97, 0.88)'} * (pow(g, 140.0) * 0.75 + pow(g, 16.0) * 0.06) * uGlint;
        // a little lighter on the crests
        col += vec3(0.08, 0.1, 0.1) * smoothstep(0.04, 0.12, vW.y);
        // ripples round the diver: a foam collar where the body meets the water and rings going out from it
        float d = length(vW.xz - uDiver.xy);
        float collar = smoothstep(0.38, 0.55, d) * (1.0 - smoothstep(0.62, 0.9, d));
        float rings = smoothstep(0.55, 1.0, sin((d - uTime * 0.9) * 6.5)) * exp(-d * 0.9) * smoothstep(0.5, 0.8, d);
        col = mix(col, vec3(0.96, 1.0, 1.0), clamp(collar * 0.75 + rings * 0.5, 0.0, 1.0) * uDiver.z);
        // the haze over the far water, and the horizon
        float f = 1.0 - exp(-pow(dist * uFog, 2.0));
        col = mix(col, uH, f);
        float a = mix(0.8, 0.97, fres);
        a = max(a, f);
        a = max(a, clamp(collar * 0.9 * uDiver.z, 0.0, 1.0));${CLEAR_GLSL}
        gl_FragColor = vec4(col, a);
        #include <colorspace_fragment>
      }`,
  });
  inkFlatDepth(seaMat, 'vW');   // ink: the waves draw no ink lines of their own
  const sea = new THREE.Mesh(seaGeo, seaMat);
  sea.renderOrder = 8; sea.frustumCulled = false;
  group.add(sea);

  // ---------- scenery: shaded flat, faceted, toy-like ----------
  // near: in the world (fogged as the world is); far: a ring that travels with the camera, always on the horizon
  // (painted noise, its body below: broad soft patches on what slopes or lies flat; boards on the darker walls and posts. Only
  // Waterville's: tried on the bergs and the grey hills, it made them look smudged)
  const paintBody = mapId === 'waterville' ? `
        if (abs(n.y) < 0.35) col = nzWood(col, vP * 0.8, normalize(vec3(n.z, 0.0, -n.x) + 1e-5), mix(0.65, 0.12, smoothstep(0.25, 0.5, dot(vC, vec3(0.3, 0.6, 0.1)))) * uNear);
        else col = nzSoft(nzSoft(col, vP, 5.0, 0.5), vP.zyx + 7.0, 1.1, 0.35 * uNear);` : '';
  const flatMat = (far) => { const mat = inkShaded(new THREE.ShaderMaterial({
    fog: !far, vertexColors: true,
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uSun: { value: sunDir }, uH: { value: horizon }, uHaze: { value: far ? 0.42 : 0 }, uNear: { value: far ? 0 : 1 } }]),
    vertexShader: /* glsl */ `
      varying vec3 vN; varying vec3 vC; varying float vY; varying vec3 vP;
      #include <fog_pars_vertex>
      void main() {
        vN = normalize(mat3(modelMatrix) * normal); vC = color; vec4 wp = modelMatrix * vec4(position, 1.0); vY = wp.y; vP = position;
        vec4 mvPosition = viewMatrix * wp;
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uSun; uniform vec3 uH; uniform float uHaze; uniform float uNear;
      varying vec3 vN; varying vec3 vC; varying float vY; varying vec3 vP;
      #include <fog_pars_fragment>
      ${paintBody && noiseGLSL(paintBody)}
      void main() {
        vec3 n = normalize(vN);
        float l = 0.6 + 0.42 * max(dot(n, uSun), 0.0) + 0.08 * n.y;
        vec3 col = vC * l;${paintBody}
        col = mix(col, uH, uHaze + (1.0 - uHaze) * uHaze * (1.0 - smoothstep(0.0, 12.0, vY)) * 0.9);   // far off, a mist on the water
        gl_FragColor = vec4(col, 1.0);
        #include <fog_fragment>
        #include <colorspace_fragment>
      }`,
  })); if (paintBody) mat.uniforms.uNz = noiseUniform; return mat; };
  // A faceted lump: an icosphere, squashed and jittered (seeded), coloured from `top` (high) to `low`.
  const lump = (rnd, { x, y = 0, z, w, h, d = w, top, low, sink = 0.25, detail = 1, snow = null }) => {
    const g = new THREE.IcosahedronGeometry(1, detail);   // (already one vertex per corner of each face)
    const p = g.attributes.position, cols = [], key = new Map(), c = new THREE.Color(), cTop = new THREE.Color(top), cLow = new THREE.Color(low), cSnow = snow ? new THREE.Color(snow) : null;
    for (let i = 0; i < p.count; i++) {
      const k = `${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`;
      let j = key.get(k); if (!j) key.set(k, j = 0.82 + rnd() * 0.36);
      let vx = p.getX(i) * j, vy = p.getY(i), vz = p.getZ(i) * j;
      vy = vy < 0 ? vy * sink : vy * (0.85 + (j - 0.82) * 0.6);
      p.setXYZ(i, x + vx * w, y + vy * h, z + vz * d);
    }
    g.computeVertexNormals();
    for (let i = 0; i < p.count; i += 3) {   // one colour per face (flat, faceted)
      const yy = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3, t = clamp((yy - y) / h, 0, 1);
      c.copy(cLow).lerp(cTop, smoothstep(0.05, 0.75, t));
      if (cSnow && t > 0.55) c.lerp(cSnow, 0.85);
      c.multiplyScalar(0.94 + rnd() * 0.1);
      for (let k = 0; k < 3; k++) cols.push(c.r, c.g, c.b);
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
    return g;
  };
  const merge = (geos) => {
    let n = 0; for (const g of geos) n += g.attributes.position.count;
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3);
    let o = 0;
    for (const g of geos) { pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3); col.set(g.attributes.color.array, o * 3); o += g.attributes.position.count; }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.computeBoundingSphere();
    return g;
  };
  const rnd = mulberry32(mapId === 'rime' ? 7741 : mapId === 'waterville' ? 5521 : 3317);   // ch3: (+ waterville)
  const far = [], near = [];
  const ICE = { top: 0xffffff, low: 0x9fdcf2 }, ICE2 = { top: 0xf4fdff, low: 0x7cc7ea };
  const FAR_R = 175;
  // a berg on the horizon: a big lump and a smaller one or two beside it
  const farBerg = (a, r, w, h) => {
    const x = Math.sin(a) * r, z = Math.cos(a) * r, s = ICE;
    far.push(lump(rnd, { x, z, w, h, d: w * 0.8, ...s, y: -1 }));
    if (rnd() < 0.8) far.push(lump(rnd, { x: x + Math.cos(a) * w * 0.9, z: z - Math.sin(a) * w * 0.9, w: w * 0.6, h: h * (0.45 + rnd() * 0.3), ...ICE2, y: -1 }));
    if (rnd() < 0.5) far.push(lump(rnd, { x: x - Math.cos(a) * w * 0.8, z: z + Math.sin(a) * w * 0.8, w: w * 0.45, h: h * 0.35, ...ICE2, y: -1 }));
  };
  // a low sheet of ice on the horizon
  const farSheet = (a, r, w) => {
    for (let k = -2; k <= 2; k++) {
      const b = a + (k * w) / r / 4.2;
      far.push(lump(rnd, { x: Math.sin(b) * r, z: Math.cos(b) * r, w: w / 4, h: 1.6 + rnd() * 1.4, d: w / 7, ...ICE2, y: -0.5, detail: 1 }));
    }
  };
  if (mapId === 'rime') {
    // the cold grey shore to the south: real hills behind the beach, close enough to walk to (if penguins walked)
    for (let x = -250; x <= 250; x += 24 + rnd() * 10) {
      const z = -186 + 5 * Math.sin(x * 0.021 + 0.7) + 3.5 * Math.sin(x * 0.053 - 1.1);
      near.push(lump(rnd, { x, z: z - 34 - rnd() * 14, w: 22 + rnd() * 14, h: 9 + rnd() * 16, d: 16 + rnd() * 8, top: 0x9aa3a8, low: 0x6d767c, snow: 0xf1f6f8, y: 1 }));
      if (rnd() < 0.6) near.push(lump(rnd, { x: x + 10, z: z - 18 - rnd() * 6, w: 7 + rnd() * 6, h: 3 + rnd() * 3, top: 0x8c959b, low: 0x646d73, y: 1.5 }));
    }
    // on the horizon: the grey hills south (behind the real ones), the glacier north, rocky headlands east and west
    for (let i = 0; i < 26; i++) {
      const a = Math.PI + (i / 25 - 0.5) * 2.2;
      far.push(lump(rnd, { x: Math.sin(a) * FAR_R, z: Math.cos(a) * FAR_R, w: 18 + rnd() * 10, h: 16 + rnd() * 22, d: 12, top: 0x8e989e, low: 0x737c82, snow: 0xe8eef2, y: -1 }));
    }
    for (let i = 0; i < 22; i++) {
      const a = (i / 21 - 0.5) * 2.3;
      far.push(lump(rnd, { x: Math.sin(a) * FAR_R, z: Math.cos(a) * FAR_R, w: 16 + rnd() * 6, h: 10 + rnd() * 9, d: 8, top: 0xf7fbff, low: 0xa8d4e6, y: -1, sink: 0.1 }));
    }
    for (const side of [-1, 1]) for (let i = 0; i < 5; i++) {
      const a = side * (Math.PI / 2 + (i - 2) * 0.16);
      far.push(lump(rnd, { x: Math.sin(a) * FAR_R, z: Math.cos(a) * FAR_R, w: 14 + rnd() * 8, h: 12 + rnd() * 16, d: 10, top: 0x8d969b, low: 0x6a7378, snow: 0xe6edf0, y: -1 }));
    }
  } else if (WV) {
    wvScenery();   // ch3
  } else {
    // the Berg: the home floe at (0, 0) wears a peak of old ice (it stands on the floe, out of the water, so nothing
    // under the water changes); its smaller neighbours wear little ones
    near.push(lump(rnd, { x: 0.6, z: -0.8, w: 5.6, h: 6.2, d: 5.0, ...ICE, y: 0.3, sink: 0.05 }));
    near.push(lump(rnd, { x: -2.8, z: 1.6, w: 3.6, h: 3.6, d: 3.4, ...ICE2, y: 0.3, sink: 0.05 }));
    near.push(lump(rnd, { x: 3.0, z: 2.4, w: 2.6, h: 2.4, ...ICE2, y: 0.3, sink: 0.05 }));
    for (const [x, z, r] of [[15, -9, 3.6], [-13, 11, 4.4], [22, 13, 3]]) near.push(lump(rnd, { x, z, w: r * 0.55, h: r * 0.55, ...ICE2, y: 0.3, sink: 0.05 }));
    // distant bergs all round, and two low ice sheets
    for (let i = 0; i < 11; i++) farBerg((i / 11) * Math.PI * 2 + rnd() * 0.35, FAR_R + rnd() * 12, 9 + rnd() * 11, 8 + rnd() * 16);
    farSheet(1.1, FAR_R, 60); farSheet(4.0, FAR_R, 80);
  }
  // the top of the sea ice: the ice itself is drawn only below the water (as the diver sees it), so from above it
  // needs a lid. A grid over the sheet, its edge cells pulled onto the ice's outline, a snowy white rising in a soft
  // mound away from the holes.
  const sheet = world.solids.masses.find((m) => m.name === 'sea ice');
  if (sheet) {
    const CELL = 1.1, b = sheet.box, x0 = b.min.x - 1, z0 = b.min.z - 1, nx = Math.ceil((b.max.x - x0 + 1) / CELL), nz = Math.ceil((b.max.z - z0 + 1) / CELL);
    const Y = 0.3, dAt = (x, z) => sheet.sdf(x, Y, z);
    const vx = new Float32Array((nx + 1) * (nz + 1)), vz = new Float32Array(vx.length), vd = new Float32Array(vx.length), far = new Float32Array(vx.length);
    // how far in from the edge each grid point is (the distance field itself mostly measures down to the ice's top)
    const W = nx + 1;
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) far[j * W + i] = dAt(x0 + i * CELL, z0 + j * CELL) < 0 ? 1e6 : 0;
    for (const [js, je, st] of [[0, nz + 1, 1], [nz, -1, -1]]) for (let j = js; j !== je; j += st) for (let ii = 0; ii <= nx; ii++) {
      const i = st > 0 ? ii : nx - ii, n = j * W + i;
      for (const [di, dj, w] of [[-st, 0, 1], [0, -st, 1], [-st, -st, 1.414], [st, -st, 1.414]]) {
        const a = i + di, b = j + dj;
        if (a >= 0 && a <= nx && b >= 0 && b <= nz) far[n] = Math.min(far[n], far[b * W + a] + w);
      }
    }
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
      let x = x0 + i * CELL, z = z0 + j * CELL, d = dAt(x, z);
      if (d > -0.05) for (let k = 0; k < 3 && d > -0.05 && d < CELL * 1.5; k++) {   // onto the outline, along the slope of the distance
        const e = 0.05, gx = (dAt(x + e, z) - dAt(x - e, z)) / (2 * e), gz = (dAt(x, z + e) - dAt(x, z - e)) / (2 * e), gl = Math.hypot(gx, gz) || 1;
        x -= (gx / gl) * (d + 0.05); z -= (gz / gl) * (d + 0.05); d = dAt(x, z);
      }
      const n = j * (nx + 1) + i; vx[n] = x; vz[n] = z; vd[n] = d;
    }
    const pos = [], col = [], c = new THREE.Color(), snow = new THREE.Color(0xf7fbff), rim = new THREE.Color(0xb8e2f2);
    const vert = (n) => {
      const inside = Math.max(0, far[n] * CELL - CELL * 0.5);
      pos.push(vx[n], 0.36 + 0.3 * smoothstep(0, 4, inside), vz[n]);
      c.copy(rim).lerp(snow, smoothstep(0.2, 2.2, inside)).multiplyScalar(0.95 + 0.05 * Math.sin(vx[n] * 1.7 + vz[n] * 2.3));
      col.push(c.r, c.g, c.b);
    };
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const a = j * (nx + 1) + i, bb = a + 1, cc = a + nx + 1, dd = cc + 1;
      const xm = x0 + (i + 0.5) * CELL, zm = z0 + (j + 0.5) * CELL;
      if (dAt(xm, zm) > 0 && Math.min(vd[a], vd[bb], vd[cc], vd[dd]) > -0.3) continue;   // (open water or a hole)
      for (const n of [a, cc, bb, bb, cc, dd]) vert(n);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.computeVertexNormals();
    g.computeBoundingSphere();
    group.add(new THREE.Mesh(g, flatMat(false)));
  }
  const nearMesh = near.length ? new THREE.Mesh(merge(near), flatMat(false)) : null;
  if (nearMesh) group.add(nearMesh);
  const farMesh = new THREE.Mesh(merge(far), flatMat(true));
  farMesh.frustumCulled = false;
  group.add(farMesh);

  // ---------- splashes: droplets thrown up, and foam rings spreading on the water ----------
  const DROPS = 140;
  const drops = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.5, 1), new THREE.MeshBasicMaterial({ color: 0xf2fdff, transparent: true, opacity: 0.9, depthWrite: false }), DROPS);
  drops.frustumCulled = false; drops.count = 0; drops.renderOrder = 9;
  drops.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  scene.add(drops);
  const dl = [];
  const ringGeo = new THREE.RingGeometry(0.82, 1, 40, 1).rotateX(-Math.PI / 2);
  const rings = [];
  for (let i = 0; i < 4; i++) {
    const m = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false }));
    m.visible = false; m.renderOrder = 9;
    scene.add(m);
    rings.push({ m, age: 9, x: 0, z: 0, big: 1 });
  }
  const m4 = new THREE.Matrix4(), q0 = new THREE.Quaternion(), pv = new THREE.Vector3(), sv = new THREE.Vector3();
  function splash(pos, big = 1, along = null) {
    const n = Math.round(16 + 22 * big);
    for (let i = 0; i < n; i++) {
      if (dl.length >= DROPS) dl.shift();
      const a = Math.random() * Math.PI * 2, out = 0.8 + Math.random() * 2.2 * big, up = 2.2 + Math.random() * 3.6 * big;
      dl.push({ x: pos.x + Math.cos(a) * 0.35, y: 0.05, z: pos.z + Math.sin(a) * 0.35, vx: Math.cos(a) * out + (along ? along.x * 0.35 : 0), vy: up, vz: Math.sin(a) * out + (along ? along.z * 0.35 : 0), s: 0.06 + Math.random() * 0.1 * (0.6 + big * 0.5), age: 0 });
    }
    let r = rings[0]; for (const q of rings) if (q.age > r.age) r = q;
    Object.assign(r, { age: 0, x: pos.x, z: pos.z, big });
    r.m.visible = true;
  }

  // ---------- what the world shows under the water and not above it ----------
  const under = world.underside || {};
  const specks = [];
  world.group.traverse((o) => { if (o.isPoints) specks.push(o); });
  let above = false;
  const fogWas = { color: new THREE.Color(), density: 0 };

  // diver: { x, z, k } (k 0..1: how much of a ripple ring to draw round the diver)
  function update(dt, camera, diver) {
    time.value += dt;
    const cp = camera.position;
    const up = cp.y > waveY(cp.x, cp.z, time.value) + 0.02;
    if (up !== above) {
      above = up;
      group.visible = up;
      if (under.surface) under.surface.visible = !up;
      if (under.dome) under.dome.visible = !up;
      for (const s of specks) s.visible = !up;
    }
    // droplets and foam rings (whatever the camera; from below the surface hides them)
    let n = 0;
    for (let i = dl.length - 1; i >= 0; i--) {
      const d = dl[i];
      d.age += dt; d.vy -= 13 * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt;
      if (d.y < -0.05 && d.vy < 0) { dl[i] = dl[dl.length - 1]; dl.pop(); }
    }
    for (const d of dl) { m4.compose(pv.set(d.x, d.y, d.z), q0, sv.setScalar(d.s * (1 - Math.min(0.6, d.age * 0.4)))); drops.setMatrixAt(n++, m4); }
    drops.count = n; if (n) drops.instanceMatrix.needsUpdate = true;
    for (const r of rings) {
      if (!r.m.visible) continue;
      r.age += dt;
      const t = r.age / (1.1 + 0.3 * r.big);
      if (t >= 1) { r.m.visible = false; continue; }
      r.m.position.set(r.x, waveY(r.x, r.z, time.value) + 0.04, r.z);
      r.m.scale.setScalar(0.5 + (1.6 + 1.6 * r.big) * Math.sqrt(t));
      r.m.material.opacity = 0.85 * (1 - t);
    }
    if (!up) return;
    // the air: a light haze to the horizon
    fogWas.color.copy(scene.fog.color); fogWas.density = scene.fog.density;
    scene.fog.color.copy(horizon); scene.fog.density = L.fog;
    scene.background.copy(horizon);
    sky.position.copy(cp);
    sea.position.set(cp.x, 0, cp.z);
    farMesh.position.set(cp.x, 0, cp.z);
    seaU.uDiver.value.set(diver ? diver.x : 0, diver ? diver.z : 0, diver ? clamp(diver.k, 0, 1) : 0);
  }

  // ch3: the islands of Waterville above the water: Marlow Island (the town, the windmill, the ranch and its fences),
  // Saddle Key (Hollis's porch), palms, and low golden shores on the horizon. Faceted and flat-shaded like the rest.
  function wvScenery() {
    const box = (x, y, z, w, h, d, color, ry = 0, rnd2 = rnd) => {   // a box from its foot (y) up
      const g = new THREE.BoxGeometry(w, h, d).toNonIndexed();
      g.translate(0, h / 2, 0); g.rotateY(ry); g.translate(x, y, z);
      return paint(g, color, rnd2);
    };
    const gable = (x, y, z, w, h, d, color, ry = 0) => {   // a pitched roof over a w x d box, ridge along x
      const g = new THREE.BufferGeometry(), W = w / 2 + 0.25, D = d / 2 + 0.3;
      const P = [[-W, 0, -D], [W, 0, -D], [W, h, 0], [-W, 0, -D], [W, h, 0], [-W, h, 0], [W, 0, D], [-W, 0, D], [-W, h, 0], [W, 0, D], [-W, h, 0], [W, h, 0],
        [-W, 0, -D], [-W, h, 0], [-W, 0, D], [W, 0, D], [W, h, 0], [W, 0, -D]];
      for (let i = 0; i < P.length; i += 3) { const t = P[i]; P[i] = P[i + 2]; P[i + 2] = t; }   // (outward)
      g.setAttribute('position', new THREE.Float32BufferAttribute(P.flat(), 3));
      g.rotateY(ry); g.translate(x, y, z);
      return paint(g, color);
    };
    const cyl = (x, y, z, r0, r1, h, color, seg = 8) => { const g = new THREE.CylinderGeometry(r1, r0, h, seg).toNonIndexed(); g.translate(x, y + h / 2, z); return paint(g, color); };
    function paint(g, color, r2 = rnd) {
      g.computeVertexNormals();
      const p = g.attributes.position, cols = [], c = new THREE.Color();
      for (let i = 0; i < p.count; i += 3) { c.set(color).multiplyScalar(0.94 + r2() * 0.1); for (let k = 0; k < 3; k++) cols.push(c.r, c.g, c.b); }
      g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
      for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal' && k !== 'color') g.deleteAttribute(k);
      return g;
    }
    const SAND = { top: 0xf3dca2, low: 0xd8bd84 }, GRASS = { top: 0x9fcf6a, low: 0xd8c486 };
    // Marlow Island: sandy shores, a grassy top
    near.push(lump(rnd, { x: 0, z: -58, w: 25, h: 1.4, d: 16.5, ...SAND, y: 0.2, sink: 0.05 }));
    near.push(lump(rnd, { x: 1, z: -59, w: 19, h: 2.2, d: 12, ...GRASS, y: 0.4, sink: 0.05 }));
    near.push(lump(rnd, { x: 10, z: -63, w: 7, h: 3.6, d: 6, ...GRASS, y: 0.6, sink: 0.05 }));   // the windmill's knoll
    // the town: little painted houses with red and blue roofs
    const HOUSES = [[-9, -55, 3.2, 2.6, 0xfff0d8, 0xd8574a, 0.1], [-4, -51.5, 2.8, 2.4, 0xbfe6ff, 0x3a6ad0, -0.2], [-14, -60, 3, 2.6, 0xffd6a8, 0xd8574a, 0.3],
      [-6, -62, 3.4, 2.8, 0xfff6e0, 0x5a8a4a, 0], [-1, -57, 2.6, 2.4, 0xffc8c8, 0x3a6ad0, -0.1], [-11, -66, 2.8, 2.4, 0xe8f4d0, 0xd8574a, 0.2]];
    for (const [x, z, w, h, wall, roof, ry] of HOUSES) {
      near.push(box(x, 1.0, z, w, h, w * 0.85, wall, ry));
      near.push(gable(x, 1.0 + h, z, w, 1.3, w * 0.85, roof, ry));
      near.push(box(x + Math.cos(ry) * 0.0, 1.0, z + w * 0.43, 0.7, 1.4, 0.08, 0x8a5a3a, ry));   // a door
    }
    // Marlow Ranch: a big red barn and its corral of white fences, east of the town
    near.push(box(16, 0.9, -53, 6, 3.6, 4.5, 0xc8574a)); near.push(gable(16, 4.5, -53, 6, 2.4, 4.5, 0x7d6b5e));
    near.push(box(16, 0.9, -50.7, 2.2, 2.6, 0.1, 0xf2ead8));
    const fence = (x0, z0, x1, z1) => {
      const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / 2)), ry = Math.atan2(x1 - x0, z1 - z0);
      for (let i = 0; i <= n; i++) near.push(box(lerp(x0, x1, i / n), 0.9, lerp(z0, z1, i / n), 0.18, 1.2, 0.18, 0xf6f0e0));
      for (const y of [1.45, 1.85]) near.push(box((x0 + x1) / 2, y, (z0 + z1) / 2, 0.1, 0.12, L, 0xf6f0e0, ry));
    };
    fence(11, -57, 21, -57); fence(21, -57, 21, -66); fence(21, -66, 11, -66); fence(11, -66, 11, -60);
    // the windmill: a white tower, a cap, four sails
    near.push(cyl(9, 2.8, -63, 1.5, 0.9, 7.5, 0xfff6e8, 10));
    near.push(cyl(9, 10.3, -63, 1.05, 0.2, 1.4, 0xc8574a, 10));
    for (let k = 0; k < 4; k++) {
      const a = k * Math.PI / 2 + 0.4, g = new THREE.BoxGeometry(0.9, 4.4, 0.08).toNonIndexed();
      g.translate(0, 2.4, 0); g.rotateZ(a); g.translate(9, 9.8, -61.9);
      near.push(paint(g, k % 2 ? 0xfff2d6 : 0xe9dcc0));
    }
    // palms
    const palm = (x, z, h, lean) => {
      for (let i = 0; i < 5; i++) near.push(cyl(x + lean * i * 0.18, 0.6 + i * h / 5, z, 0.26 - i * 0.02, 0.22 - i * 0.02, h / 5 + 0.05, 0x9a7a52, 6));
      const tx = x + lean * 0.9, ty = 0.6 + h;
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * Math.PI * 2 + rnd() * 0.4, g = new THREE.BoxGeometry(0.7, 0.06, 2.6).toNonIndexed();
        g.translate(0, 0, 1.3); g.rotateX(0.45); g.rotateY(a); g.translate(tx, ty, z);
        near.push(paint(g, k % 2 ? 0x5fae4a : 0x77c25a));
      }
      near.push(lump(rnd, { x: tx, y: ty - 0.1, z, w: 0.45, h: 0.4, top: 0x6a8a3a, low: 0x5a7a2a }));
    };
    palm(-20, -61, 5.5, 1); palm(-18, -52, 4.6, -0.8); palm(21, -50, 5, 0.6); palm(4, -47, 4.4, -0.5); palm(-3, -70, 5.2, 0.4);
    // Saddle Key: a sandy hump, a little house with a porch facing south, two palms
    near.push(lump(rnd, { x: 0, z: 40, w: 9, h: 1.3, d: 7, ...SAND, y: 0.2, sink: 0.05 }));
    near.push(lump(rnd, { x: 1, z: 41, w: 6, h: 1.8, d: 4.6, ...GRASS, y: 0.4, sink: 0.05 }));
    near.push(box(-1, 0.9, 41, 3.6, 2.6, 3, 0xfff0d8)); near.push(gable(-1, 3.5, 41, 3.6, 1.3, 3, 0x3a6ad0));
    near.push(box(-1, 0.9, 38.6, 4.2, 0.2, 1.8, 0xb08a62));   // the porch
    for (const px of [-2.9, 0.9]) near.push(box(px, 1.1, 37.9, 0.16, 2.2, 0.16, 0x8a6a4c));
    near.push(box(-1, 3.2, 38.4, 4.4, 0.12, 2.2, 0x7d6b5e));
    // ch3 part 9: (the snail tank on the porch rail is js/snails.js's now: a frame, glass, sand, the kept snails)
    palm(5, 43, 4.2, 0.7); palm(-5, 38, 3.8, -0.6);
    // on the horizon: low golden shores with palms, all round
    for (let i = 0; i < 30; i++) {
      const a = (i / 30) * Math.PI * 2 + rnd() * 0.15, r = FAR_R + rnd() * 10;
      if (rnd() < 0.3) continue;
      far.push(lump(rnd, { x: Math.sin(a) * r, z: Math.cos(a) * r, w: 14 + rnd() * 16, h: 3 + rnd() * 5, d: 8, top: 0x9fcf6a, low: 0xe8cf94, y: -1, sink: 0.1 }));
    }
  }

  // ch3: Waterville's clear shallows (0 = the sea as usual, 1 = see-through), for the derby's top-down view
  let clearK = 0;
  // ch3 part 10: Waterville's night race (js/derby.js): the sky, the haze and the sea go to a starlit blue, the sun to a
  // pale moon; k 0 is the day exactly as it was (the colours are put back from copies)
  const dayCol = { h: horizon.clone(), z: zenith.clone(), sun: skyMat.uniforms.uSunC.value.clone(), sh: seaU.uShallow.value.clone(), dp: seaU.uDeep.value.clone() };
  const NIGHT = { h: new THREE.Color('#3a4f8c'), z: new THREE.Color('#0d1a3d'), sun: new THREE.Color('#e8f0ff'), sh: new THREE.Color('#1e6f9a'), dp: new THREE.Color('#0d3560') };
  function setNight(k) {
    if (!WV) return;
    k = Math.min(1, Math.max(0, +k || 0));
    horizon.copy(dayCol.h).lerp(NIGHT.h, k); zenith.copy(dayCol.z).lerp(NIGHT.z, k);
    skyMat.uniforms.uSunC.value.copy(dayCol.sun).lerp(NIGHT.sun, k * 0.7);
    skyMat.uniforms.uClouds.value = L.clouds * (1 - 0.85 * k);   // (a clear night: the white clouds thin away)
    seaU.uShallow.value.copy(dayCol.sh).lerp(NIGHT.sh, k); seaU.uDeep.value.copy(dayCol.dp).lerp(NIGHT.dp, k);
  }
  function setClear(k) {
    if (!WV) return;
    clearK = clamp(k, 0, 1);
    seaU.uClear.value = clearK;
    seaMat.depthWrite = clearK <= 0;   // (see-through: drawn after the ink, so the ink lines under the water show)
  }

  return {
    update, splash, group, setClear, setNight, get clear() { return clearK; },   // ch3: (+ setClear)
    waveY: (x, z) => waveY(x, z, time.value),
    get above() { return above; },
    get triangles() { let t = 0; group.traverse((o) => { if (o.isMesh) t += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; }); return t; },
  };
}
