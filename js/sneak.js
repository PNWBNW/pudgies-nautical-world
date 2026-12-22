// Sneak and catch (build-plan part 5; docs/CHAPTER3.md "Sneak and catch"). Two or more bunches of sea grapes on a
// patch's grazing lip (js/grapes.js) bring a wild tide stallion in from open water 6 to 12 s later (a shimmer first,
// then the silhouette): your favourite if one has looked back at you (js/stallions.js), else one of that patch's band.
// It grazes 10 s a bunch, tail to the open water, and every 3 to 5 s lifts its head for a second to look round.
//   Hidden  in thick weed (density 0.5 or more), not above the canopy (the surface band counts as inside)
//   Slow    under 1.2 m/s
//   Seen    not hidden: noticed within 10 m, or 14 m while its head is up      (the alarm fills, 0.8/s and more if fast)
//   Heard   hidden but not slow: the fronds rustle; noticed within 7 m          (0.5/s, and more if fast)
//   Hidden and slow: never noticed, right up to touching. A missed dash or a bubble ring within 8 m: always noticed.
// The alarm shows only on the stallion (ears up, mane flared, it stops chewing and turns to look); full, it bolts to
// open water, and the pile stays for the next one, 20 s later. In a patch with grapes down, the left thumb's inner 60%
// creeps (0 to 1.2 m/s; up to 85% stays a creep; past it you swim), and C creeps on a keyboard. Within 3.5 m the lock
// ring settles on it, and DASH throws you onto its back (mid-glance: off balance). Then js/tame.js takes over, if it
// is here; if not, the stallion shakes you off kindly and swims to another patch.
//   createSneak(C) -> { begin, end, update, control, takeDash, swimSpeed, pose, noLock, onDash, onRing, rehome(h, away?), arriveNow(),
//                       visit, alarm, caught, last, riding, look(P), TUNE }
// Nothing here is saved but the step ('catch' -> 'tame' on a landed jump) and the tips seen (ch3.s.talked).
import * as THREE from '../vendor/three.module.min.js';
import { RIDE_SEAT } from './penguin.js';
import { floorY } from './world.js';
import { COATS } from './stallion.js';

const CSS = `
#stick .ch3-creep { position: absolute; left: 50%; top: 50%; width: 72px; height: 72px; margin: -36px 0 0 -36px; border-radius: 50%; border: 2px solid rgba(196, 255, 170, 0.7); box-shadow: 0 0 10px rgba(160, 240, 140, 0.45), inset 0 0 8px rgba(160, 240, 140, 0.3); opacity: 0; transition: opacity 0.3s; pointer-events: none; }
#stick.ch3-creeping .ch3-creep { opacity: 1; animation: ch3creep 2.4s ease-in-out infinite; }
@keyframes ch3creep { 50% { box-shadow: 0 0 16px rgba(160, 240, 140, 0.6), inset 0 0 10px rgba(160, 240, 140, 0.35); } }
@media (prefers-reduced-motion: reduce) { #stick.ch3-creeping .ch3-creep { animation: none; } }
`;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const angDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));

export function createSneak(C) {
  const { hooks, hud, audio, fx, ch3, scene } = C;
  const TUNE = {
    ARRIVE: [6, 12],    // seconds from the pile to the stallion grazing at it
    EAT: 10,            // seconds a bunch
    GLANCE: [3, 5], GLANCE_T: 1,   // every 3 to 5 s its head comes up for 1 s
    SEEN_R: 10, SEEN_UP_R: 14, HEARD_R: 7, ALWAYS_R: 8,
    SLOW: 1.2,          // m/s
    SEEN_RATE: 0.8, HEARD_RATE: 0.5, DRAIN: 0.25, FAST_K: 0.6,   // the alarm (/s); FAST_K: more for every m/s over SLOW
    DENSE: 0.5,         // hidden in weed this thick
    JUMP_R: 3.5, JUMP_T: 0.5,
    JUMP_OFF: 4.0,      // metres: the ring comes on at JUMP_R and goes off only past this (no flicker as its head bobs)
    JUMP_GRACE: 0.5,    // seconds: a DASH while the ring shows, or this soon after it did (to JUMP_OFF + 0.5 m), jumps
    NEAR: 1.5, NEAR_AIM: 0.6,   // a near miss: hidden and slow, a DASH aimed at it (0.6 rad) from up to JUMP_R + 1.5 m
    LUNGE: 0.6,         //   ... for this long the dash may carry you into reach (then it is the jump), and its own speed
    NEAR_BUMP: 0.35,    //   isn't heard; if it never reaches, the stallion only looks up (the alarm, this much)
    GHOST_R: 18,        // metres: within this of the visiting stallion it shows through the weed (and you), softly
    RELOC_R: 60,        // metres: a visitor this far from the camera, or out of view, may come in from open water
    AIM: 0.4, AIM_R: 12,   // within AIM_R of it while it grazes, the view turns this far (0..1) from you toward it
    ORBIT: 0.4,         //   ... and swings this far (rad) round you, so you, in front, don't stand right over it
    RUSH: 3.2,          // m/s: jumping from faster than this, it bolts instead
    DUCK: 2.7,          // m/s: up and down this fast isn't heard (ducking under from the top: main.js pushes 2.6 down)
    RETRY: 20,          // seconds after a bolt (or a shake-off) before the next stallion comes to the pile
    CREEP_MAX: 1.15, CREEP_IN: 0.6, CREEP_GIVE: 0.85,   // the creep zone on the left thumb
    ZONE_IN: 2, ZONE_OUT: 3,   // the creep zone: in a patch or this near its edge (in, and out again: no flicker)
    BODY_R: 0.9,        // metres: the stallion's body, round the line from tail to lips
    SHAKE: 1.6,         // seconds on its back before it shakes you off (no taming part)
    LEAVE: 3,           // seconds of a happy look before a stallion that has eaten the pile swims off
  };
  if (!document.getElementById('ch3-sneak-css')) { const st = document.createElement('style'); st.id = 'ch3-sneak-css'; st.textContent = CSS; document.head.appendChild(st); }
  const stickEl = document.getElementById('stick');
  const ringEl = document.createElement('div'); ringEl.className = 'ch3-creep';
  stickEl?.appendChild(ringEl);

  // ---------- the shimmer: where a stallion is about to come in from (an unlit glow, drawn after the ink) ----------
  const glowTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 2, 32, 32, 31);
    gr.addColorStop(0, 'rgba(255,255,255,0.95)'); gr.addColorStop(0.35, 'rgba(200,255,240,0.45)'); gr.addColorStop(1, 'rgba(160,240,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  const shimmer = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xd8fff4, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 }));
  shimmer.material.userData.inkKind = 0;   // ink: a glow, never outlined
  shimmer.visible = false; shimmer.scale.setScalar(3.2); shimmer.name = 'ch3-shimmer';
  scene.add(shimmer);
  let shimT = 0;

  const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3(), fwd = new THREE.Vector3(), tail = new THREE.Vector3(), lips = new THREE.Vector3();
  const seat = new THREE.Vector3(), seatQ = new THREE.Quaternion(), rx = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2);
  const jumpFrom = new THREE.Vector3(), lookPt = new THREE.Vector3();
  let active = false, keyC = false, zoneIn = -1, creeping = false, creepK = 0;
  let now = 0, cam = null;   // the chapter's clock (the frame's time, as update() was given it) and the last camera seen
  // the visit: { h, pile, state: 'coming' | 'graze' | 'leave' | 'bolt' | 'jump' | 'onback', t, T, S, E, G, yaw, eatT, glanceAt, glanceT, alarm, ... }
  let visit = null;
  const api = { TUNE, caught: 0, bolts: 0, last: null, arrivals: 0, log: [] };
  const said = new Set();   // the spook lines shown this dive (a dash, a bubble ring)

  // ---------- sounds (docs/CHAPTER3.md "Audio": a soft rustle creeping, a louder crackle when too fast, a hard snort),
  // made from audio.js's own synth, as the pups' are; Math.random for the jitter (C.rand stays the game's)
  const syn = audio.synth;
  function rustle(k) { syn?.noise({ dur: 0.28, vol: 0.026 + 0.03 * k, from: 2300, to: 1100, attack: 0.07 }); }
  function crackle() { for (let i = 0; i < 4; i++) syn?.noise({ dur: 0.045, vol: 0.085, from: 4300 - i * 350, to: 2100, delay: i * 0.05 + Math.random() * 0.025 }); }
  function snort() { syn?.noise({ dur: 0.2, vol: 0.2, from: 1500, to: 260, attack: 0.008 }); syn?.tone({ freq: 175, to: 82, dur: 0.18, type: 'triangle', vol: 0.09 }); }
  let sndT = 0;

  // ---------- the visitor, seen through the weed (and through you): a soft pale silhouette, drawn only where something
  // is in front of it (GreaterDepth, after the ink), so from any hiding place you can watch it graze, glance and turn ----------
  const ghostUni = { uMorph: { value: new THREE.Vector4(0, 0, 0, 0) }, uMorph2: { value: new THREE.Vector4(1, 1, 1, 0) } };
  const ghostMat = new THREE.MeshBasicMaterial({ color: 0xe8fff4, transparent: true, opacity: 0, depthWrite: false, depthFunc: THREE.GreaterDepth, fog: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4 });
  ghostMat.userData.inkKind = 0;   // ink: after the ink, against the scene's depth, never outlined
  ghostMat.onBeforeCompile = (sh) => {   // (the same face morphs as js/stallion.js's own material, so its outline matches the model's)
    sh.uniforms.uMorph = ghostUni.uMorph; sh.uniforms.uMorph2 = ghostUni.uMorph2;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aMorph;\nattribute vec3 aBow;\nuniform vec4 uMorph;\nuniform vec4 uMorph2;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat tsW = aMorph.w < 0.5 ? uMorph.x : aMorph.w < 1.5 ? uMorph.y : aMorph.w < 2.5 ? uMorph.z : aMorph.w < 3.5 ? uMorph.w : aMorph.w < 4.5 ? uMorph2.x : aMorph.w < 5.5 ? uMorph2.y : aMorph.w < 6.5 ? uMorph2.z : uMorph2.w;\nif (aMorph.w > 0.5 && aMorph.w < 1.5) { float tsF = 1.0 - clamp((1.0 - uMorph2.x) * 4.0, 0.0, 1.0); tsW *= tsF * tsF; }\ntransformed += aMorph.xyz * tsW + aBow * (4.0 * tsW * (1.0 - tsW));');
  };
  ghostMat.customProgramCacheKey = () => 'ch3-stallion-ghost-1';
  let ghost = null, ghostOf = null, ghostK = 0, ghostCoat = null;
  // part 7b: the ghost takes the visitor's coat, softened toward white (a pale glow in the weed that is plainly that
  // colour), so from the hiding place a child can see it is the one they picked
  const GHOST_PALE = new THREE.Color(0xe8fff4).convertLinearToSRGB(), GHOST_TINT = 0.85, ghostTmp = new THREE.Color();
  function tintGhost(coat) {   // (mixed as the eye sees colour, in sRGB: a linear mix stays near white for the dark coats)
    ghostCoat = coat;
    const c = COATS[coat];
    ghostMat.color.copy(GHOST_PALE);
    if (c) ghostMat.color.lerp(ghostTmp.setHex(c.body).convertLinearToSRGB(), GHOST_TINT);
    ghostMat.color.convertSRGBToLinear();
  }
  // ---------- the view leans toward it: hiding in the weed you are above it and the chase camera is above you, so it
  // sits under you at the foot of the screen; within AIM_R the camera turns part way to it (main.js placed it; this
  // frame only, eased in and out: no shake, nothing under reduced motion that isn't a slow turn) ----------
  const aimM = new THREE.Matrix4(), qAim = new THREE.Quaternion(), aimPt = new THREE.Vector3(), aimOff = new THREE.Vector3(), aimPos = new THREE.Vector3();
  const qYaw = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0);
  let aimK = 0, aimSide = 1;
  const SOL = C.world?.solids?.withRocks || C.world?.solids;
  function aim(dt, P, camera) {
    const v = visit;
    const want = v && (v.state === 'graze' || v.state === 'jump') && v.h.group.visible && P.pos.distanceTo(v.h.pos) < TUNE.AIM_R ? 1 : 0;
    if (v) {
      aimPt.copy(v.h.pos);
      // (swing to the side that opens the gap: away from the side of your nose it is on; chosen once a visit)
      if (aimK < 0.01 && want) { const cx = P.fwd.z * (aimPt.x - P.pos.x) - P.fwd.x * (aimPt.z - P.pos.z); aimSide = cx >= 0 ? 1 : -1; }
    }
    aimK += (want - aimK) * Math.min(1, dt * 1.5);
    if (aimK < 0.005 || !camera) { if (!want) aimK = Math.min(aimK, 0); return; }
    // round you, as far from you as main.js put it, if that place is clear water (or air), off the floor and out of rock
    const a = C.calm?.() ? 0 : TUNE.ORBIT * aimK * aimSide, ca = Math.cos(a), sa = Math.sin(a);   // (reduced motion: no swing round, only the slow turn)
    aimOff.subVectors(camera.position, P.pos);
    aimPos.set(P.pos.x + aimOff.x * ca + aimOff.z * sa, camera.position.y, P.pos.z - aimOff.x * sa + aimOff.z * ca);
    if (aimPos.y > floorY(aimPos.x, aimPos.z) + 0.4 && !(SOL?.dist && SOL.dist(aimPos.x, aimPos.y, aimPos.z) < 0.5)) {
      camera.position.copy(aimPos); camera.quaternion.premultiply(qYaw.setFromAxisAngle(UP, a));   // (the whole view turned round you)
    }
    aimM.lookAt(camera.position, aimPt, camera.up);
    qAim.setFromRotationMatrix(aimM);
    camera.quaternion.slerp(qAim, TUNE.AIM * aimK);
    camera.updateMatrixWorld();
  }
  function ghostOn(h) {   // (one ghost, moved onto whichever stallion is visiting: its skeleton, its coat's geometry)
    const m = h?.s?.mesh; if (!m || !m.skeleton) return;
    if (!ghost) { ghost = new THREE.SkinnedMesh(m.geometry, ghostMat); ghost.name = 'ch3-stallion-ghost'; ghost.frustumCulled = false; ghost.renderOrder = 3; ghost.visible = false; }
    if (ghostOf !== h) { m.parent.add(ghost); ghost.geometry = m.geometry; ghost.bind(m.skeleton, m.bindMatrix); ghostOf = h; }
  }
  ghostOn(C.parts.stallion?.wild?.[0]);   // (built now, hidden, so the title's warm-up compiles it)

  const S = () => C.parts.stallion;
  const G = () => C.parts.grapes;
  const label = (h) => S()?.label?.(h.coat) || h.coat;
  const stepOk = () => { const st = ch3.s.step; return st === 'grapes' || st === 'catch' || (st === 'tame' && !C.parts.tame?.busy && !C.parts.ride?.mounted); };

  // ---------- where its body is (a line from tail to lips), and how near the penguin is to it ----------
  function body(h) {
    const cp = Math.cos(h.pitch);
    fwd.set(Math.sin(h.yaw) * cp, -Math.sin(h.pitch), Math.cos(h.yaw) * cp);
    tail.copy(h.pos).addScaledVector(fwd, -1.3);
    if (h.group.visible) h.s.mouthAnchor.getWorldPosition(lips); else lips.copy(h.pos).addScaledVector(fwd, 2.4);
  }
  function bodyDist(h, p) {
    body(h);
    v1.subVectors(lips, tail);
    const t = clamp(v2.subVectors(p, tail).dot(v1) / (v1.lengthSq() || 1), 0, 1);
    return Math.max(0, v3.copy(tail).addScaledVector(v1, t).distanceTo(p) - TUNE.BODY_R);
  }
  // hidden: in thick weed and not above it (the surface band counts as inside: the fronds reach the top)
  function isHidden(P) { return !P.leap && P.pos.y < 0.25 && (G()?.weedDensity?.(P.pos.x, P.pos.z) || 0) >= TUNE.DENSE; }

  // ---------- a visit ----------
  function pickVisitor(pile) {
    const st = S(); if (!st) return null;
    const free = st.wild.filter((h) => !h.owner);
    if (st.fav && !st.fav.owner) return st.fav;
    let best = null, bd = Infinity;
    for (const h of free) { const d = Math.hypot(h.pos.x - pile.x, h.pos.z - pile.z) + (h.home === pile.patch ? 0 : 60); if (d < bd) { bd = d; best = h; } }
    return best;
  }
  function start(pile, time, T, quick = false) {
    const h = pickVisitor(pile);
    if (!h) return;
    S().claim(h, 'sneak');
    const dir = v1.set(pile.dx, 0, pile.dz);
    const Gp = new THREE.Vector3(pile.x + dir.x * 2.6, pile.y + 0.6, pile.z + dir.z * 2.6);
    T = T ?? TUNE.ARRIVE[0] + C.rand() * (TUNE.ARRIVE[1] - TUNE.ARRIVE[0]);
    const E = new THREE.Vector3(Gp.x + dir.x * 10, S().midY(Gp.x + dir.x * 10, Gp.z + dir.z * 10, 0.5), Gp.z + dir.z * 10);
    let Sp = h.pos.clone();
    const far = Sp.distanceTo(Gp), seen = !quick && inView(h);   // (quick: a test's arriveNow: in from open water as asked)
    // too far to come in that time at a seahorse's pace (or right on top of the lip): unseen, it comes in from open water
    // out past the patch instead; in view, it is never moved: it swims out and curves in (a long way: it takes longer)
    let moved = false;
    if (!seen && (far > 6.5 * T || far < 6)) {
      const a = Math.atan2(dir.x, dir.z) + (C.rand() - 0.5) * 0.8, q = Math.min(6.5 * T * 0.75, 40);
      Sp.set(Gp.x + Math.sin(a) * q, 0, Gp.z + Math.cos(a) * q); Sp.y = S().midY(Sp.x, Sp.z, 0.6);
      h.pos.copy(Sp); moved = true;
    } else if (seen && far > 6.5 * T) T = far / 6.5;
    visit = { h, pile, state: 'coming', t: 0, T, S: Sp, E, G: Gp, yaw: Math.atan2(-dir.x, -dir.z), eatT: 0, glanceAt: 2 + C.rand() * 2, glanceT: 0, alarm: 0, snort: false, startAt: time, noticed: null, d: 99 };
    if (moved) { shimmer.position.copy(Sp).y += 0.5; shimT = 2.2; shimmer.visible = true; fx.spark?.(Sp, 8, 0xd8fff4, 1.2); }   // (one you can see needs no shimmer)
    audio.ghost?.();
    api.log.push({ ev: 'coming', t: +time.toFixed(2), coat: h.coat, T: +T.toFixed(2) });
  }
  // can the player see it now? (drawn, on screen and within RELOC_R of the camera; no camera yet: say yes, never move it)
  const vP = new THREE.Vector3();
  function inView(h) {
    if (!cam) return !!h.group.visible;
    if (!h.group.visible || cam.position.distanceTo(h.pos) > TUNE.RELOC_R) return false;
    vP.copy(h.pos).project(cam);
    return vP.z < 1 && Math.abs(vP.x) < 1.15 && Math.abs(vP.y) < 1.15;
  }
  function endVisit(how, time) {
    if (!visit) return;
    const { h, pile } = visit;
    api.log.push({ ev: how, t: +time.toFixed(2), coat: h.coat });
    if (how === 'shake') again(pile, time);
    visit = null;
  }
  const arriveT = () => TUNE.ARRIVE[0] + C.rand() * (TUNE.ARRIVE[1] - TUNE.ARRIVE[0]);
  // the pile stays: the next stallion is grazing at it TUNE.RETRY seconds after this one left
  function again(pile, time) { pile.nextT = arriveT(); pile.nextAt = time + Math.max(0, TUNE.RETRY - pile.nextT); }
  function bolt(time, why) {
    const v = visit; if (!v || v.state === 'bolt') return;
    v.state = 'bolt'; v.t = 0; v.why = why; v.alarm = 1;
    api.bolts++;
    audio.squidJet?.(0.8); audio.splash?.();
    fx.bubbles?.(v.h.pos, 14, 0.18, 1.4);
    // away from the penguin and out to open water
    const P = C.P;
    v1.set(v.pile.dx, 0, v.pile.dz).multiplyScalar(2).add(v2.set(v.h.pos.x - P.pos.x, 0, v.h.pos.z - P.pos.z).normalize()).normalize();
    v.boltDir = v1.clone();
    again(v.pile, time);   // (the pile stays: the next one is grazing at it TUNE.RETRY s from now)
    // a word on what startled it: the design's first-spook tip for being seen, heard or too fast; a dash or a bubble ring
    // has its own gentle line (a toast, once a dive each: nothing new is saved)
    if (why === 'dash' || why === 'ring') {
      if (!said.has(why)) { said.add(why); hud.toast(why === 'dash' ? 'Splash! <small>Creep in close through the weed. DASH when the ring is on it.</small>' : 'Your bubbles made it jump. <small>It will be back soon.</small>'); }
    } else C.tip?.('tip-spook', 'Too fast! <small>Stay in the thick weed and creep.</small>');   // (once ever)
    api.log.push({ ev: 'bolt', t: +time.toFixed(2), why });
  }

  // ---------- each frame ----------
  function updateVisit(dt, P, time, camera) {
    const v = visit, h = v.h;
    v.t += dt;
    if (v.state === 'coming') {
      const u = clamp(v.t / v.T, 0, 1), s = u * u * (3 - 2 * u), a = 1 - s;
      // a curve from where it was, out past the patch, in to the lip
      v2.set(a * a * v.S.x + 2 * a * s * v.E.x + s * s * v.G.x, a * a * v.S.y + 2 * a * s * v.E.y + s * s * v.G.y, a * a * v.S.z + 2 * a * s * v.E.z + s * s * v.G.z);
      v3.subVectors(v2, h.pos);
      const sp = v3.length() / (dt || 1);
      if (v3.lengthSq() > 1e-6 && u < 0.9) h.yaw += angDiff(Math.atan2(v3.x, v3.z), h.yaw) * Math.min(1, dt * 5);
      else h.yaw += angDiff(v.yaw, h.yaw) * Math.min(1, dt * 4);
      h.pos.copy(v2);
      h.speed = clamp(sp / 14, 0, 0.6); h.pitch += ((u > 0.8 ? 0.34 * (u - 0.8) / 0.2 : 0) - h.pitch) * Math.min(1, dt * 4);
      h.eating = false; h.look = null; h.moodName = 'curious';
      if (u >= 1) { v.state = 'graze'; v.t = 0; api.arrivals++; api.log.push({ ev: 'graze', t: +time.toFixed(2), after: +(time - v.startAt).toFixed(2) }); }
    } else if (v.state === 'graze') {
      h.pos.lerp(v.G, Math.min(1, dt * 3));
      h.speed = 0; h.turn = 0;
      // the glance: head up for a second every 3 to 5 s
      v.glanceAt -= dt;
      if (v.glanceT > 0) { v.glanceT -= dt; if (v.glanceT <= 0) v.glanceAt = TUNE.GLANCE[0] + C.rand() * (TUNE.GLANCE[1] - TUNE.GLANCE[0]); }
      else if (v.glanceAt <= 0) { v.glanceT = TUNE.GLANCE_T; v.lookSide = C.rand() < 0.5 ? -1 : 1; }
      const up = v.glanceT > 0, worried = v.alarm > 0.25;
      h.eating = !up && !worried;
      if (h.eating) {
        v.eatT += dt;
        if (v.eatT >= TUNE.EAT) { v.eatT -= TUNE.EAT; G()?.eat(v.pile); }
      }
      // where it looks: at you once it has noticed, else round about
      if (v.alarm > 0.1) h.look = P.pos;
      else if (up) { lookPt.set(v.G.x - Math.sin(v.yaw + v.lookSide * 1.1) * 8, v.G.y + 1.2, v.G.z - Math.cos(v.yaw + v.lookSide * 1.1) * 8); h.look = lookPt; }
      else h.look = null;
      // it turns toward you as the alarm fills
      const toP = Math.atan2(P.pos.x - h.pos.x, P.pos.z - h.pos.z);
      h.yaw += (angDiff(v.yaw + clamp(angDiff(toP, v.yaw), -0.7, 0.7) * clamp((v.alarm - 0.4) * 2, 0, 1), h.yaw)) * Math.min(1, dt * 3);
      h.pitch += ((h.eating ? 0.34 : 0.12) - h.pitch) * Math.min(1, dt * 3);
      h.moodName = 'calm';
      if (v.pile.n <= 0) { v.state = 'leave'; v.t = 0; h.moodName = 'happy'; h.look = null; h.eating = false; }
    } else if (v.state === 'leave') {
      h.moodName = 'happy'; h.eating = false; h.speed = 0;
      h.pitch += (0 - h.pitch) * Math.min(1, dt * 2);
      if (v.t > TUNE.LEAVE) { S().release(h, true); endVisit('ate', time); return; }
    } else if (v.state === 'bolt') {
      h.spooked = true; h.eating = false; h.look = null; h.moodName = 'spooked';
      h.yaw += angDiff(Math.atan2(v.boltDir.x, v.boltDir.z), h.yaw) * Math.min(1, dt * 6);
      const sp = v.t < 1.6 ? 12 : 6;
      h.pos.x += Math.sin(h.yaw) * sp * dt; h.pos.z += Math.cos(h.yaw) * sp * dt;
      h.pos.y += (S().midY(h.pos.x, h.pos.z, 0.5) - h.pos.y) * Math.min(1, dt * 2);
      S().keepOut(h);
      h.speed = v.t < 1.6 ? 1 : 0.45; h.pitch += (0 - h.pitch) * Math.min(1, dt * 4);
      if (Math.random() < 0.5) fx.bubbles?.(v3.copy(h.pos).addScaledVector(fwd.set(Math.sin(h.yaw), 0, Math.cos(h.yaw)), -1.2), 1, 0.12, 0.5);
      if (v.t > 3.2) { h.spooked = false; S().release(h, true); endVisit('bolted', time); return; }
    } else if (v.state === 'jump') {
      // flying up and over onto its back (the story steers the penguin: control())
      h.spooked = v.t < 0.4; h.alert = 1; h.eating = false; h.look = null; h.speed = 0;
      if (v.t >= TUNE.JUMP_T) land(time);
    } else if (v.state === 'onback') {
      // (no taming part here: a moment on its back, then it shakes you off, kindly, and swims to another patch)
      h.alert = 1; h.eating = false; h.speed = 0.1; h.look = null;
      h.s.setTell(v.t > 0.5 ? (Math.floor(v.t * 2.5) % 2 ? 'left' : 'right') : null);
      if (v.t >= TUNE.SHAKE) shakeOff(P, time);
    }
    // what it notices (coming in close, and grazing)
    v.noticed = null;
    if (v.state === 'graze' || (v.state === 'coming' && v.t > v.T * 0.6)) {
      const d = bodyDist(h, P.pos), hidden = isHidden(P), spd = noise(P), slow = spd < TUNE.SLOW;
      const headUp = v.state === 'graze' ? v.glanceT > 0 || v.alarm > 0.25 : true;
      const fastK = Math.max(0, spd - TUNE.SLOW) * TUNE.FAST_K;
      let rate = -TUNE.DRAIN;
      if (v.lunge > 0) rate = 0;   // (a near miss's dash: its own speed isn't heard; what it costs is settled below)
      else if (!hidden && (d < TUNE.SEEN_R || (headUp && d < TUNE.SEEN_UP_R))) { rate = TUNE.SEEN_RATE + fastK; v.noticed = 'seen'; }
      else if (hidden && !slow && d < TUNE.HEARD_R) { rate = TUNE.HEARD_RATE + fastK; v.noticed = 'heard'; }
      v.alarm = clamp(v.alarm + rate * dt, 0, 1);
      v.d = d; v.hidden = hidden; v.slow = slow; v.maxAlarm = Math.max(v.maxAlarm || 0, v.alarm);
      if (v.alarm > 0.5 && !v.snort) { v.snort = true; snort(); }
      if (v.alarm < 0.2) v.snort = false;
      h.mood.fear = v.alarm; h.alert = v.alarm;
      if (v.alarm >= 1) bolt(time, v.noticed || 'alarm');
      // the near miss: carried into reach, it is the jump; if not, it only looks up
      if (v.state === 'graze' && v.lunge > 0) {
        v.lunge -= dt;
        if (d <= TUNE.JUMP_R) jump(v, P);
        else if (v.lunge <= 0) {
          v.lunge = 0; v.alarm = Math.min(1, v.alarm + TUNE.NEAR_BUMP); v.noticed = 'dash';
          api.log.push({ ev: 'near', t: +time.toFixed(2), d: +d.toFixed(2), alarm: +v.alarm.toFixed(2) });
          if (v.alarm >= 1) bolt(time, 'dash');
        }
      }
    } else if (v.state !== 'bolt' && v.state !== 'jump' && v.state !== 'onback') { h.mood.fear = Math.max(0, h.mood.fear - dt); h.alert = h.mood.fear; }
    // the lock ring: within reach, the ring fish get settles on it (its coat's name under it)
    // (on at JUMP_R, off only past JUMP_OFF: its head lifting for a glance moves its lips, and the ring must not flicker)
    if (v.state === 'graze' && camera) {
      const d = bodyDist(h, P.pos);
      v.inReach = d <= (v.inReach ? TUNE.JUMP_OFF : TUNE.JUMP_R);
      if (v.inReach) { v.ringAt = time; ring(h, camera); }
    } else v.inReach = false;
  }
  function ring(h, camera) {
    v1.copy(h.pos).addScaledVector(fwd, 0.6).applyMatrix4(camera.matrixWorldInverse);
    const W = window.innerWidth, H = window.innerHeight, focal = H / (2 * Math.tan((camera.fov * Math.PI) / 360));
    const inFront = v1.z < -0.3, zz = Math.max(0.3, -v1.z);
    const x = W / 2 + (v1.x / zz) * focal, y = H / 2 - (v1.y / zz) * focal, m = 34;
    // (in reach it is under you, often low on the screen: the ring stays while its middle is on screen at all)
    if (!inFront || x < 16 || x > W - 16 || y < 16 || y > H - 8) {   // in reach but off screen: the arrow fish get (main.js's sum)
      let dx = inFront ? x - W / 2 : v1.x, dy = inFront ? y - H / 2 : -v1.y;
      const len = Math.hypot(dx, dy) || 1; dx /= len; dy /= len;
      const k = Math.min((W / 2 - m) / Math.abs(dx || 1e-6), (H / 2 - m - 30) / Math.abs(dy || 1e-6));
      hud.setLock({ offscreen: true, x: W / 2 + dx * k, y: H / 2 + dy * k, angle: Math.atan2(dx, -dy) });
      api.ringSeen = { off: true, x: +x.toFixed(0), y: +y.toFixed(0) };
      return;
    }
    const r = clamp((1.6 / -v1.z) * focal, 15, 110);
    // (the coat's name goes above the ring when under it would leave the screen)
    hud.setLock({ x, y, r, state: '', name: label(h), pips: -1, nameUp: y + Math.round(r) + 26 > H - 4 });
    api.ringSeen = { off: false, x: +x.toFixed(0), y: +y.toFixed(0), r: +r.toFixed(0) };   // (for tests)
  }
  function land(time) {
    const v = visit; v.state = 'onback'; v.t = 0;
    api.caught++;
    api.last = { t: +time.toFixed(2), offBalance: !!v.offBalance, coat: v.h.coat, h: v.h, alarm: +v.alarm.toFixed(2) };
    api.log.push({ ev: 'caught', t: +time.toFixed(2), offBalance: !!v.offBalance });
    audio.tag?.(); fx.bubbles?.(v.h.pos, 12, 0.16, 1.2);
    v.h.spooked = true;
    hud.toast(`On its back! <small>${label(v.h)} tide stallion</small>`);   // (the coat named at the catch)
    ch3.setStep('tame');
    const tame = C.parts.tame;
    if (tame?.start) {   // js/tame.js (part 6) takes it from here: it owns the stallion and the rider now
      const h = v.h; S().claim(h, 'tame'); again(v.pile, time); visit = null;
      try { tame.start(h, { offBalance: !!api.last.offBalance }); } catch (e) { console.warn('chapter three: tame.start', e); }
    }
  }
  function shakeOff(P, time) {
    const v = visit, h = v.h;
    h.s.setTell(null);
    body(h);
    P.vel.copy(fwd).multiplyScalar(-2.5); P.vel.y = 3.2;
    rehome(h, v.pile.patch);
    if (ch3.s.step === 'tame') ch3.setStep('catch');
    endVisit('shake', time);
  }
  // how fast you are, as far as a stallion can hear it: going along. Ducking under from the top is the game's own push
  // down (2.6 m/s, main.js), not a thrash through the fronds, so up and down counts only past that (a dive at full
  // speed is still heard)
  function noise(P) { return Math.hypot(P.vel.x, P.vel.z) + Math.max(0, Math.abs(P.vel.y) - TUNE.DUCK); }
  // after a slide-off (js/tame.js) or a shake-off: it swims to another patch, and it is the one that comes there
  // (`away`: the patch it was just at, never its new home; js/tame.js may pass it too)
  function rehome(h, away) {
    const st = S(); if (!st) return;
    h.spooked = false; h.alert = 0; h.mood.fear = 0; h.s.setTell(null);
    let home, bd = Infinity;
    (st.homes || []).forEach((hm, i) => { if (i === h.home || i === away) return; const dd = Math.hypot(hm.x - h.pos.x, hm.z - h.pos.z); if (dd < bd) { bd = dd; home = i; } });
    st.rehome(h, home);   // (none left: undefined, and js/stallions.js picks the nearest other one itself)
    st.fav = h;
  }

  // ---------- main.js's seams (through js/chapter3.js) ----------
  function control(dt, P) {
    const v = visit;
    if (!v || (v.state !== 'jump' && v.state !== 'onback')) return null;
    const h = v.h;
    h.group.updateMatrixWorld(true);
    h.s.seatAnchor.getWorldPosition(seat);
    seat.y += RIDE_SEAT * 0.9;
    if (v.state === 'jump') {
      const u = clamp((v.t + dt) / TUNE.JUMP_T, 0, 1), s = u * u * (3 - 2 * u);
      v1.lerpVectors(jumpFrom, seat, s); v1.y += Math.sin(u * Math.PI) * 1.2;
      P.vel.subVectors(v1, P.pos).multiplyScalar(1 / Math.max(dt, 1e-3));
    } else P.vel.subVectors(seat, P.pos).multiplyScalar(1 / Math.max(dt, 1e-3));
    P.yaw += angDiff(h.yaw, P.yaw) * Math.min(1, dt * 8); P.pitch += (0 - P.pitch) * Math.min(1, dt * 6);
    return { move: true };
  }
  // within reach: the ring is on it (it comes on at JUMP_R, and goes off only past JUMP_OFF), or it was a moment ago
  function canJump(v, P) {
    if (!v || v.state !== 'graze' || !v.h.group.visible) return false;
    const d = bodyDist(v.h, P.pos);
    return d <= TUNE.JUMP_R || (v.inReach && d <= TUNE.JUMP_OFF) || (v.ringAt !== undefined && now - v.ringAt <= TUNE.JUMP_GRACE && d <= TUNE.JUMP_OFF + 0.5);
  }
  function jump(v, P) {
    v.offBalance = v.glanceT > 0 || v.alarm > 0.5;   // mid-glance: it lands, but off balance
    v.state = 'jump'; v.t = 0; v.lunge = 0; jumpFrom.copy(P.pos);
    audio.dash?.(0.6); fx.bubbles?.(P.pos, 8, 0.12, 0.6);
    hud.setLock(null); v.inReach = false;
    api.log.push({ ev: 'jump', t: +now.toFixed(2), d: +bodyDist(v.h, P.pos).toFixed(2) });
  }
  function takeDash(P) {
    const v = visit;
    if (!active || !canJump(v, P)) return false;
    // swimming in fast and jumping: it is gone before you land (the dash goes on as an ordinary dash, a miss)
    if (P.vel.length() > TUNE.RUSH) { bolt(now, 'rush'); return false; }
    jump(v, P);
    return true;
  }
  // a DASH that isn't the jump. Within 8 m it is always noticed; but a hidden, slow penguin dashing straight at it from
  // just out of reach is a near miss: the dash may carry it into reach (then it is the jump after all), and if not, the
  // stallion only looks up (the alarm rises; it bolts only if that fills it)
  function onDash(P) {
    const v = visit;
    if (!active || !v || (v.state !== 'graze' && v.state !== 'coming')) return;
    const d = bodyDist(v.h, P.pos);   // (body() has just set tail and lips)
    if (d >= TUNE.ALWAYS_R) return;
    if (v.state === 'graze' && isHidden(P) && P.vel.length() < TUNE.SLOW && d <= TUNE.JUMP_R + TUNE.NEAR) {
      // aimed at it? the dash's way against the way to the nearest point of its body
      v1.subVectors(lips, tail);
      const k = clamp(v2.subVectors(P.pos, tail).dot(v1) / (v1.lengthSq() || 1), 0, 1);
      v3.copy(tail).addScaledVector(v1, k).sub(P.pos);
      const dir = P.dashDir && P.dashDir.lengthSq() > 0.5 ? P.dashDir : P.fwd;
      if (v3.lengthSq() < 1e-6 || dir.angleTo(v3) <= TUNE.NEAR_AIM) { v.lunge = TUNE.LUNGE; api.log.push({ ev: 'lunge', t: +now.toFixed(2), d: +d.toFixed(2) }); return; }
    }
    bolt(now, 'dash');
  }
  function onRing(pt) {
    const v = visit;
    if (active && v && (v.state === 'graze' || v.state === 'coming') && v.h.pos.distanceTo(pt) < TUNE.ALWAYS_R) bolt(now, 'ring');
  }
  // the creep zone: in a patch (or near its edge) with grapes down there
  function creepZone(P) {
    const g = G(); if (!g) return false;
    const zi = g.zone(P, zoneIn >= 0 ? TUNE.ZONE_OUT : TUNE.ZONE_IN);
    zoneIn = zi;
    return zi >= 0 && !!g.piles[zi] && g.piles[zi].n > 0;
  }
  function swimSpeed(P, inp, speed) {
    if (!active) return null;
    const zone = creepZone(P);
    const thr = inp.moveY > 0 ? inp.moveY : inp.moveY === 0 && inp.moveX !== 0 ? 0.3 * Math.abs(inp.moveX) : 0;
    creeping = (zone || keyC) && thr > 0;
    if (!creeping) return null;
    if (keyC) return TUNE.CREEP_MAX * Math.min(1, thr);
    if (thr <= TUNE.CREEP_IN) return TUNE.CREEP_MAX * (thr / TUNE.CREEP_IN);
    if (thr <= TUNE.CREEP_GIVE) return TUNE.CREEP_MAX;
    creeping = false;
    return TUNE.CREEP_MAX + (speed - TUNE.CREEP_MAX) * clamp((thr - TUNE.CREEP_GIVE) / (1 - TUNE.CREEP_GIVE), 0, 1);
  }
  function pose() { return visit && visit.state === 'onback' ? { ride: 1, lean: 0 } : null; }
  // no fish's lock ring near a stallion at the pile (a child can't tell two rings apart, and a DASH on a fish there is a
  // splash that bolts it): while it comes in close or grazes, in the creep zone or within ALWAYS_R, its ring is the only one
  function noLock(P) {
    const v = visit;
    if (!active || !v || !(v.state === 'graze' || v.state === 'jump' || (v.state === 'coming' && v.t > v.T * 0.6))) return false;
    return zoneIn === v.pile.patch || v.h.pos.distanceTo(P.pos) < TUNE.ALWAYS_R + 1;   // (its own patch; a metre past ALWAYS_R, so no ring flickers in)
  }

  // the keyboard: hold C to creep
  const down = (e) => { if (e.code === 'KeyC' && hooks.input?.enabled) keyC = true; };
  const up = (e) => { if (e.code === 'KeyC') keyC = false; };
  window.addEventListener('keydown', down); window.addEventListener('keyup', up); window.addEventListener('blur', () => { keyC = false; });

  Object.assign(api, {
    begin() {
      active = true;
      // a reload mid-taming with no taming part to take it on: back to the catch (the trust is kept in the save)
      if (ch3.s.step === 'tame' && !C.parts.tame) ch3.setStep('catch');
    },
    end() { active = false; shimmer.visible = false; if (ghost) ghost.visible = false; stickEl?.classList.remove('ch3-creeping'); },
    update(dt, P, time, camera) {
      if (!active || !P) return;
      now = time; if (camera) cam = camera;
      aim(dt, P, camera);   // (before the ring is placed: it is placed in this view)
      const g = G();
      // a pile with two or more bunches brings one in (one visit at a time)
      if (!visit && g && stepOk()) {
        for (const p of g.piles) {
          if (!p || p.n < g.TUNE.PILE) continue;
          if (p.nextAt === undefined) { p.nextT = arriveT(); p.nextAt = time; }
          if (time >= p.nextAt) { start(p, time, p.nextT); p.nextAt = Infinity; break; }
        }
      }
      if (visit) updateVisit(dt, P, time, camera);
      // the visitor through the weed: on while it comes in close, grazes, eats up or is jumped onto, within GHOST_R
      const gv = visit, gs = gv && gv.state;
      const want = gv && gv.h.group.visible && (gs === 'graze' || gs === 'leave' || gs === 'jump' || (gs === 'coming' && gv.t > gv.T * 0.4)) && P.pos.distanceTo(gv.h.pos) < TUNE.GHOST_R ? 1 : 0;
      if (want && ghostOf !== gv.h) { ghostK = 0; ghostOn(gv.h); }
      ghostK += (want - ghostK) * Math.min(1, dt * 3);
      if (ghost) {
        ghost.visible = !!gv && ghostOf === gv.h && ghostK > 0.02;
        if (ghost.visible) {
          const m = gv.h.s.mesh;
          if (ghost.geometry !== m.geometry) ghost.geometry = m.geometry;   // (its coat, its tack)
          const u = m.material.userData.uniforms;
          if (u) { ghostUni.uMorph.value.copy(u.uMorph.value); ghostUni.uMorph2.value.copy(u.uMorph2.value); }
          ghostMat.opacity = 0.5 * ghostK;
          if (ghostCoat !== gv.h.coat) tintGhost(gv.h.coat);
        }
      }
      // the shimmer fades as the stallion comes in
      if (shimT > 0) { shimT -= dt; shimmer.material.opacity = clamp(shimT / 2.2, 0, 1) * 0.85 * (C.calm() ? 0.85 : 0.75 + 0.25 * Math.sin(time * 9)); if (shimT <= 0) shimmer.visible = false; }   // (no flicker with reduced motion)
      // the first time in a patch with grapes down: how to creep
      const zone = creepZone(P);
      if (zone && dt > 0) C.tip?.('tip-creep', 'Creep: push the left thumb just a little.' + (matchMedia('(pointer: coarse)').matches ? '' : ' <small>Keyboard: hold C to creep.</small>'));
      stickEl?.classList.toggle('ch3-creeping', zone);
      // the fronds: a soft rustle creeping through the weed, a louder crackle going too fast through it near grapes down
      sndT -= dt;
      if (sndT <= 0 && dt > 0 && (zone || visit) && P.pos.y < 0.25 && !P.leap) {
        const spd = noise(P), wd = G()?.weedDensity?.(P.pos.x, P.pos.z) || 0;
        if (wd >= 0.3 && spd >= TUNE.SLOW && (!visit || visit.state === 'graze' || visit.state === 'coming')) { crackle(); sndT = 0.3 + Math.random() * 0.12; }
        else if (wd >= 0.3 && creeping && spd > 0.15) { rustle(spd / TUNE.CREEP_MAX); sndT = 0.75 - 0.25 * Math.min(1, spd / TUNE.CREEP_MAX) + Math.random() * 0.15; }
      }
      // the penguin creeping: low and careful (the body flatter, the nose down; js/penguin.js has no creep pose of its own)
      const pg = hooks.penguin;
      creepK += ((creeping && P.vel.length() < 1.6 && !P.surfaced ? 1 : 0) - creepK) * Math.min(1, dt * 5);
      if (pg && dt > 0 && creepK > 0.01 && !(visit && visit.state === 'onback')) { pg.root.rotateX(0.16 * creepK); pg.body.scale.y *= 1 - 0.1 * creepK; pg.body.scale.x *= 1 + 0.05 * creepK; }
      // on its back: the rider sits the saddle's seat (after main.js has placed the penguin)
      if (pg && visit && visit.state === 'onback') {
        const h = visit.h;
        h.group.updateMatrixWorld(true);
        h.s.seatAnchor.getWorldPosition(seat); h.s.seatAnchor.getWorldQuaternion(seatQ);
        pg.root.quaternion.copy(seatQ).multiply(rx);
        pg.root.position.copy(seat).add(v1.set(0, RIDE_SEAT, -0.03).applyQuaternion(seatQ));
      }
    },
    control, takeDash, swimSpeed, pose, noLock, onDash, onRing, rehome,
    // (for tests) a stallion at the pile now, or in `t` seconds
    arriveNow(t = 0.05) { const g = G(); const p = g && g.piles.find((x) => x && x.n >= 1); if (!p || visit) return false; start(p, now, t, true); return true; },
    isHidden, bodyDist,
    // what the visiting stallion knows (for tests)
    look(P) { if (!visit) return null; const v = visit; return { state: v.state, coat: v.h.coat, alarm: v.alarm, noticed: v.noticed, d: v.h.group.visible ? bodyDist(v.h, P.pos) : null, hidden: isHidden(P), speed: P.vel.length(), glance: v.glanceT > 0, eaten: v.pile.eaten, left: v.pile.n, inReach: !!v.inReach, ghost: +ghostK.toFixed(2) }; },
  });
  Object.defineProperties(api, {   // (live, not copied: Object.assign would read them once)
    visit: { get: () => visit },
    alarm: { get: () => (visit ? visit.alarm : 0) },
    riding: { get: () => !!visit && (visit.state === 'onback' || visit.state === 'jump') },
    creeping: { get: () => creeping },
  });
  return api;
}
