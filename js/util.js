import * as THREE from '../vendor/three.module.min.js';

export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const smoothstep = (a, b, v) => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
// Frame-rate independent approach: fraction of the gap closed in dt at `rate` per second.
export const damp = (rate, dt) => 1 - Math.exp(-rate * dt);

export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hash2(ix, iz) {
  let h = Math.imul(ix, 374761393) + Math.imul(iz, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

// Smooth value noise in 0..1.
export function noise2(x, z) {
  const ix = Math.floor(x), iz = Math.floor(z);
  const fx = x - ix, fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx), uz = fz * fz * (3 - 2 * fz);
  const a = hash2(ix, iz), b = hash2(ix + 1, iz), c = hash2(ix, iz + 1), d = hash2(ix + 1, iz + 1);
  return lerp(lerp(a, b, ux), lerp(c, d, ux), uz);
}

export function fbm2(x, z, octaves = 4) {
  let amp = 0.5, sum = 0, norm = 0;
  for (let i = 0; i < octaves; i++) {
    sum += noise2(x, z) * amp;
    norm += amp;
    x = x * 2.03 + 17.1; z = z * 2.03 - 9.7; amp *= 0.5;
  }
  return sum / norm;
}

// Merge simple geometries into one, baking a colour into each part.
// parts: [{ geo, color, pos?, rot?, scale?, flat? }]  (rot is [x,y,z] euler, scale number or [x,y,z])
// grain: also give each part the way its wood grain runs (its longest side) and a number of its own, for nzWood below
// (attribute aGrain; a part with grain: false gets none, grain: 0..1 a fainter one; parts with the same `row` share a number)
export function mergeColored(parts, grain = false) {
  const pos = [], nor = [], col = [], gra = [], gv = new THREE.Vector3();
  let nth = 0;
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  const p = new THREE.Vector3(), s = new THREE.Vector3(), c = new THREE.Color();
  const v = new THREE.Vector3();
  for (const part of parts) {
    const g = part.geo.index ? part.geo.toNonIndexed() : part.geo.clone();
    p.set(...(part.pos || [0, 0, 0]));
    e.set(...(part.rot || [0, 0, 0]));
    q.setFromEuler(e);
    if (Array.isArray(part.scale)) s.set(...part.scale); else s.setScalar(part.scale ?? 1);
    m.compose(p, q, s);
    if (grain) {
      g.computeBoundingBox(); g.boundingBox.getSize(gv).multiply(s);
      if (part.grain === false) gv.set(0, 0, 0);
      else gv.set(gv.x >= gv.y && gv.x >= gv.z ? 1 : 0, gv.y > gv.x && gv.y >= gv.z ? 1 : 0, gv.z > gv.x && gv.z > gv.y ? 1 : 0).applyQuaternion(q);
      if (part.grain > 0) gv.multiplyScalar(Math.sqrt(part.grain));
      nth++;
    }
    g.applyMatrix4(m);
    if (part.flat) g.computeVertexNormals();
    c.set(part.color ?? 0xffffff);
    const gp = g.attributes.position, gn = g.attributes.normal;
    for (let i = 0; i < gp.count; i++) {
      pos.push(gp.getX(i), gp.getY(i), gp.getZ(i));
      v.fromBufferAttribute(gn, i);
      nor.push(v.x, v.y, v.z);
      col.push(c.r, c.g, c.b);
      if (grain) gra.push(gv.x, gv.y, gv.z, (part.row ?? nth) % 64);
    }
    g.dispose();
    if (part.geo !== g) part.geo.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  out.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  if (grain) out.setAttribute('aGrain', new THREE.Float32BufferAttribute(gra, 4));
  out.computeBoundingSphere();
  return out;
}

// Shared GLSL: a cheap animated caustic / ripple pattern, roughly 0..1.
export const CAUSTIC_GLSL = /* glsl */ `
float causticPattern(vec2 p, float t) {
  vec2 q = p;
  float c = 0.0;
  for (int i = 0; i < 3; i++) {
    float fi = float(i);
    q += vec2(sin(q.y * 1.3 + t * 0.55 + fi * 1.7), cos(q.x * 1.1 - t * 0.45 + fi * 2.3)) * 0.6;
    c += 0.16 / (0.08 + abs(sin(q.x + fi * 0.9) * cos(q.y - fi * 0.6)));
  }
  return clamp(c * 0.16 - 0.08, 0.0, 1.0);
}
`;

// Adds moving light ripples to a lit material; they fade out with depth.
export function addCaustics(material, timeUniform, strength = 0.55, lift = 0) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = timeUniform;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vCausticPos;')
      .replace('#include <fog_vertex>', `#include <fog_vertex>
        #ifdef USE_INSTANCING
          vCausticPos = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;
        #else
          vCausticPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
        #endif`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\nuniform float uTime;\nvarying vec3 vCausticPos;\n${CAUSTIC_GLSL}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float cFade = smoothstep(-38.0, -3.0, vCausticPos.y);
        float cPat = cFade > 0.0 ? causticPattern(vCausticPos.xz * 0.42, uTime) : 0.0;
        totalEmissiveRadiance += diffuseColor.rgb * (cPat * cFade * ${strength.toFixed(2)} + ${lift.toFixed(2)});`);
  };
  material.customProgramCacheKey = () => 'caustic' + strength + '/' + lift;
  return material;
}

// ---------- procedural noise for surfaces ----------
// One small tile of noise, made here once and shared by every material (uNz). Each channel is centred on the middle, so
// the smaller mip levels fade to nothing by themselves far off: no shimmer. It repeats, so read it at two or more scales
// turned against each other (the functions below do).
//   r: fine grain   g: soft clouds   b: little domes of uneven height (pebbles, specks, dimples)
//   a: sand ripples that bend and fork, lit from one side (their height and slope in one, so a floor reads them once)
let nzTex = null;
function makeNoiseTile() {
  const N = 256, M = N - 1, r = mulberry32(8128), px = new Uint8Array(N * N * 4), one = new Float32Array(N * N);
  // smooth noise that wraps, `c` cells across the tile
  const add = (c, amp) => {
    const g = new Float32Array(c * c), s = N / c, u = new Float32Array(N), i0 = new Uint16Array(N), i1 = new Uint16Array(N);
    for (let i = 0; i < g.length; i++) g[i] = (r() - 0.5) * amp;
    for (let i = 0; i < N; i++) { const f = i / s, k = Math.floor(f), t = f - k; i0[i] = k; i1[i] = (k + 1) % c; u[i] = t * t * (3 - 2 * t); }
    for (let y = 0; y < N; y++) { const a = i0[y] * c, b = i1[y] * c, v = u[y]; for (let x = 0; x < N; x++) { const p = i0[x], q = i1[x], w = u[x], t = g[a + p] + (g[a + q] - g[a + p]) * w; one[y * N + x] += t + (g[b + p] + (g[b + q] - g[b + p]) * w - t) * v; } }
  };
  // a finished layer into its channel: its average in the middle, `k` of its spread to either side
  const put = (ch, k) => {
    let m = 0, v = 0;
    for (let i = 0; i < one.length; i++) m += one[i];
    m /= one.length;
    for (let i = 0; i < one.length; i++) v += (one[i] - m) ** 2;
    const s = 127 / (k * Math.sqrt(v / one.length));
    for (let i = 0; i < one.length; i++) px[i * 4 + ch] = clamp(Math.round(128 + (one[i] - m) * s), 0, 255);
    one.fill(0);
  };
  add(128, 1); add(256, 0.7); add(64, 0.5); put(0, 2.6);
  add(4, 1); add(8, 0.6); add(16, 0.32); add(32, 0.16); put(1, 2.4);
  const C = 18, S = N / C, cx = [], cy = [], ch = [];
  for (let i = 0; i < C * C; i++) { cx.push(0.15 + r() * 0.7); cy.push(0.15 + r() * 0.7); ch.push(0.35 + 0.65 * r()); }
  const R = Math.ceil(S * 0.79);   // (as wide as a dome gets)
  for (let j = 0; j < C; j++) for (let i = 0; i < C; i++) {
    const k = j * C + i, X = (i + cx[k]) * S, Y = (j + cy[k]) * S;
    for (let y = Math.floor(Y) - R; y <= Y + R; y++) for (let x = Math.floor(X) - R; x <= X + R; x++) {
      const dx = (x - X) / S, dy = (y - Y) / S, h = Math.round((ch[k] - (dx * dx + dy * dy) * 1.6) * 255), at = ((y & M) * N + (x & M)) * 4 + 2;
      if (h > px[at]) px[at] = h;
    }
  }
  // ripples: long waves of nearly one length and one direction, evened out; where they fall out of step a crest forks or dies out
  const cos = new Float32Array(N), sum = new Float32Array(N * N);
  for (let i = 0; i < N; i++) cos[i] = Math.cos((i / N) * Math.PI * 2);
  for (let w = 0; w < 12; w++) {
    const kx = Math.round((r() - 0.5) * 11), ky = 12 + Math.round(r() * 5), ph = Math.floor(r() * N);
    for (let y = 0; y < N; y++) for (let x = 0, a = (ky * y + ph) & M; x < N; x++, a = (a + kx) & M) { one[y * N + x] += cos[a]; sum[y * N + x] += cos[(a + 64) & M]; }
  }
  for (let i = 0; i < one.length; i++) sum[i] = one[i] / Math.max(1.6, Math.sqrt(one[i] * one[i] + sum[i] * sum[i]));
  // (the side of a crest that faces the light is the brighter)
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x, r = sum[i]; one[i] = r * 0.1 + (r - sum[((y + 3) & M) * N + x]) * 0.32; }
  put(3, 1.45);
  return px;
}
export function noiseTexture() {
  if (nzTex) return nzTex;
  // (three takes ids for a texture from Math.random: given numbers of its own here, so the game's do not move)
  const keep = Math.random, own = mulberry32(77);
  Math.random = own;
  try { nzTex = new THREE.DataTexture(makeNoiseTile(), 256, 256); } finally { Math.random = keep; }
  nzTex.wrapS = nzTex.wrapT = THREE.RepeatWrapping;
  nzTex.magFilter = THREE.LinearFilter; nzTex.minFilter = THREE.LinearMipmapNearestFilter;   // (one mip level, not two: half the reading, and nothing to see)
  nzTex.generateMipmaps = true; nzTex.needsUpdate = true;   // (no anisotropy: it costs a phone more than it shows)
  return nzTex;
}
// for a ShaderMaterial of one's own: uniforms: { uNz: noiseUniform }, and noiseGLSL('nzRock(') before its main()
export const noiseUniform = { get value() { return noiseTexture(); } };
// GLSL. nz(p): the tile at p (in tiles), each channel about -0.5 .. 0.5. The rest take a surface colour and give it back painted.
export const NOISE_GLSL = /* glsl */ `
uniform sampler2D uNz;
vec4 nz(vec2 p) { return texture2D(uNz, p) - 0.5; }
vec2 nzTurn(vec2 p) { return vec2(p.x * 0.8 - p.y * 0.6, p.x * 0.6 + p.y * 0.8); }
// the tile laid on a surface from three sides, blended by its normal: rock, coral, anything not flat (p in tiles).
// It reads only the sides that show: mostly one of the three
vec4 nzTri(vec3 p, vec3 n) {
  vec3 w = abs(n), dx = dFdx(p), dy = dFdy(p); vec4 o = vec4(0.0);
  float lod = max(0.0, 8.0 + 0.5 * log2(max(dot(dx, dx), dot(dy, dy)) + 1e-9));
  w = w * w * w * w; w = max(w / (w.x + w.y + w.z + 1e-5) - 0.04, 0.0); w /= w.x + w.y + w.z + 1e-5;
  if (w.x > 0.0) o += (textureLod(uNz, p.zy, lod) - 0.5) * w.x;
  if (w.y > 0.0) o += (textureLod(uNz, p.xz, lod) - 0.5) * w.y;
  if (w.z > 0.0) o += (textureLod(uNz, p.xy + 0.37, lod) - 0.5) * w.z;
  return o;
}
`;
const NOISE_FN = {
  // sand or gravel seen from above. p: metres, far: metres from the eye, shade: the tint of its shaded side, rip: how
  // strong its ripples are, spk: its shell specks (none: no grain either, one reading less). Leaves nzBare: where there are no ripples (0 .. 1)
  nzSand: /* glsl */ `
float nzBare = 0.0;
vec3 nzSand(vec3 col, vec2 p, float far, vec3 shade, float rip, float spk) {
  vec4 a = nz(p * 0.019), b = nz(nzTurn(p) * 0.031 + 0.4);
  float up = a.g * 0.17 + b.g * 0.12, here = smoothstep(-0.2, 0.18, b.g - a.g * 0.5);   // soft lighter and darker drifts; the ripples come and go
  nzBare = 1.0 - here;
  rip *= 1.0 - 0.5 * smoothstep(8.0, 24.0, far);                          // (softer far off, and from the race's high camera)
  if (rip * here > 0.01) {
    vec2 q = (vec2(p.x * 0.78 - p.y * 0.62, p.x * 0.62 + p.y * 0.78) + vec2(b.g, a.g) * 5.0) * 0.105;
    // (read a little sharper than the distance asks: they are long waves, and seen flat they would blur away)
    up += here * rip * (texture2D(uNz, q, -1.5).a - 0.5) * 0.4;
  }
  float fine = (1.0 - smoothstep(12.0, 20.0, far)) * min(1.0, spk * 4.0);
  vec4 g = vec4(0.0);
  if (fine > 0.0) {                                                       // grain and specks, close by (pushed about by the drifts, so the tile never shows)
    g = nz(nzTurn(p) * 0.5 + vec2(b.g, a.g) * 1.5) * fine;
    up += g.r * 0.17 + g.g * 0.07;
  }
  col *= (1.0 + up) * mix(vec3(1.0), up > 0.0 ? vec3(1.02, 1.0, 0.95) : shade, min(1.0, abs(up) * 5.0));
  // specks: pale and coral bits of shell, dark grains
  vec3 bit = g.g > 0.1 ? vec3(1.19, 0.89, 0.84) : g.g > -0.1 ? vec3(1.38, 1.38, 1.45) : vec3(0.85, 0.78, 0.73);
  return col * mix(vec3(1.0), bit, smoothstep(0.35, 0.41, g.b) * smoothstep(-0.25, 0.3, a.g - b.g) * spk);
}
`,
  // snow seen from above: blown drifts, blue in the hollows, a glint here and there
  nzSnow: /* glsl */ `
vec3 nzSnow(vec3 col, vec2 p, float k) {
  vec4 a = nz(p * 0.027), b = nz(nzTurn(p) * 0.075 + 0.4), g = nz(p * 0.6);
  vec2 q = (nzTurn(p) + vec2(a.g, b.g) * 5.0) * 0.045;
  float up = a.g * 0.6 + b.g * 0.35 + nz(q).a * 0.5;
  col *= mix(vec3(1.0), mix(vec3(0.84, 0.92, 1.02), vec3(1.04), smoothstep(-0.4, 0.25, up)), k) * (1.0 + g.r * 0.04 * k);
  return col + vec3(0.22) * smoothstep(0.4, 0.44, g.b) * k;
}
`,
  // rock from any side. p: metres, n: its normal, far: metres from the eye. Broad painted patches, small dimples with a lit lip, a little grain (close by only)
  nzRock: /* glsl */ `
vec3 nzRock(vec3 col, vec3 p, vec3 n, float far, float k) {
  vec4 a = nzTri(p * 0.13, n), b = vec4(0.0);
  float near = 1.0 - smoothstep(12.0, 20.0, far);
  if (near > 0.0) b = nzTri(p * 0.37 + 0.21, n) * near;
  float patchy = smoothstep(-0.09, 0.09, a.g + b.g * 0.35) - 0.5;
  float pit = smoothstep(0.24, 0.4, b.b), lip = smoothstep(0.1, 0.22, b.b) - pit;
  float up = patchy * 0.2 + a.g * 0.26 + b.g * 0.24 + b.r * 0.16 + lip * 0.05 - pit * 0.2;
  return col * (1.0 + up * k) * mix(vec3(1.0), up > 0.0 ? vec3(1.03, 1.0, 0.95) : vec3(0.95, 0.98, 1.05), k * min(1.0, abs(up) * 5.0));
}
`,
  // sawn or weathered wood. p: metres, along: the way its grain runs (a unit axis; none: no noise)
  nzWood: /* glsl */ `
vec3 nzWood(vec3 col, vec3 p, vec3 along, float k) {
  k *= min(1.0, dot(along, along)); along = normalize(along + 1e-5);      // (a shorter one: a fainter grain)
  float x = dot(p, along);
  vec2 g = vec2(x, dot(p - along * x, vec3(1.0, 1.04, 0.96)));
  vec4 a = nz(g * vec2(0.05, 0.5));
  g.y += a.g * 0.16;                                                       // the grain bends
  vec4 b = nz(g * vec2(0.13, 2.3) + 0.3);
  float up = a.g * 0.7 + b.g * 0.3 - smoothstep(0.03, 0.16, b.g) * 0.42 + 0.06;
  return col * (1.0 + up * k) * mix(vec3(1.0), up > 0.0 ? vec3(1.03, 1.0, 0.94) : vec3(1.03, 0.97, 0.92), k * min(1.0, abs(up) * 5.0));
}
`,
  // the cheapest: soft blotches and a little grain from one reading, for what is small, many or thin (coral, leaves, grass, ropes)
  nzSoft: /* glsl */ `
vec3 nzSoft(vec3 col, vec3 p, float size, float k) {
  vec4 a = nz(vec2(p.x + p.y * 0.72, p.z - p.y * 0.61) * 0.28 / size);
  return col * (1.0 + (a.g * 0.55 + a.r * 0.12) * k);
}
`,
  // a soft mottle for anything rounded: coral, stones, leaves, hay, ice. size: metres across its blotches; dots: 0 .. 1 small pale dimples
  nzMottle: /* glsl */ `
vec3 nzMottle(vec3 col, vec3 p, vec3 n, float size, float dots, float k) {
  vec4 a = nzTri(p * 0.2 / size, n), b = nzTri(p * 0.55 / size + 0.43, n);
  float up = a.g * 0.36 + b.g * 0.2 + b.r * 0.1 + (smoothstep(0.1, 0.3, b.b) - 0.15) * dots * 0.16;
  return col * (1.0 + up * k);
}
`,
};
export const noiseGLSL = (body = '') => NOISE_GLSL + Object.keys(NOISE_FN).filter((n) => body.includes(n + '(')).map((n) => NOISE_FN[n]).join('');
// For materials with a hook of their own: call this in it. body: GLSL that repaints diffuseColor.rgb; it can use every
// function above (only those it names are built in).
export function useNoise(shader, body) {
  shader.uniforms.uNz = noiseUniform;
  shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\n' + noiseGLSL(body))
    .replace('#include <color_fragment>', `#include <color_fragment>\n{\n${body}\n}`);
}
// For any other built-in material: adds noise after whatever hook it has (call it last, once). body as above, with
//   nzP: the point in metres, nzN: the surface's normal there, both in the same space:
//   'world' (things that stand still, also when they sway), 'object' (instanced things that move: no two alike),
//   'body' (things that travel). grain: the geometry has mergeColored's aGrain; then nzG is the way the grain runs
export function addNoise(material, body, space = 'world', grain = false) {
  const before = material.onBeforeCompile, key = material.customProgramCacheKey() + '|nz ' + space + grain + body;
  material.onBeforeCompile = function (shader, r) {
    before.call(this, shader, r);
    useNoise(shader, `vec3 nzP = vNzP, nzN = normalize(vNzN + 1e-5);\n${grain ? 'vec3 nzG = vNzG;\n' : ''}${body}`);
    const vary = `#include <common>\nvarying vec3 vNzP; varying vec3 vNzN;${grain ? ' varying vec3 vNzG;' : ''}`;
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', vary);
    shader.vertexShader = shader.vertexShader.replace('#include <common>', vary + (grain ? '\nattribute vec4 aGrain;' : '')).replace('#include <fog_vertex>', `#include <fog_vertex>
      {
        mat4 nzM = modelMatrix;
        #ifdef USE_INSTANCING
          nzM = modelMatrix * instanceMatrix;
        #endif
        ${space === 'world' ? 'vNzP = (nzM * vec4(transformed, 1.0)).xyz; vNzN = mat3(nzM) * normal;'
    : 'vNzP = position * vec3(length(nzM[0].xyz), length(nzM[1].xyz), length(nzM[2].xyz)); vNzN = normal;'}
        ${space === 'object' ? '#ifdef USE_INSTANCING\n vNzP += vec3(1.37, 0.71, 2.13) * float(gl_InstanceID % 64);\n#endif' : ''}
        ${grain ? `vNzG = ${space === 'world' ? 'mat3(nzM) * ' : ''}aGrain.xyz; vNzP += aGrain.w * vec3(1.37, 2.71, 0.83);` : ''}
      }`);
  };
  material.customProgramCacheKey = () => key;
  return material;
}
