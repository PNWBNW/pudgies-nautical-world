// Sea grapes (build-plan part 5; docs/CHAPTER3.md "Sea grapes", "Sneak and catch: Dropping"). Little shiny green
// bubbles on stalks, growing on the rocks of the three grape flats, tended like a garden: swim within 1.2 m of a plump,
// bright (ripe) cluster and a bunch is yours, no button. Each flat keeps a couple of little pale ones that are never
// picked (take some, leave some), and a cluster you pick goes pale and is plump again 90 s later, so the flats never run
// dry. You carry up to 6 bunches (a grape pip with a count by the air bar). In a Whisper Weed patch, or within 2 m of
// one, BUBBLE reads DROP: each tap drops a bunch, and they settle in one pile on the patch's grazing lip nearest you, a
// strip of open floor at the fringe with thick weed (density 0.5 or more) close by. Two or more bunches make a bait pile
// (js/sneak.js brings a wild stallion to it). Grapes you didn't drop stay yours.
//   createGrapes(C) -> { count, take(n), add(n), piles, lips, eat(pile), zone(P), inPatch(x, z), clusters, TUNE, ... }
// Saved: the count, as ch3.s.grapes (on each change, never per frame). Everything is built at create time: the clusters
// are one InstancedMesh, the dropped bunches another (ripe or pale by instance colour and scale).
import * as THREE from '../vendor/three.module.min.js';
import { floorY } from './world.js';
import { mulberry32, mergeColored } from './util.js';

const TAU = Math.PI * 2;
const CSS = `
#ch3-pips { display: inline-flex; align-items: center; gap: 2px; margin-left: 8px; font-weight: 700; color: #fff; text-shadow: 0 1px 0 rgba(6, 34, 74, 0.5); }
#ch3-pips.hidden { display: none; }
#ch3-pips svg { width: 22px; height: 22px; display: block; }
#ch3-pips.pop svg { animation: ch3pip 0.35s ease-out; }
@keyframes ch3pip { 40% { transform: scale(1.35); } }
@media (prefers-reduced-motion: reduce) { #ch3-pips.pop svg { animation: none; } }
`;
// our own grape pip: a little bunch of green bubbles on a stalk
const PIP = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3c0 3-1 5-1 8" stroke="#2f6b2a" stroke-width="2" fill="none" stroke-linecap="round"/><g fill="#8fe35a" stroke="#10283c" stroke-width="1.3"><circle cx="9" cy="10" r="3.2"/><circle cx="15" cy="10" r="3.2"/><circle cx="12" cy="14.5" r="3.2"/><circle cx="7.5" cy="15.5" r="2.8"/><circle cx="16.5" cy="15.5" r="2.8"/><circle cx="12" cy="19.5" r="2.8"/></g><circle cx="10" cy="9" r="1" fill="#fff"/><circle cx="16" cy="9" r="1" fill="#fff"/></svg>';

const SHINE = new THREE.Color(2.3, 1.75, 2.6);   // (over 1: times the instance's green it still comes out a pale glint)
// a cluster: three short stalks, each with plump round grapes up it and a shine on each (1212 triangles: 3 stalks of 20, 12 grapes of 80, 12 shines of 16). Bigger
// than the real seaweed, so a child can spot one from the surface
function clusterGeometry() {
  const parts = [], r = mulberry32(77);
  const stalks = [[0, 0, 0.8, 0], [0.2, 0.09, 0.62, 0.55], [-0.18, -0.1, 0.66, -0.5]];
  for (const [sx, sz, len, lean] of stalks) {
    const tx = Math.sin(lean) * len * 0.45;
    parts.push({ geo: new THREE.CylinderGeometry(0.03, 0.045, len, 5, 1), pos: [sx + tx * 0.5, len / 2, sz], rot: [0, 0, -lean * 0.45], color: '#4f8f3a' });
    for (let k = 0; k < 4; k++) {
      const t = 0.34 + k * 0.21, rr = 0.15 - k * 0.014, a = r() * TAU, x = sx + tx * t + Math.cos(a) * 0.07, y = len * t, z = sz + Math.sin(a) * 0.07;
      parts.push({ geo: new THREE.SphereGeometry(rr, 8, 6), pos: [x, y, z], color: '#ffffff' });
      parts.push({ geo: new THREE.SphereGeometry(rr * 0.28, 4, 3), pos: [x - rr * 0.38, y + rr * 0.55, z + rr * 0.55], color: SHINE });
    }
  }
  return mergeColored(parts);
}

export function createGrapes(C) {
  const { scene, world, hud, audio, fx, ch3 } = C;
  const L = C.L || {};
  const TUNE = {
    PER_FLAT: 8, RIPE_PER_FLAT: 6,   // ~24 clusters on 3 flats, ~18 ripe
    PICK_R: 1.2,          // metres from a ripe cluster: picked
    REGROW: 90,           // seconds a picked cluster stays pale
    CARRY: 6,
    EDGE: 2,              // DROP within this of a patch's edge
    LIP_DENSE: 0.5, LIP_R: 2.5,   // the grazing lip: dense weed this thick within this of the pile
    FALL: 0.7,            // seconds a dropped bunch takes to settle
    PILE: 2,              // bunches that make a bait pile
    MAX_PILE: 6,
  };
  if (!document.getElementById('ch3-grapes-css')) { const st = document.createElement('style'); st.id = 'ch3-grapes-css'; st.textContent = CSS; document.head.appendChild(st); }
  const weedDensity = world.weedDensity || (() => 0);
  const SOL = world.solids?.withRocks || world.solids;   // (rock, the big boulders too: as the diver meets them)
  const dist = (x, y, z) => (SOL?.dist ? SOL.dist(x, y, z) : 9);
  const v1 = new THREE.Vector3(), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3();
  // part 7b: ripe reads bright (a vivid green pushed past 1, so even the toon's shadow band stays bright) and a young or
  // picked one pale, yellowish and duller, a step down in brightness as well as in colour (seen from the surface too)
  const GRAPE_TOP = 1.8;   // how much (green) light a ripe cluster gives off, seen from the air
  const RIPE = new THREE.Color('#a8ff52').multiplyScalar(1.6), PALE = new THREE.Color('#f0d860').multiplyScalar(0.6), BAIT = new THREE.Color('#8cff4a').multiplyScalar(1.3);

  // ---------- the clusters on the flats ----------
  const geo = clusterGeometry();
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
  // ink (part 7b): a grape is a round thing, but its low-poly spheres fold at every facet and the ink's crease test drew
  // each fold. The grapes mark themselves soft (the alpha of the ink's off-screen picture, as the sand does), so the
  // ink keeps their outlines (where one grape stands in front of another, or of the rock) and drops the facets. Set
  // before the ink patches the material, with a stable program key; nothing else reads that alpha (the canvas is opaque)
  // From the top (part 7b fix): the sea's skin, seen from the air, lays 80-97% of its own colour over everything under
  // it, so two clusters a step apart in brightness come up the same pale cyan. A ripe one (its colour pushed past 1 in
  // green: ripe and bait, never a young or picked one) also gives off a light of its own, only while the camera is up
  // in the air, strong enough to show through the skin as a green glint; under the water nothing changes
  mat.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n#ifdef USE_COLOR\n\ttotalEmissiveRadiance += vec3(0.15, 1.0, 0.06) * (GRAPE_TOP * step(1.2, vColor.g) * smoothstep(0.1, 0.6, cameraPosition.y));\n#endif')
      .replace('#include <dithering_fragment>', '#include <dithering_fragment>\n\tgl_FragColor.a = 0.5;');
    sh.fragmentShader = '#define GRAPE_TOP ' + GRAPE_TOP.toFixed(2) + '\n' + sh.fragmentShader;
  };
  mat.customProgramCacheKey = () => 'ch3-grapes-soft-2';
  const clusters = [];
  (L.flats || []).forEach((f, fi) => {
    const r = mulberry32(9100 + fi * 31);
    let tries = 0;
    while (clusters.filter((c) => c.flat === fi).length < TUNE.PER_FLAT && tries++ < 400) {
      const a = r() * TAU, d = Math.sqrt(r()) * f.r * 0.85, x = f.x + Math.cos(a) * d, z = f.z + Math.sin(a) * d;
      if (clusters.some((c) => Math.hypot(c.x - x, c.z - z) < 2.4)) continue;
      // on top of whatever is there: the floor, or a ledge's rock
      let y = floorY(x, z) + 0.02;
      for (let k = 0; k < 30 && dist(x, y + 0.12, z) < 0.1; k++) y += 0.1;
      if (y > -1.4) continue;   // (never in the surface band: they grow on the flats, 2 to 5 m down)
      const n = clusters.filter((c) => c.flat === fi).length;
      clusters.push({ flat: fi, x, y, z, yaw: r() * TAU, young: n >= TUNE.RIPE_PER_FLAT, ripe: n < TUNE.RIPE_PER_FLAT, regrow: 0, sway: r() * TAU, s: 0.95 + r() * 0.2, grow: 1 });
    }
  });
  const cmesh = new THREE.InstancedMesh(geo, mat, Math.max(1, clusters.length));
  cmesh.count = clusters.length; cmesh.frustumCulled = false; cmesh.name = 'ch3-grapes';
  cmesh.userData.inkHero = true;   // ink: bold outline (small, bright things you go for, as the fish)
  scene.add(cmesh);
  function placeCluster(i, t = 0) {
    const c = clusters[i];
    const ripe = c.ripe, k = ripe ? 1 : c.young ? 0.62 : 0.55 + 0.25 * Math.min(1, 1 - c.regrow / TUNE.REGROW);
    const sway = C.calm() ? 0 : Math.sin(t * 0.9 + c.sway) * 0.08;
    e.set(sway, c.yaw, sway * 0.6); q.setFromEuler(e); sc.setScalar(c.s * k);
    m4.compose(v1.set(c.x, c.y, c.z), q, sc); cmesh.setMatrixAt(i, m4);
    cmesh.setColorAt(i, ripe ? RIPE : PALE);
  }
  clusters.forEach((_, i) => placeCluster(i));
  cmesh.instanceMatrix.needsUpdate = true; if (cmesh.instanceColor) cmesh.instanceColor.needsUpdate = true;

  // ---------- the Whisper Weed patches: inside, near the edge, the grazing lips ----------
  const patches = (L.weeds || []).map((w) => ({ ...w, cs: Math.cos(w.yaw), sn: Math.sin(w.yaw) }));
  // q < 1: inside the patch's ellipse (the same shape js/waterville.js bakes its density from); and roughly how far
  // outside its edge a point is, in metres
  // (part 7b: one scratch object, filled in place and returned, so the rows that ask every frame allocate nothing; read
  // its fields straight away, the next call overwrites them)
  const near = { i: -1, q: Infinity, edge: Infinity };
  function inPatch(x, z) {
    let best = -1, bq = Infinity, be = Infinity;
    for (let i = 0; i < patches.length; i++) {
      const w = patches[i], dx = x - w.x, dz = z - w.z;
      const u = (dx * w.cs - dz * w.sn) / (w.w / 2), v = (dx * w.sn + dz * w.cs) / (w.h / 2), qq = Math.sqrt(u * u + v * v);
      const edge = qq <= 1 ? 0 : (qq - 1) * (Math.sqrt(dx * dx + dz * dz) / qq);
      if (edge < be || (edge === be && qq < bq)) { best = i; bq = qq; be = edge; }
    }
    if (best < 0) return null;
    near.i = best; near.q = bq; near.edge = be;
    return near;
  }
  // in a patch or within `pad` metres of its edge (under water): its index, else -1
  function zone(P, pad = TUNE.EDGE) {
    if (!P || P.pos.y > 0.2) return -1;
    const z = inPatch(P.pos.x, P.pos.z);
    return z && z.edge <= pad ? z.i : -1;
  }
  // the lips: round each patch, out from its middle, the first open floor past the last thick weed, with thick weed
  // within TUNE.LIP_R and room for a stallion's body further out
  const lips = patches.map((w) => {
    const out = [];
    for (let k = 0; k < 36; k++) {
      const a = (k / 36) * TAU, dx = Math.cos(a), dz = Math.sin(a);
      let lastDense = -1;
      for (let s = 0; s < 22; s += 0.25) if (weedDensity(w.x + dx * s, w.z + dz * s) >= TUNE.LIP_DENSE) lastDense = s;
      if (lastDense < 1) continue;
      let at = -1;
      for (let s = lastDense + 0.75; s <= lastDense + 2; s += 0.25) if (weedDensity(w.x + dx * s, w.z + dz * s) < 0.4) { at = s; break; }
      if (at < 0) continue;
      const x = w.x + dx * at, z = w.z + dz * at, y = floorY(x, z) + 0.06;
      // the stallion grazes facing the weed, its body out over open water: there must be water for it
      const bx = x + dx * 2.6, bz = z + dz * 2.6;
      if (floorY(bx, bz) > -2.6 || dist(bx, floorY(bx, bz) + 1.4, bz) < 1.2 || dist(x, y + 0.5, z) < 0.5) continue;
      out.push({ x, y, z, dx, dz, a, dense: at - lastDense });
    }
    return out;
  });

  // ---------- the dropped bunches: one pile per patch ----------
  const piles = patches.map(() => null);
  const BMAX = TUNE.MAX_PILE * Math.max(1, patches.length);
  const bmesh = new THREE.InstancedMesh(geo, mat, BMAX);
  bmesh.count = 0; bmesh.frustumCulled = false; bmesh.name = 'ch3-bait';
  bmesh.userData.inkHero = true;
  scene.add(bmesh);
  const falls = [];   // { pile, k, t, from }
  const SPOT = [[0, 0], [0.24, 0.1], [-0.2, 0.16], [0.05, -0.24], [0.3, -0.18], [-0.28, -0.12]];
  function layoutBait(time = 0) {
    let n = 0;
    patches.forEach((w, pi) => {
      const p = piles[pi]; if (!p) return;
      for (let k = 0; k < p.n; k++) {
        const fall = falls.find((f) => f.pile === p && f.k === k);
        const [ox, oz] = SPOT[k % SPOT.length];
        const tx = p.x + ox * p.dz + oz * p.dx, tz = p.z - ox * p.dx + oz * p.dz, ty = p.y + 0.04 * k;
        if (fall) {
          const t = Math.min(1, fall.t / TUNE.FALL), s = t * t * (3 - 2 * t);
          v1.set(fall.from.x + (tx - fall.from.x) * s, fall.from.y + (ty - fall.from.y) * s + Math.sin(t * Math.PI) * 0.6, fall.from.z + (tz - fall.from.z) * s);
        } else v1.set(tx, ty, tz);
        e.set(1.25, p.a + k * 1.9, 0.2 * (k % 2 ? 1 : -1)); q.setFromEuler(e); sc.setScalar(1.05);
        m4.compose(v1, q, sc); bmesh.setMatrixAt(n, m4); bmesh.setColorAt(n, BAIT); n++;
      }
    });
    bmesh.count = n;
    bmesh.instanceMatrix.needsUpdate = true; if (bmesh.instanceColor) bmesh.instanceColor.needsUpdate = true;
  }

  // ---------- the carried count and its pip ----------
  let count = 0, active = false;
  const pip = hud.airSlot ? hud.airSlot('ch3-pips') : document.createElement('span');
  pip.innerHTML = PIP + '<b>0</b>';
  pip.setAttribute('aria-label', 'Sea grapes');
  const pipN = pip.querySelector('b');
  function showPip(pop) {
    pipN.textContent = String(count);
    pip.setAttribute('aria-label', count + ' sea grapes');
    pip.classList.toggle('hidden', !(active && count > 0));
    if (pop) { pip.classList.remove('pop'); void pip.offsetWidth; pip.classList.add('pop'); }
  }
  // 'grapes' -> 'catch': two bunches carried. Checked when the count changes, at begin() (a reload), and each frame, so
  // grapes picked before Dusty's talk move the story on as soon as the step is 'grapes'
  function stepOn() { if (active && ch3.s.step === 'grapes' && count >= 2) ch3.setStep('catch'); }
  function setCount(n, pop = true) {
    n = Math.max(0, Math.min(TUNE.CARRY, Math.round(n)));
    if (n === count) return;
    count = n;
    if (ch3.s.grapes !== n) ch3.patch({ grapes: n });   // (saved: chapter3.js saves on the change)
    stepOn();
    showPip(pop);
  }
  // DROP: only in a patch or within 2 m of one, with grapes, while the story is at the grapes or the catch
  const dropStep = () => ['grapes', 'catch', 'tame'].includes(ch3.s.step) && !C.parts.ride?.mounted && !C.parts.sneak?.riding;
  function nearestLip(pi, x, z) {
    let best = null, bd = Infinity;
    for (const l of lips[pi]) { const d = Math.hypot(l.x - x, l.z - z); if (d < bd) { bd = d; best = l; } }
    return best;
  }
  function drop(P) {
    const pi = zone(P);
    if (pi < 0 || count <= 0) return false;
    let p = piles[pi];
    if (!p) {
      const l = nearestLip(pi, P.pos.x, P.pos.z);
      if (!l) return false;
      p = piles[pi] = { patch: pi, x: l.x, y: l.y, z: l.z, dx: l.dx, dz: l.dz, a: Math.atan2(l.dx, l.dz), n: 0, t: 0, dropped: 0, eaten: 0, id: (api.made = (api.made || 0) + 1) };
    }
    if (p.n >= TUNE.MAX_PILE) return false;
    falls.push({ pile: p, k: p.n, t: 0, from: P.pos.clone() });
    p.n++; p.dropped++;
    setCount(count - 1);
    audio.bait?.();
    api.emit('drop', p);
    return true;
  }
  C.act.add({ id: 'drop', word: 'DROP', prio: 2, near: (P) => (active && count > 0 && dropStep() && zone(P) >= 0 ? 0.5 : null), run: (P) => drop(P) });

  // ---------- picking ----------
  function pickAround(P, time) {
    if (count >= TUNE.CARRY || P.pos.y > -0.6) return;
    for (let i = 0; i < clusters.length; i++) {
      const c = clusters[i];
      if (!c.ripe) continue;
      const dx = P.pos.x - c.x, dy = P.pos.y - (c.y + 0.25), dz = P.pos.z - c.z;
      if (dx * dx + dy * dy + dz * dz > TUNE.PICK_R * TUNE.PICK_R) continue;
      c.ripe = false; c.regrow = TUNE.REGROW;
      placeCluster(i, time); cmesh.instanceMatrix.needsUpdate = true; if (cmesh.instanceColor) cmesh.instanceColor.needsUpdate = true;
      setCount(count + 1);
      hud.toast('+1 <small>sea grapes</small>');
      audio.stare?.();
      fx.spark?.(v1.set(c.x, c.y + 0.3, c.z), 6, 0x9cf06a, 2);
      api.picked++;
      api.emit('pick', c);
      if (count >= TUNE.CARRY) return;
    }
  }

  const subs = {};
  const api = {
    TUNE, clusters, lips, piles, patches, picked: 0, made: 0,
    get count() { return count; },
    take(n = 1) { if (count < n) return false; setCount(count - n); return true; },
    add(n = 1) { setCount(count + n); },
    set(n) { setCount(n, false); },
    eat(p) {   // a stallion eats one bunch from a pile; the pile is gone with its last
      if (!p || p.n <= 0) return false;
      p.n--; p.eaten++;
      for (let i = falls.length - 1; i >= 0; i--) if (falls[i].pile === p && falls[i].k >= p.n) falls.splice(i, 1);
      if (p.n <= 0 && piles[p.patch] === p) piles[p.patch] = null;
      layoutBait(); return true;
    },
    clear(p) { if (p && piles[p.patch] === p) { piles[p.patch] = null; layoutBait(); } },
    zone, inPatch, drop, weedDensity,
    ripe(flat) { return clusters.filter((c) => c.ripe && (flat === undefined || c.flat === flat)).length; },
    on(ev, f) { (subs[ev] ||= []).push(f); },
    emit(ev, ...a) { for (const f of subs[ev] || []) { try { f(...a); } catch (err) { console.warn(err); } } },
    begin() { active = true; count = Math.max(0, Math.min(TUNE.CARRY, ch3.s.grapes | 0)); showPip(false); stepOn(); },
    end() { active = false; pip.classList.add('hidden'); },
    update(dt, P, time) {
      if (!active) return;
      stepOn();   // (a string compare: cheap; see stepOn)
      // regrowing
      let dirty = false;
      for (let i = 0; i < clusters.length; i++) {
        const c = clusters[i];
        if (!c.ripe && !c.young) {
          const was = c.regrow; c.regrow = Math.max(0, c.regrow - dt);
          if (c.regrow <= 0) { c.ripe = true; dirty = true; placeCluster(i, time); }
          else if (Math.floor(was / 6) !== Math.floor(c.regrow / 6)) { dirty = true; placeCluster(i, time); }   // (swelling slowly back)
        }
      }
      // a gentle sway, only for clusters near enough to see
      if (!C.calm()) {
        for (let i = 0; i < clusters.length; i++) { const c = clusters[i]; if (Math.abs(c.x - P.pos.x) < 30 && Math.abs(c.z - P.pos.z) < 30) { placeCluster(i, time); dirty = true; } }
      }
      if (dirty) { cmesh.instanceMatrix.needsUpdate = true; if (cmesh.instanceColor) cmesh.instanceColor.needsUpdate = true; }
      if (P && !P.floatUp) pickAround(P, time);
      // piles: settling bunches, and age
      let fallen = false;
      for (let i = falls.length - 1; i >= 0; i--) { const f = falls[i]; f.t += dt; fallen = true; if (f.t >= TUNE.FALL) { falls.splice(i, 1); C.fx?.puff?.(v1.set(f.pile.x, f.pile.y + 0.1, f.pile.z), 2, 0.4); } }
      for (const p of piles) if (p) p.t += dt;
      if (fallen || bmesh.count !== piles.reduce((n, p) => n + (p ? p.n : 0), 0)) layoutBait(time);
    },
  };
  return api;
}
