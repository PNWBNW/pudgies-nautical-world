// Chapter one of the campaign: following the echoes of a legend down the reef.
import * as THREE from '../vendor/three.module.min.js';
import { clamp, damp as damp1, mulberry32, mergeColored } from './util.js';
import { floorDepth } from './world.js';
import { createPenguin } from './penguin.js';

const ECHO_POINTS = 200;
const SEE = 16;   // metres at which a hidden echo starts to show
const SHARD_REACH = 3.6;   // the shard is big, and stands among crystals: touching its glow is enough

// Five echoes, each a riddle: nothing on screen points at them. All of them can be reached on the snorkel: the deep ones
// a breath at a time, from air vent to bubble spring (js/airstops.js); the scuba suit just makes it easy.
const STEPS = [
  { title: 'A flicker in the shallows', goal: 'Search under the ice',
    intro: 'They tell of PNW.X, the Shardbearer, who swam alone into the deep and carried a Merkle Memory Shard out of this forest. Myth, or real? His first echo hides in the shadow under the ice: a floe, or one of the wide ice flats further out. Look for a gold glint. Tap ? to read this again any time. Lost? The card it opens can call his ghost: watch which way it swims.',
    found: 'Before dawn, a small figure slipped beneath the ice on a single breath.' },
  { title: "The Lantern's secret", goal: 'One Lantern Skip glints gold',
    intro: 'A Lantern Skip swallowed the next echo. Swim straight out from where you dived in, to where the sand starts to fall away about ten metres down. One Lantern Skip there trails gold sparks. DASH to catch it.',
    found: 'He was swift. The lantern fish lit his way, and could not keep up.' },
  { title: 'A whisper in the kelp', goal: 'Find the humming kelp',
    intro: 'Something hums in one of the kelp forests, down in the twilight where the water turns deep blue, twenty to thirty metres. Gold motes rise from the right stand. A BUBBLE ring will shake the echo loose.',
    found: 'He swam until the pressure hummed in his ears.' },
  { title: 'Halls of stone', goal: 'Explore the caverns under the reef',
    intro: 'He went under the reef itself. Turn your back on the canyon and cross to the far edge, where the reef wall drops into the dark. Forty metres down, gold lantern plants ring a cave mouth: the Maw. The echo lies deep inside, {room}. Gold specks on the walls lead back to air.',
    found: 'Where the light gave out he went on by touch, through halls of stone that glowed for no one.' },
  { title: 'The knotted halls', goal: 'Follow the gold lanterns',
    intro: 'The last echo is the shard itself, and he marked the way. Right below where you dive in, a gold-ringed stone sits on the sand under a beam of gold light. From it, gold lanterns lead over the sand to a ring of rock with a dark hole in the middle: swim down the hole. Inside, at each fork, take the tunnel with a lantern. At the bottom stands the shard: a tall dark stone with glowing gold writing. (His old deep way, up from the ruins on the trench floor, is open still, for the bold.)',
    // one more line for each time his ghost is called on this echo (three in all): where the trail starts, what the way
    // in looks like, and how to choose at the forks (js/world.js puts a lantern in the right tunnel at each one).
    // Called from inside the Knotted Halls, it is always the last line: the one about the forks and the shard.
    hints: [
      'Dive straight down from where you start: the gold beam is right there. Then swim from lantern to lantern, ahead and to the right, away from the ice.',
      'About eight lanterns on, 24 metres down, they ring a round rock with a hole in its middle. Fill up with air, then swim down into the hole, not onto the rock.',
      'At every fork take the tunnel with a gold lantern: the dead ends have none. Breathe at the bubbling springs. Past the hall of carved faces, the shard stands by a bubble pot: tall, dark, covered in gold writing.',
    ],
    found: 'And there it was, at the heart of the knotted halls: a shard, glowing violet in the dark, where he had left it.' },
];
// where in the caverns the fourth echo may lie, and how its riddle puts it
const CAVE_ROOMS = [
  ['Crystal Gallery', 'in a hall of crystals past a squeeze'],
  ['Pearl Hoard', 'in a small chamber beyond the moonlit pool'],
  ['The Nook', 'in a dead-end nook at the end of the longest passage'],
];

// Walk outward from the start until the sea floor is at least `depth` deep.
function findSpot(angle, depth, from = 20) {
  for (let r = from; r < 160; r += 2) {
    const x = Math.sin(angle) * r, z = 16 + Math.cos(angle) * r;
    if (floorDepth(x, z) >= depth) return { x, z };
  }
  return { x: 0, z: 120 };
}

// ---------- shapes for the things this chapter adds to the sea ----------
// A turned stone piece: `pts` are [radius, height] pairs from the bottom up; the corners come out softly bevelled.
const turned = (pts, seg = 16) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg);
// A block with rounded edges and smooth shading.
function roundBlock(w, h, d, e = 0.3) {
  const g = new THREE.SphereGeometry(1, 20, 12), p = g.attributes.position, n = g.attributes.normal, v = new THREE.Vector3();
  const half = [w / 2, h / 2, d / 2], pw = (c, k) => Math.sign(c) * Math.pow(Math.abs(c), k);
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).normalize();
    p.setXYZ(i, pw(v.x, e) * half[0], pw(v.y, e) * half[1], pw(v.z, e) * half[2]);
    v.set(pw(v.x, 2 - e) / half[0], pw(v.y, 2 - e) / half[1], pw(v.z, 2 - e) / half[2]).normalize();
    n.setXYZ(i, v.x, v.y, v.z);
  }
  return g;
}
// One column, centred on its middle like the cylinder it replaces: a moulded foot, a shaft with a slight swell and
// two drum joints, and a capital (or a worn stump where it broke off).
function columnParts(h, broken, at) {
  const y = (v) => v - h / 2, top = broken ? h : h - 0.5;
  const shaft = [[0.7, 0.3]];
  for (let i = 1; i <= 9; i++) {
    const t = i / 9, joint = i === 3 || i === 6 ? 0.03 : 0;
    shaft.push([0.69 - 0.14 * t + Math.sin(Math.PI * t) * 0.03 - joint, 0.3 + (top - 0.3) * t]);
    if (joint) shaft.push([0.69 - 0.14 * t + Math.sin(Math.PI * t) * 0.03, 0.3 + (top - 0.3) * t + 0.07]);
  }
  if (broken) shaft.push([0.5, h + 0.04], [0.3, h + 0.13], [0, h + 0.1]);
  const out = [
    { geo: turned([[0, 0], [0.74, 0], [0.81, 0.07], [0.81, 0.17], [0.73, 0.26], [0.7, 0.3]].map(([r, v]) => [r, y(v)])), color: '#dccbee', ...at },
    { geo: turned(shaft.map(([r, v]) => [r, y(v)])), color: '#c9b6e0', ...at },
  ];
  if (!broken) out.push({ geo: turned([[0.55, top], [0.6, top + 0.08], [0.74, top + 0.2], [0.8, top + 0.3], [0.8, h - 0.08], [0.74, h], [0, h]].map(([r, v]) => [r, y(v)])), color: '#e3d4f2', ...at });
  return out;
}
// The echo's crystal: a six-sided spindle. Its facets stay sharp on purpose, and are lit by the angle they are seen from.
function crystalGeo() {
  const g = turned([[0, -0.42], [0.2, -0.2], [0.27, 0.02], [0.21, 0.2], [0, 0.42]], 6).toNonIndexed();
  g.computeVertexNormals();
  return g;
}
// Shading for unlit materials that depends on how a surface faces the eye: `vFace` is 0 face-on, 1 edge-on.
function facing(material, key, fragment, vertex = '') {
  material.onBeforeCompile = (shader) => {
    if (material.userData.uniforms) Object.assign(shader.uniforms, material.userData.uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vFaceN;\nvarying vec3 vFaceV;\nvarying float vLocalY;' + (vertex ? '\nuniform float uSway;' : ''))
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n' + vertex)
      .replace('#include <project_vertex>', '#include <project_vertex>\nvFaceN = normalMatrix * normal;\nvFaceV = -mvPosition.xyz;\nvLocalY = position.y;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vFaceN;\nvarying vec3 vFaceV;\nvarying float vLocalY;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 fN = normalize(vFaceN), fV = normalize(vFaceV);
        float vFace = 1.0 - abs(dot(fN, fV));
        ${fragment}`);
  };
  material.customProgramCacheKey = () => 'facing-' + key;
  return material;
}
const GLOW_SOFT = 'diffuseColor.a *= pow(1.0 - vFace, 2.0) * 1.5;';   // a ball of light that fades to nothing at its edge
const GEM_FACETS = `float up = fN.y * 0.5 + 0.5;
  float glint = pow(max(dot(fN, normalize(fV + vec3(0.35, 0.8, 0.45))), 0.0), 14.0);
  diffuseColor.rgb = mix(diffuseColor.rgb * vec3(0.9, 0.55, 0.22), diffuseColor.rgb * vec3(1.0, 0.92, 0.8), up) + vec3(1.0, 0.95, 0.75) * (vFace * vFace * 0.4 + glint * 0.9);`;
const BELL_GLASS = `float rim = vFace * vFace;
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0), rim * 0.5 + smoothstep(0.55, 1.0, vLocalY) * 0.12);
  diffuseColor.a *= 0.5 + 1.2 * rim;`;
const TENT_FADE = 'diffuseColor.a *= 0.25 + 0.75 * smoothstep(-4.1, -0.3, vLocalY);';
const TENT_SWAY = `float jd = max(0.0, -position.y), jp = modelMatrix[3].x + modelMatrix[3].z;
  transformed.x += sin(uSway * 1.1 + position.y * 1.5 + jp) * 0.07 * jd;
  transformed.z += cos(uSway * 0.9 + position.y * 1.3 + jp * 1.3) * 0.07 * jd;`;

// A jellyfish bell: a dome that rolls under into a soft scalloped lip, with a brighter heart inside.
function bellParts() {
  const seg = 36, rows = 12, lobes = 7, pos = [], idx = [];
  for (let i = 0; i <= rows; i++) {
    const u = i / rows;
    let r, y;
    if (u <= 0.78) { const a = (u / 0.78) * Math.PI * 0.55; r = Math.sin(a); y = Math.cos(a) * 0.94 + 0.06 * Math.cos(a * 0.5); }
    else { const k = (u - 0.78) / 0.22, a0 = Math.PI * 0.55; r = Math.sin(a0) - 0.13 * k * k; y = Math.cos(a0) * 0.94 + 0.06 * Math.cos(a0 * 0.5) - 0.13 * Math.sin(k * Math.PI * 0.5); }
    const frill = Math.max(0, (u - 0.55) / 0.45) ** 2;
    for (let j = 0; j < seg; j++) {
      const th = (j / seg) * Math.PI * 2, rr = i === 0 ? 0.001 : r * (1 + 0.045 * frill * Math.cos(th * lobes));
      pos.push(Math.cos(th) * rr, y - 0.035 * frill * Math.cos(th * lobes), Math.sin(th) * rr);
    }
  }
  for (let i = 0; i < rows; i++) for (let j = 0; j < seg; j++) {
    const a = i * seg + j, b = i * seg + ((j + 1) % seg), c = a + seg, d = b + seg;
    idx.push(a, c, b, b, c, d);
  }
  const dome = new THREE.BufferGeometry();
  dome.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  dome.setIndex(idx); dome.computeVertexNormals();
  return [{ geo: dome }, { geo: new THREE.SphereGeometry(1, 20, 8, 0, Math.PI * 2, 0, Math.PI * 0.5), pos: [0, 0.12, 0], scale: [0.5, 0.62, 0.5] }];
}
// A trailing strand that tapers and wanders as it falls; `flat` makes a ruffled ribbon of it.
function strand(x, z, len, r0, wave, phase, flat = 0, rows = 15, sides = 4) {
  const pos = [], idx = [];
  for (let i = 0; i <= rows; i++) {
    const t = i / rows, y = -len * t, r = r0 * (1 - 0.8 * t) * (flat ? 1 + 0.5 * Math.sin(t * 16 + phase) : 1);
    const cx = x + Math.sin(t * 5.2 + phase) * wave * t, cz = z + Math.cos(t * 4.3 + phase * 1.7) * wave * t, tw = flat ? t * 3 + phase : 0;
    for (let j = 0; j < sides; j++) {
      const a = (j / sides) * Math.PI * 2, lx = Math.cos(a) * r, lz = Math.sin(a) * r * (flat || 1);
      pos.push(cx + lx * Math.cos(tw) - lz * Math.sin(tw), y, cz + lx * Math.sin(tw) + lz * Math.cos(tw));
    }
  }
  for (let i = 0; i < rows; i++) for (let j = 0; j < sides; j++) {
    const a = i * sides + j, b = i * sides + ((j + 1) % sides), c = a + sides, d = b + sides;
    idx.push(a, b, c, b, d, c);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}


// ---------- the shard and its script ----------
// The outline of the fragment, as it is cut from a bigger shard: x from -0.5 to 0.5, y from 0 (foot) to 1 (tip).
const SHARD = [[-0.08, 1], [0.1, 0.93], [0.2, 0.78], [0.33, 0.7], [0.38, 0.45], [0.3, 0.28], [0.36, 0.14], [0.12, 0], [-0.05, 0.08], [-0.22, 0.02], [-0.34, 0.24], [-0.27, 0.4], [-0.4, 0.58], [-0.24, 0.8]];
// true inside the outline, `inset` (0..1) of the way in from its edge
function inShard(x, y, inset = 0) {
  const k = 1 / (1 - inset); x *= k; y = 0.5 + (y - 0.5) * k;
  let inside = false;
  for (let i = 0, j = SHARD.length - 1; i < SHARD.length; j = i++) {
    const [xi, yi] = SHARD[i], [xj, yj] = SHARD[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
// One sign of the script nobody can read: a stem with ticks, bars, rings, hooks and chevrons hung on it.
function drawSign(ctx, x, y, s, r) {
  const w = s * 0.6, X = (u) => x + u * w, Y = (v) => y + v * s;
  const stem = [0.5, 0.22, 0.78][(r() * 3) | 0], top = r() < 0.3 ? 0.32 : 0, bot = r() < 0.25 ? 0.72 : 1;
  const side = stem > 0.6 ? -1 : stem < 0.4 ? 1 : r() < 0.5 ? -1 : 1;
  ctx.beginPath();
  ctx.moveTo(X(stem), Y(top)); ctx.lineTo(X(stem), Y(bot));
  for (let i = 0, n = 2 + ((r() * 2) | 0); i < n; i++) {
    const k = (r() * 6) | 0, v = 0.18 + r() * 0.64;
    if (k === 0) { ctx.moveTo(X(stem), Y(v)); ctx.lineTo(X(stem + side * 0.52), Y(v - 0.2)); }
    else if (k === 1) { ctx.moveTo(X(stem), Y(v)); ctx.lineTo(X(stem + side * 0.52), Y(v + 0.2)); }
    else if (k === 2) { ctx.moveTo(X(stem - 0.3), Y(v)); ctx.lineTo(X(stem + 0.3), Y(v)); }
    else if (k === 3) { ctx.moveTo(X(stem + side * 0.34) + 0.2 * w, Y(v)); ctx.arc(X(stem + side * 0.34), Y(v), 0.2 * w, 0, 6.2832); }
    else if (k === 4) { ctx.moveTo(X(stem), Y(bot)); ctx.quadraticCurveTo(X(stem + side * 0.62), Y(bot), X(stem + side * 0.56), Y(bot - 0.3)); }
    else { ctx.moveTo(X(stem + side * 0.56), Y(v - 0.14)); ctx.lineTo(X(stem + side * 0.2), Y(v)); ctx.lineTo(X(stem + side * 0.56), Y(v + 0.14)); }
  }
  ctx.stroke();
  if (r() < 0.3) { ctx.beginPath(); ctx.arc(X(stem - side * 0.3), Y(0.12 + r() * 0.76), s * 0.055, 0, 6.2832); ctx.fill(); }
}
// Lines of the script, in words hung under a bar, over the part of a (w x h) picture the shard covers.
// `at(u, v)` turns a point of the shard (x -0.5..0.5, y 0..1) into a point of the picture.
function drawScript(ctx, size, at, seed = 4127) {
  const r = mulberry32(seed), rows = Math.floor(1 / (size * 1.5));
  ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.lineWidth = Math.max(1.2, size * at.scale * 0.085);
  for (let row = 0; row < rows; row++) {
    const v = 0.97 - (row + 0.5) * size * 1.5;
    let u = -0.5 + r() * 0.03;
    while (u < 0.5) {
      const n = 1 + ((r() * 4) | 0);
      let first = null, last = null;
      for (let i = 0; i < n; i++, u += size * 0.6) {
        const ok = inShard(u, v, 0.17) && inShard(u + size * 0.42, v, 0.17) && inShard(u, v - size, 0.17) && inShard(u + size * 0.42, v - size, 0.17);
        const rr = mulberry32((r() * 1e9) | 0);
        if (!ok) continue;
        const p = at(u, v);
        drawSign(ctx, p[0], p[1], size * at.scale, rr);
        if (first === null) first = u; last = u;
      }
      if (first !== null && last > first) { const a = at(first - size * 0.08, v + size * 0.16), b = at(last + size * 0.5, v + size * 0.16); ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); }
      u += size * 0.45;
    }
  }
}
// The fragment, drawn large for the ending screen.
function drawShardArt(canvas) {
  const ctx = canvas.getContext('2d'), W = canvas.width, H = canvas.height, pad = W * 0.09, sc = H - pad * 2;
  const at = (u, v) => [W / 2 + u * sc * 0.66, pad + (1 - v) * sc];
  at.scale = sc;
  const outline = () => { ctx.beginPath(); SHARD.forEach(([u, v], i) => { const p = at(u, v); if (i) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); }); ctx.closePath(); };
  ctx.clearRect(0, 0, W, H);
  ctx.save();
  ctx.shadowColor = 'rgba(160, 110, 255, 0.9)'; ctx.shadowBlur = W * 0.09;
  const body = ctx.createLinearGradient(0, pad, W, H - pad);
  body.addColorStop(0, '#3b2380'); body.addColorStop(0.45, '#1c1146'); body.addColorStop(1, '#0c0722');
  outline(); ctx.fillStyle = body; ctx.fill();
  ctx.restore();
  // facets: the crystal breaks the light into a few flat planes
  ctx.save(); outline(); ctx.clip();
  const core = [[-0.06, 0.62], [0.1, 0.36], [-0.12, 0.2]];
  SHARD.forEach(([u, v], i) => {
    const [u2, v2] = SHARD[(i + 1) % SHARD.length], c = core[i % core.length];
    const a = at(u, v), b = at(u2, v2), m = at(c[0], c[1]);
    ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.lineTo(m[0], m[1]); ctx.closePath();
    ctx.fillStyle = `rgba(${150 + (i * 37) % 80}, ${120 + (i * 53) % 60}, 255, ${0.03 + ((i * 7) % 5) * 0.028})`; ctx.fill();
    ctx.strokeStyle = 'rgba(190, 160, 255, 0.16)'; ctx.lineWidth = 1; ctx.stroke();
  });
  ctx.restore();
  outline(); ctx.strokeStyle = 'rgba(214, 190, 255, 0.85)'; ctx.lineWidth = Math.max(1.5, W * 0.008); ctx.lineJoin = 'round'; ctx.stroke();
  ctx.save();
  ctx.shadowColor = '#ffb84a'; ctx.shadowBlur = W * 0.035; ctx.strokeStyle = '#ffe9a8'; ctx.fillStyle = '#ffe9a8';
  drawScript(ctx, 0.062, at);
  ctx.restore();
}
// The same script as a texture for the faces of the shard in the sea.
function scriptTexture() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 512;
  const ctx = c.getContext('2d'), at = (u, v) => [(u + 0.5) * c.width, (1 - v) * c.height];
  at.scale = c.height;
  ctx.shadowColor = '#ff9d2e'; ctx.shadowBlur = 8; ctx.strokeStyle = '#ffd98a'; ctx.fillStyle = '#ffd98a';
  drawScript(ctx, 0.062, at);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
const SHARD_W = 2.1, SHARD_H = 3.2;   // metres
const CRYSTAL_DARK = `float up = fN.y * 0.5 + 0.5;
  float glint = pow(max(dot(fN, normalize(fV + vec3(0.3, 0.8, 0.4))), 0.0), 70.0);
  diffuseColor.rgb = mix(vec3(0.004, 0.002, 0.014), vec3(0.024, 0.013, 0.075), up) + vec3(0.36, 0.22, 1.0) * pow(vFace, 2.6) * 0.6 + vec3(0.8, 0.7, 1.0) * glint * 0.3;`;
// gold glass: see-through face-on, bright along every edge
const GHOST_SKIN = `float rim = vFace * vFace;
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0, 0.96, 0.78), rim * 0.85);
  diffuseColor.a *= 0.64 + 0.36 * vFace;`;

export function createStory(scene, world, fish, fx, audio, hud, hooks) {
  const el = { quest: document.getElementById('quest'),
    card: document.getElementById('story'), cardTitle: document.getElementById('story-title'), cardText: document.getElementById('story-text'),
    end: document.getElementById('ending'), endStats: document.getElementById('end-stats'), endQuote: document.getElementById('end-quote'), art: document.getElementById('shard-art') };
  const rand = mulberry32(77);
  let step = 0, active = false, done = false, cardT = 0, questFish = null, revealed = false, time = 0;
  let introT = 0, endT = 0, hint = '', where = null, targetMass = null, targetNode = null;
  const target = new THREE.Vector3(0, 1e6, 0);
  const v = new THREE.Vector3(), v2 = new THREE.Vector3(), ghostFrom = new THREE.Vector3();
  const GOLD = 0xffd766;
  // open water (or the water of a cave) with `r` metres of room around it
  const clear = (p, r = 1) => p.y < -0.5 && world.solidDist(p) > r && (!!world.inCave(p, 0) || p.y > -floorDepth(p.x, p.z) + 0.8);

  // ---------- the echo: a small golden crystal ----------
  const echo = new THREE.Group();
  const gem = new THREE.Mesh(crystalGeo(), facing(new THREE.MeshBasicMaterial({ color: 0xffd766, transparent: true }), 'gem', GEM_FACETS));
  gem.scale.set(0.7, 1.25, 0.7);
  for (let i = 0; i < 3; i++) {   // three splinters circle it
    const a = (i / 3) * Math.PI * 2, chip = new THREE.Mesh(gem.geometry, gem.material);
    chip.position.set(Math.cos(a) * 0.78, (i - 1) * 0.2, Math.sin(a) * 0.78); chip.rotation.set(0.5, a, 0.4); chip.scale.setScalar(0.26); gem.add(chip);
  }
  const halo = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), facing(new THREE.MeshBasicMaterial({ color: 0xffc94a, transparent: true, opacity: 0.2, depthWrite: false, blending: THREE.AdditiveBlending }), 'glow', GLOW_SOFT));
  halo.renderOrder = 6;
  echo.add(gem, halo); echo.name = 'echo'; echo.visible = false; scene.add(echo);
  // the same glow marks a fish that carries one
  const aura = new THREE.Mesh(halo.geometry, halo.material);
  aura.visible = false; aura.renderOrder = 6; scene.add(aura);

  // ---------- the ruins on the trench floor, and the jellylight over them ----------
  // They stand where the canyon runs out into the trench: the deepest water there is.
  const RZ = 206, RX = Math.sin(RZ * 0.035) * 14 - 1, RY = -floorDepth(RX, RZ);
  const ruins = new THREE.Group(); ruins.position.set(RX, RY, RZ); ruins.name = 'ruins'; scene.add(ruins);
  const stone = new THREE.MeshLambertMaterial({ color: 0x8d86ad, vertexColors: true, emissive: 0x4a3d7a, emissiveIntensity: 0.7 });   // dim stone: the headlamp is fierce down here
  const parts = [];
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2, h = i % 3 === 1 ? 2 + rand() * 1.5 : 5 + rand() * 2.5, r = 7.5;
    const foot = -floorDepth(RX + Math.cos(a) * r, RZ + Math.sin(a) * r) - RY;   // each column stands on the floor under it
    parts.push(...columnParts(h, i % 3 === 1, { pos: [Math.cos(a) * r, foot + h / 2 - 0.3, Math.sin(a) * r], rot: [(rand() - 0.5) * 0.12, 0, (rand() - 0.5) * 0.12] }));
    parts.push({ geo: turned([[0, -0.6], [0.84, -0.6], [0.9, -0.13], [0.9, 0.1], [0.83, 0.2], [0, 0.2]]), color: '#e3d4f2', pos: [Math.cos(a) * r, foot, Math.sin(a) * r] });
    if (h > 5 && i % 2 === 0) parts.push({ geo: roundBlock(5.6, 0.6, 1.1), color: '#d7c6ea', pos: [Math.cos(a + 0.35) * r * 0.94, foot + h - 0.2, Math.sin(a + 0.35) * r * 0.94], rot: [0, -a - 0.35 + Math.PI / 2, 0] });
  }
  parts.push({ geo: turned([[0, -1.2], [2.86, -1.2], [2.92, -0.24], [2.5, 0.27], [2.4, 0.35], [0, 0.35]], 36), color: '#d7c6ea', pos: [0, 0.2, 0] });
  parts.push({ geo: turned([[0, -0.35], [1.58, -0.35], [1.62, -0.26], [1.38, 0.28], [1.3, 0.35], [0, 0.35]], 28), color: '#efe4fa', pos: [0, 0.85, 0] });
  ruins.add(new THREE.Mesh(mergeColored(parts), stone));
  const rune = new THREE.MeshBasicMaterial({ color: 0xffd766, fog: false, transparent: true, opacity: 0.85 });
  for (const r of [3.6, 5.4]) { const t = new THREE.Mesh(new THREE.TorusGeometry(r, 0.06, 8, 72), rune); t.rotation.x = Math.PI / 2; t.position.y = 0.12; ruins.add(t); }

  // the shard: a jagged piece of dark crystal standing over the pedestal, a whole chapter cut into its faces
  const shard = new THREE.Group(); shard.name = 'shard';
  // it rests in the deepest hall of the Knotted Halls (js/cave.js), 47 m down: in from the throat on the high sand, or up
  // the old back way from the ruins. (Without that cave, over the ruins' pedestal as it once was.)
  const RUINS_AT = new THREE.Vector3(RX, RY + 3.7, RZ);
  const maze = (world.systems || []).find((m) => m.name === 'Knotted Halls'), mazeHall = maze && maze.rooms.find((r) => r.node === maze.named.SH);
  const SHARD_AT = RUINS_AT.clone();
  if (mazeHall) {   // over the middle of the hall's floor (and its dais, js/maze.js), two metres up
    let fy = mazeHall.pos.y;
    while (fy > mazeHall.pos.y - 12 && maze.airDist(mazeHall.pos.x, fy - 0.1, mazeHall.pos.z) < 0) fy -= 0.1;
    SHARD_AT.set(mazeHall.pos.x, Math.min(mazeHall.pos.y, fy + 3), mazeHall.pos.z);
  }
  const scriptMat = new THREE.MeshBasicMaterial({ map: scriptTexture(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, side: THREE.DoubleSide });
  {
    const outline = new THREE.Shape(SHARD.map(([x, y]) => new THREE.Vector2(x * SHARD_W, (y - 0.5) * SHARD_H)));
    const T = 0.28, B = 0.09;
    const body = new THREE.ExtrudeGeometry(outline, { depth: T, bevelEnabled: true, bevelThickness: B, bevelSize: 0.12, bevelSegments: 1, curveSegments: 1 }).translate(0, 0, -T / 2);
    const dark = facing(new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false }), 'shard', CRYSTAL_DARK);
    shard.add(new THREE.Mesh(body, dark));
    const face = new THREE.ShapeGeometry(outline), uv = face.attributes.uv, p = face.attributes.position;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) / SHARD_W + 0.5, p.getY(i) / SHARD_H + 0.5);
    for (const s of [1, -1]) { const m = new THREE.Mesh(face, scriptMat); m.position.z = s * (T / 2 + B + 0.012); if (s < 0) m.rotation.y = Math.PI; m.renderOrder = 6; shard.add(m); }
    for (let i = 0; i < 3; i++) {   // splinters that broke off with it
      const a = i * 2.2 + 0.6, chip = new THREE.Mesh(gem.geometry, dark);
      chip.position.set(Math.cos(a) * 1.5, -0.8 + i * 0.75, Math.sin(a) * 1.1); chip.rotation.set(a, a * 2, 0.6); chip.scale.set(0.6, 0.9, 0.36); shard.add(chip);
    }
    // a warm gold glow that breathes, so it reads as the prize and not as one more violet crystal in a violet hall
    const glow = new THREE.Mesh(halo.geometry, facing(new THREE.MeshBasicMaterial({ color: 0xffcf6a, transparent: true, opacity: 0.16, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }), 'glow', GLOW_SOFT));
    glow.scale.set(2.7, 3.2, 2.7); glow.renderOrder = 5; glow.name = 'shard glow'; shard.add(glow);
    shard.userData.glow = glow;
  }
  shard.position.copy(SHARD_AT); shard.rotation.z = 0.14; scene.add(shard);

  const bellGeo = mergeColored(bellParts());
  const tParts = [];
  for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.28, l = 2.2 + (i % 3) * 0.9, r = i % 2 ? 0.58 : 0.8; tParts.push({ geo: strand(Math.cos(a) * r, Math.sin(a) * r, l, 0.045, 0.16, i * 1.9) }); }
  for (let i = 0; i < 4; i++) { const a = (i / 4) * 6.28 + 0.4; tParts.push({ geo: strand(Math.cos(a) * 0.17, Math.sin(a) * 0.17, 1.7 + (i % 2) * 0.5, 0.1, 0.1, i * 2.3, 0.28, 15) }); }
  const tentGeo = mergeColored(tParts);
  const sway = { uSway: { value: 0 } };   // wall-clock seconds, for the drift of the tentacles only
  const JELLY_TINTS = [0x7df9ff, 0xff9df0, 0xb9a2ff, 0x9dffc4, 0xffe48a];
  const jellies = [];
  for (let i = 0; i < 16; i++) {
    const g = new THREE.Group();
    const col = JELLY_TINTS[i % JELLY_TINTS.length];
    const bell = new THREE.Mesh(bellGeo, facing(new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.5, depthWrite: false, fog: false, side: THREE.DoubleSide }), 'bell', BELL_GLASS));
    const tentMat = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.45, fog: false, depthWrite: false });
    tentMat.userData.uniforms = sway;
    const tent = new THREE.Mesh(tentGeo, facing(tentMat, 'tent', TENT_FADE, TENT_SWAY));
    if (!jellies.length) tent.onBeforeRender = () => { sway.uSway.value = (performance.now() / 1000) % 3600; };
    bell.renderOrder = 5; g.add(bell, tent);
    // seven keep close over the ruins; the rest are strung back up the canyon, a trail of lights down into the trench
    const near = i < 7, a = rand() * 6.28, s = near ? 1.6 + rand() * 2.2 : 1 + rand() * 1.6, r = near ? s + 6.5 + rand() * 13 : 0;
    const cz = near ? RZ : RZ - 22 - (i - 7) * 11 - rand() * 6;
    const x = near ? RX + Math.cos(a) * r : Math.sin(cz * 0.035) * 14 + (rand() - 0.5) * 22, z = near ? RZ + Math.sin(a) * r : cz;
    const fd = floorDepth(x, z);
    if (fd < 40) continue;
    // the near ones hang low: their tentacles all but sweep the floor, and the way in is under or between them
    const y = -(fd - 5 - s * 2.6 - rand() * (near ? 8 : 16));
    if (world.solidDist(v.set(x, y, z)) < s + 3) continue;
    g.userData = { x, z, y, s, ph: rand() * 6.28 };
    g.scale.setScalar(s); scene.add(g); jellies.push(g);
  }

  // ---------- the ghost: the Shardbearer himself, in gold light, showing which way he went ----------
  const ghost = (() => {
    const pg = createPenguin();
    pg.setOutfit('none');   // no mask, no tank: he dived on a single breath
    for (const c of [...pg.root.children]) if (c !== pg.body) pg.root.remove(c);   // and no lamp
    const skin = facing(new THREE.MeshBasicMaterial({ color: 0xffbe2e, transparent: true, opacity: 0, depthWrite: false, fog: false }), 'ghost', GHOST_SKIN);
    const eyes = new THREE.MeshBasicMaterial({ color: 0xfff6d8, transparent: true, opacity: 0, depthWrite: false, fog: false });   // two pale lights where the eyes were
    pg.root.traverse((o) => { if (o.isMesh) { const pupil = o.material.color && o.material.color.getHex() === 0x10131f; o.material = pupil ? eyes : skin; o.renderOrder = pupil ? 7 : 6; } });
    const glow = new THREE.Mesh(halo.geometry, facing(new THREE.MeshBasicMaterial({ color: 0xffc94a, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }), 'glow', GLOW_SOFT));
    glow.scale.set(1.15, 1.05, 1.3); glow.renderOrder = 5; pg.root.add(glow);
    pg.root.scale.setScalar(1.15); pg.root.visible = false; pg.root.name = 'ghost'; scene.add(pg.root);
    const LOOK = 1.4, SWIM = 4.2, FADE = 1.3, SPEED = 7.2;
    const pos = new THREE.Vector3(), dir = new THREE.Vector3(0, 0, 1), want = new THREE.Vector3(), e = new THREE.Euler(0, 0, 0, 'YXZ');
    let on = false, t = 0, endAt = 0, pts = [], i = 0, speed = 0, wait = 0, pending = null;
    function show(from, P, way) {
      on = true; t = 0; endAt = LOOK + SWIM; pts = way; i = 0; speed = 0;
      pos.copy(from); ghostFrom.copy(from);
      dir.subVectors(P.pos, pos).setY(0); if (dir.lengthSq() < 0.01) dir.set(-P.fwd.x, 0, -P.fwd.z); dir.normalize();
      pg.root.visible = true;
      fx.spark(pos, 16, GOLD, 3.2);
      audio.ghost?.();
    }
    return {
      get on() { return on || !!pending; }, get visible() { return on; }, pos, dir,
      get opacity() { return skin.opacity; },
      // appear where `place()` says (after `delay` seconds), look at the diver, then swim the way `way()` gives
      launch(place, way, delay = 0) { pending = { place, way }; wait = delay; },
      stop() { on = false; pending = null; pg.root.visible = false; },
      update(dt, P) {
        if (pending) { wait -= dt; if (wait <= 0) { const q = pending; pending = null; const from = q.place(); ghostFrom.copy(from); show(from, P, q.way()); } }   // (the way is worked out from where he appears)
        if (!on) return;
        t += dt;
        if (t < LOOK) {
          want.subVectors(P.pos, pos); want.y *= 0.5;
          pos.y += Math.sin(t * 4.5) * 0.25 * dt;
        } else {
          while (i < pts.length - 1 && pos.distanceTo(pts[i]) < 2.4) i++;
          want.subVectors(pts[i], pos);
          const left = want.length();
          // a heading, not an escort: he is gone long before he gets there
          // (called close to the echo: he slows and lingers over it a moment, so there is something to see)
          if (i === pts.length - 1 && left < 9) endAt = Math.min(endAt, Math.max(t + FADE * 0.8, LOOK + 2.4));
          const top = i === pts.length - 1 ? clamp(left * 1.4, 1.5, SPEED) : SPEED;
          speed += (top - speed) * damp1(3, dt);
        }
        if (want.lengthSq() > 1e-4) dir.lerp(want.normalize(), damp1(t < LOOK ? 7 : 4.5, dt)).normalize();
        if (speed > 0) {
          pos.addScaledVector(dir, speed * dt);
          if (!world.inCave(pos, 1.5)) pos.y = clamp(pos.y, -floorDepth(pos.x, pos.z) + 1.3, -0.9);
          world.solids.push(pos, 0.7);
          if (Math.random() < 0.7) fx.spark(v.copy(pos).addScaledVector(dir, -0.9), 1, GOLD, 0.9);
        }
        const k = clamp(t / 0.5, 0, 1) * clamp((endAt - t) / FADE, 0, 1), shimmer = 0.88 + 0.12 * Math.sin(t * 9);
        skin.opacity = 0.95 * k * shimmer; eyes.opacity = 0.95 * k; glow.material.opacity = 0.3 * k;
        pg.root.position.copy(pos);
        e.set(-Math.asin(clamp(dir.y, -1, 1)), Math.atan2(dir.x, dir.z), 0);
        pg.root.quaternion.setFromEuler(e);
        pg.update(dt, { speed: t < LOOK ? 0.6 : speed, turn: 0 });
        if (t >= endAt) { on = false; pg.root.visible = false; }
      },
    };
  })();

  // ---------- which way: through open water, or along the passages of a cave ----------
  // the shortest way through a cave's passages from one of its nodes to the first that `goal` accepts
  function route(mass, from, goal) {
    const dist = new Map([[from, 0]]), prev = new Map(), open = [from];
    let end = null;
    while (open.length) {
      let bi = 0;
      for (let i = 1; i < open.length; i++) if (dist.get(open[i]) < dist.get(open[bi])) bi = i;
      const n = open.splice(bi, 1)[0];
      if (goal(n)) { end = n; break; }
      for (const m of n.links) {
        const d = dist.get(n) + n.p.distanceTo(m.p);
        if (!dist.has(m)) open.push(m); else if (d >= dist.get(m)) continue;
        dist.set(m, d); prev.set(m, n);
      }
    }
    const out = [];
    for (let n = end; n; n = prev.get(n)) out.unshift(n);
    return out;
  }
  // The points to swim through, from `from`, toward what the current riddle hides.
  function guide(from) {
    const pts = [], fm = world.inCave(from, 1.2);
    if (fm) {
      let start = fm.nodes[0], bd = Infinity;
      for (const n of fm.nodes) { const d = n.p.distanceToSquared(from); if (d < bd) { bd = d; start = n; } }
      const same = fm === targetMass;
      const path = route(fm, start, same ? (n) => n === targetNode : (n) => fm.mouths.some((mo) => mo.node === n));
      const last = path[path.length - 1];
      if (path.length > 1 && from.distanceTo(path[1].p) < path[0].p.distanceTo(path[1].p) + 0.5) path.shift();   // not back to a bend already passed
      for (const n of path) pts.push(n.p.clone());
      const mo = same ? null : fm.mouths.find((q) => q.node === last);
      if (mo) pts.push(mo.pos.clone().addScaledVector(mo.dir, 9).setY(mo.pos.y + 3));
    } else if (targetMass) {
      // to the mouth the riddle speaks of, unless another is right here
      let mo = targetMass.mouths[0];
      for (const q of targetMass.mouths) if (q.pos.distanceTo(from) < 25 && q.pos.distanceTo(from) < mo.pos.distanceTo(from)) mo = q;
      pts.push(mo.pos.clone().addScaledVector(mo.dir, 6));
      for (const n of route(targetMass, mo.node, (n) => n === targetNode)) pts.push(n.p.clone());
    }
    pts.push(questFish ? questFish.pos.clone() : target.clone());
    return pts;
  }
  // a clear spot just ahead of the diver, where the view is
  function ahead(P) {
    // (to one side: straight ahead, the diver's own back would hide him)
    const sx = Math.cos(P.yaw), sz = -Math.sin(P.yaw), flip = Math.random() < 0.5 ? 1 : -1;
    for (const [far, side, up] of [[4.6, 1.9, 0.9], [4.6, -1.9, 0.9], [3.4, 1.5, 0.7], [3.4, -1.5, 0.7], [2.6, 0, 1.3], [2, 0, 0.3], [-3, 0, 0.4]]) {
      v2.copy(P.pos).addScaledVector(P.fwd, far); v2.x += sx * side * flip; v2.z += sz * side * flip; v2.y += up;
      if (!world.inCave(v2, 0)) v2.y = Math.min(v2.y, -1.1);   // near the surface: beside the diver, not above the water
      if (clear(v2, 0.8) && world.solids.clearTo(P.pos, v2, 0.5) >= 1) return v2;
    }
    return v2.copy(P.pos);
  }
  // the ghost again, from just ahead of the diver
  // The ghost answers a call only three times for each echo; after that the diver searches alone.
  const HINTS = 3;
  let hintsUsed = 0, hintStep = 0;
  const hintsLeft = () => (hintStep === step ? Math.max(0, HINTS - hintsUsed) : HINTS);
  function replay(P) {
    if (!active || done || ghost.on || target.y > 1e5) return false;
    if (hintStep !== step) { hintStep = step; hintsUsed = 0; }
    if (hintsUsed >= HINTS) return false;
    hintsUsed++; hooks.save();
    ghost.launch(() => ahead(P), () => guide(ghostFrom));
    return true;
  }
  const hintLine = (n) => (n > 0 ? ` (Ghost hints left for this echo: ${n}.)` : ' (The ghost has faded for this echo. You are on your own now.)');

  // ---------- words on screen ----------
  function say(title, text, seconds = 0) {   // 0: stays until closed
    el.cardTitle.textContent = title; el.cardText.textContent = text;
    el.card.classList.remove('hidden'); el.card.classList.remove('in'); void el.card.offsetWidth; el.card.classList.add('in');
    document.getElementById('story-ghost').classList.add('hidden');
    cardT = seconds;
  }
  const riddle = () => STEPS[step].intro.replace('{room}', hint);
  document.getElementById('story-x').addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); cardT = 0; el.card.classList.add('hidden'); });
  // "?" only reads the clue: free, as often as you like. Calling the ghost is a separate, deliberate tap.
  const ghostBtn = document.getElementById('story-ghost');
  function clueText() {
    const hs = STEPS[step].hints;
    let k = Math.min(hintsUsed, 3) - 1;
    if (hs && maze && world.inCave(hooks.player.pos, 1) === maze) k = hs.length - 1;   // already inside: the line about the forks
    const extra = hs && hintStep === step && hintsUsed > 0 ? ' ' + hs[k] : '';
    return riddle() + extra;
  }
  function showGhostBtn(on) {
    const n = hintsLeft(), can = on && active && !done && STEPS[step] && n > 0 && !ghost.on && target.y < 1e5;
    ghostBtn.classList.toggle('hidden', !can);
    if (can) ghostBtn.textContent = `Call the ghost (${n} left)`;
  }
  function readClue() {
    say(`Echo ${step + 1} of ${STEPS.length}: ${STEPS[step].title}`, clueText() + (hintsLeft() > 0 ? '' : hintLine(0)));
    showGhostBtn(true);
  }
  el.quest.addEventListener('pointerdown', (e) => {
    e.preventDefault(); e.stopPropagation();
    if (!el.card.classList.contains('hidden')) { el.card.classList.add('hidden'); return; }
    if (done) { say('Take the shard to Old Brinewick', 'Old Brinewick, back at the Berg, might know how to read it. And maybe where you should dive next.'); showGhostBtn(false); }
    else if (active && STEPS[step]) { introT = 0; readClue(); }
  });
  ghostBtn.addEventListener('pointerdown', (e) => {
    e.preventDefault(); e.stopPropagation();
    if (!active || done || !STEPS[step] || ghostBtn.classList.contains('hidden') || ghost.on) return;   // (a stray tap while he is out spends nothing)
    const showed = replay(hooks.player);
    say(`Echo ${step + 1} of ${STEPS.length}: ${STEPS[step].title}`, clueText() + (showed ? ' Follow the ghost.' : '') + hintLine(hintsLeft()));
    showGhostBtn(false);
    cardT = showed ? 6 : 0;
  });
  const pick = (list) => list[Math.floor(Math.random() * list.length)];
  function showQuest() {
    if (done) { el.quest.innerHTML = '<b>Chapter two unlocked</b> &middot; take the shard to Old Brinewick'; return; }
    el.quest.innerHTML = `<b>Echo ${step + 1} of ${STEPS.length}</b> &middot; ${STEPS[step].goal}`;
  }

  // Put the current echo somewhere it can be reached. `quiet`: its riddle is read out a little later.
  function setup(quiet = false) {
    if (questFish && !questFish.dead) fish.catchFish(questFish);
    questFish = null; revealed = false; echo.visible = false; aura.visible = false; targetMass = null; targetNode = null; hint = ''; where = null;
    shard.visible = !done;
    if (done) { showQuest(); return; }
    const s = STEPS[step];
    if (step === 0) {
      // under a floe a little way from the start, or under one of the three ice flats over the reef
      const spots = [];
      for (const c of world.colliders) {
        if (!(c.kind === 'floe' && Math.hypot(c.x, c.z - 16) > 20) && !(c.kind === 'flat' && floorDepth(c.x, c.z) < 30)) continue;
        if (Math.hypot(c.x, c.z - 16) > 60) continue;   // the opening clue stays a short swim from the start
        for (let k = 0; k < 6; k++) {
          const a = Math.random() * 6.28, r = c.r * 0.4 * Math.random();
          v.set(c.x + Math.cos(a) * r, Math.min(c.bottom - 1.4, -1.6), c.z + Math.sin(a) * r);
          if (clear(v, 0.9) && v.y > -floorDepth(v.x, v.z) + 1.6) { spots.push({ at: v.clone(), kind: c.kind }); break; }
        }
      }
      const f = spots.length ? pick(spots) : { at: new THREE.Vector3(0, -3.6, 0), kind: 'floe' };
      target.copy(f.at); echo.position.copy(target); echo.visible = true; where = 'under an ice ' + f.kind;
    }
    if (step === 1) {
      let p = findSpot(0, 12.5);
      for (let k = 0; k < 10; k++) { const q = findSpot((Math.random() - 0.5) * 1.2, 12.5); if (clear(v.set(q.x, -10, q.z), 2.5)) { p = q; break; } }
      questFish = fish.spawnQuest('lantern', p.x, 10, p.z, [8, 11.2]);
      target.copy(questFish.pos); where = 'a Lantern Skip';
    }
    if (step === 2) {
      // one stand in one of the kelp forests that reach down into the twilight
      const byForest = (world.forests || []).map((f) => ({ f, spots: world.kelpSpots.filter((k) => {
        const fd = floorDepth(k.x, k.z);
        return fd >= 18 && fd <= 32 && Math.hypot(k.x - f.x, k.z - f.z) < f.r * 0.85 && clear(v.set(k.x, -fd + 3, k.z), 0.7);
      }) })).filter((o) => o.spots.length);
      let p, name = 'the kelp';
      if (byForest.length) { const o = pick(byForest); p = pick(o.spots); name = o.f.name; }
      else { const ok = world.kelpSpots.filter((k) => { const fd = floorDepth(k.x, k.z); return fd >= 17 && fd <= 30; }); p = ok.length ? pick(ok) : findSpot(-0.6, 20); }
      target.set(p.x, -floorDepth(p.x, p.z) + 3, p.z); echo.position.copy(target); where = name;
    }
    if (step === 3) {
      // deep in the caverns under the reef: one of three rooms, none of them near the mouth
      const cave = world.caves.find((c) => c.kind === 'system' && c.name === 'Moonpool Caverns') || world.caves.find((c) => c.kind === 'system');
      const rooms = cave ? CAVE_ROOMS.map(([name, text]) => ({ room: cave.rooms.find((r) => r.name === name), text })).filter((o) => o.room) : [];
      if (rooms.length) {
        const o = pick(rooms), m = cave.mass;
        target.copy(o.room.pos);
        for (const up of [1.8, 2.4, 1.3, 3]) { v.copy(o.room.floor || o.room.pos); v.y += up; if (m.airDist(v.x, v.y, v.z) < -1) { target.copy(v); break; } }
        targetMass = m; targetNode = (m.rooms.find((r) => r.name === o.room.name) || {}).node || null; hint = o.text; where = o.room.name;
      } else {   // no caverns in this sea: out on the dark slope instead
        const p = findSpot((Math.random() - 0.5) * 2.4, 45, 60);
        target.set(p.x, -floorDepth(p.x, p.z) + 3, p.z); hint = 'on the dark slope'; where = 'the dark slope';
      }
      echo.position.copy(target); echo.visible = true;
    }
    if (step === 4) {
      target.copy(SHARD_AT); where = mazeHall ? mazeHall.name : 'the ruins';
      if (mazeHall) { targetMass = maze; targetNode = mazeHall.node; }
    }
    if (quiet) introT = 7.2; else if (s.intro && step > 0) { say(s.title, riddle()); showGhostBtn(true); }
    showQuest();
  }

  function collect(at) {
    const s = STEPS[step], P = hooks.player;
    fx.spark(at, 30, GOLD, 7); fx.burst(at, GOLD);
    audio.bigCatch();
    hooks.addScore(ECHO_POINTS);
    hud.toast(`Memory echo! +${ECHO_POINTS}`, 'big');
    step++;
    say(`Echo ${step} of ${STEPS.length}`, '“' + s.found + '”', 7);
    el.quest.classList.remove('near');
    const spot = at.clone();
    questFish = null;   // caught: it is already gone
    setup(true);
    hooks.save();
    // he shows himself where the echo was, a little way off from the diver, and swims on toward the next
    ghost.launch(() => {
      const d = v.subVectors(spot, P.pos).length(), front = v.dot(P.fwd);
      return d > 2.6 && d < 8 && front > d * 0.5 && clear(spot, 0.7) ? spot : ahead(P);   // (or just ahead, once the diver has swum through it)
    }, () => guide(ghostFrom), 0.45);
  }
  function finish(P) {
    done = true; step = STEPS.length - 1; echo.visible = false; shard.visible = false; ghost.stop(); introT = 0;
    fx.spark(SHARD_AT, 44, 0xc9a0ff, 8); fx.spark(SHARD_AT, 26, GOLD, 6);
    audio.bigCatch(); audio.ghost?.();
    hooks.addScore(ECHO_POINTS);
    hud.toast('The shard! <small>A whole chapter, in a script you can\'t read</small>', 'big');
    el.quest.classList.remove('near');
    hooks.save(); showQuest();
    endT = 1.8;
  }
  function showEnding() {
    const shells = Number(hooks.shells?.()) || 0;
    el.endQuote.textContent = '“' + STEPS[STEPS.length - 1].found + '”';
    el.endStats.innerHTML = `<span>Echoes found: <b>${STEPS.length} of ${STEPS.length}</b></span><span>Shells found: <b>${shells.toLocaleString('en-US')}</b></span>`;
    drawShardArt(el.art);
    el.card.classList.add('hidden'); cardT = 0;
    el.end.classList.remove('hidden'); hooks.pause(true);
  }
  document.getElementById('ending-close').addEventListener('click', () => { el.end.classList.add('hidden'); hooks.pause(false); });

  return {
    get step() { return step; }, get done() { return done; },
    get target() { return target; },
    get where() { return where; },                      // for tests: the place the current echo was put
    get ghost() { return ghost; },
    get ruins() { return RUINS_AT; },                   // over the ruins' pedestal on the trench floor (the back way in)
    get shardAt() { return SHARD_AT; },
    guide, replay,
    steps: STEPS.length,
    load(s) { if (s && Number.isInteger(s.step)) { step = clamp(s.step, 0, STEPS.length); hintStep = step; hintsUsed = clamp(s.hints | 0, 0, HINTS); done = step >= STEPS.length || !!s.done; if (done) step = STEPS.length - 1; } },
    saveState() { return { step: done ? STEPS.length : step, done, hints: hintStep === step ? hintsUsed : 0 }; },
    get hintsLeft() { return hintsLeft(); },
    restart() { hintsUsed = 0; hintStep = 0; step = 0; done = false; introT = 0; endT = 0; ghost.stop(); if (active) setup(); else shard.visible = true; },
    begin() {
      active = true; introT = 0; endT = 0; ghost.stop(); questFish = null; setup();
      if (step === 0 && !done) {
        say('The legend of PNW.X', riddle());
        // his ghost shows the way once, right at the start
        const P = hooks.player;
        ghost.launch(() => ahead(P), () => guide(ghostFrom), 1.6);
      }
    },
    onCatch(f) { if (active && !done && f.quest && f === questFish) collect(f.pos); },
    onRing(point) {
      if (active && !done && step === 2 && !revealed && point.distanceTo(target) < 5) {
        revealed = true; echo.visible = true; fx.spark(target, 18, GOLD, 5); audio.stare();
        hud.toast('Something shook loose. Grab it!');
      }
    },
    update(dt, P, camera) {
      time += dt;
      for (const g of jellies) {
        const u = g.userData, pulse = Math.sin(time * 1.3 + u.ph);
        g.position.set(u.x + Math.sin(time * 0.11 + u.ph) * 3, u.y + Math.sin(time * 0.4 + u.ph) * 1.4, u.z + Math.cos(time * 0.09 + u.ph) * 3);
        g.scale.set(u.s * (1 + pulse * 0.08), u.s * (1 - pulse * 0.1), u.s * (1 + pulse * 0.08));
        if (active) {   // the bell and the trailing tentacles sting
          const dx = P.pos.x - g.position.x, dz = P.pos.z - g.position.z, dy = P.pos.y - g.position.y;
          if (dx * dx + dz * dz < (u.s * 0.95 + 0.4) ** 2 && dy < u.s * 0.7 && dy > -u.s * 3.4) hooks.sting(g.position);
        }
      }
      rune.opacity = 0.6 + Math.sin(time * 1.5) * 0.25;
      if (shard.visible) {
        shard.rotation.y = time * 0.45; shard.position.y = SHARD_AT.y + Math.sin(time * 0.9) * 0.16;
        scriptMat.opacity = 0.78 + Math.sin(time * 2.1) * 0.22;
        const g = shard.userData.glow, beat = 0.5 + 0.5 * Math.sin(time * 2.4);
        g.material.opacity = 0.12 + 0.16 * beat; g.scale.set(2.6 + beat * 0.5, 3.1 + beat * 0.6, 2.6 + beat * 0.5);
        // gold motes rising off it while the diver is near enough to see (the fx pool: nothing new is drawn)
        if (active && !done && step === 4 && Math.random() < 0.35 && P.pos.distanceToSquared(SHARD_AT) < 30 * 30) {
          v.set(SHARD_AT.x + (Math.random() - 0.5) * 1.6, shard.position.y - 1 + Math.random() * 2.4, SHARD_AT.z + (Math.random() - 0.5) * 1.6);
          fx.spark(v, 1, GOLD, 1.3);
        }
      }
      if (cardT > 0) { cardT -= dt; if (cardT <= 0) el.card.classList.add('hidden'); }
      if (!active) return;
      ghost.update(dt, P);
      if (endT > 0) { endT -= dt; if (endT <= 0) showEnding(); }
      { const n = done ? '' : String(hintsLeft()); if (el.quest.dataset.hints !== n) el.quest.dataset.hints = n; }
      if (done) { el.quest.classList.remove('near'); return; }
      if (introT > 0) { introT -= dt; if (introT <= 0) { say(STEPS[step].title, riddle()); showGhostBtn(true); } }
      if (questFish) {
        if (questFish.dead) { questFish = null; setup(); return; }
        target.copy(questFish.pos);
        aura.visible = true; aura.position.copy(target);
        aura.scale.setScalar(questFish.sp.size * (0.9 + Math.sin(time * 5) * 0.1));
        if (Math.random() < 0.3) fx.spark(target, 1, GOLD, 1.4);   // a gold trail, so it can be picked out of a school
      }
      if (echo.visible) {
        gem.rotation.y += dt * 1.8; echo.position.y = target.y + Math.sin(time * 2) * 0.25;
        halo.scale.setScalar(1.1 + Math.sin(time * 3) * 0.2);
        if (Math.random() < 0.15) fx.spark(echo.position, 1, GOLD, 1.2);
      }
      const d = P.pos.distanceTo(target);
      // hidden things: they only show up close, and nothing on screen points at them
      const seeR = questFish ? 34 : SEE;   // a fish that carries an echo shows from further off: it moves
      const see = clamp((seeR - d) / 6, 0, 1);
      gem.material.opacity = see; halo.material.opacity = 0.2 * see;
      if (step === 2 && !revealed && d < SEE * 2 && Math.random() < 0.6) {
        v.set(target.x + (Math.random() - 0.5) * 2.4, target.y - 2 + Math.random() * 8, target.z + (Math.random() - 0.5) * 2.4);
        fx.spark(v, 2, GOLD, 1.5);
      }
      el.quest.classList.toggle('near', d < (questFish ? 18 : 9));
      if (P.floatUp) return;   // out of air and drifting up: nothing is picked up on the way (the diver has to swim to it)
      if ((step === 0 || step === 3) && d < 2.6) collect(target.clone());
      else if (step === 2 && revealed && d < 2.6) collect(target.clone());
      else if (step === 4 && d < SHARD_REACH) finish(P);
    },
  };
}

// For a sea with no chapter of its own yet (the Rime Coast): jellyfish drawn exactly as the reef's are.
// make(colour, size) returns a group; update() keeps their tentacles drifting (call it once a frame).
export function jellyKit() {
  const bellGeo = mergeColored(bellParts());
  const tParts = [];
  for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.28, l = 2.2 + (i % 3) * 0.9, r = i % 2 ? 0.58 : 0.8; tParts.push({ geo: strand(Math.cos(a) * r, Math.sin(a) * r, l, 0.045, 0.16, i * 1.9) }); }
  for (let i = 0; i < 4; i++) { const a = (i / 4) * 6.28 + 0.4; tParts.push({ geo: strand(Math.cos(a) * 0.17, Math.sin(a) * 0.17, 1.7 + (i % 2) * 0.5, 0.1, 0.1, i * 2.3, 0.28, 15) }); }
  const tentGeo = mergeColored(tParts);
  const sway = { uSway: { value: 0 } };
  return {
    tints: [0x7df9ff, 0xff9df0, 0xb9a2ff, 0x9dffc4, 0xffe48a],
    make(col) {
      const g = new THREE.Group();
      const bell = new THREE.Mesh(bellGeo, facing(new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.5, depthWrite: false, fog: false, side: THREE.DoubleSide }), 'bell', BELL_GLASS));
      const tentMat = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.45, fog: false, depthWrite: false });
      tentMat.userData.uniforms = sway;
      const tent = new THREE.Mesh(tentGeo, facing(tentMat, 'tent', TENT_FADE, TENT_SWAY));
      bell.renderOrder = 5; g.add(bell, tent);
      return g;
    },
    update() { sway.uSway.value = (performance.now() / 1000) % 3600; },
  };
}
