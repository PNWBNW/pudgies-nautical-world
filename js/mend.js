// Mending day (build-plan part 7; docs/CHAPTER3.md "7. Mending day", "The heart of chapter 3"). The evening before the
// derby a big swell has knocked loose the posts of corral #3 (five gaps in its ring: js/waterville.js), and the whole
// ranch turns out to set it right, Jinx Tanner too (grumbling, then working hardest):
//   the job     five broken coral pieces lie in the sand near the corral. Swim within 1.2 m of one and it is yours (no
//               button; a coral pip by the air bar); at a glowing spot on the ring BUBBLE (or E) reads PLANT and sets it
//               back in its place, where it will grow again. Any piece fits any spot.
//   kelp rope   the gate's rope is frayed through: fetch a strand from the kelp by Saddle Key (swim to it: yours, a kelp
//               pip) and bring it to Sunny at the gate (swim up to her: she ties it on).
//   supper      with all five set and the rope on, a card: everyone at the long table under lanterns on the pier, the
//               stallions munching at the rail below, and Ma Hattie's "Derby's tomorrow. Tonight, we're just
//               neighbours." Then the step is 'derby'.
// It can't be failed and has no timer: nothing runs out, nothing is lost, the pieces wait where they lie. The ranch folk
// work alongside (js/cowboys.js: place, park, setIdle), and Little Abe drops his piece twice.
//   createMend(C) -> { begin, end, update, pagesFor(id, q), goalHtml(esc), state(), TUNE, and for tests: pickNow(i),
//                      plantNow(gap), strandNow(), giveNow(), pieces, gaps, kelp, gate }
// Saved (js/ch3state.js API only): ch3.mended (0..5, on each piece set), talked 'rope' (the rope tied), 'supper' (the card
// shown) and 'tip-mend'; a reload mid-way shows the set pieces from `mended` and puts the rest back on the sand.
// Everything is made at create time (one instanced mesh each for the loose pieces, the set ones and the glowing spots;
// one mesh each for the kelp, the strand and the gate rope's two states); no lights; nothing added later.
import * as THREE from '../vendor/three.module.min.js';
import { mergeColored, mulberry32, clamp, damp } from './util.js';
import { floorY } from './world.js';

const TAU = Math.PI * 2;
const INK = '#10283c';
const CSS = `
#ch3-mend-pips { display: inline-flex; align-items: center; gap: 3px; margin-left: 8px; }
#ch3-mend-pips.hidden { display: none; }
#ch3-mend-pips svg { width: 24px; height: 24px; display: block; }
#ch3-mend-pips svg.hidden { display: none; }
#ch3-mend-pips.pop svg { animation: ch3pip 0.35s ease-out; }
@media (prefers-reduced-motion: reduce) { #ch3-mend-pips.pop svg { animation: none; } }
#story .ch3-tally { display: flex; align-items: center; gap: 4px; margin: 2px 0 6px; }
#story .ch3-tally svg { width: 24px; height: 24px; display: block; }
#story .ch3-tally svg.off { opacity: 0.32; }
#story .ch3-tally i { width: 10px; }
#story .ch3-supper { display: block; margin: 0 0 6px; }
#story .ch3-supper svg { display: block; width: min(100%, 300px); height: auto; margin: 0 auto; border-radius: 10px; }
`;
// our own art: a coral piece, a kelp strand (the pips and the goal's tally), and the supper picture
const CORAL_SVG = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 22V13M12 15l-5-5M7 10V5M7 10L3.5 7.5M12 13l5-6M17 7V3.5M17 7l3.5-1.5M14.5 10.5l3 2" fill="none" stroke="${INK}" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M12 22V13M12 15l-5-5M7 10V5M7 10L3.5 7.5M12 13l5-6M17 7V3.5M17 7l3.5-1.5M14.5 10.5l3 2" fill="none" stroke="#ff8fb0" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const KELP_SVG = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 22c-2-5 3-7 1-11S8 4 11 2M13 22c3-4-2-7 1-11s4-5 3-8" fill="none" stroke="${INK}" stroke-width="4.4" stroke-linecap="round"/><path d="M7 22c-2-5 3-7 1-11S8 4 11 2M13 22c3-4-2-7 1-11s4-5 3-8" fill="none" stroke="#8ccf4a" stroke-width="2.4" stroke-linecap="round"/></svg>`;
function supperSvg() {
  const p = (x, body, hat, band) => `<g transform="translate(${x} 0)"><ellipse cx="0" cy="58" rx="9" ry="11" fill="${body}" stroke="${INK}" stroke-width="1.6"/><ellipse cx="0" cy="60" rx="5.4" ry="7.4" fill="#fff8ec"/><circle cx="-2.4" cy="55" r="1.1" fill="${INK}"/><circle cx="2.4" cy="55" r="1.1" fill="${INK}"/><path d="M-1.6 58h3.2l-1.6 2z" fill="#ffb347" stroke="${INK}" stroke-width="0.8"/><path d="M-12 47.5c4 2 20 2 24 0l-2 2.6c-5 1.4-15 1.4-20 0z" fill="${hat}" stroke="${INK}" stroke-width="1.3"/><path d="M-6 47.6c-1-6 2-9 6-9s7 3 6 9z" fill="${hat}" stroke="${INK}" stroke-width="1.3"/><path d="M-6 45.6h12" stroke="${band}" stroke-width="1.6"/></g>`;
  const horse = (x, coat) => `<g transform="translate(${x} 0)"><path d="M0 104c-6 0-7-7-2-8 4-1 4-5 1-8-4-4-3-12 3-14l4-1c3-1 6 1 6 4l6 1-1 3-6-1c0 3-2 5-3 7 4 4 4 9 0 13-3 3-4 4-8 4z" fill="${coat}" stroke="${INK}" stroke-width="1.5" stroke-linejoin="round"/><circle cx="7.6" cy="77" r="1" fill="${INK}"/><path d="M4 73l-2-5 3 2" fill="${coat}" stroke="${INK}" stroke-width="1.2"/><g fill="#7fe04a" stroke="${INK}" stroke-width="0.8"><circle cx="18" cy="79" r="1.6"/><circle cx="20.4" cy="80.6" r="1.5"/></g></g>`;
  return `<svg viewBox="0 0 200 110" role="img" aria-label="Everyone at the long table under lanterns, the stallions munching at the rail below">`
    + '<rect width="200" height="62" fill="#ffcf8a"/><rect y="0" width="200" height="22" fill="#f6a56a"/><circle cx="160" cy="58" r="16" fill="#ffe7a6"/>'
    + `<path d="M0 62h200v48H0z" fill="#2fb3c4"/><path d="M0 66c20 3 40-3 60 0s40 3 60 0 40-3 80 0" fill="none" stroke="#8fe0e8" stroke-width="2"/>`
    + `<path d="M6 12c40 10 70 10 94 4s54-8 94 2" fill="none" stroke="${INK}" stroke-width="1.2"/>`
    + [24, 62, 100, 138, 176].map((x, i) => `<path d="M${x} ${14 + (i % 2) * 2}v4" stroke="${INK}" stroke-width="1"/><circle cx="${x}" cy="${21 + (i % 2) * 2}" r="4.2" fill="#ffd766" stroke="${INK}" stroke-width="1.3"/>`).join('')
    + p(34, '#7f8fb8', '#e0b04a', '#7a4a2a') + p(56, '#7fa0ea', '#e6c873', '#8a6a4c') + p(78, '#6f8fe6', '#ffd23f', '#ff8a3a') + p(100, '#5c6690', '#1c1c26', '#c9d2e0')
    + p(122, '#9478d6', '#e0607e', '#f4e7c8') + p(144, '#8794ac', '#a9a294', '#5e4a3a') + p(166, '#6fb0ea', '#8fd0f4', '#3a6ad0')
    + `<rect x="18" y="64" width="166" height="8" rx="2" fill="#c98a4e" stroke="${INK}" stroke-width="1.6"/><g fill="#fff8ec" stroke="${INK}" stroke-width="1"><ellipse cx="40" cy="64" rx="6" ry="1.8"/><ellipse cx="80" cy="64" rx="6" ry="1.8"/><ellipse cx="120" cy="64" rx="6" ry="1.8"/><ellipse cx="160" cy="64" rx="6" ry="1.8"/></g>`
    + `<path d="M0 74h200" stroke="${INK}" stroke-width="2"/><path d="M0 74h200v5H0z" fill="#a8743f" stroke="${INK}" stroke-width="1.4"/>`
    + [20, 60, 100, 140, 180].map((x) => `<path d="M${x} 79v31" stroke="#8a5a34" stroke-width="4"/>`).join('')
    + horse(30, '#f2a65a') + horse(74, '#b48be0') + horse(118, '#6fcfc0') + horse(158, '#ff8a6a')
    + '</svg>';
}

// a broken piece of branching coral (in its own space: base at the origin, up the y axis), ~250 triangles. Pale
// toward the tips; the instance colour tints it pink, orange or lilac.
function pieceGeometry() {
  const parts = [], Y = new THREE.Vector3(0, 1, 0), q = new THREE.Quaternion(), e = new THREE.Euler(), d = new THREE.Vector3();
  const branch = (bx, by, bz, dir, len, r0, r1, col) => {
    d.copy(dir).normalize(); q.setFromUnitVectors(Y, d); e.setFromQuaternion(q);
    parts.push({ geo: new THREE.CylinderGeometry(r1, r0, len, 6, 1), pos: [bx + d.x * len / 2, by + d.y * len / 2, bz + d.z * len / 2], rot: [e.x, e.y, e.z], color: col });
    return [bx + d.x * len, by + d.y * len, bz + d.z * len];
  };
  const base = '#f4e0e0', mid = '#fff0ea', tip = '#ffffff';
  const top = branch(0, 0, 0, new THREE.Vector3(0, 1, 0), 0.42, 0.11, 0.08, base);
  const arms = [[0.7, 0.9, 0.15], [-0.6, 0.85, 0.35], [0.1, 0.9, -0.7], [-0.25, 1, -0.2]];
  for (let i = 0; i < arms.length; i++) {
    const a = arms[i], end = branch(top[0], top[1] - 0.05, top[2], new THREE.Vector3(...a), 0.42 + (i % 2) * 0.08, 0.075, 0.055, mid);
    const t1 = branch(end[0], end[1], end[2], new THREE.Vector3(a[0] * 1.4 + 0.3, 1, a[2] * 1.4 - 0.2), 0.26, 0.05, 0.035, tip);
    const t2 = branch(end[0], end[1], end[2], new THREE.Vector3(a[0] * 0.4 - 0.3, 1, a[2] * 0.4 + 0.3), 0.22, 0.05, 0.035, tip);
    parts.push({ geo: new THREE.SphereGeometry(0.04, 5, 3), pos: t1, color: tip });
    parts.push({ geo: new THREE.SphereGeometry(0.04, 5, 3), pos: t2, color: tip });
  }
  parts.push({ geo: new THREE.CylinderGeometry(0.13, 0.15, 0.08, 7), pos: [0, 0.02, 0], color: '#e8cfc0' });   // the broken foot
  return mergeColored(parts);
}
// a kelp frond: a long wavy ribbon up the y axis, `len` metres, both sides drawn
function frondGeometry(len, w, seg, wave, seed, colA, colB) {
  const g = new THREE.PlaneGeometry(w, len, 1, seg);
  const p = g.attributes.position, r = mulberry32(seed), ph = r() * TAU, cA = new THREE.Color(colA), cB = new THREE.Color(colB), col = [];
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i) + len / 2, t = y / len;
    p.setXYZ(i, p.getX(i) * (0.55 + 0.45 * Math.sin(t * Math.PI)) + Math.sin(t * 5 + ph) * wave * t, y, Math.cos(t * 4 + ph) * wave * 0.6 * t);
    const c = cA.clone().lerp(cB, t); col.push(c.r, c.g, c.b);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}
const COLS = ['#ff8fb0', '#ffa35c', '#c39bff', '#ff7a6a', '#ffb889'];

export function createMend(C) {
  const { scene, world, hud, audio, fx, ch3 } = C;
  const L = C.L || {};
  const TUNE = {
    PICK_R: 1.2,          // metres from a loose piece: it is yours (no button)
    PLANT_R: 2.6,         // PLANT shows this near a glowing spot (a little more depth allowed: see nearSpot)
    STRAND_R: 1.6,        // metres from the strand: it is yours
    GIVE_R: 4,            // metres (flat) from Sunny with the strand: she ties it on
    SEE: 95,              // metres from the camera: past this the corral's pieces and glows are not drawn
    SUPPER: 1.6,          // seconds from the last job to the supper card
    AWAY: 34, HAZE: 75,   // metres: the folk move to (and from) the corral only where you can't see them go: behind you, or this far off in the haze
    ABE_DROPS: [9, 40],   // seconds near the corral when Little Abe drops his piece
  };
  const api = { TUNE, log: [] };
  let now = 0;
  const say = (ev, o = {}) => api.log.push({ ev, t: +now.toFixed(2), ...o });
  const cr = (L.corrals || []).find((c) => c.id === 3);
  const stub = { begin() {}, end() {}, update() {}, pagesFor: () => null, goalHtml: () => '', state: () => null };
  if (!cr || !Array.isArray(cr.gaps) || cr.gaps.length !== 5) return Object.assign(api, stub);
  if (!document.getElementById('ch3-mend-css')) { const st = document.createElement('style'); st.id = 'ch3-mend-css'; st.textContent = CSS; document.head.appendChild(st); }
  const SOL = world.solids?.withRocks || world.solids;
  const solidD = (x, y, z) => (SOL?.dist ? SOL.dist(x, y, z) : 9);
  const syn = audio.synth;
  const tock = () => { syn?.tone?.({ freq: 520, to: 360, dur: 0.09, type: 'triangle', vol: 0.12 }); syn?.noise?.({ dur: 0.08, vol: 0.06, from: 1800, to: 600 }); };
  const m4 = new THREE.Matrix4(), qq = new THREE.Quaternion(), eu = new THREE.Euler(), sc = new THREE.Vector3(), v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), col = new THREE.Color();

  // ---------- where things are ----------
  const GAPS = cr.gaps.map((g, i) => ({ i, a: g.a, x: g.x, z: g.z, y: g.y, spot: new THREE.Vector3(g.x, g.y + 0.7, g.z) }));
  // the broken pieces: each a little way along the ring from its gap, outside and inside the ring by turns, on the sand
  // (never in rock)
  const rnd = mulberry32(0x3e3d);
  const PIECES = GAPS.map((g, i) => {
    let a = g.a + 0.26, R = i % 2 ? cr.r - 3.2 : cr.r + 3.0, x = cr.x + Math.cos(a) * R, z = cr.z + Math.sin(a) * R;
    for (let k = 0; k < 12 && solidD(x, floorY(x, z) + 0.3, z) < 0.8; k++) { a += 0.08; x = cr.x + Math.cos(a) * R; z = cr.z + Math.sin(a) * R; }
    const y = floorY(x, z) + 0.16;
    return { i, x, y, z, at: new THREE.Vector3(x, y + 0.2, z), yaw: rnd() * TAU, tilt: 1.25 + rnd() * 0.3, col: COLS[i], where: 'sand' };
  });
  // the kelp by Saddle Key: a clump on the key's side toward corral #3, 2.2 to 5 m deep, clear of rock and corral #2
  const key = L.saddleKey || { x: 0, z: 40, r: 8 }, cr2 = (L.corrals || []).find((c) => c.id === 2);
  const KELP = (() => {
    const toward = Math.atan2(cr.z - key.z, cr.x - key.x);
    for (const R of [12, 14, 16, 18, 11, 20]) for (let k = 0; k < 16; k++) {
      const a = toward + (k % 2 ? -1 : 1) * Math.ceil(k / 2) * 0.18, x = key.x + Math.cos(a) * R, z = key.z + Math.sin(a) * R, fy = floorY(x, z);
      if (fy > -2.2 || fy < -5 || (cr2 && Math.hypot(x - cr2.x, z - cr2.z) < cr2.r + 4) || solidD(x, fy + 1, z) < 1.6) continue;
      return { x, z, y: fy };
    }
    return { x: key.x + 10, z: key.z - 10, y: floorY(key.x + 10, key.z - 10) };
  })();
  // the strand: one loose frond at the clump's edge nearest the corral, swaying; you take it from about its middle
  const SA = Math.atan2(cr.z - KELP.z, cr.x - KELP.x), STRAND = { x: KELP.x + Math.cos(SA) * 1.6, z: KELP.z + Math.sin(SA) * 1.6 };
  STRAND.y = floorY(STRAND.x, STRAND.z); STRAND.len = Math.min(2.4, -STRAND.y - 0.4);
  // the gate: the gap in the ring at -90 degrees (js/waterville.js), its two posts either side
  const GA = -Math.PI / 2, GW = 0.28;
  const post = (s) => { const a = GA + s * GW, x = cr.x + Math.cos(a) * cr.r, z = cr.z + Math.sin(a) * cr.r; return new THREE.Vector3(x, floorY(x, z) + 1.15, z); };
  const GATE = { a: post(-1), b: post(1) };

  // ---------- the meshes, all made now ----------
  const pieceGeo = pieceGeometry();
  const pieceMat = new THREE.MeshLambertMaterial({ vertexColors: true });
  // the loose ones (5 on the sand, carried, set) and the four the ranch folk carry (Dusty, Barnaby, Jinx, Little Abe)
  const WORKERS = ['dusty', 'barnaby', 'jinx', 'abe'];
  const loose = new THREE.InstancedMesh(pieceGeo, pieceMat, 5 + WORKERS.length);
  loose.userData.inkHero = true;   // ink: bold outline (small things you go for, and what is carried)
  loose.frustumCulled = false; loose.name = 'ch3-mend-pieces';
  for (let i = 0; i < loose.count; i++) { loose.setMatrixAt(i, m4.makeScale(0, 0, 0)); loose.setColorAt(i, col.set(COLS[i % 5])); }
  loose.visible = false; scene.add(loose);
  // the set ones, standing in the ring's gaps on mending day (a size up: grown back), among the ring's own corals there
  // again (js/waterville.js L.showGap: the ring is whole whenever it isn't mending day)
  const set = new THREE.InstancedMesh(pieceGeo, pieceMat, 5);
  set.frustumCulled = false; set.name = 'ch3-mend-set';
  for (let i = 0; i < 5; i++) { set.setMatrixAt(i, m4.makeScale(0, 0, 0)); set.setColorAt(i, col.set(COLS[i])); }
  set.visible = true; scene.add(set);
  // the glowing spots: a soft ring on the sand and a column of light up toward the surface (drawn after the ink)
  const glowGeo = (() => {
    const ring = new THREE.RingGeometry(0.55, 0.95, 24, 1); ring.rotateX(-Math.PI / 2); ring.translate(0, 0.06, 0);
    const col0 = new THREE.CylinderGeometry(0.62, 0.8, 4.6, 16, 6, true); col0.translate(0, 2.3, 0);
    const parts = [];
    for (const [g, fade] of [[ring, false], [col0, true]]) {
      const gg = g.toNonIndexed(), p = gg.attributes.position, c = [];
      for (let i = 0; i < p.count; i++) { const k = fade ? Math.max(0, 1 - p.getY(i) / 4.6) ** 1.2 * 0.8 : 1; c.push(1, 0.86, 0.3, k); }
      gg.setAttribute('color', new THREE.Float32BufferAttribute(c, 4));   // (gold, its alpha fading up the column)
      gg.deleteAttribute('uv'); parts.push(gg); g.dispose();
    }
    const out = new THREE.BufferGeometry(), n = parts.reduce((s, g) => s + g.attributes.position.count, 0);
    const P = new Float32Array(n * 3), Cc = new Float32Array(n * 4); let o = 0;
    for (const g of parts) { P.set(g.attributes.position.array, o * 3); Cc.set(g.attributes.color.array, o * 4); o += g.attributes.position.count; g.dispose(); }
    out.setAttribute('position', new THREE.BufferAttribute(P, 3)); out.setAttribute('color', new THREE.BufferAttribute(Cc, 4));
    return out;
  })();
  const glowMat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false });
  glowMat.userData.inkKind = 0;   // ink: a glow, drawn after the ink, never outlined
  const glow = new THREE.InstancedMesh(glowGeo, glowMat, 6);   // (the five spots, and the strand's)
  glow.frustumCulled = false; glow.name = 'ch3-mend-glow';
  for (let i = 0; i < 6; i++) glow.setMatrixAt(i, m4.makeScale(0, 0, 0));
  glow.visible = false; scene.add(glow);
  // the kelp by Saddle Key: six fronds to the surface, one mesh, swaying as a whole
  const kelpMat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  const kelp = (() => {
    const parts = [], r = mulberry32(0x6e1b), h = -KELP.y - 0.2;
    for (let i = 0; i < 14; i++) {
      const a = r() * TAU, q = Math.sqrt(r()) * 1.7, len = h * (0.8 + r() * 0.3);
      parts.push({ geo: frondGeometry(len, 0.46 + r() * 0.18, 10, 0.42, 40 + i, '#5f7f2a', i % 3 ? '#a3a744' : '#b8c24e'), pos: [Math.cos(a) * q, 0, Math.sin(a) * q], rot: [0, r() * TAU, 0] });
    }
    const g = mergeColoredKeep(parts);
    const m = new THREE.Mesh(g, kelpMat); m.position.set(KELP.x, KELP.y - 0.1, KELP.z); m.name = 'ch3-mend-kelp';
    scene.add(m); return m;
  })();
  // the strand (on the clump, carried, then tied on): a brighter frond
  const strand = new THREE.Mesh(frondGeometry(STRAND.len, 0.3, 10, 0.25, 77, '#7fbf3a', '#c8e86a'), kelpMat);
  strand.userData.inkHero = true; strand.name = 'ch3-mend-strand';
  strand.position.set(STRAND.x, STRAND.y - 0.05, STRAND.z); strand.visible = false; scene.add(strand);
  // the gate rope: whole (a kelp rope sagging between the posts), or frayed through (two short ends hanging)
  const ropeMat = new THREE.MeshLambertMaterial({ color: '#7a9a3a' });
  const ropeWhole = (() => {
    const mid = GATE.a.clone().add(GATE.b).multiplyScalar(0.5); mid.y -= 0.35;
    const curve = new THREE.QuadraticBezierCurve3(GATE.a, mid, GATE.b);
    const m = new THREE.Mesh(new THREE.TubeGeometry(curve, 14, 0.06, 5, false), ropeMat); m.name = 'ch3-mend-rope'; scene.add(m); return m;
  })();
  const ropeFrayed = (() => {
    const end = (p, s) => new THREE.QuadraticBezierCurve3(p, p.clone().add(new THREE.Vector3((GATE.b.x - GATE.a.x) * 0.12 * s, -0.35, (GATE.b.z - GATE.a.z) * 0.12 * s)), p.clone().add(new THREE.Vector3((GATE.b.x - GATE.a.x) * 0.16 * s, -0.8, (GATE.b.z - GATE.a.z) * 0.16 * s)));
    const g1 = new THREE.TubeGeometry(end(GATE.a, 1), 6, 0.06, 5, false), g2 = new THREE.TubeGeometry(end(GATE.b, -1), 6, 0.06, 5, false);
    const m = new THREE.Mesh(mergeColored([{ geo: g1, color: '#ffffff' }, { geo: g2, color: '#ffffff' }]), ropeMat); m.name = 'ch3-mend-frayed'; m.visible = false; scene.add(m); return m;
  })();
  ropeMat.userData.inkFlat = true;   // ink: hard planes, as the course ropes
  // (mergeColored gives a colour attribute; the rope's material ignores it)

  // ---------- the way there (part 7b): the corral is 113 m from the Wet Barn's door, past the barn's own corner and the
  // south shore of Marlow Island, and its glows are too far off to see. So on mending day (until the five pieces are set)
  // a beacon of warm light stands up out of the water over corral #3, seen across the lagoon from the top, and the ranch
  // has set a line of little lantern floats from the barn door round the barn and the island's shore to the corral: swim
  // float to float (each one is in plain sight of the one before, by a clear straight swim), or straight for the light
  // once nothing is in the way. Nothing is said; it is all to be seen. Made now, hidden; three draw calls when shown ----------
  const thinFog = (mat, key) => {   // (glows carry further than colours do: the fog the world's glowing things have)
    mat.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <fog_fragment>', '#ifdef USE_FOG\n\tgl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, 1.0 - exp(-fogDensity * fogDensity * 0.14 * vFogDepth * vFogDepth));\n#endif'); };
    mat.customProgramCacheKey = () => 'ch3-mend-' + key;
    return mat;
  };
  const wb = L.wetBarn, M = L.marlow;
  const ROUTE = (() => {   // the floats' places: [{ x, z }], from outside the barn door to the corral's near side
    if (!wb || !wb.door) return [];
    const clear = (x, z) => solidD(x, -0.4, z) > 2.2 && solidD(x, -1.2, z) > 1.6 && floorY(x, z) < -1.4;
    const A = { x: wb.door.x - 3.5, z: wb.z0 - 6 };   // round the barn's south-west corner, clear of its eaves
    const ax = A.x - cr.x, az = A.z - cr.z, al = Math.hypot(ax, az) || 1, B = { x: cr.x + (ax / al) * (cr.r + 6), z: cr.z + (az / al) * (cr.r + 6) };
    // the line from A to B, bowed out round the island's shore: a sample inside the shore's ellipse (grown by 9 m) is
    // pushed straight out of it, then on outward until the water there is open and deep enough
    const path = [];
    const n = Math.max(2, Math.ceil(Math.hypot(B.x - A.x, B.z - A.z)));
    for (let i = 0; i <= n; i++) {
      let x = A.x + (B.x - A.x) * (i / n), z = A.z + (B.z - A.z) * (i / n);
      if (M) {
        const ex = (x - M.x) / ((M.rx || M.r) + 9), ez = (z - M.z) / ((M.rz || M.r) + 9), q = Math.hypot(ex, ez);
        if (q < 1 && q > 1e-3) { x = M.x + (x - M.x) / q; z = M.z + (z - M.z) / q; }
        for (let k = 0; k < 30 && !clear(x, z) && i > 0 && i < n; k++) { const dx = x - M.x, dz = z - M.z, dl = Math.hypot(dx, dz) || 1; x += (dx / dl) * 0.5; z += (dz / dl) * 0.5; }
      }
      path.push({ x, z, s: 0 });
    }
    for (let i = 1; i < path.length; i++) path[i].s = path[i - 1].s + Math.hypot(path[i].x - path[i - 1].x, path[i].z - path[i - 1].z);
    // a float every ~16 m along it (and the last at B); then wherever the straight swim between two would touch rock,
    // another between them
    const SPACE = 16, total = path[path.length - 1].s, idx = [0];
    for (let i = 1; i < path.length - 1; i++) if (path[i].s - path[idx[idx.length - 1]].s >= SPACE && total - path[i].s >= SPACE * 0.5) idx.push(i);
    idx.push(path.length - 1);
    const open = (a, b) => { const L2 = Math.hypot(b.x - a.x, b.z - a.z); for (let t = 0; t <= L2; t += 0.75) { const x = a.x + (b.x - a.x) * (t / (L2 || 1)), z = a.z + (b.z - a.z) * (t / (L2 || 1)); if (solidD(x, -0.4, z) < 1.4) return false; } return true; };
    for (let k = 0; k < idx.length - 1 && idx.length < 24; k++) {
      if (!open(path[idx[k]], path[idx[k + 1]]) && idx[k + 1] - idx[k] > 1) { idx.splice(k + 1, 0, (idx[k] + idx[k + 1]) >> 1); k--; }
    }
    return idx.map((i) => ({ x: path[i].x, z: path[i].z }));
  })();
  const NF = Math.max(1, ROUTE.length);
  // a lantern float: a red-and-cream bob, a short post with a lantern on top, and under it a line down to a glowing
  // weight, so it shows from below the surface as well as above (~190 triangles; the lights are a second, unlit mesh)
  const floatGeo = mergeColored([
    { geo: new THREE.CylinderGeometry(0.34, 0.3, 0.14, 10), pos: [0, 0.07, 0], color: '#fff3dc' },
    { geo: new THREE.CylinderGeometry(0.3, 0.2, 0.18, 10), pos: [0, -0.09, 0], color: '#d9534a' },
    { geo: new THREE.CylinderGeometry(0.035, 0.035, 0.5, 5), pos: [0, 0.38, 0], color: '#8a5a34' },
    { geo: new THREE.ConeGeometry(0.17, 0.14, 6), pos: [0, 0.78, 0], color: '#3a2a20' },
    { geo: new THREE.CylinderGeometry(0.018, 0.018, 0.8, 4), pos: [0, -0.55, 0], color: '#7a9a3a' },
  ]);
  const floatMat = new THREE.MeshLambertMaterial({ vertexColors: true });
  const floats = new THREE.InstancedMesh(floatGeo, floatMat, NF);
  floats.frustumCulled = false; floats.name = 'ch3-mend-floats'; floats.visible = false; floats.count = ROUTE.length;
  for (let i = 0; i < NF; i++) floats.setMatrixAt(i, m4.makeScale(0, 0, 0));
  scene.add(floats);
  const lampGeo = mergeColored([
    { geo: new THREE.SphereGeometry(0.14, 8, 6), pos: [0, 0.62, 0], color: '#ffe08a' },
    { geo: new THREE.SphereGeometry(0.22, 8, 6), pos: [0, -1.0, 0], color: '#ffd35c' },
  ]);
  const lampMat = thinFog(new THREE.MeshBasicMaterial({ vertexColors: true }), 'lamp-2');
  // (a light far off still shows as a point of light: past 24 m each lamp and each weight grows about its own middle
  // with the distance, up to 3.5 times, so a float 60-80 m off is a few pixels of warm light, not a lost speck)
  { const fog = lampMat.onBeforeCompile;
    lampMat.onBeforeCompile = (sh) => { fog(sh); sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n#ifdef USE_INSTANCING\n\t{ vec3 lc = transformed.y > -0.2 ? vec3(0.0, 0.62, 0.0) : vec3(0.0, -1.0, 0.0);\n\tvec3 wc = (modelMatrix * instanceMatrix * vec4(lc, 1.0)).xyz;\n\ttransformed = lc + (transformed - lc) * clamp(distance(wc, cameraPosition) / 24.0, 1.0, 3.5); }\n#endif'); }; }
  const lamps = new THREE.InstancedMesh(lampGeo, lampMat, NF);
  lamps.frustumCulled = false; lamps.name = 'ch3-mend-lamps'; lamps.visible = false; lamps.count = ROUTE.length;
  for (let i = 0; i < NF; i++) lamps.setMatrixAt(i, m4.makeScale(0, 0, 0));
  scene.add(lamps);
  // the beacon: a column of warm light from the corral's sand up through the surface and 10 m into the air, strongest
  // at the water, with a ring of light on the water round it
  const BEACON_TOP = 10;
  const beaconGeo = (() => {
    const fy = floorY(cr.x, cr.z), h = BEACON_TOP - fy;
    const colG = new THREE.CylinderGeometry(1.0, 1.2, h, 16, 14, true); colG.translate(0, fy + h / 2, 0);
    const ring = new THREE.RingGeometry(1.2, 2.1, 28, 1); ring.rotateX(-Math.PI / 2); ring.translate(0, 0.04, 0);
    const parts = [];
    for (const [g, isCol] of [[colG, true], [ring, false]]) {
      const gg = g.toNonIndexed(), p = gg.attributes.position, c = [];
      // (linear colours: a deep warm orange at the water going gold up the column, strong enough to read against the
      // pale evening sky at the horizon as well as the blue water; in the air it thins toward the top but never to nothing)
      for (let i = 0; i < p.count; i++) {
        const y = p.getY(i), t = clamp(y / BEACON_TOP, 0, 1);
        const k = !isCol ? 0.75 : y > 0 ? 0.92 - 0.55 * t : 0.5 + 0.4 * Math.max(0, 1 + y / -fy);
        c.push(1, 0.2 + 0.32 * t, 0.02, k);
      }
      gg.setAttribute('color', new THREE.Float32BufferAttribute(c, 4)); gg.deleteAttribute('uv'); gg.deleteAttribute('normal'); parts.push(gg); g.dispose();
    }
    const out = new THREE.BufferGeometry(), nv = parts.reduce((a, g) => a + g.attributes.position.count, 0);
    const P = new Float32Array(nv * 3), Cc = new Float32Array(nv * 4); let o = 0;
    for (const g of parts) { P.set(g.attributes.position.array, o * 3); Cc.set(g.attributes.color.array, o * 4); o += g.attributes.position.count; g.dispose(); }
    out.setAttribute('position', new THREE.BufferAttribute(P, 3)); out.setAttribute('color', new THREE.BufferAttribute(Cc, 4));
    return out;
  })();
  const beaconMat = thinFog(new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide }), 'beacon-1');
  beaconMat.userData.inkKind = 0;   // ink: a glow, drawn after the ink, never outlined
  const beacon = new THREE.Mesh(beaconGeo, beaconMat);
  beacon.position.set(cr.x, 0, cr.z); beacon.name = 'ch3-mend-beacon'; beacon.visible = false; beacon.frustumCulled = false;
  scene.add(beacon);
  let guideK = 0, guideShown = false;
  function guide(dt, cp, calm) {
    const want = on && count() < 5;
    guideK += ((want ? 1 : 0) - guideK) * damp(2.5, dt);
    if (!want && guideK < 0.02) guideK = 0;
    const show = guideK > 0;
    beacon.visible = show; floats.visible = show && ROUTE.length > 0; lamps.visible = floats.visible;
    if (!show) { guideShown = false; return; }
    // the beacon dims as you come to the corral (the glowing spots take over there), never quite out
    const dc = Math.hypot(cp.x - cr.x, cp.z - cr.z);
    beaconMat.opacity = guideK * (0.3 + 0.7 * clamp((dc - 18) / 24, 0, 1)) * (calm ? 1 : 0.88 + 0.12 * Math.sin(time * 1.7));
    // the floats ride the water (a gentle bob; still under reduced motion)
    if (!guideShown || !calm) {
      for (let i = 0; i < ROUTE.length; i++) {
        const f = ROUTE[i], bob = calm ? 0 : Math.sin(time * 1.3 + i * 1.7) * 0.05, tip = calm ? 0 : Math.sin(time * 1.1 + i) * 0.06;
        eu.set(tip, i * 0.9, tip * 0.6, 'YXZ'); qq.setFromEuler(eu);
        m4.compose(v1.set(f.x, bob, f.z), qq, sc.setScalar(1));
        floats.setMatrixAt(i, m4); lamps.setMatrixAt(i, m4);
      }
      floats.instanceMatrix.needsUpdate = true; lamps.instanceMatrix.needsUpdate = true;
      guideShown = true;
    }
  }

  // ---------- the pips by the air bar ----------
  const pip = hud.airSlot ? hud.airSlot('ch3-mend-pips') : document.createElement('span');
  pip.innerHTML = CORAL_SVG.replace('<svg ', '<svg data-k="piece" ') + KELP_SVG.replace('<svg ', '<svg data-k="strand" ');
  pip.classList.add('hidden'); pip.setAttribute('role', 'img');
  const pipEl = { piece: pip.querySelector('[data-k="piece"]'), strand: pip.querySelector('[data-k="strand"]') };
  function paintPip(pop) {
    const p = held >= 0, s = holdStrand;
    pipEl.piece.classList.toggle('hidden', !p); pipEl.strand.classList.toggle('hidden', !s);
    pip.classList.toggle('hidden', !(active && (p || s)));
    pip.setAttribute('aria-label', [p ? 'a coral piece' : '', s ? 'a kelp strand' : ''].filter(Boolean).join(' and ') || 'nothing carried');
    if (pop) { pip.classList.remove('pop'); void pip.offsetWidth; pip.classList.add('pop'); }
  }

  // ---------- the state (only `mended` and talked 'rope' / 'supper' are saved) ----------
  let active = false, on = false, held = -1, holdStrand = false, filled = [false, false, false, false, false], toldStart = false, supperT = -1, nearT = 0, abe = { drops: 0, t: -1 }, time = 0, glowK = 0;
  const has = (id) => ch3.s.talked.includes(id);
  const roped = () => has('rope');
  const count = () => filled.reduce((n, f) => n + (f ? 1 : 0), 0);
  // read the save: the first `mended` gaps are set, their pieces gone from the sand; the rest lie where they fell
  function fromSave() {
    const n = clamp(ch3.s.mended | 0, 0, 5);
    held = -1; holdStrand = false; supperT = -1;
    for (let i = 0; i < 5; i++) { filled[i] = i < n; PIECES[i].where = i < n ? 'set' : 'sand'; }
    say('load', { mended: n, rope: roped() });
  }
  function remember(...ids) { const add = ids.filter((id) => !has(id)); if (add.length) ch3.patch({ talked: [...ch3.s.talked, ...add] }); }

  // ---------- the jobs ----------
  function pick(i) {
    const p = PIECES[i];
    if (!on || held >= 0 || p.where !== 'sand') return false;
    p.where = 'held'; held = i;
    tock(); fx?.puff?.(v1.set(p.x, p.y, p.z), 3, 0.5);
    say('pick', { i });
    paintPip(true);
    return true;
  }
  function plant(g) {
    if (!on || held < 0 || filled[g]) return false;
    const p = PIECES[held];
    p.where = 'set'; filled[g] = true;
    set.setColorAt(g, col.set(p.col)); set.instanceColor.needsUpdate = true;
    held = -1;
    const n = count();
    ch3.patch({ mended: n });
    tock(); audio.socketChime?.(n - 1, 0.7);
    fx?.puff?.(v1.set(GAPS[g].x, GAPS[g].y + 0.2, GAPS[g].z), 5, 0.7);
    say('plant', { g, mended: n });
    paintPip(true);
    // Hollis, the first time: a piece set back in place will grow again
    C.tip?.('tip-mend', 'Hollis Quill <small>A broken piece set back in place will grow again.</small>');
    checkDone();
    return true;
  }
  function takeStrand() {
    if (!on || holdStrand || roped()) return false;
    holdStrand = true;
    syn?.noise?.({ dur: 0.3, vol: 0.08, from: 700, to: 1600 });
    hud.toast('Kelp rope <small>Hand it to Sunny.</small>');
    say('strand');
    paintPip(true);
    return true;
  }
  function give() {
    if (!on || !holdStrand) return false;
    holdStrand = false;
    remember('rope');
    audio.stare?.(); tock();
    hud.toast('Sunny Marlow <small>A tip of the hat.</small>');
    say('rope');
    paintPip(true);
    checkDone();
    return true;
  }
  function checkDone() { if (on && count() === 5 && roped() && supperT < 0 && !has('supper')) supperT = TUNE.SUPPER; }
  // supper on the pier: the card (BUBBLE or E reads on, as anyone's), then the step is 'derby'
  function supper() {
    supperT = -1;
    const quote = (t) => `<span class="ch3-p ch3-q">"${String(t).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]))}"</span>`;
    const pages = [
      { title: 'Supper on the pier', html: `<span class="ch3-supper">${supperSvg()}</span><span class="ch3-p">Everyone at the long table under lanterns, the stallions munching at the rail below.</span>` },
      { title: 'Ma Hattie Marlow', html: quote('Derby\'s tomorrow. Tonight, we\'re just neighbours.') },
    ];
    C.parts.story?.paged ? C.parts.story.paged(pages, 'talk', 'hattie') : C.paged?.(pages);
    audio.newCard?.();
    remember('supper');
    ch3.setStep('derby');
    say('supper');
  }

  // ---------- BUBBLE: PLANT (js/talk.js) ----------
  // the nearest open spot to p, and how far (flat, with up to 2 m of depth for free: a snorkeller plants from above)
  let spotI = -1;
  function nearSpot(p) {
    let best = -1, bd = Infinity;
    for (let i = 0; i < 5; i++) {
      if (filled[i]) continue;
      const s = GAPS[i].spot, dx = p.x - s.x, dz = p.z - s.z, dy = Math.max(0, Math.abs(p.y - s.y) - 2);
      const d = Math.sqrt(dx * dx + dz * dz + dy * dy);
      if (d < bd) { bd = d; best = i; }
    }
    spotI = best;
    return bd;
  }
  C.act.add({
    id: 'mend-plant', word: 'PLANT', prio: 6, label: 'Plant the coral piece',
    near(P) {
      if (!on || held < 0 || C.parts.story?.open) return null;
      const d = nearSpot(P.pos);
      return d < TUNE.PLANT_R ? d * 0.25 : null;   // (a quarter: by a spot with a piece, PLANT is the word, never a neighbour's TALK)
    },
    run(P) { nearSpot(P.pos); if (spotI >= 0) plant(spotI); },
  });

  // ---------- the ranch turns out: where everyone works (js/cowboys.js) ----------
  const CB = () => C.parts.cowboys;
  const ring = (a, R) => ({ x: cr.x + Math.cos(a) * R, z: cr.z + Math.sin(a) * R });
  const facing = (x, z, tx, tz) => Math.atan2(tx - x, tz - z);
  const STAND = {}, PARK = {};
  {
    // ch3 part 7c: nobody stands on the sand. Each has a spot at the surface (treading there, or coming up there to
    // talk); the swimmers (js/cowboys.js 'swim') work below it, hovering over the sand: hy is how high they swim
    const stand = (id, a, R, o = {}) => { const p = ring(a, R), fy = floorY(p.x, p.z); const r = ring(a, cr.r); STAND[id] = { x: p.x, y: fy, z: p.z, yaw: o.out ? facing(p.x, p.z, r.x, r.z) : facing(p.x, p.z, cr.x, cr.z), turn: !!o.turn, idle: o.idle || 'stand', hx: p.x, hy: fy + (o.hy ?? 2.0), hz: p.z, wander: o.wander ?? 0 }; };
    stand('hattie', 4.2, cr.r + 2.6, { turn: true });
    stand('dusty', 1.02, cr.r - 2.2, { out: true, idle: 'work' });
    stand('barnaby', 2.19, cr.r - 2.2, { out: true, idle: 'work' });
    stand('jinx', 3.29, cr.r - 2.2, { out: true, idle: 'grumble' });
    stand('hollis', 6.2, cr.r + 3.4);
    stand('pip', 6.05, cr.r + 5.2, { turn: true, hy: 2.4, wander: 1.2 }); stand('tumble', 6.42, cr.r + 5.0, { turn: true, hy: 2.2, wander: 1.1 });
    const park = (id, a, R) => { const p = ring(a, R); PARK[id] = { x: p.x, y: floorY(p.x, p.z) + 1.6, z: p.z, yaw: facing(p.x, p.z, cr.x, cr.z) }; };
    park('sunny', GA, cr.r + 2.8); park('rosa', 5.3, cr.r + 4.2); park('abe', 3.25, cr.r + 3.8);
  }
  // who is where: 'home' (their usual place) or 'mend' (at the corral); each moves only out of your sight
  const where = {};
  const IDS = [...Object.keys(STAND), ...Object.keys(PARK)];
  function placeOne(id, to) {
    const cb = CB(); if (!cb) return;
    if (PARK[id]) { cb.park?.(id, to === 'mend' ? PARK[id] : null); }
    else if (to === 'mend') { cb.place(id, STAND[id]); cb.setIdle?.(id, STAND[id].idle); }
    else { cb.place(id, cb.SPOTS?.[id] || null); cb.setIdle?.(id, 'stand'); }
    where[id] = to;
  }
  function plan(to, now = false, camera = null) {
    const cb = CB(); if (!cb) return;
    const cam = camera ? camera.position : C.P.pos;
    if (camera) camera.getWorldDirection(v2);
    const ahead = (p, c, d) => !camera || ((p.x - c.x) * v2.x + (p.z - c.z) * v2.z) / Math.max(d, 1e-3) > 0.35;   // (in front of the camera, with room to spare)
    for (const id of IDS) {
      if (where[id] === to) continue;
      const f = cb.folk?.[id]; if (!f) continue;
      const dest = to === 'mend' ? (STAND[id] || PARK[id]) : (cb.SPOTS?.[id] || null);
      const off = (p) => (p ? Math.hypot(p.x - cam.x, p.z - cam.z) : Infinity), d0 = off(f.pos), d1 = off(dest);
      const gone = !f.mesh.visible || d0 > TUNE.HAZE || (d0 > (to === 'mend' ? 24 : TUNE.AWAY) && !ahead(f.pos, cam, d0)), unseen = d1 > TUNE.HAZE || (d1 > TUNE.AWAY && !ahead(dest, cam, d1));
      // (still not there with you nearly at the corral: the plain distance is enough)
      const late = d1 < 48 && d1 > TUNE.AWAY && (!f.mesh.visible || d0 > TUNE.AWAY);
      if (now || (gone && unseen) || late) placeOne(id, to);
    }
  }
  const allAt = (to) => IDS.every((id) => where[id] === to || !CB()?.folk?.[id]);
  // the pieces the workers carry (Little Abe's drops twice); placed after js/cowboys.js has moved them this frame
  const HOLD = new THREE.Vector3(0, 0.52, 0.42);
  function workerPieces(dt, calm) {
    const cb = CB();
    for (let k = 0; k < WORKERS.length; k++) {
      const id = WORKERS[k], f = cb?.folk?.[id], inst = 5 + k;
      if (!on || !f || !f.on || !f.mesh.visible || where[id] !== 'mend') { loose.setMatrixAt(inst, m4.makeScale(0, 0, 0)); continue; }
      if (cb.holdAt) cb.holdAt(id, v1);   // ch3 part 7c: in front of their flippers, swimming, treading or in the saddle
      else { f.mesh.updateMatrixWorld(); v1.copy(HOLD); if (f.sit) v1.set(0, 0.62, 0.38); f.mesh.localToWorld(v1); }
      let s = 0.62, tilt = 0.5;
      if (id === 'abe' && abe.t >= 0) {   // dropped: it falls to the sand, lies a moment, and Abe has it back
        abe.t += dt;
        const fy = floorY(v1.x, v1.z) + 0.15, fall = clamp(abe.t / 0.8, 0, 1), back = clamp((abe.t - 3.2) / 0.7, 0, 1);
        const y = v1.y + (fy - v1.y) * (fall * fall) * (1 - back);
        if (abe.t >= 0.8 && abe.t - dt < 0.8) { fx?.puff?.(v2.set(v1.x, fy, v1.z), 4, 0.6); audio.sandPuff?.(0.6); }
        v1.y = y; tilt = 0.5 + fall * (1 - back) * 1.0;
        if (abe.t > 3.9) abe.t = -1;
      }
      eu.set(tilt, f.yaw + 0.6, calm ? 0 : Math.sin(time * 2 + k) * 0.1); qq.setFromEuler(eu);
      loose.setMatrixAt(inst, m4.compose(v1, qq, sc.setScalar(s)));
    }
  }

  // ---------- each frame ----------
  function setPose(i) { eu.set(0, GAPS[i].a * 3.1, 0); qq.setFromEuler(eu); return m4.compose(v1.set(GAPS[i].x, GAPS[i].y - 0.05, GAPS[i].z), qq, sc.set(1.55, 1.7, 1.55)); }
  // the ring's corals in each gap: there (whole) unless it is mending day and the gap isn't mended yet; changed only
  // when that flips (the title's view and every other step: the corral as part 2 drew it)
  const whole = [true, true, true, true, true];
  function ringGaps() {
    for (let i = 0; i < 5; i++) {
      const want = !on || filled[i];
      if (want !== whole[i]) { whole[i] = want; L.showGap?.(3, i, want); }
    }
  }
  const setShown = [false, false, false, false, false];
  function draw(dt, camera, calm) {
    const cp = camera ? camera.position : C.P.pos;
    const near = Math.hypot(cp.x - cr.x, cp.z - cr.z) < TUNE.SEE;
    ringGaps();
    // the set pieces: on mending day, the ones set so far (any other day the ring's own corals stand there)
    let dirty = false;
    for (let i = 0; i < 5; i++) {
      const showSet = on && filled[i];
      if (showSet === setShown[i]) continue;
      setShown[i] = showSet; dirty = true;
      set.setMatrixAt(i, showSet ? setPose(i) : m4.makeScale(0, 0, 0));
    }
    if (dirty) set.instanceMatrix.needsUpdate = true;
    set.visible = near && on;
    // the loose pieces: on the sand, or carried in front of you
    for (let i = 0; i < 5; i++) {
      const p = PIECES[i];
      if (on && p.where === 'sand') { eu.set(p.tilt, p.yaw, 0.2, 'YXZ'); qq.setFromEuler(eu); loose.setMatrixAt(i, m4.compose(v1.set(p.x, p.y, p.z), qq, sc.setScalar(0.85))); }
      else if (on && p.where === 'held') {
        // held out in your right flipper, where the camera behind you sees it
        const P = C.P, cy = Math.cos(P.yaw), sy = Math.sin(P.yaw);
        v1.set(P.pos.x - cy * 0.66 + sy * 0.2, P.pos.y + 0.22, P.pos.z + sy * 0.66 + cy * 0.2);
        eu.set(0.2, P.yaw, -0.42 + (calm ? 0 : Math.sin(time * 3) * 0.08), 'YXZ'); qq.setFromEuler(eu);
        loose.setMatrixAt(i, m4.compose(v1, qq, sc.setScalar(0.68)));
      } else loose.setMatrixAt(i, m4.makeScale(0, 0, 0));
    }
    workerPieces(0, calm);
    loose.instanceMatrix.needsUpdate = true;
    loose.visible = on && (near || held >= 0);
    // the glowing spots (and the strand's, smaller): a slow breath (not under reduced motion); brighter with a piece
    const nearKelp = Math.hypot(cp.x - STRAND.x, cp.z - STRAND.z) < TUNE.SEE, strandGlow = on && !holdStrand && !roped() && nearKelp;
    glow.visible = on && ((near && count() < 5) || strandGlow);
    if (glow.visible) {
      for (let i = 0; i < 5; i++) glow.setMatrixAt(i, filled[i] || !near ? m4.makeScale(0, 0, 0) : m4.makeTranslation(GAPS[i].x, GAPS[i].y, GAPS[i].z));
      glow.setMatrixAt(5, strandGlow ? m4.compose(v1.set(STRAND.x, STRAND.y, STRAND.z), qq.identity(), sc.set(0.7, 0.75, 0.7)) : m4.makeScale(0, 0, 0));
      glow.instanceMatrix.needsUpdate = true;
      const want = held >= 0 || holdStrand ? 1 : 0.65;
      glowK += (want - glowK) * damp(4, dt);
      glowMat.opacity = glowK * (calm ? 1 : 0.85 + 0.15 * Math.sin(time * 2.2));
    }
    // the strand: on the clump (swaying), or carried trailing from you
    const sv = on && !roped();
    strand.visible = sv;
    if (sv && holdStrand) {
      // trailing from your left flipper
      const P = C.P, cy = Math.cos(P.yaw), sy = Math.sin(P.yaw);
      strand.position.set(P.pos.x + cy * 0.55, P.pos.y - 0.05, P.pos.z - sy * 0.55);
      strand.rotation.set(-1.25, P.yaw + Math.PI, calm ? 0 : Math.sin(time * 4) * 0.2, 'YXZ'); strand.scale.setScalar(0.55);
    } else if (sv) {
      strand.position.set(STRAND.x, STRAND.y - 0.05, STRAND.z); strand.scale.setScalar(1);
      strand.rotation.set(calm ? 0 : Math.sin(time * 0.9 + 1) * 0.08, 0.3, calm ? 0 : Math.sin(time * 0.7) * 0.08, 'YXZ');
    }
    kelp.rotation.set(calm ? 0 : Math.sin(time * 0.8) * 0.05, 0, calm ? 0 : Math.sin(time * 0.6 + 2) * 0.05);
    // the gate's rope: frayed through on mending day until Sunny ties the new one
    const frayed = on && !roped();
    ropeFrayed.visible = frayed; ropeWhole.visible = !frayed;
    guide(dt, cp, calm);
  }

  function enter() {   // mending day has begun (a dive in step 'mend', or the saddle card just now)
    fromSave(); toldStart = false; abe = { drops: 0, t: -1 }; nearT = 0;
    say('enter');
  }
  Object.assign(api, {
    begin() {
      active = true; time = 0;
      on = ch3.s.step === 'mend';
      for (const id of IDS) where[id] = 'home';
      if (on) { enter(); plan('mend', true); checkDone(); }
      paintPip(false);
    },
    end() { active = false; pip.classList.add('hidden'); on = false; ringGaps(); },
    homeNow() { if (ch3.s.step !== 'mend' && !allAt('home')) plan('home', true); },   // (js/derby.js, under its fade: the day after supper)
    update(dt, P, t, camera) {
      if (!active) return;
      now = t; time += dt;
      const calm = C.calm();
      const was = on;
      on = ch3.s.step === 'mend';
      if (on && !was) enter();
      if (!on && was) { held = -1; holdStrand = false; paintPip(false); }
      // the folk: to the corral on mending day, home again after (each out of your sight)
      if (on && !allAt('mend')) plan('mend', false, camera);
      else if (!on && !allAt('home')) plan('home', false, camera);
      if (on) {
        // the start: once no card is up (the saddle card, at the end of the evening routine)
        if (!toldStart && !C.parts.story?.open && dt > 0) { toldStart = true; if (count() < 5 || !roped()) hud.toast('Mending day <small>The whole ranch turns out.</small>'); }
        // pick up: swim within 1.2 m of a loose piece (one at a time)
        if (held < 0 && !P.floatUp) for (let i = 0; i < 5; i++) { const p = PIECES[i]; if (p.where === 'sand' && P.pos.distanceToSquared(p.at) < TUNE.PICK_R * TUNE.PICK_R) { pick(i); break; } }
        // the strand: take it from the clump
        if (!holdStrand && !roped() && !P.floatUp) {
          const dx = P.pos.x - STRAND.x, dz = P.pos.z - STRAND.z, y = clamp(P.pos.y, STRAND.y, STRAND.y + STRAND.len), dy = P.pos.y - y;
          if (dx * dx + dz * dz + dy * dy < TUNE.STRAND_R * TUNE.STRAND_R) takeStrand();
        }
        // and hand it to Sunny: swim up to her at the gate
        if (holdStrand && where.sunny === 'mend') {
          const s = CB()?.where?.('sunny');
          if (s && Math.hypot(P.pos.x - s.x, P.pos.z - s.z) < TUNE.GIVE_R && Math.abs(P.pos.y - s.y) < 6) give();
        }
        // Little Abe drops his piece twice, while you are there to see it
        if (Math.hypot(P.pos.x - cr.x, P.pos.z - cr.z) < 26 && where.abe === 'mend') {
          nearT += dt;
          if (abe.drops < TUNE.ABE_DROPS.length && abe.t < 0 && nearT >= TUNE.ABE_DROPS[abe.drops]) { abe.t = 0; abe.drops++; say('abe-drop', { n: abe.drops }); }
        }
        // Jinx: grumbling, then working hardest
        if (where.jinx === 'mend') { const want = count() >= 2 || roped() ? 'hard' : 'grumble'; if (CB()?.folk?.jinx?.idle !== want) CB()?.setIdle?.('jinx', want); }
        if (supperT >= 0 && dt > 0 && !C.parts.story?.open) { supperT -= dt; if (supperT < 0) supper(); }
      }
      draw(dt, camera, calm);
      if (on) workerPieces(dt, calm);
    },
    // ---------- the words (js/ch3story.js asks here first; null = their usual lines). Every line is the design's ----------
    pagesFor(id, q) {
      if (!on || !q) return null;
      const told = (who, q, ...lines) => ({ title: q(who, '').title, html: lines.map((t) => `<span class="ch3-p">${t}</span>`).join('') });   // (a page of narration under their name: no quotation marks)
      switch (id) {
        // (the design tells the swell, the pieces and the rope in its own voice; what they say in quotes is only the rule)
        case 'hattie': return [told('hattie', q, 'A big swell has knocked loose the posts of corral #3.', 'Broken coral pieces lie in the sand near the corral.'), q('hattie', 'Everybody helps, everybody eats.')];
        case 'hollis': return [told('hollis', q, 'A broken piece set back in place will grow again, the way real reef keepers replant coral.')];
        case 'sunny': return roped() ? null : holdStrand ? [told('sunny', q, 'One gate needs new rope.')] : [told('sunny', q, 'One gate needs new rope.', 'Fetch a strand from the kelp by Saddle Key.')];
        default: return null;
      }
    },
    // '?' on mending day: a tally (five pieces, the rope) and what is left to do
    goalHtml(esc = (s) => s) {
      const n = count(), r = roped();
      let h = '<span class="ch3-tally" role="img" aria-label="' + `${n} of 5 coral pieces set${r ? ', the rope tied' : ''}` + '">';
      for (let i = 0; i < 5; i++) h += CORAL_SVG.replace('<svg ', `<svg class="${filled[i] ? '' : 'off'}" `);
      h += '<i></i>' + KELP_SVG.replace('<svg ', `<svg class="${r ? '' : 'off'}" `) + '</span>';
      if (n < 5) h += `<span class="ch3-p">${esc(held >= 0 ? 'Set it on a glowing spot on the ring.' : 'Broken coral pieces lie in the sand near the corral.')}</span>`;
      if (!r) h += `<span class="ch3-p">${esc(holdStrand ? 'Hand it to Sunny.' : 'One gate needs new rope; fetch a strand from the kelp by Saddle Key and hand it to Sunny.')}</span>`;
      return h;
    },
    state: () => ({ on, ring: whole.filter(Boolean).length, held, holdStrand, filled: filled.slice(), mended: ch3.s.mended, rope: roped(), supperT, where: { ...where }, abe: abe.drops }),
    // (for tests) where things are, and the jobs done at once
    pieces: PIECES, gaps: GAPS, kelpAt: KELP, strandAt: STRAND, gate: GATE,
    meshes: { loose, set, glow, kelp, strand, ropeWhole, ropeFrayed, floats, lamps, beacon },
    route: ROUTE, beaconTop: BEACON_TOP,
    pickNow(i = PIECES.findIndex((p) => p.where === 'sand')) { return i >= 0 && pick(i); },
    plantNow(g = filled.indexOf(false)) { return g >= 0 && plant(g); },
    strandNow: () => takeStrand(),
    giveNow: () => give(),
  });
  return api;
}

// mergeColored, keeping each part's own vertex colours (the fronds' gradient) instead of one colour per part
function mergeColoredKeep(parts) {
  const pos = [], nor = [], colr = [];
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3();
  for (const part of parts) {
    const g = part.geo.index ? part.geo.toNonIndexed() : part.geo;
    p.set(...(part.pos || [0, 0, 0])); e.set(...(part.rot || [0, 0, 0])); q.setFromEuler(e); s.setScalar(1);
    g.applyMatrix4(m.compose(p, q, s));
    pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); colr.push(...g.attributes.color.array);
    if (g !== part.geo) part.geo.dispose();
    g.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  out.setAttribute('color', new THREE.Float32BufferAttribute(colr, 3));
  return out;
}
