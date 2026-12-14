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
export function mergeColored(parts) {
  const pos = [], nor = [], col = [];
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
    g.applyMatrix4(m);
    if (part.flat) g.computeVertexNormals();
    c.set(part.color ?? 0xffffff);
    const gp = g.attributes.position, gn = g.attributes.normal;
    for (let i = 0; i < gp.count; i++) {
      pos.push(gp.getX(i), gp.getY(i), gp.getZ(i));
      v.fromBufferAttribute(gn, i);
      nor.push(v.x, v.y, v.z);
      col.push(c.r, c.g, c.b);
    }
    g.dispose();
    if (part.geo !== g) part.geo.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  out.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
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
        float cPat = causticPattern(vCausticPos.xz * 0.42, uTime);
        totalEmissiveRadiance += diffuseColor.rgb * (cPat * cFade * ${strength.toFixed(2)} + ${lift.toFixed(2)});`);
  };
  material.customProgramCacheKey = () => 'caustic' + strength + '/' + lift;
  return material;
}
