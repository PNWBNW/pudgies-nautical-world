// The Wet Barn's evening routine (build-plan part 6; docs/CHAPTER3.md "Riding back, and looking after your stallion",
// "Care, chores and choices"). Three quick jobs at your stallion's stall, each with one thumb:
//   FEED     BUBBLE (or E) at the stall's front: a bunch of grapes if you carry one, else sea-lettuce hay from the
//            barn's rack (always free, so nobody's stuck). It munches.
//   BRUSH    hold BUBBLE (or E) for 2 s: the scales sparkle and it leans into the brush.
//   BEDDING  tap the stall's old seagrass bed (its mark), or BUBBLE when it is the nearest job: a fresh green one.
// At the job point (a little out from the stall's front) the camera swings round to a three-quarter view of its head
// and flank (js/ch3cam.js), so the munching, the sparkle and the lean show.
// Each gives +0.25 energy once a rest (a rest: each time it goes into its stall); three ticks by the air bar show what
// is done. The first time (step 'care'): then Ma Hattie walks it out to corral #1, you put on the saddle and bridle (a
// short card, two pictures), and the step is 'mend'. Later rests: it walks out to the barn door and waits for you.
//   createCare(C) -> { begin, end, update, newRest(), done: { feed, brush, bed }, jobs(), feedNow(), brushNow(), bedNow() }
// Saved (js/ch3state.js API only): talked 'fed' / 'brushed' / 'bedded' the first time (so a reload mid-way resumes),
// 'saddled' and the step at the end; the energy by ride.saveEnergy() after a job. Nothing here every frame.
import * as THREE from '../vendor/three.module.min.js';
import { mergeColored, clamp, damp, addNoise } from './util.js';
import { EXTRA_SVG } from './satchel.js';
import { camDirector } from './ch3cam.js';

const CSS = `
#ch3-ticks { display: inline-flex; align-items: center; gap: 2px; margin-left: 8px; }
#ch3-ticks.hidden { display: none; }
#ch3-ticks i { position: relative; display: block; width: 24px; height: 24px; border-radius: 50%; background: rgba(6, 30, 72, 0.5); border: 2px solid rgba(255, 255, 255, 0.55); }
#ch3-ticks i svg { position: absolute; inset: 2px; width: 16px; height: 16px; }
#ch3-ticks i.on { background: #5fcf6a; border-color: #fff; }
#ch3-ticks i.on::after { content: ''; position: absolute; right: -4px; bottom: -3px; width: 7px; height: 11px; border: solid #10283c; border-width: 0 3px 3px 0; transform: rotate(40deg); background: none; }
#btnB.ch3-holding { box-shadow: 0 0 0 4px rgba(255, 255, 255, 0.35), 0 0 0 calc(4px + 5px * var(--ch3-hold, 0)) #ffd766; }
.ch3-pics { display: flex; justify-content: center; gap: 14px; margin: 2px 0 6px; }
.ch3-pics svg { width: 86px; height: 86px; }
`;
// our own art: a grape bunch, a brush, a seagrass bed (the ticks); the bed's mark
const ICON = {
  feed: '<svg viewBox="0 0 20 20" aria-hidden="true"><g fill="#7fe04a" stroke="#10283c" stroke-width="1.3"><circle cx="7" cy="8" r="3"/><circle cx="13" cy="8" r="3"/><circle cx="10" cy="13" r="3"/></g><path d="M10 5V2" stroke="#10283c" stroke-width="1.5" stroke-linecap="round"/></svg>',
  brush: '<svg viewBox="0 0 20 20" aria-hidden="true"><rect x="3" y="9" width="14" height="5" rx="2" fill="#c98a4e" stroke="#10283c" stroke-width="1.3"/><path d="M5 14v3M8 14v3M11 14v3M14 14v3" stroke="#10283c" stroke-width="1.4" stroke-linecap="round"/><path d="M7 9c0-3 2-5 6-5" fill="none" stroke="#10283c" stroke-width="1.5" stroke-linecap="round"/></svg>',
  bed: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M2 16c2-5 14-5 16 0z" fill="#8fd16a" stroke="#10283c" stroke-width="1.3" stroke-linejoin="round"/><path d="M6 13c0-4 1-6 2-8M10 12c0-4 0-6 1-9M14 13c0-3-1-5-2-7" fill="none" stroke="#10283c" stroke-width="1.3" stroke-linecap="round"/></svg>',
};
const BED_MARK = '<svg viewBox="0 0 52 52" aria-hidden="true"><path d="M26 4C14 4 5 11.6 5 21c0 6 3.6 11 9 14l-2 11 10.4-7.2c1.2.2 2.4.2 3.6.2 12 0 21-7.6 21-17S38 4 26 4z" fill="#fff" stroke="#10283c" stroke-width="2.6" stroke-linejoin="round"/><path d="M12 30c3-7 25-7 28 0z" fill="#8fd16a" stroke="#10283c" stroke-width="2.2" stroke-linejoin="round"/><path d="M18 27c0-6 2-10 4-14M26 26c0-6 0-10 2-15M34 27c0-5-2-9-4-12" fill="none" stroke="#3f8a3a" stroke-width="2.4" stroke-linecap="round"/></svg>';
const JOBS = ['feed', 'brush', 'bed'];
const SAID = { feed: 'fed', brush: 'brushed', bed: 'bedded' };

export function createCare(C) {
  const { hooks, hud, audio, fx, ch3, scene } = C;
  const L = C.L || {};
  const barn = L.wetBarn;
  const TUNE = { REACH: 3.6, BED_REACH: 6.5, JOB: 0.25, BRUSH: 2, FEED_FLY: 0.7, MUNCH: 2.2,
    // at the job point the camera swings to a three-quarter view from the stall front's south side, on its head and
    // flank (you off to one side of the picture, never between the camera and your stallion)
    CAM_X: -0.5, CAM_Z: -3.9, CAM_Y: -2.9, CAM_RATE: 3, CAM_OFF: 1.4, CAM_HOLD: 1.2,
    JP_BACK: 2.2 };   // (the job point: this far out from the stall's front rail, so its head stays clear of you)
  const api = { TUNE, log: [] };
  let now = 0;
  const say = (ev, o = {}) => api.log.push({ ev, t: +now.toFixed(2), ...o });
  if (!barn) return Object.assign(api, { begin() {}, end() {}, update() {}, newRest() {}, done: { feed: false, brush: false, bed: false }, jobs: () => 0 });
  if (!document.getElementById('ch3-care-css')) { const st = document.createElement('style'); st.id = 'ch3-care-css'; st.textContent = CSS; document.head.appendChild(st); }
  const R = () => C.parts.ride;
  const syn = audio.synth;

  // where the jobs are done: just outside the stall's front, above its head, in the air pocket's breathing band (a
  // snorkeller's air never ticks while they work); the bed on the stall's floor
  const sx0 = barn.x1 - 3.4, sz = barn.stall.z, fy = barn.y;
  const JP = new THREE.Vector3(sx0 - TUNE.JP_BACK, Math.max(fy + 1.7, (barn.pocket?.y ?? barn.y + 3.5) - 0.8), sz);
  const BED = new THREE.Vector3(barn.x1 - 1.7, fy + 0.05, sz);
  const RACK = new THREE.Vector3(barn.x0 + 2.7, fy + 2.9, barn.z1 - 0.9);
  const cam = camDirector(C);
  const camAt = new THREE.Vector3(sx0 + TUNE.CAM_X, TUNE.CAM_Y, sz + TUNE.CAM_Z), camLook = new THREE.Vector3(), camFrom = new THREE.Vector3(sx0 - 1, TUNE.CAM_Y, sz);
  let camOn = false, camHold = 0;

  // ---------- the beds (old and fresh) and the food, made now (hidden till there is a stallion) ----------
  function bedGeo(cols, seed) {
    const parts = [];
    let r = seed;
    const rnd = () => ((r = (r * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 14; i++) {
      const x = (rnd() - 0.5) * 2.2, z = (rnd() - 0.5) * 2.3;
      parts.push({ geo: new THREE.SphereGeometry(0.55, 7, 4), pos: [x, 0.04, z], scale: [1, 0.32, 0.9 + rnd() * 0.4], rot: [0, rnd() * 3, 0], color: cols[i % cols.length] });
    }
    for (let i = 0; i < 10; i++) {   // a few blades sticking up
      const x = (rnd() - 0.5) * 2, z = (rnd() - 0.5) * 2.1;
      parts.push({ geo: new THREE.ConeGeometry(0.07, 0.55, 4), pos: [x, 0.3, z], rot: [(rnd() - 0.5) * 0.9, 0, (rnd() - 0.5) * 0.9], color: cols[(i + 1) % cols.length] });
    }
    return mergeColored(parts);
  }
  const bedMat = new THREE.MeshLambertMaterial({ vertexColors: true });
  addNoise(bedMat, 'diffuseColor.rgb = nzSoft(nzSoft(diffuseColor.rgb, nzP * vec3(1.0, 1.0, 0.25), 0.22, 0.7), nzP, 1.2, 0.5);');   // stalks lying about
  bedMat.userData.inkSoft = true;   // ink: a soft heap, as the sand
  const oldBed = new THREE.Mesh(bedGeo(['#9a8a5c', '#86774e', '#a99866'], 77), bedMat);
  const newBed = new THREE.Mesh(bedGeo(['#7fc96a', '#5fb85a', '#a2dc7a'], 91), bedMat);
  for (const m of [oldBed, newBed]) { m.position.copy(BED); m.visible = false; m.name = 'ch3-bed'; scene.add(m); }
  const foodMat = new THREE.MeshLambertMaterial({ vertexColors: true });
  const grapesMesh = new THREE.Mesh(mergeColored([
    { geo: new THREE.SphereGeometry(0.12, 8, 6), pos: [-0.1, 0, 0], color: '#7fe04a' }, { geo: new THREE.SphereGeometry(0.12, 8, 6), pos: [0.1, 0, 0], color: '#86e454' },
    { geo: new THREE.SphereGeometry(0.12, 8, 6), pos: [0, -0.17, 0], color: '#7fe04a' }, { geo: new THREE.SphereGeometry(0.11, 8, 6), pos: [0, 0.1, 0.1], color: '#9bea6a' },
    { geo: new THREE.CylinderGeometry(0.02, 0.02, 0.18, 4), pos: [0, 0.2, 0], color: '#5a7a2a' },
  ]), foodMat);
  const hayMesh = new THREE.Mesh(mergeColored([
    { geo: new THREE.SphereGeometry(0.22, 7, 5), scale: [1.2, 0.7, 1], color: '#7fc06a' }, { geo: new THREE.SphereGeometry(0.17, 7, 5), pos: [0.14, 0.08, 0.05], color: '#9ad27a' },
    { geo: new THREE.SphereGeometry(0.15, 7, 5), pos: [-0.15, 0.06, -0.04], color: '#6fb85a' },
  ]), foodMat);
  for (const m of [grapesMesh, hayMesh]) { m.visible = false; m.userData.inkHero = true; m.name = 'ch3-feed'; scene.add(m); }

  // ---------- the ticks by the air bar ----------
  const ticks = hud.airSlot ? hud.airSlot('ch3-ticks') : document.createElement('span');
  ticks.innerHTML = JOBS.map((j) => `<i data-j="${j}">${ICON[j]}</i>`).join('');
  ticks.classList.add('hidden'); ticks.setAttribute('role', 'img');
  const tickEls = {}; for (const i of ticks.querySelectorAll('i')) tickEls[i.dataset.j] = i;
  const btnB = document.getElementById('btnB');

  // ---------- this rest's jobs ----------
  const done = { feed: false, brush: false, bed: false };
  let active = false, firstEvening = false, flyT = -1, munchT = 0, food = null, brushK = 0, sparkT = 0, gleamT = 0, finished = false;
  const fromP = new THREE.Vector3(), mouth = new THREE.Vector3(), v1 = new THREE.Vector3(), v2 = new THREE.Vector3();
  function newRest() {
    const t = ch3.s.talked, first = ch3.s.step === 'care';
    firstEvening = first; finished = false;
    for (const j of JOBS) done[j] = first ? t.includes(SAID[j]) : false;
    oldBed.visible = !done.bed; newBed.visible = done.bed;
    say('rest', { first, ...done });
    paintTicks();
  }
  function paintTicks() {
    for (const j of JOBS) { const on = done[j]; if (tickEls[j].classList.contains('on') !== on) tickEls[j].classList.toggle('on', on); }
    ticks.setAttribute('aria-label', 'Stall jobs: ' + JOBS.map((j) => (j === 'bed' ? 'bedding' : j) + (done[j] ? ' done' : '')).join(', '));
  }
  const jobs = () => JOBS.reduce((n, j) => n + (done[j] ? 1 : 0), 0);
  // (its stall, or backing into it on the last steps: the jobs read on BUBBLE the moment it is there, never a gap)
  const atStall = (r) => !!r && !!r.h && r.h.visible && (r.inStall || (r.mode === 'toStall' && !!r.stall && Math.hypot(r.h.pos.x - r.stall.x, r.h.pos.z - r.stall.z) < 3.6));
  const here = () => active && atStall(R()) && !C.parts.story?.open;
  function finishJob(j) {
    done[j] = true;
    const r = R();
    if (r) { r.addEnergy(TUNE.JOB); r.saveEnergy(); }
    if (firstEvening && !ch3.s.talked.includes(SAID[j])) ch3.patch({ talked: [...ch3.s.talked, SAID[j]] });
    say(j, { energy: r ? +r.energy.toFixed(3) : null });
    paintTicks();
    if (jobs() === 3) allDone();
  }
  function allDone() {
    if (finished) return;
    finished = true;
    const r = R(), h = r?.h;
    say('all', { first: firstEvening });
    if (firstEvening && ch3.s.step === 'care') {
      if (!ch3.s.talked.includes('saddled')) ch3.patch({ talked: [...ch3.s.talked, 'saddled'] });
      if (h) h.tack = true;
      ch3.setStep('mend');
      firstEvening = false;
      C.card?.('Saddle and bridle', `<span class="ch3-pics">${EXTRA_SVG.saddle || ''}${EXTRA_SVG.bridle || ''}</span>`
        + '<span class="ch3-p">Fed, brushed and bedded down. Ma Hattie walks your stallion out to corral #1 for a good rest.</span>'
        + '<span class="ch3-p">Tom\'s saddle and bridle fit like they were made for it.</span>');
      r?.toCorral();
    } else {
      hud.toast('All done! <small>Your stallion is rested and ready to ride.</small>');
      r?.leaveStall();
    }
  }

  // jobs still to do, and your stallion in its stall or on its way in (Dusty's TALK yields to them at the stall front)
  function jobsDue() { const r = R(); return active && !!r && (r.mode === 'stall' || r.mode === 'toStall') && !(done.feed && done.brush && done.bed); }
  // ---------- the three rows (js/talk.js) ----------
  function nearJob(P) {
    if (!here()) return null;
    const d = P.pos.distanceTo(JP);
    return d < TUNE.REACH ? d : null;
  }
  C.act.add({
    id: 'care-feed', word: 'FEED', prio: 4, label: 'Feed your stallion',
    near(P) { if (done.feed || flyT >= 0 || munchT > 0) return null; return nearJob(P); },
    run(P) { feed(P); },
  });
  C.act.add({
    id: 'care-brush', word: 'BRUSH', prio: 3, hold: TUNE.BRUSH, label: 'Brush your stallion',
    near(P) { if (done.brush || !done.feed && flyT >= 0) return null; return nearJob(P); },
    run() { brushed(); },
  });
  C.act.add({
    id: 'care-bed', word: 'BEDDING', prio: 1, label: 'Fresh bedding', glyph: 'bed', svg: BED_MARK,
    near(P) {   // (at the stall's front it is the last of the three on BUBBLE; by the bed, the bed's own)
      if (done.bed || !here()) return null;
      const j = P.pos.distanceTo(JP); if (j < TUNE.REACH) return j + 0.01;
      const d = P.pos.distanceTo(BED); return d < TUNE.BED_REACH ? d + 0.9 : null;
    },
    mark(out) { out.set(BED.x - 0.6, BED.y + 1.0, BED.z + 1.1); return true; },
    run(P) { bed(P); },
  });

  function feed(P) {
    if (done.feed || flyT >= 0 || !here()) return;
    const g = C.parts.grapes;
    const grape = !!(g && g.count > 0 && g.take(1));
    food = grape ? grapesMesh : hayMesh;
    if (grape) fromP.copy(P.pos); else fromP.copy(RACK);
    food.position.copy(fromP); food.scale.setScalar(1); food.visible = true;
    flyT = 0;
    audio.dash?.(0.2);
    hud.toast(grape ? 'Sea grapes! <small>Its favourite.</small>' : 'Sea-lettuce hay <small>from the rack, always free.</small>');
    say('feedStart', { grape });
  }
  function brushed() {
    if (done.brush || !here()) return;
    const h = R().h;
    fx.spark?.(v1.copy(h.pos).setY(h.pos.y + 0.6), 14, 0xfff2b0, 2.2);
    syn?.tone({ freq: 660, to: 990, dur: 0.25, type: 'triangle', vol: 0.05 }); syn?.tone({ freq: 990, to: 1320, dur: 0.3, type: 'triangle', vol: 0.04, delay: 0.2 });
    gleamT = 1.5;
    say('brushHeld', { held: +(hooks.input?.b?.heldFor || 0).toFixed(2) });
    hud.toast('So shiny! <small>It leans right into the brush.</small>');
    finishJob('brush');
  }
  function bed() {
    if (done.bed || !here()) return;
    oldBed.visible = false; newBed.visible = true;
    fx.puff?.(v1.copy(BED).setY(BED.y + 0.4), 8, 1.2);
    fx.bubbles?.(v1, 6, 0.12, 1);
    syn?.noise({ dur: 0.35, vol: 0.06, from: 500, to: 1600 });
    hud.toast('Fresh bedding! <small>Soft and green.</small>');
    finishJob('bed');
  }

  function update(dt, P, time, camera) {
    now = time;
    if (!active) return;
    const r = R(), h = r?.h;
    stallCam(dt, P, r, h, camera?.aspect || 1);
    const showBeds = !!(ch3.ranch.stallion);
    if (oldBed.visible && !showBeds) oldBed.visible = false;
    if (!showBeds && newBed.visible) newBed.visible = false;
    if (showBeds && !oldBed.visible && !newBed.visible) { oldBed.visible = !done.bed; newBed.visible = done.bed; }
    const inStall = atStall(r);
    // the ticks: while it is in its stall and you are in or by the barn
    const near = inStall && P.pos.x > barn.x0 - 6 && P.pos.x < barn.x1 + 2 && P.pos.z > barn.z0 - 6 && P.pos.z < barn.z1 + 6;
    if (ticks.classList.contains('hidden') === near) { ticks.classList.toggle('hidden', !near); document.body.classList.toggle('ch3-barn', near); }   // (the tips go up out of the stall's way: style.css)
    if (!inStall || dt <= 0) { brushK = 0; holdRing(0); return; }
    // the food on its way, then munching
    if (flyT >= 0 && food) {
      flyT += dt;
      h.s.mouthAnchor.getWorldPosition(mouth);
      const u = clamp(flyT / TUNE.FEED_FLY, 0, 1);
      food.position.lerpVectors(fromP, mouth, u); food.position.y += Math.sin(u * Math.PI) * 0.8;
      if (u >= 1) { flyT = -1; munchT = TUNE.MUNCH; }
    }
    if (munchT > 0) {
      munchT -= dt;
      h.eating = true;
      h.s.mouthAnchor.getWorldPosition(mouth);
      food.position.copy(mouth); food.scale.setScalar(Math.max(0.05, munchT / TUNE.MUNCH));
      if (Math.floor((munchT + dt) * 3) !== Math.floor(munchT * 3)) syn?.noise({ dur: 0.07, vol: 0.05, from: 2400, to: 900 });
      if (munchT <= 0) { food.visible = false; food = null; finishJob('feed'); }
    }
    // brushing: while BUBBLE is held on BRUSH, it sparkles and leans in
    const ib = hooks.input?.b;
    const brushing = !done.brush && C.act.best && C.act.best.id === 'care-brush' && ib && ib.down;
    brushK += ((brushing ? 1 : 0) - brushK) * damp(6, dt);
    holdRing(brushing ? clamp(ib.heldFor / TUNE.BRUSH, 0, 1) : 0);
    if (brushing) {
      sparkT -= dt;
      if (sparkT <= 0) { sparkT = 0.18; fx.spark?.(v1.set(h.pos.x - 0.5 + Math.random(), h.pos.y + 0.2 + Math.random() * 1.2, h.pos.z - 0.8 + Math.random() * 1.6), 2, 0xfff2b0, 1.2); }
    }
    if (gleamT > 0) gleamT -= dt;
    // leaning into the brush (toward you), looking at you; the mood: fresh and happy once cared for
    const side = P.pos.z < h.pos.z ? 1 : -1;
    h.roll += (side * 0.16 * brushK - h.roll) * damp(4, dt);
    if (brushK > 0.05 || munchT > 0) h.look = munchT > 0 ? null : P.pos;
    const e = r.energy;
    h.moodName = e < r.TUNE.WORN ? 'tired' : (gleamT > 0 || brushK > 0.2 || jobs() >= 2 || e >= 0.75) ? 'happy' : 'calm';
  }
  // the stall camera (js/ch3cam.js): asked for each frame while you are at the job point with your stallion in its stall
  // (a moment longer as a job finishes); the director eases in and back out to main.js's chase camera
  const tall = (aspect) => clamp((1 - aspect) * 5, 0, 2.6);   // (a screen held upright is narrow: further back, so all of its head and flank fit)
  function stallCam(dt, P, r, h, aspect) {
    // ch3 part 7c fix: while a card is open the camera stays as it is (talking never moves it): the stall view, if it
    // was on, holds till the card is shut; if it was off, it doesn't come on
    if (!C.parts.story?.open) {
      const there = atStall(r) && !r.mounted && P.pos.distanceTo(JP) < TUNE.REACH + (camOn ? TUNE.CAM_OFF : 0);
      if (there) { camOn = true; camHold = TUNE.CAM_HOLD; }
      else if (camOn && (camHold -= dt) <= 0) camOn = false;
    }
    if (!camOn || !h) return;
    // its head and flank, a little toward you (the food flies there, the brush is there)
    camAt.set(sx0 + TUNE.CAM_X - tall(aspect), TUNE.CAM_Y, sz + TUNE.CAM_Z);
    camLook.set(h.pos.x - 1.0, h.pos.y + 0.5, h.pos.z).lerp(P.pos, 0.25);
    cam.want(camAt, camLook, 0, TUNE.CAM_RATE, camFrom);
  }
  let ringOn = false;
  function holdRing(k) {
    if (!btnB) return;
    const on = k > 0;
    if (on !== ringOn) { ringOn = on; btnB.classList.toggle('ch3-holding', on); }
    if (on) btnB.style.setProperty('--ch3-hold', k.toFixed(2));
  }

  Object.assign(api, {
    begin() {
      active = true; newRest();
      // at the stall front the jobs have BUBBLE, not Dusty's TALK (Dusty swims by the stalls, up in the air pocket to talk): while your stallion is in
      // its stall or walking in, with jobs left, Dusty's row stays quiet within the jobs' reach (TALK from further off)
      const dusty = C.act.rows?.find((r) => r.id === 'talk-dusty');
      if (dusty && !dusty.careQuiet) {
        const near0 = dusty.near;
        dusty.careQuiet = true;
        dusty.near = (P) => (jobsDue() && P.pos.distanceToSquared(JP) < (TUNE.REACH + 0.3) * (TUNE.REACH + 0.3) ? null : near0.call(dusty, P));
      }
    },
    end() { active = false; ticks.classList.add('hidden'); document.body.classList.remove('ch3-barn'); holdRing(0); if (food) { food.visible = false; food = null; } flyT = -1; munchT = 0; oldBed.visible = newBed.visible = false; },
    update, newRest, done, jobs,
    // (for tests)
    feedNow() { feed(C.P); }, brushNow() { brushed(); }, bedNow() { bed(); },
    jobPoint: JP, bedPoint: BED,
  });
  // (live getters: Object.assign would copy their values once)
  Object.defineProperties(api, {
    munching: { get: () => munchT > 0 || flyT >= 0 },
    camOn: { get: () => camOn },
  });
  return api;
}
