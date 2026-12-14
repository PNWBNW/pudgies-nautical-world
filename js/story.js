// Chapter one of the campaign: following the echoes of a legend down the reef.
import * as THREE from '../vendor/three.module.min.js';
import { clamp, mulberry32, mergeColored } from './util.js';
import { floorDepth } from './world.js';

export const CHAPTERS = [
  { name: 'The Jellylight Forest', line: 'Where the shard lay buried.' },
  { name: 'The Polar Bear Flattes', line: 'Slip past the Sentinels of the North.' },
  { name: 'The Ice Shoals', line: 'Outrun the Sea Lion Storm. Earn a ride from Orca Rex.' },
  { name: 'The Sky Current', line: 'Take the jellyfish reins with the Sky Seals.' },
  { name: 'The Hall of Memories', line: 'The Crayfish Queen and the Merkle Tree.' },
];
const ECHO_POINTS = 200;
const SEE = 16;   // metres at which a hidden echo starts to show

const STEPS = [
  { title: 'A flicker in the shallows', goal: 'Search under the ice',
    intro: 'They tell of PNW.X, the Shardbearer, who swam alone into the deep and carried a Merkle Memory Shard out of this forest. Myth, or real? His first echo hides in the shadow under one of the ice floes. Nothing points the way: look for a gold glint.',
    found: 'Before dawn, a small figure slipped beneath the ice shelf on a single breath.' },
  { title: "The Lantern's secret", goal: 'One Lantern Skip glints gold',
    intro: 'A Lantern Skip swallowed the next echo. Swim straight out from where you dived in, to where the sand starts to fall away about ten metres down. One Lantern Skip there trails gold sparks. DASH to catch it.',
    found: 'He was swift. Even the Sentinels of the North could not catch him.' },
  { title: 'A whisper in the kelp', goal: 'Find the humming kelp', deep: true,
    intro: 'Something hums inside one stand of kelp, about twenty metres down. Gold motes rise from the right one. A BUBBLE ring will shake the echo loose.',
    found: 'He swam until the pressure hummed in his ears.' },
  { title: "The Moon's keeping", goal: 'Find the old Moon Grouper', deep: true,
    intro: 'An old Moon Grouper keeps an echo close, out on the dark slope around forty metres. It glints gold up close. Three good dashes will win it.',
    found: 'And there it was. Great jellyfish drifting like cathedrals, glowing in the midnight blue.' },
  { title: 'The hollow', goal: 'Find what the jellyfish guard', deep: true,
    intro: 'The echoes agree: something old stands on the trench floor, where the jellyfish gather thickest. Mind the tentacles.' },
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

export function createStory(scene, world, fish, fx, audio, hud, hooks) {
  const el = { quest: document.getElementById('quest'), goal: document.getElementById('goal'), goalDist: document.getElementById('goal-dist'),
    card: document.getElementById('story'), cardTitle: document.getElementById('story-title'), cardText: document.getElementById('story-text'),
    end: document.getElementById('ending'), chapters: document.getElementById('chapters') };
  const rand = mulberry32(77);
  let step = 0, active = false, done = false, cardT = 0, questFish = null, revealed = false, time = 0;
  const target = new THREE.Vector3();
  const v = new THREE.Vector3();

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

  // ---------- the ruins and the jellylight ----------
  const RZ = 118, RX = Math.sin(RZ * 0.035) * 14, RY = -floorDepth(RX, RZ);
  const ruins = new THREE.Group(); ruins.position.set(RX, RY, RZ); scene.add(ruins);
  const stone = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x4a3d7a, emissiveIntensity: 0.55 });
  const parts = [];
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2, h = i % 3 === 1 ? 2 + rand() * 1.5 : 5 + rand() * 2.5, r = 7.5;
    parts.push(...columnParts(h, i % 3 === 1, { pos: [Math.cos(a) * r, h / 2 - 0.3, Math.sin(a) * r], rot: [(rand() - 0.5) * 0.12, 0, (rand() - 0.5) * 0.12] }));
    parts.push({ geo: turned([[0, -0.2], [0.84, -0.2], [0.9, -0.13], [0.9, 0.1], [0.83, 0.2], [0, 0.2]]), color: '#e3d4f2', pos: [Math.cos(a) * r, 0, Math.sin(a) * r] });
    if (h > 5 && i % 2 === 0) parts.push({ geo: roundBlock(5.6, 0.6, 1.1), color: '#d7c6ea', pos: [Math.cos(a + 0.35) * r * 0.94, h - 0.2, Math.sin(a + 0.35) * r * 0.94], rot: [0, -a - 0.35 + Math.PI / 2, 0] });
  }
  parts.push({ geo: turned([[0, -0.35], [2.86, -0.35], [2.92, -0.24], [2.5, 0.27], [2.4, 0.35], [0, 0.35]], 36), color: '#d7c6ea', pos: [0, 0.2, 0] });
  parts.push({ geo: turned([[0, -0.35], [1.58, -0.35], [1.62, -0.26], [1.38, 0.28], [1.3, 0.35], [0, 0.35]], 28), color: '#efe4fa', pos: [0, 0.85, 0] });
  ruins.add(new THREE.Mesh(mergeColored(parts), stone));
  const rune = new THREE.MeshBasicMaterial({ color: 0xffd766, fog: false, transparent: true, opacity: 0.85 });
  for (const r of [3.6, 5.4]) { const t = new THREE.Mesh(new THREE.TorusGeometry(r, 0.06, 8, 72), rune); t.rotation.x = Math.PI / 2; t.position.y = 0.12; ruins.add(t); }
  const hollow = new THREE.Mesh(new THREE.SphereGeometry(0.5, 20, 12), new THREE.MeshBasicMaterial({ color: 0x1a1030 }));
  hollow.scale.set(0.7, 0.3, 0.7); hollow.position.y = 1.2; ruins.add(hollow);
  const HOLLOW = new THREE.Vector3(RX, RY + 2.2, RZ);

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
    const near = i < 7, a = rand() * 6.28, r = near ? 5 + rand() * 16 : 25 + rand() * 60;
    const x = RX + Math.cos(a) * r, z = RZ + Math.sin(a) * r * (near ? 1 : 0.8) - (near ? 0 : 25);
    const fd = floorDepth(x, z);
    if (fd < 26) continue;
    const s = near ? 1.6 + rand() * 2.2 : 1 + rand() * 1.6;
    g.userData = { x, z, y: -clamp(fd - 9 - rand() * 14, 22, 42), s, ph: rand() * 6.28 };
    g.scale.setScalar(s); scene.add(g); jellies.push(g);
  }

  // ---------- words on screen ----------
  function say(title, text, seconds = 0) {   // 0: stays until closed
    el.cardTitle.textContent = title; el.cardText.textContent = text;
    el.card.classList.remove('hidden'); el.card.classList.remove('in'); void el.card.offsetWidth; el.card.classList.add('in');
    cardT = seconds;
  }
  document.getElementById('story-x').addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); cardT = 0; el.card.classList.add('hidden'); });
  el.quest.addEventListener('pointerdown', (e) => {
    e.preventDefault(); e.stopPropagation();
    if (!el.card.classList.contains('hidden')) { el.card.classList.add('hidden'); return; }
    if (active && !done && STEPS[step]) say(`Echo ${step + 1} of ${STEPS.length}: ${STEPS[step].title}`, STEPS[step].intro);
    else if (done) say('Chapter one complete', 'PNW.X was real. Explore freely: the journal still has fish to find.');
  });
  const pick = (list) => list[Math.floor(Math.random() * list.length)];
  function showQuest() {
    if (done) { el.quest.innerHTML = '<b>Chapter one complete</b> &middot; explore freely'; return; }
    el.quest.innerHTML = `<b>Echo ${step + 1} of ${STEPS.length}</b> &middot; ${STEPS[step].goal}`;
  }

  function setup() {
    questFish = null; revealed = false; echo.visible = false; aura.visible = false;
    if (done) { showQuest(); return; }
    const s = STEPS[step];
    if (step === 0) {
      const floes = world.colliders.filter((c) => c.kind === 'floe' && Math.hypot(c.x, c.z - 16) > 28 && floorDepth(c.x, c.z) > 6);
      const f = floes.length ? pick(floes) : { x: 0, z: 34, bottom: -2 };
      target.set(f.x, Math.min(f.bottom - 1.4, -1.6), f.z); echo.position.copy(target); echo.visible = true;
    }
    if (step === 1) { const p = findSpot((Math.random() - 0.5) * 1.2, 12.5); questFish = fish.spawnQuest('lantern', p.x, 10, p.z, [8, 11.2]); }
    if (step === 2) {
      const ok = world.kelpSpots.filter((k) => { const fd = floorDepth(k.x, k.z); return fd >= 17 && fd <= 26; });
      const p = ok.length ? pick(ok) : findSpot(-0.6, 20);
      target.set(p.x, -floorDepth(p.x, p.z) + 3, p.z); echo.position.copy(target);
    }
    if (step === 3) { const p = findSpot((Math.random() - 0.5) * 2.4, 45, 60); questFish = fish.spawnQuest('grouper', p.x, 40, p.z); }
    if (step === 4) target.copy(HOLLOW);
    if (s.intro && step > 0) say(s.title, s.intro);
    showQuest();
  }

  function collect(at) {
    const s = STEPS[step];
    fx.spark(at, 30, 0xffd766, 7); fx.burst(at, 0xffd766);
    audio.bigCatch();
    hooks.addScore(ECHO_POINTS);
    hud.toast(`Memory echo! +${ECHO_POINTS}`, 'big');
    step++;
    if (step >= STEPS.length) { finish(); return; }
    say(`Echo ${step} of ${STEPS.length}`, '“' + s.found + '”', 7);
    el.quest.classList.remove('near');
    hooks.save();
    setTimeout(() => { if (active && !done) setup(); }, 7200);
    echo.visible = false; aura.visible = false; questFish = null; el.quest.innerHTML = `<b>Echo ${step} of ${STEPS.length} found</b>`;
    target.set(0, 1e6, 0);
  }
  function finish() {
    done = true; echo.visible = false; hooks.save(); showQuest();
    el.chapters.innerHTML = CHAPTERS.map((c, i) => `<li class="${i === 0 ? 'done' : ''}"><b>${i + 1}. ${c.name}</b><span>${i === 0 ? 'Complete' : c.line}</span></li>`).join('');
    setTimeout(() => { el.end.classList.remove('hidden'); hooks.pause(true); }, 1800);
  }
  document.getElementById('ending-close').addEventListener('click', () => { el.end.classList.add('hidden'); hooks.pause(false); });

  return {
    get step() { return step; }, get done() { return done; },
    get target() { return target; },
    get needsScuba() { return active && !done && !!STEPS[step].deep; },
    load(s) { if (s && Number.isInteger(s.step)) { step = clamp(s.step, 0, STEPS.length); done = step >= STEPS.length || !!s.done; if (done) step = STEPS.length - 1; } },
    saveState() { return { step: done ? STEPS.length : step, done }; },
    restart() { if (questFish && !questFish.dead) fish.catchFish(questFish); step = 0; done = false; if (active) setup(); },
    begin() {
      active = true; setup();
      if (step === 0 && !done) say('The legend of PNW.X', STEPS[0].intro);
    },
    onCatch(f) { if (active && !done && f.quest && f === questFish) collect(f.pos); },
    onRing(point) {
      if (active && !done && step === 2 && !revealed && point.distanceTo(target) < 5) {
        revealed = true; echo.visible = true; fx.spark(target, 18, 0xffd766, 5); audio.stare();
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
      if (cardT > 0) { cardT -= dt; if (cardT <= 0) el.card.classList.add('hidden'); }
      if (!active) return;
      if (done) { el.quest.classList.remove('near'); return; }
      if (questFish) {
        if (questFish.dead) { questFish = null; setup(); return; }
        target.copy(questFish.pos);
        aura.visible = true; aura.position.copy(target);
        aura.scale.setScalar(questFish.sp.size * (0.9 + Math.sin(time * 5) * 0.1));
        if (Math.random() < 0.3) fx.spark(target, 1, 0xffd766, 1.4);   // a gold trail, so it can be picked out of a school
      }
      if (echo.visible) {
        gem.rotation.y += dt * 1.8; echo.position.y = target.y + Math.sin(time * 2) * 0.25;
        halo.scale.setScalar(1.1 + Math.sin(time * 3) * 0.2);
        if (Math.random() < 0.15) fx.spark(echo.position, 1, 0xffd766, 1.2);
      }
      const d = P.pos.distanceTo(target);
      // hidden things: they only show up close, and nothing on screen points at them
      const seeR = questFish ? 34 : SEE;   // a fish that carries an echo shows from further off: it moves
      const see = clamp((seeR - d) / 6, 0, 1);
      gem.material.opacity = see; halo.material.opacity = 0.2 * see;
      if (step === 2 && !revealed && d < SEE && Math.random() < 0.25) {
        v.set(target.x + (Math.random() - 0.5) * 2, target.y - 2 + Math.random() * 5, target.z + (Math.random() - 0.5) * 2);
        fx.spark(v, 1, 0xffd766, 0.8);
      }
      el.quest.classList.toggle('near', d < (questFish ? 18 : 9));
      if (step === 0 && d < 2.6) collect(target);
      else if (step === 2 && revealed && d < 2.6) collect(target);
      else if (step === 4 && d < 5) { fx.spark(HOLLOW, 40, 0xffd766, 8); audio.bigCatch(); hooks.addScore(ECHO_POINTS); step = STEPS.length; finish(); return; }
    },
  };
}
