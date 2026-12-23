// Ink style (approach A, screen space): a hand-inked, cel-shaded treatment of the same world.
//
//  1. Toon light. Every lit material (Lambert, Phong, Standard) is patched as it is first seen: the hemisphere light
//     falls into three flat bands and each direct light (the sun, the headlamp) into two, each with a crisp edge, and
//     the faces in the bottom band get sparse hand-hatched strokes. Materials marked `userData.inkFlat` (rocks, ice,
//     cave and maze stone: the `// ink:` hooks) are drawn flat-shaded, so their facets read as hard planes.
//  2. Ink lines. The scene is drawn into an off-screen target with its depth; one full-screen pass then finds edges in
//     the depth alone (no second scene pass: one extra draw call in all): the second difference of 1/z is zero on any plane,
//     so it lights up only where the surface folds (creases) or ends (silhouettes, drawn on the near side only).
//     Lines are heavier near the camera, vary in weight along their length (brush pressure), wobble a little (the
//     samples are offset by a slow noise), and sink into the fog with the scene (a little more slowly: far off they
//     become a darker tone of the water, never black). A wavy sea writes the depth of its flat plane (inkFlatDepth),
//     so the waves draw no lines.
//  3. After the ink. See-through things that leave the depth alone (glows, bubbles, light shafts, beams, sprites) and
//     materials marked `userData.inkKind = 0` (motes, the air stops' lips) are left out of the off-screen picture and
//     drawn onto the screen after the ink pass, over it, against the scene's depth (which the pass writes): no lines
//     through them, and they blend exactly as they do with the ink off. Materials marked `userData.inkSoft` (the sand
//     and gravel floors) draw no crease lines of their own on their gentle slopes, only where something meets them.
//
// What it costs (E2, against A): the off-screen picture is half-float and single-sampled. A's 4x multisampled 8-bit
// sRGB target was most of its +65..110% on the bench (a software GPU: multisampling and the sRGB encode on every
// write and blend are expensive there); the line pass itself (13 depth taps a pixel) is ~30 ms of a ~170 ms frame and
// is unchanged. With the ink on, a frame now costs about what it does with it off.
//
// One switch, for this page load only: ?ink=0 / ?ink=1 in the URL (with neither, DEFAULT_ON). Nothing is remembered: an
// 'ink' saved by an older version is ignored and cleared, since nothing in the game could turn it back. Read once, as
// the page loads. INK below holds the knobs; window.__ink.K is the same object, live
// (all but toon, facets and msaa, which are read as materials and the target are made).
import * as THREE from '../vendor/three.module.min.js';

export const INK = {
  lines: true,          // the ink-line pass
  toon: true,           // banded light on lit materials
  facets: true,         // flat shading on materials marked userData.inkFlat
  hatch: 0.55,          // strength of the hatching in the darkest band (0: none)
  hatchGap: 5.0,        // CSS px between hatch strokes
  widthNear: 1.5,       // line half-width in CSS px close to the camera (a silhouette is about twice this)
  widthFar: 0.75,       //  ... and far away
  nearZ: 3, farZ: 34,   // metres over which it thins
  pressure: 0.45,       // how much the weight varies along a line (0..1)
  wobble: 0.9,          // CSS px of hand wobble
  boil: 0,              // re-draw the wobble this many times a second (0: still)
  sil: [0.03, 0.08],    // silhouette: relative depth step where a line starts .. is full
  crease: [0.24, 0.52], // crease: how far the surface turns (radians) where a line starts .. is full
  silWide: 2.0,         // the outer contour is this many times as wide as a crease line ...
  silWideK: 0.9,        // ... at this strength
  thin: 0.6,            // how much lighter the line is on things thinner than two lines (grass, kelp, fins)
  creaseK: 0.9,         // crease lines' strength against silhouettes
  creaseFar: 26,        // creases fade out by this distance (m); silhouettes keep going until the fog takes them
  strength: 0.92,       // how dark the ink is at full weight
  inkTint: [0.018, 0.02, 0.05],   // ink colour (linear): a navy-black, mixed with ...
  inkKeep: 0.15,        // ... this much of the colour under it
  fadeFar: [110, 200],  // and, fog or no fog, they are gone by this distance (m): far off they would only be noise
  fogLines: 0.55,       // lines fade with the fog as if the water were this much as thick (1: exactly as the scene)
  diagonals: true,      // 8 depth samples round each pixel (false: 4, cheaper, lines on diagonals a little weaker)
  hdr: true,            // half-float target (linear) where the device can draw to one; false: 8-bit sRGB (the hardware
                        // encodes on write, decodes on read: on a software GPU that costs more than the half floats)
  msaa: 0,              // samples for the off-screen target (4 doubled the frame here; the ink covers the edges it would smooth)
  after: true,          // see-through things (glows, bubbles, light shafts, beams; anything with depthWrite off) and
                        // materials marked userData.inkKind = 0 are drawn after the ink, over it: no lines through them
};

// knobs can be tried without editing: localStorage 'inkKnobs' = '{"msaa":0}'
try { const o = JSON.parse(localStorage.getItem('inkKnobs') || 'null'); if (o) Object.assign(INK, o); } catch (_) { /* ignore */ }

const DEFAULT_ON = true;
const readSwitch = () => {
  try { localStorage.removeItem('ink'); } catch (_) { /* no storage: nothing to clear */ }
  try {
    const q = new URLSearchParams(location.search).get('ink');
    return q === '0' || q === '1' ? q !== '0' : DEFAULT_ON;
  } catch (_) { return DEFAULT_ON; }
};
export const INK_ON = readSwitch();

// ---------- 1. toon light, patched into the lit materials ----------
const U = { hatch: { value: INK.hatch }, gap: { value: INK.hatchGap }, dpr: { value: 1 } };

const TOON_COMMON = /* glsl */ `
float inkSun = 0.0;     // the strongest direct light on this pixel, before banding (0..1)
float inkHemi = 1.0;    // where the hemisphere light puts it, before banding (0 below .. 1 above)
uniform float uInkHatch; uniform float uInkGap; uniform float uInkDpr;
float inkStep(float x, float e) { float w = max(fwidth(x), 0.002) * 0.8; return smoothstep(e - w, e + w, x); }
float inkBand3(float x) { return 0.2 + 0.38 * inkStep(x, 0.36) + 0.38 * inkStep(x, 0.7); }
float inkBand2(float x) { return 0.68 * inkStep(x, 0.06) + 0.32 * inkStep(x, 0.5); }
float inkHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
`;

function toonChunks() {
  const C = THREE.ShaderChunk;
  const hemiFrom = 'float hemiDiffuseWeight = 0.5 * dotNL + 0.5;';
  const dirFrom = 'float dotNL = saturate( dot( geometryNormal, directLight.direction ) );';
  const out = {
    lights_pars_begin: C.lights_pars_begin.replace(hemiFrom, 'float hemiDiffuseWeight = 0.5 * dotNL + 0.5; inkHemi = min(inkHemi, hemiDiffuseWeight); hemiDiffuseWeight = inkBand3(hemiDiffuseWeight);'),
  };
  for (const k of ['lights_lambert_pars_fragment', 'lights_phong_pars_fragment', 'lights_physical_pars_fragment']) {
    out[k] = C[k].replace(dirFrom, 'float dotNL = saturate( dot( geometryNormal, directLight.direction ) ); inkSun = max(inkSun, dotNL); dotNL = inkBand2(dotNL);');
  }
  return out;
}
let CHUNKS = null;

const HATCH = /* glsl */ `
  {
    // hatching in the darkest band: short diagonal strokes in screen space, broken into dashes, a little uneven
    float shade = (1.0 - inkStep(inkHemi, 0.36)) * (1.0 - inkStep(inkSun, 0.06)) * (1.0 - smoothstep(5.0, 16.0, length(vViewPosition)));   // (close by only: far off it would shimmer)
    if (uInkHatch > 0.0 && shade > 0.0) {
      vec2 fp = gl_FragCoord.xy / uInkDpr;
      float u = (fp.x + fp.y) / uInkGap, v = (fp.x - fp.y) / (uInkGap * 3.2);
      float row = floor(u), dash = floor(v + inkHash(vec2(row, 3.1)) * 4.0);
      float on = step(0.45, inkHash(vec2(row, dash)));                        // some dashes are left out
      float d = abs(fract(u) - 0.5) * 2.0;                                     // 0 at the stroke's middle
      float line = (1.0 - smoothstep(0.0, 0.32, d)) * on * (0.6 + 0.4 * inkHash(vec2(dash, row)));
      outgoingLight *= 1.0 - line * shade * uInkHatch * 0.55;
    }
  }
`;

// a soft surface (userData.inkSoft: the sand and gravel floors) marks its gentle slopes in the alpha of the off-screen
// picture (opaque things leave 1 there), and the ink pass draws no crease lines of its own on them: only where something
// stands on it or in front of it. (Its dunes and ripples would otherwise come out as broken dashes: ink noise.)
const SOFT = /* glsl */ `
#ifdef INK_SOFT
  {
    vec3 inkFn = normalize(cross(dFdx(vViewPosition), dFdy(vViewPosition)));
    if (abs(dot(inkFn, normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz))) > 0.75) gl_FragColor.a = 0.5;
  }
#endif
`;

function patchShader(shader) {
  if (!CHUNKS) CHUNKS = toonChunks();
  shader.uniforms.uInkHatch = U.hatch; shader.uniforms.uInkGap = U.gap; shader.uniforms.uInkDpr = U.dpr;
  let f = shader.fragmentShader.replace('#include <common>', '#include <common>\n' + TOON_COMMON);
  for (const k in CHUNKS) f = f.replace(`#include <${k}>`, CHUNKS[k]);
  f = f.replace('#include <opaque_fragment>', HATCH + '#include <opaque_fragment>');
  f = f.replace('#include <dithering_fragment>', '#include <dithering_fragment>' + SOFT);
  shader.fragmentShader = f;
}

const LIT = (m) => m && (m.isMeshLambertMaterial || m.isMeshPhongMaterial || m.isMeshStandardMaterial);
export function inkMaterial(m) {
  if (!INK_ON || !LIT(m) || m.userData.ink) return;
  m.userData.ink = true;
  if (INK.facets && m.userData.inkFlat && !m.flatShading) m.flatShading = true;
  if (!INK.toon) { m.needsUpdate = true; return; }
  const key0 = m.customProgramCacheKey() + (m.userData.inkSoft ? '|soft' : '');   // (taken now: the default key is the hook's own text, which is about to change)
  if (m.userData.inkSoft) m.defines = Object.assign({}, m.defines, { INK_SOFT: '' });
  const before = m.onBeforeCompile;
  m.onBeforeCompile = function (shader, r) { if (before) before.call(this, shader, r); patchShader(shader); };
  m.customProgramCacheKey = () => key0 + '|ink';
  m.needsUpdate = true;
}
function patchScene(scene) {
  scene.traverse((o) => {
    const m = o.material;
    if (!m) return;
    if (Array.isArray(m)) m.forEach(inkMaterial); else inkMaterial(m);
  });
}


// A wavy sea seen at a low angle would be all crest lines. This makes a ShaderMaterial write the depth of the flat
// plane y = 0 under its waves instead (vWorld: the name of its world-position varying), so the ink pass sees a plane:
// no lines on the water, while things still go under it and stand out of it as before.
export function inkFlatDepth(mat, vWorld = 'vW') {
  if (!INK_ON || !INK.lines) return mat;
  mat.fragmentShader = 'uniform mat4 projectionMatrix;\n' + mat.fragmentShader.replace(/void main\(\)\s*\{/, `void main() {
    {
      vec3 inkR = ${vWorld} - cameraPosition;
      vec3 inkP = abs(inkR.y) > 1e-4 && cameraPosition.y > 0.0 ? cameraPosition + inkR * (-cameraPosition.y / inkR.y) : ${vWorld};
      vec4 inkC = projectionMatrix * viewMatrix * vec4(inkP, 1.0);
      gl_FragDepth = cameraPosition.y > 0.0 ? clamp(inkC.z / inkC.w * 0.5 + 0.5, 0.0, 1.0) : gl_FragCoord.z;
    }`);
  return mat;
}

// The journal's portraits (js/portrait.js). Their material is a clone of the fish's and carries its toon patch over
// (onBeforeCompile and the cache key are copied), so nothing more is needed here: kept so the hook still links.
export function inkPortrait(src, mat) { return mat; }
// ... and a thin dark line round the finished picture (a 2D-canvas pass: the portrait has no depth to ink).
let olCanvas = null;
export function inkOutline(ctx, src, w, h, px = 3) {
  if (!INK_ON || !INK.lines) { ctx.drawImage(src, 0, 0); return; }
  if (!olCanvas) olCanvas = document.createElement('canvas');
  if (olCanvas.width !== w || olCanvas.height !== h) { olCanvas.width = w; olCanvas.height = h; }
  const o = olCanvas.getContext('2d');
  o.globalCompositeOperation = 'source-over'; o.clearRect(0, 0, w, h);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; o.drawImage(src, Math.cos(a) * px, Math.sin(a) * px); }
  o.globalCompositeOperation = 'source-in';
  const t = INK.inkTint.map((v) => Math.round(255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055)));   // (linear to sRGB)
  o.fillStyle = `rgb(${t[0]},${t[1]},${t[2]})`;
  o.fillRect(0, 0, w, h);
  o.globalCompositeOperation = 'source-over';
  ctx.drawImage(olCanvas, 0, 0);
  ctx.drawImage(src, 0, 0);
}
// The skyline's bergs and hills (js/surface.js flatMat): the depth pass inks them as it does everything; nothing to add.
export function inkShaded(mat) { return mat; }

// ---------- 2. the ink pass ----------
const POST_VS = /* glsl */ `void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const POST_FS = /* glsl */ `
uniform sampler2D tColor; uniform sampler2D tDepth;
uniform vec2 uRes; uniform float uDpr; uniform float uNear; uniform float uFar; uniform float uPa;
uniform vec3 uFogColor; uniform float uFogDensity; uniform float uFogLines;
uniform float uWNear; uniform float uWFar; uniform vec2 uZ; uniform float uPressure; uniform float uWobble; uniform float uSeed;
uniform vec2 uSil; uniform vec2 uCrease; uniform float uCreaseK; uniform float uCreaseFar;
uniform float uThin; uniform float uDiag; uniform vec2 uFar2; uniform float uSilWide; uniform float uSilWideK; uniform float uDebug; uniform float uStrength; uniform vec3 uInkTint; uniform float uInkKeep; uniform float uLines;

float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  float a = fract(sin(dot(i, vec2(127.1, 311.7))) * 43758.5453);
  float b = fract(sin(dot(i + vec2(1.0, 0.0), vec2(127.1, 311.7))) * 43758.5453);
  float c = fract(sin(dot(i + vec2(0.0, 1.0), vec2(127.1, 311.7))) * 43758.5453);
  float d = fract(sin(dot(i + vec2(1.0, 1.0), vec2(127.1, 311.7))) * 43758.5453);
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}
// 1/z (z: metres in front of the camera). The depth buffer is affine in 1/z, so this is exact and linear on any plane.
float iz(vec2 p) { return 1.0 / uNear - texture2D(tDepth, p / uRes).x * (uFar - uNear) / (uNear * uFar); }

void main() {
  vec2 fc = gl_FragCoord.xy;
  vec3 col = texture2D(tColor, fc / uRes).rgb;
  gl_FragDepth = texture2D(tDepth, fc / uRes).x;   // (the scene's depth, for the see-through things drawn after)
  if (uLines > 0.5) {
    vec2 cp = fc / uDpr;   // CSS px
    vec2 wob = (vec2(vnoise(cp * 0.045 + uSeed), vnoise(cp * 0.045 + 19.7 + uSeed)) - 0.5) * 2.0 * uWobble * uDpr;
    vec2 c = floor(fc + wob) + 0.5;   // (on a pixel's centre, and every step a whole pixel: a plane's second difference is then exactly zero)
    float i0 = iz(c);
    float z = 1.0 / max(i0, 1e-5);
    // lines sink into the water like everything else (FogExp2: factor 1 - exp(-(density z)^2));
    // with uFogLines < 1 they carry a little further than the colours do, as a darker tone of the water
    float fogK = exp(-uFogDensity * uFogDensity * z * z * uFogLines);
    float vis = fogK * (1.0 - smoothstep(uFar2.x, uFar2.y, z)) * step(1.0 / uFar * 1.001, i0);   // (and the empty background has none)
    if (vis > 0.04) {   // (a line under 4% would not show; far off this skips the taps for most of the screen)
    float near = 1.0 - smoothstep(uZ.x, uZ.y, z);
    float press = 1.0 + uPressure * (vnoise(cp * 0.018 + 4.0 + uSeed * 0.3) - 0.5) * 2.0;
    float w = max(1.0, floor(uDpr * mix(uWFar, uWNear, near) * press + 0.5));
    float d = max(1.0, floor(w * 0.7071 + 0.5));
    float iL = iz(c - vec2(w, 0.0)), iR = iz(c + vec2(w, 0.0)), iD = iz(c - vec2(0.0, w)), iU = iz(c + vec2(0.0, w));
    float a1 = i0, a2 = i0, b1 = i0, b2 = i0;
    if (uDiag > 0.5) { a1 = iz(c + vec2(-d, -d)); a2 = iz(c + vec2(d, d)); b1 = iz(c + vec2(-d, d)); b2 = iz(c + vec2(d, -d)); }
    vec4 lap = vec4(iL + iR, iD + iU, a1 + a2, b1 + b2) - 2.0 * i0;
    vec4 grd = abs(vec4(iR - iL, iU - iD, a2 - a1, b1 - b2)) * 0.5;
    // silhouettes: this pixel stands in front of what is round it (the far side gets no line). A thin thing (a blade
    // of grass, a fin) stands in front on both sides at once: it gets a lighter line, or it would be all ink.
    vec4 rl = lap / i0;
    float sil = smoothstep(uSil.x, uSil.y, -min(min(rl.x, rl.y), min(rl.z, rl.w)));
    vec4 drop = vec4(max(iL, iR), max(iD, iU), max(a1, a2), max(b1, b2)) / i0;   // < 1: farther on both sides
    float thin = 1.0 - smoothstep(0.86, 0.96, min(min(drop.x, drop.y), min(drop.z, drop.w)));
    sil *= 1.0 - thin * uThin;
    // the outer contour is drawn heavier: the same test again, further out (only for silhouettes, and not on thin things)
    float W2 = floor(w * uSilWide + 0.5);
    if (W2 > w) {
      float jL = iz(c - vec2(W2, 0.0)), jR = iz(c + vec2(W2, 0.0)), jD = iz(c - vec2(0.0, W2)), jU = iz(c + vec2(0.0, W2));
      vec2 rl2 = (vec2(jL + jR, jD + jU) - 2.0 * i0) / i0;
      vec2 dr2 = vec2(max(jL, jR), max(jD, jU)) / i0;
      float thin2 = 1.0 - smoothstep(0.86, 0.96, min(dr2.x, dr2.y));
      sil = max(sil, smoothstep(uSil.x, uSil.y, -min(rl2.x, rl2.y)) * (1.0 - max(thin, thin2) * uThin) * uSilWideK);
    }
    // creases: how far the surface turns here, in radians. With s the change of 1/z a face-on plane would make over
    // the step and t the slope there, the second difference over s(1 + t^2) is the turn: the same seen head-on or
    // edge-on (a wavy sea seen at a grazing angle stays clean).
    vec4 s0 = vec4(w, w, d * 1.4142, d * 1.4142) * uPa * i0;
    vec4 t = grd / s0;
    vec4 turn = abs(lap) / (s0 * (1.0 + t * t));
    turn *= step(-0.5 * uSil.x, rl.x) * step(-0.5 * uSil.x, rl.y);   // (not across a silhouette's jump)
    float crease = smoothstep(uCrease.x, uCrease.y, max(max(turn.x, turn.y), max(turn.z, turn.w)));
    crease *= uCreaseK * (1.0 - smoothstep(uCreaseFar * 0.6, uCreaseFar, z));
    // on a soft surface (sand: alpha 0.5) a crease is kept only where the depth jumps (something on it, or in front)
    float soft = step(texture2D(tColor, c / uRes).a, 0.75);
    crease *= 1.0 - soft * (1.0 - step(0.5 * uSil.x, max(max(abs(rl.x), abs(rl.y)), max(abs(rl.z), abs(rl.w)))));
    float a = max(sil, crease);
    if (uDebug > 0.5) { gl_FragColor = vec4(uDebug < 1.5 ? vec3(fract(z * 0.1)) : uDebug < 2.5 ? vec3(sil, crease, thin) : vec3(turn.xyz), 1.0); return; }
    // the screen's rim has no lines (its samples would fall off it)
    a *= step(w + 1.0, c.x) * step(w + 1.0, c.y) * step(c.x, uRes.x - w - 1.0) * step(c.y, uRes.y - w - 1.0);
    a *= vis;
    vec3 ink = mix(col * uInkKeep + uInkTint, col * 0.62, 1.0 - fogK);
    col = mix(col, ink, clamp(a * uStrength, 0.0, 1.0));
    }
  }
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}
`;

// three gives every texture, material and object a random uuid from Math.random: the ink's own (its target and its
// pass) are made with a private sequence instead, so switching the ink on never moves the game's own random
// numbers (a seeded run plays out the same with the ink on or off)
let inkR = 0;
function ownRandom(fn) {
  const keep = Math.random;
  Math.random = () => (inkR = (inkR + 0.6180339887) % 1);
  try { return fn(); } finally { Math.random = keep; }
}

// drawn after the ink, over it (see INK.after): see-through things that leave the depth alone, and anything marked
// as never inked. A mesh with several materials goes after only if all of them would.
const AFTER_LAYER = 31;
const after1 = (m) => !!m && (m.userData.inkKind === 0 || (m.transparent && !m.depthWrite));
export const isAfter = (m) => (Array.isArray(m) ? m.length > 0 && m.every(after1) : after1(m));

export function createInk(renderer, scene, camera) {
  if (!INK_ON) return null;
  const gl = renderer.getContext();
  const floatOk = renderer.capabilities.isWebGL2 && (renderer.extensions.has('EXT_color_buffer_float') || renderer.extensions.has('EXT_color_buffer_half_float'));
  const size = new THREE.Vector2();
  let rt = null;
  const makeTarget = (w, h) => ownRandom(() => {
    rt?.dispose();
    const depth = new THREE.DepthTexture(w, h, THREE.FloatType);
    const hdr = INK.hdr && floatOk;
    rt = new THREE.WebGLRenderTarget(w, h, {
      // 8-bit sRGB storage (the hardware encodes on write and decodes on read: no banding in the dark water) or half float
      type: hdr ? THREE.HalfFloatType : THREE.UnsignedByteType, colorSpace: hdr ? THREE.LinearSRGBColorSpace : THREE.SRGBColorSpace,
      depthTexture: depth, depthBuffer: true,
      samples: Math.min(INK.msaa, renderer.capabilities.maxSamples || 0), minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter,
    });
    rt.texture.generateMipmaps = false;
    post.uniforms.tColor.value = rt.texture; post.uniforms.tDepth.value = depth;
  });
  const { post, postScene, postCam } = ownRandom(() => {
  // (the pass writes the scene's depth to the screen, so what is drawn after it hides behind the scene as it should)
  const post = new THREE.ShaderMaterial({
    vertexShader: POST_VS, fragmentShader: POST_FS, depthTest: true, depthFunc: THREE.AlwaysDepth, depthWrite: true,
    uniforms: {
      tColor: { value: null }, tDepth: { value: null }, uRes: { value: new THREE.Vector2() }, uDpr: { value: 1 },
      uNear: { value: 0.1 }, uFar: { value: 100 }, uPa: { value: 0.001 },
      uFogColor: { value: new THREE.Color() }, uFogDensity: { value: 0 }, uFogLines: { value: 1 },
      uWNear: { value: 1 }, uWFar: { value: 1 }, uZ: { value: new THREE.Vector2() }, uPressure: { value: 0 }, uWobble: { value: 0 }, uSeed: { value: 0 },
      uSil: { value: new THREE.Vector2() }, uCrease: { value: new THREE.Vector2() }, uCreaseK: { value: 1 }, uCreaseFar: { value: 30 },
      uThin: { value: 0.6 }, uDiag: { value: 1 }, uFar2: { value: new THREE.Vector2(70, 140) }, uSilWide: { value: 2 }, uSilWideK: { value: 1 }, uDebug: { value: 0 }, uStrength: { value: 1 }, uInkTint: { value: new THREE.Vector3() }, uInkKeep: { value: 0.2 }, uLines: { value: 1 },
    },
  });
  const tri = new THREE.BufferGeometry();
  tri.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  const quad = new THREE.Mesh(tri, post); quad.frustumCulled = false;
  const postScene = new THREE.Scene(); postScene.add(quad);
  const postCam = new THREE.Camera();
  return { post, postScene, postCam };
  });

  let frameN = 0, t0 = performance.now();
  function sync() {
    const K = INK, u = post.uniforms;
    renderer.getDrawingBufferSize(size);
    if (!rt || rt.width !== size.x || rt.height !== size.y) makeTarget(size.x, size.y);
    const dpr = renderer.getPixelRatio();
    u.uRes.value.copy(size); u.uDpr.value = dpr; U.dpr.value = dpr;
    U.hatch.value = K.hatch; U.gap.value = K.hatchGap;
    u.uNear.value = camera.near; u.uFar.value = camera.far;
    u.uPa.value = (2 * Math.tan((camera.fov * Math.PI) / 360)) / (size.y / camera.zoom);
    const fog = scene.fog;
    u.uFogDensity.value = fog?.isFogExp2 ? fog.density : 0; if (fog) u.uFogColor.value.copy(fog.color);
    u.uFogLines.value = K.fogLines;
    u.uWNear.value = K.widthNear; u.uWFar.value = K.widthFar; u.uZ.value.set(K.nearZ, K.farZ);
    u.uPressure.value = K.pressure; u.uWobble.value = K.wobble;
    u.uSeed.value = K.boil > 0 ? Math.floor(((performance.now() - t0) / 1000) * K.boil) * 7.31 % 100 : 0;
    u.uSil.value.set(K.sil[0], K.sil[1]); u.uCrease.value.set(K.crease[0], K.crease[1]); u.uCreaseK.value = K.creaseK; u.uCreaseFar.value = K.creaseFar;
    u.uThin.value = K.thin; u.uDiag.value = K.diagonals ? 1 : 0; u.uFar2.value.set(K.fadeFar[0], K.fadeFar[1]); u.uSilWide.value = K.silWide; u.uSilWideK.value = K.silWideK; u.uDebug.value = K.debug || 0; u.uStrength.value = K.strength; u.uInkTint.value.set(...K.inkTint); u.uInkKeep.value = K.inkKeep; u.uLines.value = K.lines ? 1 : 0;
  }

  function render() {
    if ((frameN++ % 30) === 0) patchScene(scene);   // (new things turn up as the story goes on: patch them as they come)
    sync();
    const info = renderer.info, auto = info.autoReset;
    if (auto) info.reset();
    info.autoReset = false;
    // what goes after the ink: put on a layer of its own for this frame (the camera does not see it in the first pass)
    afterList.length = 0; lightList.length = 0; masks.length = 0;
    if (INK.after) scene.traverse((o) => {
      if (o.isLight) lightList.push(o);
      else if ((o.isMesh || o.isPoints || o.isLine || o.isSprite) && isAfter(o.material)) { afterList.push(o); masks.push(o.layers.mask); o.layers.mask = 1 << AFTER_LAYER; }
    });
    if (!INK.__postOnly) {   // (__postOnly: timing the pass alone, from the last frame's target)
      renderer.setRenderTarget(rt);
      renderer.render(scene, camera);
      renderer.setRenderTarget(null);
    }
    renderer.render(postScene, postCam);
    if (afterList.length) {
      // the second pass: only those, with the lights, onto the screen over the ink (no clear, no background)
      const camMask = camera.layers.mask, bg = scene.background, autoClear = renderer.autoClear, upd = scene.matrixWorldAutoUpdate;
      const lightMasks = lightList.map((l) => l.layers.mask);
      for (const l of lightList) l.layers.mask |= 1 << AFTER_LAYER;
      camera.layers.mask = 1 << AFTER_LAYER; scene.background = null; renderer.autoClear = false; scene.matrixWorldAutoUpdate = false;
      try { renderer.render(scene, camera); } finally {
        camera.layers.mask = camMask; scene.background = bg; renderer.autoClear = autoClear; scene.matrixWorldAutoUpdate = upd;
        lightList.forEach((l, i) => { l.layers.mask = lightMasks[i]; });
        afterList.forEach((o, i) => { o.layers.mask = masks[i]; });
      }
    }
    info.autoReset = auto;
  }
  const afterList = [], lightList = [], masks = [];
  patchScene(scene);
  const api = { K: INK, render, rebuild: () => { rt?.dispose(); rt = null; }, patchScene: () => patchScene(scene), get target() { return rt; }, gl };
  window.__ink = api;
  return api;
}
