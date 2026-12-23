// Riding your tide stallion, and where it is when you are not on it (build-plan part 6; docs/CHAPTER3.md "Riding back,
// and looking after your stallion", "HUD"). Two thumbs, as swimming: the left one is speed (it cruises at 9 m/s;
// swimming is 6.5), the right one steers and tilts (tilt the view down to dive: the rider holds on and air ticks as when
// swimming; let go and it brings you back up). DASH is a gallop burst, 16 m/s for 1.2 s, from three horseshoe pips, one
// back every 3 s. Keys: W/S speed, A/D and the arrows steer and tilt, Space gallops, Q hops on and off (and the
// stallion pill by '?', a tap). At the surface, galloping with the view tilted up, it leaps a wave.
// Energy (0..1) shows only on the stallion (a perky crest fresh, heavy lids and slow fins tired): riding uses 0.1 a
// minute, a gallop burst 0.02. Under 0.4 it tops out at 90% and the pips come back every 6 s; under 0.15 it can only
// walk and won't gallop: you hop off, and a kind card suggests the Wet Barn. Care fills it back (js/care.js: three
// jobs, +0.25 each once a rest), and so does corral #1 (0.1 a minute while it rests there); every dive starts at 1.
// Not ridden, it follows you about (hop off by the Wet Barn's door and it goes into its stall; leave it and it goes
// home to corral #1), or rests in corral #1, or stands in its stall for the evening routine.
//   createRide(C) -> { begin, end, update, control, pose, mount(h, opts), dismount(), mounted, energy, h, mode, pips,
//                      speed, addEnergy(d), saveEnergy(), toStall(), toCorral(), leaveStall(), inStall, TUNE }
// Saved (js/ch3state.js API only): ranch.stallion.energy on a hop off, a stall job, and at most every 15 s; the step
// 'rideback' -> 'care' when you bring it to the Wet Barn's door. Mounting and where it stands are never saved.
import * as THREE from '../vendor/three.module.min.js';
import { RIDE_SEAT } from './penguin.js';
import { floorY } from './world.js';
import { clamp, damp } from './util.js';
import { COAT_NAMES } from './stallion.js';
import { camDirector } from './ch3cam.js';

const angDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
const STEPS = ['arrive', 'grapes', 'catch', 'tame', 'rideback', 'care', 'mend', 'derby', 'done'];
const at = (s) => STEPS.indexOf(s);
const COARSE = !!window.matchMedia?.('(pointer: coarse)').matches;   // (touch first; the keys are named on a keyboard)

const CSS = `
#ch3-mount { position: absolute; top: calc(10px + var(--sat, 0px)); right: calc(114px + var(--sar, 0px)); height: 44px; min-width: 44px; padding: 0 12px 0 6px; display: flex; align-items: center; gap: 4px; border-radius: 999px; border: 2px solid rgba(255, 215, 102, 0.8); background: rgba(6, 30, 72, 0.55); color: #fff; font: 700 14px/1 inherit; font-family: inherit; pointer-events: auto; cursor: pointer; touch-action: manipulation; -webkit-tap-highlight-color: transparent; }
#ch3-mount.hidden { display: none; }
#ch3-mount svg { width: 34px; height: 34px; flex: none; }
#ch3-mount.on { background: linear-gradient(180deg, #ffc163, #ff8a2b); color: #10283c; border-color: #fff; }
#ch3-mount:focus-visible { outline: 3px solid var(--sun, #ffd766); outline-offset: 2px; }
#ch3-shoes { display: inline-flex; align-items: center; gap: 1px; margin-left: 8px; }
#ch3-shoes.hidden { display: none; }
#ch3-shoes svg { width: 20px; height: 20px; display: block; transition: opacity 0.25s; }
#ch3-shoes svg.used { opacity: 0.28; }
@media (max-width: 600px) { #ch3-mount .w { display: none; } #ch3-mount { padding: 0 4px; } }
`;
// our own art: a tide stallion's head (the pill), a horseshoe (the gallop pips)
const HEAD_SVG = '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M13 35c-2-6 0-11 3-15-3-1-6-4-6-8 0-4 4-7 9-7 7 0 13 5 13 12 0 6-3 10-8 12l1 6z" fill="#ffb46a" stroke="#10283c" stroke-width="2.2" stroke-linejoin="round"/><path d="M19 5c-3 3-5 8-5 13M24 6c-1 4-2 8-2 12" fill="none" stroke="#ff7a4a" stroke-width="2.4" stroke-linecap="round"/><circle cx="25" cy="15" r="2" fill="#10283c"/><path d="M8 10c2 1 4 1 6 0" stroke="#10283c" stroke-width="2" stroke-linecap="round" fill="none"/></svg>';
const SHOE_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 21C2 15 3 6 12 4c9 2 10 11 7 17h-4c2-5 2-11-3-12-5 1-5 7-3 12z" fill="#ffd766" stroke="#10283c" stroke-width="1.8" stroke-linejoin="round"/><circle cx="7" cy="13" r="1" fill="#10283c"/><circle cx="17" cy="13" r="1" fill="#10283c"/></svg>';

export function createRide(C) {
  const { hooks, hud, audio, fx, ch3, world } = C;
  const L = C.L || {};
  const TUNE = {
    CRUISE: 9, GALLOP: 16, GALLOP_T: 1.2,   // m/s (swimming cruises at 6.5, a swimmer's dash is 14); a burst's seconds
    PIPS: 3, PIP_BACK: 3, PIP_BACK_TIRED: 6,   // (PIP_BACK: the doc proposes 4 s; at 3 a galloping rider clearly outruns any swimmer)
    TIRED: 0.4, WORN: 0.15, TIRED_K: 0.9, WALK: 2.6,
    USE: 0.1 / 60, GALLOP_USE: 0.02, REST: 0.1 / 60,   // energy: a minute's riding, a burst; corral #1 gives back a minute's
    ACCEL: 6, GALLOP_ACCEL: 16, BRAKE: 7, EASE: 3,   // (EASE: after a gallop, held at a run, it slows back to a cruise gently)
    TURN: 1.9, TURN_FAST: 1.3, LOOK_SENS: 0.0052,   // rad/s at a full thumb (slow; at a gallop); per pixel of a mouse drag
    TILT: 1.3, PITCH_DOWN: -0.85, PITCH_UP: 0.5, LEVEL: 0.9, RISE_PITCH: 0.3, RISE_V: 3,   // (RISE_V: m/s up, the tilt let go)
    TOP_NOSE: -0.24,    // at the top it swims head up (rad, nose up)
    TIRED_NOSE: 0.16, TIRED_SINK: 0.22,   // tired, ridden: its head hangs (nose down this much) and it rides lower
    PIER_DUCK: 1.25,    // metres lower under the pier's deck
    SURF: -0.4,         // its middle at the surface (its head and crest, and its rider, in the air)
    FLOOR: 1.15,        // its middle at least this far over the floor
    BODY_R: 1.0, NOSE_R: 0.7, NOSE: 1.7,   // what it bumps rock with: round its middle, and round its snout
    MOUNT_R: 4.5,       // metres from its body: the pill offers "Hop on"
    HOP_T: 0.5,
    DOOR_R: 7,          // within this of the Wet Barn's door: in it goes, to its stall
    FOLLOW: 4.5, FOLLOW_FAR: 40, WAIT_NEAR: 14,
    REST_CLEAR: 16,     // after a finished rest, you this far from the door (and out of the barn) and it may go in again
    LEAP_V: 5.2, G: 13,
    SHORE_V: 5.5, SHORE_DRAG: 9,   // ch3 part 8: (racing along a shore: slowed to this, at this many m/s a second)
    SAVE_EVERY: 15,
    CAM_BACK: 4.2, CAM_UP: 2.0, CAM_SIDE: 3.6,   // under: behind its right shoulder
    CAM_TOP_BACK: 3.6, CAM_TOP_UP: 2.4, CAM_TOP_SIDE: 5.4, CAM_TOP_LOOK: 4, CAM_TOP_LOOK_Y: -0.2,   // at the top: more to its side
    CAM_RATE: 4.2, FOV_CRUISE: 3, FOV_GALLOP: 8,
    TUCKER_R: 12,       // a rider this near says so, kindly, when it is tired
  };
  if (!document.getElementById('ch3-ride-css')) { const st = document.createElement('style'); st.id = 'ch3-ride-css'; st.textContent = CSS; document.head.appendChild(st); }
  const cam = camDirector(C);
  const S = () => C.parts.stallion;
  const SOL = world?.solids?.withRocks || world?.solids;
  const barn = L.wetBarn;
  const door = barn ? new THREE.Vector3(barn.door.x - 1, TUNE.SURF, barn.door.z) : null;
  const corral = (L.corrals || []).find((c) => c.id === 1) || null;

  // ---------- the pill (hop on / hop off) and the horseshoe pips ----------
  const pill = document.createElement('button');
  pill.id = 'ch3-mount'; pill.type = 'button'; pill.className = 'pill hidden';
  pill.innerHTML = HEAD_SVG + '<span class="w">Hop on</span>';
  const pillWord = pill.querySelector('.w');
  document.getElementById('hud')?.insertBefore(pill, document.getElementById('quest'));
  pill.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); toggle(); });
  pill.addEventListener('click', (e) => { if (e.detail !== 0) return; e.preventDefault(); toggle(); });   // (Enter on it)
  const shoes = hud.airSlot ? hud.airSlot('ch3-shoes') : document.createElement('span');
  shoes.innerHTML = SHOE_SVG.repeat(TUNE.PIPS); shoes.classList.add('hidden'); shoes.setAttribute('aria-label', 'Gallops');
  const shoeEls = [...shoes.querySelectorAll('svg')];

  // ---------- your stallion: made now, hidden (the title's warm-up compiles it), dressed at the dive's start ----------
  let mine = S()?.make?.('yours', { coat: 'seagrass', seed: 101 }) || null;
  if (mine) { mine.owner = 'ride'; mine.visible = false; mine.wild = false; }
  const spare = mine;
  // mode: 'ridden' | 'hop' | 'near' | 'wait' | 'toStall' | 'stall' | 'toCorral' | 'corral' | 'toDoor' | null
  let mode = null, active = false, now = 0;
  let energy = 1, savedE = 1, saveT = 0, speed = 0, yaw = 0, pitch = 0, gallopT = 0, pips = TUNE.PIPS, pipT = 0, steerK = 0;
  let sighT = 1, leapV = null, hopT = 0, path = null, pathI = 0, pathEnd = null, wornSaid = false, tuckerSaid = false, beat = 0, firstRide = true;
  // (a rest just finished: it stays out of its stall till you ride it or leave the barn, so the jobs never reset under you)
  let restDone = false;
  const api = { TUNE, log: [], laps: 0 };
  // ch3 part 8: what the Coral Derby asks of the ride this frame (js/derby.js sets them; all at rest otherwise): mul and
  // add on the speed it heads for (a current ring, grapes, a kelp brush, a wobble), hold (stand still: the countdown,
  // helping Abe), flat (no diving: a race stays at the top), noUse (no energy spent: the race costs its own at the end),
  // noOff (no hopping off mid-race), roll (a wobble's sway)
  const mods = api.mods = { mul: 1, add: 0, hold: false, flat: false, noUse: false, noOff: false, roll: 0, kick: 0 };
  const say = (ev, o = {}) => api.log.push({ ev, t: +now.toFixed(2), ...o });
  const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3(), seat = new THREE.Vector3(), seatQ = new THREE.Quaternion();
  const rx = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2);
  const hopFrom = new THREE.Vector3(), riderAt = new THREE.Vector3(), camAt = new THREE.Vector3(), camLook = new THREE.Vector3(), fwd = new THREE.Vector3();

  // ---------- sounds (audio.js's synth) ----------
  const syn = audio.synth;
  function whinny() { syn?.tone({ freq: 760, to: 1380, dur: 0.16, type: 'triangle', vol: 0.07 }); syn?.tone({ freq: 1380, to: 640, dur: 0.34, type: 'triangle', vol: 0.06, delay: 0.15 }); syn?.noise({ dur: 0.3, vol: 0.05, from: 900, to: 2400, delay: 0.05 }); }
  function tok(k) { syn?.tone({ freq: 190 + 40 * k, to: 120, dur: 0.06, type: 'sine', vol: 0.04 + 0.03 * k }); }
  function whoosh() { syn?.noise({ dur: 0.5, vol: 0.12, from: 600, to: 2600, attack: 0.05 }); }

  // ---------- the energy, and saving it (rarely) ----------
  const rest = () => C.ch3.ranch.stallion;
  function saveEnergy() {
    const r = rest(); if (!r) return;
    const e = +energy.toFixed(3);
    if (Math.abs(e - savedE) < 0.0005 && Math.abs(e - (r.energy ?? 1)) < 0.0005) return;
    savedE = e; saveT = 0;
    ch3.patchRanch({ stallion: { ...r, energy: e } });
  }
  const eK = () => (energy < TUNE.WORN ? 0 : energy < TUNE.TIRED ? TUNE.TIRED_K : 1);
  // the pier's deck is 0.7 m over the water: passing under it, a ridden stallion ducks (how much lower, 0 to PIER_DUCK), so
  // its head never comes up through the planks. Not over the Wet Barn (its roof is right under you), nor in a race.
  function underPier(x, z) {
    const p = L.pier, b = L.wetBarn;
    if (!p || mods.flat || (b && x > b.x0 - 2 && x < b.x1 + 2)) return 0;
    const d = Math.hypot(Math.max(p.x1 - x, x - p.x0, 0), Math.max(Math.abs(z - p.z) - 1.3, 0)), k = clamp((7 - d) / 4.5, 0, 1);
    return TUNE.PIER_DUCK * k * k * (3 - 2 * k);
  }
  const tiredK = () => clamp((TUNE.TIRED - energy) / (TUNE.TIRED - TUNE.WORN), 0, 1);   // 0 fresh .. 1 worn out

  // ---------- getting on and off ----------
  function adopt(h) {
    if (!h || h === mine) return;
    const st = S();
    const i = st?.wild?.indexOf(h) ?? -1;
    if (i >= 0) st.wild.splice(i, 1);   // (it is yours now: never again one of the herd)
    if (st && st.fav === h) st.fav = null;
    if (mine && mine !== h) mine.visible = false;
    mine = h; h.owner = 'ride'; h.wild = false; h.visible = true;
  }
  function mount(h, opts = {}) {
    if (h) adopt(h);
    if (!mine || mode === 'ridden' || mode === 'hop') return false;
    const P = C.P;
    // seated (from taming): the way it faces. Hopping on: it turns to the way YOU face (your view never swings round)
    yaw = opts.seated ? mine.yaw : P.yaw; pitch = 0; speed = 0; gallopT = 0; leapV = null;
    mine.look = null; mine.eating = false; mine.spooked = false; mine.alert = 0; mine.mood.fear = 0;
    mine.s.setTell?.(null);
    restDone = false;
    if (opts.seated) { mode = 'ridden'; shoes.classList.remove('hidden'); }
    else { mode = 'hop'; hopT = 0; hopFrom.copy(P.pos); audio.dash?.(0.3); }
    mine.s.setRidden?.(true);
    whinny();
    say('mount', { seated: !!opts.seated });
    if (firstRide && at(ch3.s.step) >= at('rideback')) { firstRide = false; hud.toast(COARSE ? 'Giddy-up! <small>Left thumb: go. Right thumb: steer. DASH: gallop.</small>' : 'Giddy-up! <small>W: go. A/D or the arrows: steer. Space: gallop. Q: hop off.</small>'); }
    return true;
  }
  function dismount(how = 'hop') {
    if (mode !== 'ridden' && mode !== 'hop') return false;
    const P = C.P, h = mine;
    mode = 'near';
    h.s.setRidden?.(false);
    // off to its left side, a little up
    const side = v1.set(Math.cos(h.yaw), 0, -Math.sin(h.yaw));
    P.pos.addScaledVector(side, 1.6); P.pos.y = Math.min(P.pos.y, -0.4);
    P.vel.copy(side).multiplyScalar(1.5); P.vel.y = 0.6;
    speed = 0; gallopT = 0; leapV = null;
    shoes.classList.add('hidden');
    saveEnergy();
    say('dismount', { how });
    // where it goes now
    if (door && Math.hypot(h.pos.x - door.x, h.pos.z - door.z) < TUNE.DOOR_R + 2) toStall();
    else if (corral && Math.hypot(h.pos.x - corral.x, h.pos.z - corral.z) < corral.r && at(ch3.s.step) >= at('mend')) { mode = 'corral'; }
    return true;
  }
  function toggle() {
    if (!active || hooks.playing?.() === false) return;
    if (mode === 'ridden') { if (!mods.noOff) dismount('pill'); }   // ch3 part 8: (not mid-race)
    else if (canMount(C.P)) mount();
  }
  function bodyDist(p) {
    const h = mine, cp = Math.cos(h.pitch);
    fwd.set(Math.sin(h.yaw) * cp, -Math.sin(h.pitch), Math.cos(h.yaw) * cp);
    v1.copy(h.pos).addScaledVector(fwd, -1.3); v2.copy(h.pos).addScaledVector(fwd, 2.2).sub(v1);
    const t = clamp(v3.subVectors(p, v1).dot(v2) / v2.lengthSq(), 0, 1);
    return Math.max(0, v1.addScaledVector(v2, t).distanceTo(p) - 0.9);
  }
  function canMount(P) {
    if (!mine || !mine.visible || !(mode === 'near' || mode === 'wait' || mode === 'corral')) return false;
    if (P.leap || P.floatUp || C.parts.tame?.busy || C.parts.story?.open) return false;
    return bodyDist(P.pos) < TUNE.MOUNT_R;
  }

  // ---------- where it walks, not ridden: a path of points (into its stall, out to corral #1, out to the door) ----------
  const STALL = barn ? { x: barn.x1 - 2.1, y: barn.y + 1.05, z: barn.stall.z, yaw: -Math.PI / 2 } : null;
  function walk(pts, end, m) { path = pts.map((p) => new THREE.Vector3(p[0], p[1], p[2])); pathI = 0; pathEnd = end; mode = m; mine.s.setRidden?.(false); say(m); }
  function toStall() {
    if (!STALL || !mine) return;
    const y = barn.y + 1.1;
    walk([[barn.door.x - 4, y + 0.3, barn.door.z], [barn.door.x + 1.5, y, barn.door.z], [STALL.x - 3.4, y, STALL.z], [STALL.x, STALL.y, STALL.z]], 'stall', 'toStall');
    if (ch3.s.step === 'rideback') {
      ch3.setStep('care');
      C.tip?.('tip-care', '"Critters eat before cowpokes do." <small>Feed, brush and bed down your stallion in its stall.</small>');
    }
    C.parts.care?.newRest?.();
  }
  function toCorral() {
    if (!corral || !mine) return;
    const pts = [];
    if (mode === 'stall' || mode === 'toStall') { const y = barn.y + 1.1; pts.push([STALL.x - 3.6, y, STALL.z], [barn.door.x + 1.5, y, barn.door.z], [barn.door.x - 4, y + 0.3, barn.door.z], [barn.door.x - 6, -2.4, barn.z0 - 8]); }
    pts.push([corral.x, corral.y + 1.6, corral.z]);
    walk(pts, 'corral', 'toCorral');
  }
  function leaveStall() {
    if (!STALL || !mine) return;
    restDone = true;
    const y = barn.y + 1.1;
    walk([[STALL.x - 3.6, y, STALL.z], [barn.door.x + 1.5, y, barn.door.z], [barn.door.x - 4.5, -2.2, barn.door.z]], 'near', 'toDoor');
  }
  function walkStep(dt, h) {
    const tgt = path[pathI];
    v1.subVectors(tgt, h.pos);
    const d = v1.length(), sp = mode === 'toCorral' && pathI === path.length - 1 ? 4.5 : 2.6;
    if (d < 0.35) {
      pathI++;
      if (pathI >= path.length) { mode = pathEnd; path = null; say('arrived', { at: mode }); if (mode === 'stall') { h.yaw = STALL.yaw; } return; }
      return;
    }
    const last = pathI === path.length - 1 && mode === 'toStall';
    // it faces where it goes; the last step into the stall it backs in, facing out
    const yawT = last ? STALL.yaw : Math.atan2(v1.x, v1.z);
    h.yaw += angDiff(yawT, h.yaw) * damp(3, dt);
    const k = Math.min(1, (sp * dt) / d);
    h.pos.addScaledVector(v1, k);
    // through the barn's door it ducks its head (the lintel is low), a little lower in the water
    const duck = !!barn && Math.abs(h.pos.x - barn.x0) < 2.6 && Math.abs(h.pos.z - barn.door.z) < 3;
    if (duck) h.pos.y += (barn.y + 0.95 - h.pos.y) * damp(5, dt);
    h.speed = clamp(sp / 14, 0, 0.35); h.pitch += ((duck ? 0.5 : 0.05) - h.pitch) * damp(duck ? 6 : 3, dt); h.roll = 0;
    h.turn = 0;
  }

  // ---------- each frame, before main.js moves you (the story's control seam): riding ----------
  function control(dt, P, inp) {
    if (!active || !mine || (mode !== 'ridden' && mode !== 'hop')) return null;
    const h = mine;
    if (inp.b.pressed) { if (!C.parts.story?.press?.()) C.act.press?.(P, inp); }   // (BUBBLE's word, if one is showing: TALK to a rider, ...; ch3 part 8: a card that is up is read on first, as on foot)
    if (mode === 'hop') {
      hopT += dt;
      seatPoint(h);
      const u = clamp(hopT / TUNE.HOP_T, 0, 1), s = u * u * (3 - 2 * u);
      v1.lerpVectors(hopFrom, riderAt, s); v1.y += Math.sin(u * Math.PI) * 1.0;
      P.vel.subVectors(v1, P.pos).multiplyScalar(1 / Math.max(dt, 1e-3));
      // it wheels round under you to your heading; your heading (and so the view) stays
      const turn = angDiff(yaw, h.yaw);
      h.yaw += turn * damp(9, dt); h.turn = clamp(turn * 2, -1, 1); h.pitch *= 1 - damp(6, dt); h.roll = 0;
      P.yaw = yaw; P.pitch *= 1 - damp(6, dt);
      if (u >= 1) { mode = 'ridden'; h.yaw = yaw; h.turn = 0; shoes.classList.remove('hidden'); }
      return { move: true };
    }
    ride(dt, P, inp);
    if (mode !== 'ridden') return null;   // (worn out this frame: off you hop)
    seatPoint(h);
    P.vel.subVectors(riderAt, P.pos).multiplyScalar(1 / Math.max(dt, 1e-3));
    P.yaw = yaw; P.pitch = pitch * 0.6;
    return { move: true };
  }
  // where the rider sits (from the stallion's pose as it will be drawn: the stallion part draws it after this)
  function seatPoint(h) {
    h.group.rotation.set(h.pitch, h.yaw, h.roll); h.group.position.copy(h.pos); h.group.updateMatrixWorld(true);
    h.s.seatAnchor.getWorldPosition(seat); h.s.seatAnchor.getWorldQuaternion(seatQ);
    riderAt.copy(seat).add(v1.set(0, RIDE_SEAT, -0.03).applyQuaternion(seatQ));
  }
  function ride(dt, P, inp) {
    const h = mine, k = eK(), card = !!C.parts.story?.open;
    // steer (right thumb, A/D, the left and right arrows, a mouse drag); tilt (right thumb, the up and down arrows)
    const steer = clamp((inp.moveX || 0) + (inp.lookX || 0), -1, 1);
    const turnRate = TUNE.TURN + (TUNE.TURN_FAST - TUNE.TURN) * clamp((speed - 4) / 10, 0, 1);
    yaw -= steer * turnRate * dt + (inp.lookDX || 0) * TUNE.LOOK_SENS;
    steerK += (steer - steerK) * damp(5, dt);
    const tilting = !mods.flat && (Math.abs(inp.lookY || 0) > 0 || Math.abs(inp.lookDY || 0) > 0);
    if (!mods.flat) pitch += (inp.lookY || 0) * TUNE.TILT * dt - (inp.lookDY || 0) * TUNE.LOOK_SENS;
    else pitch = 0;   // ch3 part 8: (racing: at the top, no diving)
    const duck = underPier(h.pos.x, h.pos.z), under = h.pos.y < TUNE.SURF - duck - 0.4;
    const tk = tiredK(), surfY = TUNE.SURF - Math.max(duck, TUNE.TIRED_SINK * tk);   // (tired: it rides lower, its head nearer the water)
    if (P.floatUp) pitch += (TUNE.PITCH_UP - pitch) * damp(4, dt);   // (out of air: it carries you up)
    else if (!tilting && inp.lookIdle > 0.9) { const want = under ? TUNE.RISE_PITCH : 0, stp = TUNE.LEVEL * dt; pitch = Math.abs(pitch - want) <= stp ? want : pitch + Math.sign(want - pitch) * stp; }
    pitch = clamp(pitch, TUNE.PITCH_DOWN, TUNE.PITCH_UP);
    // speed (left thumb, W/S); DASH gallops
    const thr = Math.max(0, inp.moveY || 0);
    if (inp.a.pressed && gallopT <= 0 && pips > 0 && energy >= TUNE.WORN && !card) {
      gallopT = TUNE.GALLOP_T; pips--; pipT = 0; if (!mods.noUse) energy = Math.max(0, energy - TUNE.GALLOP_USE);
      whoosh(); whinny(); fx.bubbles?.(v1.copy(h.pos).addScaledVector(fwd.set(Math.sin(yaw), 0, Math.cos(yaw)), -1.5), 12, 0.16, 1);
      say('gallop', { pips, energy: +energy.toFixed(3) });
    }
    let want;
    if (card) want = 0;
    else if (gallopT > 0) want = TUNE.GALLOP * k;
    else if (energy < TUNE.WORN) want = TUNE.WALK * thr;
    else want = TUNE.CRUISE * k * thr;
    if (inp.moveY < 0) want = 0;
    if (mods.hold) want = 0; else if (want > 0 || mods.add > 0) want = want * mods.mul + mods.add;   // ch3 part 8: the derby's boosts and slows
    const acc = gallopT > 0 ? TUNE.GALLOP_ACCEL : want < speed ? (inp.moveY < 0 ? TUNE.BRAKE * 1.6 : thr > 0.5 && !card ? TUNE.EASE : TUNE.BRAKE) : TUNE.ACCEL;
    speed = speed < want ? Math.min(want, speed + acc * dt) : Math.max(want, speed - acc * dt);
    if (mods.kick) { speed += mods.kick; mods.kick = 0; }   // ch3 part 8: (a ring's or the grapes' push, at once)
    if (gallopT > 0) gallopT -= dt;
    // the pips come back, one every 3 s (6 s tired)
    if (pips < TUNE.PIPS) { pipT += dt; if (pipT >= (energy < TUNE.TIRED ? TUNE.PIP_BACK_TIRED : TUNE.PIP_BACK)) { pipT = 0; pips++; } } else pipT = 0;
    // energy: riding uses it slowly
    if (speed > 1 && !mods.noUse) energy = Math.max(0, energy - TUNE.USE * dt * (speed / TUNE.CRUISE));
    // the way it goes
    const cp = Math.cos(pitch);
    v2.set(Math.sin(yaw) * cp, Math.sin(pitch), Math.cos(yaw) * cp).multiplyScalar(speed);
    const atTop = h.pos.y >= surfY - 0.12;
    if (leapV !== null) {   // a leap over a wave: up and down again in an arc
      leapV -= TUNE.G * dt; v2.y = leapV;
      if (h.pos.y + v2.y * dt <= TUNE.SURF && leapV < 0) { leapV = null; h.pos.y = TUNE.SURF; audio.splash?.(); fx.bubbles?.(h.pos, 18, 0.18, 1.4); fx.spark?.(v1.copy(h.pos).setY(0.1), 10, 0xffffff, 3); say('splash'); }
    } else if (atTop && pitch > -0.12) {
      v2.y = (surfY - h.pos.y) * 3;   // along the top
      if (gallopT > 0 && pitch > 0.22 && speed > 10 && duck < 0.01) { leapV = TUNE.LEAP_V; say('leap'); audio.splash?.(); }
    } else if (P.floatUp) v2.y = Math.max(v2.y, 2.5);
    else if (!tilting && inp.lookIdle > 0.9 && h.pos.y < surfY - 0.02) v2.y = Math.max(v2.y, Math.min(TUNE.RISE_V, (surfY - h.pos.y) * 3));   // (let go of the tilt: it brings you up)
    // move, then keep it out of rock, off the floor, under the sky, inside the map; too shallow is a shore: it stops
    const ox = h.pos.x, oz = h.pos.z;
    h.pos.addScaledVector(v2, dt);
    const fy = floorY(h.pos.x, h.pos.z);
    if (mods.flat && tooShallow(h.pos.x, h.pos.z)) alongShore(h, ox, oz, dt);   // ch3 part 8: (racing: a shore turns you along it, never stops you)
    else if (fy + TUNE.FLOOR > TUNE.SURF + 0.05 || inBarn(h.pos, 1.2)) { h.pos.x = ox; h.pos.z = oz; speed *= 0.5; }   // (the barn: it walks in, to its stall, never ridden)
    else if (h.pos.y < fy + TUNE.FLOOR) h.pos.y = fy + TUNE.FLOOR;
    const low = underPier(h.pos.x, h.pos.z);
    if (low > 0.3) leapV = null;
    if (leapV === null && h.pos.y > TUNE.SURF - low) h.pos.y = TUNE.SURF - low;
    if (SOL?.push && !(mods.flat && overBarn(h.pos))) {   // ch3 part 8: (racing, you ride over the Wet Barn's roof, a metre and more under the course's edge)
      v1.copy(h.pos);
      SOL.push(h.pos, TUNE.BODY_R, v2);
      fwd.set(Math.sin(yaw) * cp, Math.sin(pitch), Math.cos(yaw) * cp);
      v3.copy(h.pos).addScaledVector(fwd, TUNE.NOSE);
      const nx = v3.x, ny = v3.y, nz = v3.z;
      if (SOL.push(v3, TUNE.NOSE_R, v2)) { h.pos.x += v3.x - nx; h.pos.y += v3.y - ny; h.pos.z += v3.z - nz; SOL.push(h.pos, TUNE.BODY_R, v2); }   // (its body has the last word)
      const bumped = v1.distanceToSquared(h.pos);
      if (bumped > 1e-6) {
        speed = Math.max(0, speed - Math.sqrt(bumped) / Math.max(dt, 1e-3) * 0.35);
        // it glances off: turns along the rock (the way it already goes, or leans), so heading home finds its way round
        const px = h.pos.x - v1.x, pz = h.pos.z - v1.z, pl = Math.hypot(px, pz);
        if (pl > 1e-4) {
          let tx = -pz / pl, tz = px / pl;
          const along = tx * Math.sin(yaw) + tz * Math.cos(yaw);
          if (along < -0.05 || (Math.abs(along) <= 0.05 && steerK > 0)) { tx = -tx; tz = -tz; }
          yaw += angDiff(Math.atan2(tx, tz), yaw) * damp(2.5, dt);
        }
      }
    }
    if (world.edge) {
      const e = world.edge(h.pos.x, h.pos.z, v1);
      if (e < 0) { const kk = -e * 2.5 * dt + Math.max(0, -e - 6); h.pos.x += v1.x * kk; h.pos.z += v1.z * kk; speed *= 1 - damp(1.5, dt); }
    }
    // its body
    h.yaw = yaw;
    h.pitch += ((-pitch * 0.75 + (leapV !== null ? -0.25 : atTop && pitch > -0.12 ? TUNE.TOP_NOSE + (TUNE.TIRED_NOSE - TUNE.TOP_NOSE) * tk : tk * 0.12)) - h.pitch) * damp(6, dt);   // (at the top: head up, out of the water; tired, it hangs)
    h.roll = mods.roll;   // ch3 part 8: (0 but in a derby wobble)
    h.speed = clamp(speed / TUNE.GALLOP, 0, 1);
    h.turn = clamp(-steerK * clamp(speed / 4, 0.3, 1), -1, 1);
    // worn out: it can only walk now; off you hop, and a kind word about the Wet Barn
    // (never at the arch: the race's result, or Jinx's part, is read first, then this)
    if (energy < TUNE.WORN && !wornSaid && !card && !C.parts.derby?.busy) {
      wornSaid = true;
      dismount('worn');
      C.card?.('Plumb tuckered', '<span class="ch3-p">Your stallion is all worn out and can only walk now. Lead it home to the Wet Barn: a feed, a brush and fresh bedding will set it right.</span>');
    }
  }

  // ch3 part 8: racing (mods.flat), at the top all the time. Too shallow: slide along the shore, the uphill part of the
  // move taken out, slowed to SHORE_V at the least and turned the way it slides; never up the beach
  const tooShallow = (x, z) => floorY(x, z) + TUNE.FLOOR > TUNE.SURF + 0.05;
  const overBarn = (p) => !!barn && p.x > barn.x0 - 2.6 && p.x < barn.x1 + 2.6 && p.z > barn.z && p.z < barn.z1 + 2.6;
  function alongShore(h, ox, oz, dt) {
    let gx = floorY(ox + 1, oz) - floorY(ox - 1, oz), gz = floorY(ox, oz + 1) - floorY(ox, oz - 1);   // uphill
    const gl = Math.hypot(gx, gz) || 1; gx /= gl; gz /= gl;
    let mx = h.pos.x - ox, mz = h.pos.z - oz;
    const into = Math.max(0, mx * gx + mz * gz); mx -= gx * into; mz -= gz * into;
    // straight along it (and, should the shore bend in ahead, that and a little off it), or wait there while it turns
    h.pos.x = ox; h.pos.z = oz;
    for (let off = 0; off < 3; off++) { const x = ox + mx - gx * off * 1.5 * dt, z = oz + mz - gz * off * 1.5 * dt; if (!tooShallow(x, z)) { h.pos.x = x; h.pos.z = z; break; } }
    if (speed > TUNE.SHORE_V) speed = Math.max(TUNE.SHORE_V, speed - TUNE.SHORE_DRAG * dt);
    let tx = -gz, tz = gx;
    const along = tx * Math.sin(yaw) + tz * Math.cos(yaw);
    if (along < -0.02 || (Math.abs(along) <= 0.02 && steerK > 0)) { tx = -tx; tz = -tz; }
    yaw += angDiff(Math.atan2(tx - gx * 0.15, tz - gz * 0.15), yaw) * damp(4, dt);
  }

  // ---------- after main.js has placed everything ----------
  function update(dt, P, time, camera) {
    now = time;
    if (!active || !mine) { cam.tick(dt, camera); return; }
    const h = mine;
    const tired = tiredK();
    h.mood.tired = tired;
    if (mode === 'ridden' || mode === 'hop') {
      if (dt > 0) {
        // the rider in the saddle (the egg's own seated pose; the seat as the stallion lab fitted it)
        const pg = hooks.penguin;
        h.group.updateMatrixWorld(true);
        h.s.seatAnchor.getWorldPosition(seat); h.s.seatAnchor.getWorldQuaternion(seatQ);
        if (pg && mode === 'ridden') {
          pg.root.quaternion.copy(seatQ).multiply(rx);
          pg.root.position.copy(seat).add(v1.set(0, RIDE_SEAT, -0.03).applyQuaternion(seatQ));
          pg.root.updateMatrixWorld(true);
        }
        // mood: fresh and happy at a run, sleepy when tired
        h.moodName = energy < TUNE.WORN ? 'tired' : energy >= 0.7 && speed > 3 ? 'happy' : 'calm';
        // the trail: bubbles off its tail under water; foam and spray at the top
        trail(dt, h);
        // the gait's beat
        beat += dt * (0.8 + speed * 0.22) * (1 - 0.35 * tired);
        // tired: now and then a long sigh, a puff of bubbles from its snout (it shows on the stallion, nowhere else)
        sighT -= dt;
        if (tired > 0.2 && sighT <= 0) { sighT = 2.4 + Math.random() * 1.6; h.s.mouthAnchor.getWorldPosition(v3); fx.bubbles?.(v3, 5, 0.12, 0.5); syn?.noise({ dur: 0.55, vol: 0.05, from: 500, to: 180, attack: 0.08 }); }
        else if (tired <= 0.2) sighT = 0.8;
        if (beat >= 1 && speed > 1.5) { beat -= 1; tok(clamp(speed / TUNE.GALLOP, 0, 1)); } else if (beat >= 1) beat = 0;
        // the energy, saved now and then (never per frame)
        saveT += dt; if (saveT >= TUNE.SAVE_EVERY) saveEnergy();
        // the riders out training notice a tired stallion (kindly), once a dive
        if (!tuckerSaid && energy < TUNE.TIRED && energy >= TUNE.WORN) for (const r of C.parts.cowboys?.riders || []) {
          if (r.pos && Math.hypot(r.pos.x - h.pos.x, r.pos.z - h.pos.z) < TUNE.TUCKER_R) { tuckerSaid = true; hud.toast(`"Your stallion looks plumb tuckered." <small>${C.parts.story?.PEOPLE?.[r.id] || ''}</small>`); break; }
        }
        // bringing it home: the Wet Barn's door
        if (mode === 'ridden' && ch3.s.step === 'rideback' && door && Math.hypot(h.pos.x - door.x, h.pos.z - door.z) < TUNE.DOOR_R) { say('home'); dismount('home'); }
      }
      // the camera: behind and above, looking ahead; further back and a little wider as it speeds up
      rideCam(h, P);   // (from the hop's start, so the view eases round to the ride's as you climb on)
      // the pips
      for (let i = 0; i < shoeEls.length; i++) { const used = i >= pips; if (shoeEls[i].classList.contains('used') !== used) shoeEls[i].classList.toggle('used', used); }
    } else if (dt > 0) {
      notRidden(dt, P, h);
    }
    cam.tick(dt, camera);
    // the pill
    const on = mode === 'ridden', can = (on && !mods.noOff) || canMount(P);   // ch3 part 8: (no hopping off mid-race)
    pill.classList.toggle('hidden', !can || hooks.playing?.() === false);
    if (can && pill.classList.contains('on') !== on) { pill.classList.toggle('on', on); pillWord.textContent = on ? 'Hop off' : 'Hop on'; pill.setAttribute('aria-label', on ? 'Hop off your stallion' : 'Hop on your stallion'); if (!COARSE) pill.title = (on ? 'Hop off' : 'Hop on') + ' (Q)'; }
    if (can && !pill.getAttribute('aria-label')) pill.setAttribute('aria-label', 'Hop on your stallion');
  }
  function rideCam(h, P) {
    if (C.parts.derby?.camFor?.(h, riderAt, yaw, speed, steerK, cam)) return;   // ch3 part 8: the race's camera, high over you
    const sp = clamp(speed / TUNE.GALLOP, 0, 1);
    fwd.set(Math.sin(yaw), 0, Math.cos(yaw));
    const rider = riderAt, top = rider.y > -1.3;
    // (behind its right shoulder, so its head and crest show past the rider; at the top further round to the side, where
    // the head is right in front of the rider)
    const back = (top ? TUNE.CAM_TOP_BACK : TUNE.CAM_BACK) + 1.8 * sp, side = top ? TUNE.CAM_TOP_SIDE : TUNE.CAM_SIDE;
    camAt.copy(rider).addScaledVector(fwd, -back); camAt.x -= fwd.z * side; camAt.z += fwd.x * side;
    // at the top a little higher, looking down past the rider to its head and the spray; under, level with it
    camAt.y = top ? Math.max(rider.y + TUNE.CAM_TOP_UP, 2.0) : Math.min(rider.y + TUNE.CAM_UP - Math.sin(pitch) * 2.5, -0.8);
    camLook.copy(rider).addScaledVector(fwd, top ? TUNE.CAM_TOP_LOOK : 8);
    // (the follow lags by speed / rate: aim that far ahead, so at a run it still sits at your shoulder, not trailing)
    const lead = speed / TUNE.CAM_RATE * 0.9;
    camAt.addScaledVector(fwd, lead); camLook.addScaledVector(fwd, lead * 0.7);
    camLook.y = top ? rider.y + TUNE.CAM_TOP_LOOK_Y : rider.y + 0.4 + Math.sin(pitch) * 5;
    const fov = TUNE.FOV_CRUISE * clamp(speed / TUNE.CRUISE, 0, 1) + (TUNE.FOV_GALLOP - TUNE.FOV_CRUISE) * clamp((speed - TUNE.CRUISE) / (TUNE.GALLOP - TUNE.CRUISE), 0, 1);
    cam.want(camAt, camLook, fov, TUNE.CAM_RATE, rider);
  }
  function trail(dt, h) {
    if (speed < 1.5) return;
    const k = clamp(speed / TUNE.GALLOP, 0, 1), few = 1 - 0.7 * tiredK();   // (tired: a thin, lazy wake)
    fwd.set(Math.sin(h.yaw), 0, Math.cos(h.yaw));
    v1.copy(h.pos).addScaledVector(fwd, -1.8);
    if (Math.random() < (0.35 + 0.5 * k) * few) fx.bubbles?.(v1, 1, 0.08 + 0.06 * k, 0.4);
    if (h.pos.y >= TUNE.SURF - 0.45 && Math.random() < (0.25 + 0.5 * k) * few) {   // foam at the top, either side of its chest
      const s = Math.random() < 0.5 ? -1 : 1;
      v2.copy(h.pos).addScaledVector(fwd, 1.2).add(v3.set(Math.cos(h.yaw) * s * 0.9, 0, -Math.sin(h.yaw) * s * 0.9)).setY(0.05);
      fx.spark?.(v2, 1, 0xffffff, 1.2 + 2 * k);
    }
  }
  // not ridden: it follows you, waits, walks to its stall or corral, or rests there
  function notRidden(dt, P, h) {
    const st = S();
    h.s.setRidden?.(false);
    h.eating = false; h.spooked = false; h.alert = 0;
    if (mode !== 'stall') h.moodName = energy < TUNE.WORN ? 'tired' : energy >= 0.75 ? 'happy' : 'calm';
    const dP = Math.hypot(P.pos.x - h.pos.x, P.pos.z - h.pos.z);
    if (path) { walkStep(dt, h); h.look = null; return; }
    if (mode === 'stall') {
      h.pos.lerp(v1.set(STALL.x, STALL.y, STALL.z), damp(3, dt)); h.yaw += angDiff(STALL.yaw, h.yaw) * damp(3, dt);
      h.speed = 0.04; h.pitch *= 1 - damp(3, dt); h.turn = 0;
      h.look = dP < 6 && P.pos.distanceTo(h.pos) < 7 ? P.pos : null;
      // left in its stall when you go far off (and its evening routine is not the story's now): Ma Hattie takes it to corral #1
      if (ch3.s.step !== 'care' && barn && Math.hypot(P.pos.x - barn.x, P.pos.z - barn.z) > 40) toCorral();
      return;
    }
    if (mode === 'corral') {
      // resting in corral #1: drifting about its middle, getting its strength back
      if (!h.tgt || h.tgt.distanceTo(h.pos) < 1 || Math.hypot(h.tgt.x - corral.x, h.tgt.z - corral.z) > corral.r) { const a = C.rand() * Math.PI * 2, q = C.rand() * corral.r * 0.45; h.tgt.set(corral.x + Math.cos(a) * q, corral.y + 1.5 + C.rand() * 0.6, corral.z + Math.sin(a) * q); }
      if (st?.steer) st.steer(h, dt, 0.7, 0.1);
      h.look = dP < 10 ? P.pos : null;
      const before = energy; energy = Math.min(1, energy + TUNE.REST * dt);
      if (energy !== before) { saveT += dt; if (saveT >= TUNE.SAVE_EVERY) saveEnergy(); }
      if (energy >= TUNE.WORN) wornSaid = false;
      return;
    }
    if (mode === 'near' || mode === 'wait') {
      if (mode === 'wait' && dP < TUNE.WAIT_NEAR) mode = 'near';
      if (mode === 'near' && dP > TUNE.FOLLOW_FAR) {
        if (at(ch3.s.step) >= at('mend') && corral) { toCorral(); return; }
        mode = 'wait';
      }
      // a finished rest holds till you ride it or swim well away from the barn
      if (restDone && door && !inBarn(P.pos, 2) && Math.hypot(P.pos.x - door.x, P.pos.z - door.z) > TUNE.REST_CLEAR) restDone = false;
      // into its stall, when it is by the Wet Barn's door, you are in or by the barn, and it needs a rest (never straight
      // back in after one: its jobs are done)
      if (!restDone && door && Math.hypot(h.pos.x - door.x, h.pos.z - door.z) < TUNE.DOOR_R + 3 && (inBarn(P.pos) || Math.hypot(P.pos.x - door.x, P.pos.z - door.z) < 9) && (ch3.s.step === 'rideback' || energy < 0.999)) { toStall(); return; }
      if (mode === 'near') {
        // a few metres off your side, at your depth (never deeper than the floor allows)
        const sy = Math.sin(P.yaw), cy = Math.cos(P.yaw);
        h.tgt.set(P.pos.x - sy * 2.2 - cy * 3.2, 0, P.pos.z - cy * 2.2 + sy * 3.2);
        h.tgt.y = clamp(P.pos.y - 0.9, floorY(h.tgt.x, h.tgt.z) + TUNE.FLOOR, TUNE.SURF);
        const far = Math.hypot(h.tgt.x - h.pos.x, h.tgt.z - h.pos.z);
        const want = far < 1 ? 0 : clamp(far * 1.3, 0.5, energy < TUNE.WORN ? TUNE.WALK : 8);
        if (st?.steer) st.steer(h, dt, want, 0.05);
        if (inBarn(h.pos, 0.6)) { h.pos.x = Math.min(h.pos.x, barn.x0 - 1.2); }   // (only through the door, to its stall)
      } else { h.speed *= 1 - damp(2, dt); h.turn = 0; h.vel?.multiplyScalar(1 - damp(2, dt)); }
      h.look = dP < 12 ? P.pos : null;
      if (energy >= TUNE.WORN) wornSaid = false;
    }
  }
  const inBarn = (p, m = 0) => !!barn && p.x > barn.x0 - m && p.x < barn.x1 + m && p.z > barn.z0 - m && p.z < barn.z1 + m && p.y < -1.8;

  // the rider's seated pose (main.js passes it into the penguin's update), leaning into the turn
  function pose() { return mine && (mode === 'ridden' || mode === 'hop') ? { ride: mode === 'ridden' ? 1 : 0.6, lean: clamp(-mine.turn * 0.5, -1, 1) } : null; }

  // the keyboard: Q hops on and off
  window.addEventListener('keydown', (e) => { if (e.code === 'KeyQ' && !e.repeat && hooks.input?.enabled) toggle(); });

  Object.assign(api, {
    begin() {
      active = true;
      const r = rest(), step = ch3.s.step;
      energy = r ? clamp(+r.energy || 0, 0, 1) : 1; savedE = energy; saveT = 0;
      pips = TUNE.PIPS; wornSaid = false; tuckerSaid = false; mode = null; path = null; restDone = false;
      // a step that needs a stallion, with none in the save (a hand-edited one): back to the catch
      if (!r && at(step) >= at('rideback') && at(step) <= at('derby')) { ch3.setStep('catch'); return; }
      if (!r || !mine) return;
      if (mine !== spare && spare) { mine.visible = false; mine = spare; }
      mine.coat = COAT_NAMES.includes(r.coat) ? r.coat : 'seagrass';
      mine.tack = ch3.s.talked.includes('saddled') || at(step) >= at('mend');
      mine.visible = true; mine.owner = 'ride';
      const P = C.P;
      if (step === 'rideback') {   // it waits by you at the spawn
        const sy = Math.sin(P.yaw), cy = Math.cos(P.yaw);
        mine.pos.set(P.pos.x + cy * -3.2 + sy * 2.5, 0, P.pos.z + sy * 3.2 + cy * 2.5); mine.pos.y = Math.max(TUNE.SURF, floorY(mine.pos.x, mine.pos.z) + TUNE.FLOOR);
        mine.yaw = P.yaw; mode = 'near';
      } else if (step === 'care' && STALL) {   // in its stall, for the evening routine
        mine.pos.set(STALL.x, STALL.y, STALL.z); mine.yaw = STALL.yaw; mode = 'stall';
        C.parts.care?.newRest?.();
      } else if (corral) {   // resting in corral #1
        mine.pos.set(corral.x, corral.y + 1.6, corral.z); mine.yaw = C.rand() * Math.PI * 2; mode = 'corral';
      } else mode = 'near';
      mine.vel?.set(0, 0, 0); mine.tgt?.copy(mine.pos);
    },
    end() { active = false; pill.classList.add('hidden'); shoes.classList.add('hidden'); if (mode === 'ridden') saveEnergy(); },
    update, control, pose, mount, dismount, toggle, canMount, saveEnergy, toStall, toCorral, leaveStall, bodyDist: (p) => (mine ? bodyDist(p) : Infinity),
    // ch3 part 8: (js/derby.js) put the ridden stallion at (x, z) facing yaw, at a stand (lining up at the start); a leap
    // over a sandbar, from the top at a run
    warp(x, z, yaw) { if (!mine) return; mine.pos.x = x; mine.pos.z = z; mine.pos.y = TUNE.SURF; api.yaw = yaw; mine.yaw = yaw; speed = 0; gallopT = 0; leapV = null; pitch = 0; mine.vel?.set(0, 0, 0); },
    leap(v = TUNE.LEAP_V) { if (!mine || leapV !== null || mode !== 'ridden' || mine.pos.y < TUNE.SURF - 0.5) return false; leapV = v; audio.splash?.(); say('leap'); return true; },
    addEnergy(d) { energy = clamp(energy + d, 0, 1); if (energy >= TUNE.WORN) wornSaid = false; return energy; },
    // (for tests) put it somewhere: 'stall', 'corral', or by you
    place(where) {
      if (!mine) return;
      path = null; mine.visible = true; restDone = false;
      if (where === 'stall' && STALL) { mine.pos.set(STALL.x, STALL.y, STALL.z); mine.yaw = STALL.yaw; mode = 'stall'; C.parts.care?.newRest?.(); }
      else if (where === 'corral' && corral) { mine.pos.set(corral.x, corral.y + 1.6, corral.z); mode = 'corral'; }
      else { const P = C.P; mine.pos.set(P.pos.x + 2.5, Math.max(TUNE.SURF, floorY(P.pos.x + 2.5, P.pos.z) + TUNE.FLOOR), P.pos.z); mine.yaw = P.yaw; mode = 'near'; }
    },
  });
  Object.defineProperties(api, {
    mounted: { get: () => mode === 'ridden' || mode === 'hop' },
    riding: { get: () => mode === 'ridden' },
    energy: { get: () => energy, set: (v) => { energy = clamp(+v || 0, 0, 1); } },
    h: { get: () => mine },
    mode: { get: () => mode },
    pips: { get: () => pips },
    speed: { get: () => speed },
    gallop: { get: () => gallopT > 0 },
    yaw: { get: () => yaw, set: (v) => { yaw = v; } },   // ch3 part 8: (set: js/derby.js lines you up)
    pitch: { get: () => pitch },
    inStall: { get: () => mode === 'stall' },
    restDone: { get: () => restDone },
    stall: { get: () => STALL },
    leaping: { get: () => leapV !== null },
  });
  return api;
}
