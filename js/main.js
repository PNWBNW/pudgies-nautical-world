// Pudgies Nautical World: the game loop. Rules and tuning numbers live in the block below.
import * as THREE from '../vendor/three.module.min.js';
import { clamp, lerp, damp, smoothstep } from './util.js';
import { createWorld, floorY, WORLD, ZONES, zoneAt, MAP_ID, MAP_KEY, MAPS, SAVE_KEY, chapterOneDone, chapterOneOpen, chapterTwoOpen } from './world.js';   // replay: chapterOneOpen; ch3: chapterTwoOpen
import { createPenguin } from './penguin.js';
import { createFish, SPECIES, ALL_SPECIES, fmtGrams, saveFish } from './fish.js';   // sea: (+ saveFish)
import { createFx } from './fx.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { createPortraits } from './portrait.js';
import { createHud } from './hud.js';
import { createStory } from './story.js';
import { createChapter2, ch2Subtitle } from './chapter2.js';   // ch2: (+ the Rime card's subtitle)
// ch3: chapter three's code loads on Waterville only (the reef and the Rime Coast never fetch it)
const CH3 = MAP_ID === 'waterville' ? await import('./chapter3.js') : null;
const ch3Subtitle = (s) => (s && s.completed && typeof s.completed === 'object' && s.completed.ch3 ? 'Chapter three complete' : 'Chapter three');   // ch3: (as chapter3.js's)
import { createAirStops } from './airstops.js';
import { createTopside } from './surface.js';
import { createInk, INK_ON } from './inkstyle.js';   // ink: the hand-inked style (js/inkstyle.js; ?ink=0 shows the game without it)
import { warmShaders } from './warm.js';   // hfix: every shader built ahead (js/warm.js)
import { createSatchel, setSatchelSave, hasHat, wearsHat } from './satchel.js';   // ch3: the satchel on every map, and the hat

const DEG = Math.PI / 180;
export const TUNE = {
  CRUISE: { snorkel: 6.5, scuba: 6 },   // m/s
  AIR: { snorkel: 30, scuba: 300 },    // seconds
  VENT_R: 3.2, VENT_H: 7,               // an air vent's bubbles: how wide, how high you can breathe them
  VENT_FILL: { snorkel: 2.5, scuba: 5 }, // seconds to fill up at a vent or a bubble spring (the snorkel goes as deep as you dare)
  REFILL: { snorkel: 1, scuba: 2 },     // seconds to refill at the surface
  SURFACE_BAND: 1,                      // within this many metres of the surface you breathe
  TURN: 2.1,                            // stick turn, rad/s
  TILT: 1.5,                            // right stick tilt, rad/s
  LOOK_SENS: 0.0052,                    // rad per pixel dragged
  PITCH_CLAMP: 60 * DEG,
  AUTO_LEVEL: 40 * DEG,                 // per second, only while the stick is released
  CAM_ASSIST: 0,                        // how firmly the view follows the locked fish while you swim at it
  LOCK_RANGE: 11, LOCK_CONE: 16,
  TAP_SPEED: 14, TAP_TIME: 0.3, TAP_AIR: 1.5,
  CHARGE_TIME: 0.6, CHARGE_SPEED: 20, CHARGE_DASH_TIME: 0.45, CHARGE_AIR: 3,
  DASH_COOLDOWN: 0.5, DASH_TURN: 20 * DEG, DASH_MAX: 3,
  NUDGE_R: 0,                           // swimming right into a small fish also catches it
  MISS_R: 2.5, DIZZY: 0.6,
  STUN_TIME: 5, STUN_GRACE: 2, BUBBLE_AIR: 3, BUBBLE_COOLDOWN: 1.5, BUBBLE_R: 3,
  INK_BLIND: 3.6, INK_LOSE: 1, INK_THICK: 0.3, SQUIRT_R: 3.4,   // seconds the ink stays on the mask; for how many of them nothing can be aimed at; how thick a cloud must be to splat; a squirt this close hits at once
  FLOAT_SPEED: 8,
  LAMP_DEPTH: 15,                       // the headlamp comes on where the twilight begins
  BODY_R: 0.55,                         // how close the diver gets to rock and ice
  ROOF_GIVE_UP: 8,                      // out of air and still under a roof after this long: drift straight up through it
  COMBO_WINDOW: 4, COMBO_MAX: 5,
  NEW_SPECIES: 100, TAG_POINTS: 25,
  HIT_STOP: 0.06, SLOW_MO: 0.4,
  BANK_STEP: 0.15,
  // at the surface: the penguin floats upright, head and shoulders out, and swims along the top; tilt the view below
  // DIVE_PITCH to duck under again. A leap: rising (faster than LEAP_RISE m/s, or pointed up past LEAP_PITCH) within
  // LEAP_DEPTH m of open air, DASH throws the penguin out in an arc LEAP_H m high (tap .. fully charged) and LEAP_D m long.
  DIVE_PITCH: -0.3, SURF_STILL: 1.5,
  LEAP_DEPTH: 2.2, LEAP_RISE: 1.2, LEAP_PITCH: 0.25, LEAP_G: 13, LEAP_H: [1.9, 3.1], LEAP_D: [6, 8.5],
};
// Each map keeps its own picked-up shells (their ids are counted per map); points, fish, records and bait are shared.
const SHELL_FIELDS = { reef: 'shellIds', rime: 'rimeShellIds', waterville: 'watervilleShellIds' };   // ch3: (was a ternary on the Rime)
const SHELL_FIELD = SHELL_FIELDS[MAP_ID];

// ---------- renderer ----------
const canvas = document.getElementById('game');
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: !INK_ON, powerPreference: 'high-performance' });   // ink: its own target does the antialiasing
} catch (err) {
  document.getElementById('fail').classList.remove('hidden');
  document.getElementById('title').classList.add('hidden');
  throw err;
}
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(62, 1, 0.15, 260);
scene.add(camera);

const world = createWorld(scene);
const SOL = world.solids.withRocks || world.solids;   // rock and ice, the big boulders too: for the diver and the camera
const SPAWN = world.landmarks.spawn;   // where a dive starts: on the reef (0, -0.6, 16) facing +z, as ever
const fx = createFx(scene, camera);
const fish = createFish(scene, world, fx);
const airStops = createAirStops(scene, world, floorY, MAP_ID);   // bubble springs along the story's routes: breath for the snorkel
const topside = createTopside(scene, world, MAP_ID);   // the sky, the sea from above and the bergs on the horizon, for a diver at the surface
const penguin = createPenguin();
scene.add(penguin.root);
penguin.root.userData.inkHero = true;   // ink: bold outline
const inkStyle = createInk(renderer, scene, camera);   // ink: null when switched off
const audio = createAudio();
const hud = createHud();
const input = createInput({ surface: canvas, stickEl: document.getElementById('stick'), knobEl: document.getElementById('knob'), stick2El: document.getElementById('stick2'), knob2El: document.getElementById('knob2'), btnA: hud.el.btnA, btnB: hud.el.btnB });

let story = null;
// ---------- state ----------
const P = {
  pos: new THREE.Vector3(SPAWN.x, SPAWN.y, SPAWN.z), vel: new THREE.Vector3(), yaw: 0, pitch: 0,
  fwd: new THREE.Vector3(0, 0, 1),       // where the view points
  head: new THREE.Vector3(0, 0, 1),      // where the penguin points (smoothed)
  outfit: 'snorkel', air: 20,
  charging: false, charge: 0, dashT: 0, dashSpeed: 0, dashDir: new THREE.Vector3(0, 0, 1), dashHits: 0, dashMin: Infinity, dashTarget: null, cool: 0,
  bubbleCd: 0, stunT: 0, inkT: 0, floatUp: false, turnRate: 0, shakeCd: 0, lampOn: false, roofT: 0, phase: false,
  cave: null, surf: 0, caveLeft: Infinity, kelp: 0,
  surfaced: false, dived: false, leap: null,   // floating upright at the surface; been under since the dive began; in the air on a leap   // the cave system the diver is in, the water's surface overhead (null: none), how far the way out still is, how thick the kelp is here
  // what the fish module reads
  dashing: false, ghost: false,
};
const G = {
  mode: 'title', paused: false, time: 0, score: 0, counts: {}, combo: 0, lastCatch: -99,
  records: {}, bait: 0,   // the heaviest catch of each kind, in grams; squid kept for bait
  firstDepth: {}, seen: {},   // for the journal: how deep the first of each kind was caught; the kinds whose page has been looked at
  lock: null, hitStop: 0, slowT: 0, fovKick: 0, bankT: 0, bankStep: 0, banked: 0,
  shells: 0, rustleT: 0, pocketToast: -99, unbanked: 0, edgeToast: 0, lowAirT: 0, scubaBubbleT: 0, firstCatch: false, hintT: 0, deepest: 0, chosen: 'snorkel', vig: 0, zone: 0, lampK: 0, camIn: 1,
  surfK: 0, leapK: 0, topK: 0, orbit: 0, surfStill: 0, surfUp: 0, surfTip: false, bob: 0,   // (the surface: pose, camera, the idle swing round)
};
const camPos = new THREE.Vector3(0, -1, 8);
const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3(), beak = new THREE.Vector3();
const euler = new THREE.Euler(0, 0, 0, 'YXZ');
const vPrev = new THREE.Vector3();
const lamp = { pos: new THREE.Vector3(), dir: new THREE.Vector3(0, 0, 1), k: 0 };

let saved = {};   // the save as it was read: what this map does not use (the other map's shells, ...) is written back unchanged
function load() {
  try {
    const s = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null');
    if (s && typeof s === 'object') {
      saved = s;
      const num = (v) => { v = Math.floor(Number(v)); return Number.isFinite(v) && v > 0 ? v : 0; };
      G.score = num(s.score);
      G.shells = num(s.shells);
      if (Array.isArray(s[SHELL_FIELD])) world.shellSystem.load(s[SHELL_FIELD].map(num));
      G.chapterTwo = chapterTwoOpen(s);   // ch3: Waterville is open
      G.chapterOne = chapterOneOpen(s);   // replay: (was chapterOneDone(s.story)): a chapter one being replayed keeps the Rime Coast open
      markCompleted(saved);   // replay: an older save with chapter one (or two) finished gets its badge
      // a save from before the journal kept these: no first depths, and every page already found counts as looked at
      for (const sp of ALL_SPECIES) { G.counts[sp.id] = num(s.counts?.[sp.id]); G.records[sp.id] = num(s.records?.[sp.id]); G.firstDepth[sp.id] = num(s.firstDepth?.[sp.id]); G.seen[sp.id] = s.seen && typeof s.seen === 'object' ? !!s.seen[sp.id] : G.counts[sp.id] > 0; }
      G.bait = num(s.bait);
      if (s.outfit === 'scuba' || s.outfit === 'snorkel') G.chosen = s.outfit;
      if (s.muted) audio.setMuted(true);
      story.load(s.story);
      story.loadSave?.(s);   // ch2: chapter two's progress and the relics (saved.ch2, saved.relics, saved.ch2clam); a no-op on the reef
    }
  } catch (_) { /* no saved journal: start fresh */ }
  for (const sp of ALL_SPECIES) { G.counts[sp.id] = G.counts[sp.id] || 0; G.records[sp.id] = G.records[sp.id] || 0; }
}
function snapshot() {   // replay: the save as save() writes it (save() and Replay chapter build on it)
  const s = { ...saved, score: G.score, shells: G.shells, counts: saveFish(G.counts), records: saveFish(G.records), firstDepth: saveFish(G.firstDepth), seen: saveFish(G.seen), bait: G.bait, outfit: P.outfit, muted: audio.muted, story: story.saveState() };
  s[SHELL_FIELD] = world.shellSystem.takenIds();
  story.writeSave?.(s);   // ch2: chapter two writes saved.ch2, saved.relics, saved.ch2clam; on the reef they pass through in ...saved
  markCompleted(s);   // replay
  return s;
}
function save() {
  if (G.replayed) return;   // replay: the replayed save is written and the page is reloading; nothing may write over it
  const s = snapshot();
  saved = s;
  setSatchelSave(saved);   // ch3: the satchel reads the save as written
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(s)); } catch (_) { /* storage unavailable: play on without saving */ }
  // finishing chapter one opens the Rime Coast there and then (and starting the journal over closes it again)
  const one = chapterOneOpen(s);   // replay: (was chapterOneDone(s.story))
  const two = chapterTwoOpen(s);   // ch3: (and finishing chapter two opens Waterville)
  if (one !== !!G.chapterOne || two !== !!G.chapterTwo) { G.chapterOne = one; G.chapterTwo = two; refreshMaps(); }
}
// replay: the chapters finished, kept apart from the progress Replay chapter resets: saved.completed = { ch1, ch2, ch3 }
function markCompleted(s) {
  if (!s || typeof s !== 'object') return;
  const c = s.completed && typeof s.completed === 'object' ? { ...s.completed } : {};
  if (chapterOneDone(s.story)) c.ch1 = true;
  if (s.ch2 && typeof s.ch2 === 'object' && s.ch2.done) c.ch2 = true;
  if (s.ch3 && typeof s.ch3 === 'object' && s.ch3.done) c.ch3 = true;   // ch3:
  if (c.ch1 || c.ch2 || c.ch3) s.completed = c;   // ch3: (+ ch3)
}

function setFwd() {
  const cp = Math.cos(P.pitch);
  P.fwd.set(Math.sin(P.yaw) * cp, Math.sin(P.pitch), Math.cos(P.yaw) * cp);
}
const angDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
function overVent() {
  for (const vp of world.vents) {
    const dx = P.pos.x - vp.x, dz = P.pos.z - vp.z, dy = P.pos.y - vp.y;
    if (dx * dx + dz * dz < TUNE.VENT_R * TUNE.VENT_R && dy > -2.5 && dy < TUNE.VENT_H) return true;
  }
  return false;
}
const canAct = () => !P.floatUp && P.air > 0 && P.stunT <= 0;

function setOutfit(name, announce = true) {
  const frac = P.air / TUNE.AIR[P.outfit];
  P.outfit = name;
  P.air = frac * TUNE.AIR[name];
  penguin.setOutfit(name);
  hud.setOutfit(name);
  hud.renderCards(G.counts, name);
  if (announce) { audio.swap(); fx.burst(P.pos, name === 'scuba' ? 0xffd23f : 0xff5fa2); save(); }
}

function startDive() {
  audio.start();
  goLandscape();
  P.pos.set(SPAWN.x, SPAWN.y, SPAWN.z); P.vel.set(0, 0, 0); P.yaw = SPAWN.yaw; P.pitch = -0.12; setFwd(); P.head.copy(P.fwd); P.ghost = false;
  P.charging = false; P.dashT = 0; P.cool = 0; P.bubbleCd = 0; P.floatUp = false; P.stunT = 0; P.inkT = 0; fx.inkClear(); P.roofT = 0; P.phase = false; P.cave = null; P.surf = 0; P.caveLeft = Infinity;
  P.surfaced = false; P.dived = false; P.leap = null; G.surfK = 0; G.leapK = 0; G.topK = 0; G.orbit = 0; G.surfStill = 0; G.surfUp = 0;
  G.zone = 0; G.deepest = 0;
  G.camPick = 0; penguin.root.visible = true;
  P.outfit = G.chosen; P.air = TUNE.AIR[P.outfit];
  setOutfit(P.outfit, false);
  G.combo = 0; G.lastCatch = -99; G.lock = null; G.firstCatch = false; G.hintT = 0;
  fx.tailClear(); fx.tailReset(P.pos);
  fish.reset();
  fish.spawnOpening(P.pos.x, P.pos.z, P.yaw);
  fish.populate(P.pos.x, P.pos.z, P.yaw);
  G.mode = 'play';
  hud.el.title.classList.add('hidden');
  hud.show(true); hud.showHint();
  input.reset(); input.state.enabled = true;
  audio.splash();
  story.begin();
  warmShaders(renderer, scene, camera, inkStyle, penguin.root);   // hfix: what the dive brought in, built now
  brine.armed = !atBerg(P.pos, 12);   // a dive that starts at the Berg waits for the next time back
  save();
}

// ---------- catching ----------
function vibrate(ms) { try { navigator.vibrate?.(ms); } catch (_) { /* not supported */ } }

function catchIt(f, big) {
  const sp = f.sp;
  G.combo = G.time - G.lastCatch <= TUNE.COMBO_WINDOW ? Math.min(TUNE.COMBO_MAX, G.combo + 1) : 1;
  G.lastCatch = G.time;
  const pts = sp.pts * G.combo;
  G.score += pts;
  const isNew = !G.counts[sp.id];
  G.counts[sp.id]++;
  const grams = f.w, isRecord = grams > (G.records[sp.id] || 0);
  if (isRecord) G.records[sp.id] = grams;
  if (isNew) { G.firstDepth[sp.id] = Math.max(1, Math.round(-f.pos.y)); G.seen[sp.id] = false; hud.setMenuNew(true); }
  fish.catchFish(f);
  story.onCatch(f);
  fx.burst(f.pos, sp.main);
  fx.tailAdd(sp);
  penguin.gulp();
  G.hitStop = TUNE.HIT_STOP; G.fovKick = 8;
  vibrate(big ? 60 : 20);
  audio.catchNote(G.combo - 1 + Math.min(P.dashHits, 2));
  hud.setCombo(G.combo, true);
  hud.toast(`+${pts} <small>${sp.name} ${fmtGrams(grams)}${G.combo > 1 ? ' &middot; x' + G.combo : ''}</small>`, big ? 'big' : '');
  if (sp.bait) { G.bait++; hud.setBait(G.bait); hud.toast('Squid! +1 bait', 'new'); audio.bait(); }
  if (big) { G.slowT = TUNE.SLOW_MO; audio.bigCatch(); fx.spark(f.pos, 26, sp.accent, 7); }
  if (isNew) {
    G.score += TUNE.NEW_SPECIES;
    hud.renderCards(G.counts, P.outfit);
    hud.flipCard(sp.id);
    hud.toast(`New fish! +${TUNE.NEW_SPECIES} <small>${sp.name}</small>`, 'new');
    audio.newCard();
  } else if (isRecord) {
    // a heavier one than ever before: a little more of a fuss
    hud.toast(`New record! ${fmtGrams(grams)} <small>${sp.name}</small>`, 'new');
    audio.record(); fx.spark(f.pos, 20, 0xfff2a8, 6); vibrate(45);
    G.fovKick = 11; G.hitStop = TUNE.HIT_STOP * 1.6;
  }
  if (!G.firstCatch) { G.firstCatch = true; hud.hideHint(); }
  if (G.lock === f) G.lock = null;
  P.dashHits++;
  G.unbanked++;
  save();
}

// a pearl shell off the sea bed
function takeShell(sh) {
  G.shells += sh.value;
  fx.spark(sh.pos, sh.value > 1 ? 22 : 10, sh.value > 1 ? 0xffb8f0 : 0xc9a0ff, sh.value > 1 ? 6 : 4);
  audio.shell(sh.value);
  if (sh.value > 1) vibrate(25);
  hud.shellPop(G.shells, sh.value);
  save();
}

function tagIt(f) {
  const done = fish.tagFish(f, P);
  if (done && f.sp.tagOnly) { taggedFree(f); return; }   // ch3: the Old Shellback is tagged, never caught: it swims on
  if (done) { catchIt(f, true); return; }
  if (!f.sp.tagOnly) G.score += TUNE.TAG_POINTS;   // ch3: (a tag-only creature is never scored)
  fx.spark(f.pos, 16, f.sp.accent, 6);
  audio.tag(); vibrate(30);
  G.hitStop = 0.05; G.fovKick = 5;
  hud.toast(f.sp.tagOnly ? `Tag! <small>${f.sp.name} &middot; ${f.tags} of 3</small>` : `+${TUNE.TAG_POINTS} <small>${f.sp.name} &middot; ${f.tags} of 3</small>`);   // ch3: (tagOnly)
  P.dashHits++;
}

// ch3: a creature you only tag (sp.tagOnly: Waterville's sea turtle): the third tag puts it in the journal (its count,
// where it was first met, a new page) and it swims on. No points, no weight, nothing to take home.
function taggedFree(f) {
  const sp = f.sp, isNew = !G.counts[sp.id];
  G.counts[sp.id]++;
  if (isNew) { G.firstDepth[sp.id] = Math.max(1, Math.round(-f.pos.y)); G.seen[sp.id] = false; hud.setMenuNew(true); }
  f.tags = 0; f.immune = 20; f.state = 'bolt'; f.t = 1; f.origin.copy(f.pos);
  fx.spark(f.pos, 22, sp.accent, 6);
  audio.tag(); vibrate(40);
  G.hitStop = 0.05; G.fovKick = 6;
  if (G.lock === f) G.lock = null;
  if (isNew) { hud.renderCards(G.counts, P.outfit); hud.flipCard(sp.id); hud.toast(`Tagged! <small>${sp.name} swims on</small>`, 'new'); audio.newCard(); }
  else hud.toast(`Tagged again <small>${sp.name} swims on</small>`);
  P.dashHits++;
  save();
}

// A dash knocked a Suckerplum off its rock: now it can be caught, until it gets back.
function knockIt(f) {
  fish.knock(f, P.dashDir);
  G.score += TUNE.TAG_POINTS;
  audio.tag(); vibrate(25);
  G.hitStop = 0.04; G.fovKick = 4;
  hud.toast(`+${TUNE.TAG_POINTS} <small>Knocked loose! Catch it</small>`);
  P.dashHits++;
}

function checkCatches() {
  beak.copy(P.pos).addScaledVector(P.head, 0.95);
  for (const f of fish.fish) {
    if (f.dead || f.state === 'hide' || f.grow < 0.5) continue;
    if (!fish.catchable(f)) continue;   // (a squid that is jetting off is not there to be caught)
    const sp = f.sp, d = f.pos.distanceTo(beak);
    if (P.leap && f.state === 'fly' && d < sp.catchR + 0.5) { catchIt(f, false); continue; }   // sea: met in the air, on a leap
    if (P.dashing) {
      if (f === P.dashTarget) P.dashMin = Math.min(P.dashMin, d);
      if (d < sp.catchR + sp.size * 0.2 * f.puff) {
        if (sp.tier === 'L') { if (f.immune <= 0) tagIt(f); }
        else if (sp.quirk === 'cling' && f.state === 'cling') { if (P.dashHits < TUNE.DASH_MAX) knockIt(f); }   // (a Suckerplum has to be knocked off its rock first)
        else if (P.dashHits < TUNE.DASH_MAX) catchIt(f, sp.bait && sp.rarity === 'Epic');
      }
    } else if (TUNE.NUDGE_R > 0 && sp.tier !== 'L' && !P.floatUp && d < TUNE.NUDGE_R + sp.size * 0.25 * f.puff) catchIt(f, false);
  }
}

// ---------- the diver ----------
// Out of air under a roof: which way to drift to reach open water (null when nothing is overhead).
const wayDir = new THREE.Vector3(), waySeg = new THREE.Vector3();
function wayOut() {
  // in a cave system: along its passages to the nearest air, a pocket or a mouth, whichever is the shorter swim
  const cm = world.inCave(P.pos, 1.5);
  if (cm) {
    const e = cm.escape(P.pos, wayDir);
    if (e) {
      if (e.left < P.caveLeft - 0.02) { P.caveLeft = e.left; P.roofT = 0; }   // still getting there: the rock never has to let go
      return wayDir;
    }
  }
  P.caveLeft = Infinity;
  // the map's own way out, where it has one (under the Rime Coast's sea ice: to the nearest breathing hole)
  if (world.wayOut && world.wayOut(P.pos, wayDir)) {
    if (wayDir.y > 0.99) P.roofT = 0;   // (straight up an open shaft into an air pocket: a long rise from deep is not being stuck)
    return wayDir;
  }
  const m = world.solids.roofOver(P.pos);
  if (!m) return null;
  // a marked way out, if the diver is in the hollow it leads from
  let best = null, bd = Infinity, bi = 0, bt = 0;
  for (const route of m.routes) for (let i = 0; i < route.length - 1; i++) {
    const a = route[i];
    waySeg.subVectors(route[i + 1], a);
    const t = clamp(v2.subVectors(P.pos, a).dot(waySeg) / (waySeg.lengthSq() || 1), 0, 1);
    const d = v2.copy(a).addScaledVector(waySeg, t).distanceTo(P.pos);
    if (d < bd) { bd = d; best = route; bi = i; bt = t; }
  }
  if (best && (m.air.length ? m.airDist(P.pos.x, P.pos.y, P.pos.z) < 1 : bd < 7)) {
    // aim a few metres further along it than the nearest point
    let ahead = 3.5, i = bi, t = bt;
    while (i < best.length - 1) {
      const len = best[i].distanceTo(best[i + 1]), left = len * (1 - t);
      if (ahead <= left) { t += ahead / (len || 1); ahead = 0; break; }
      ahead -= left; i++; t = 0;
    }
    if (i >= best.length - 1) { i = best.length - 2; t = 1 + ahead / (best[i].distanceTo(best[i + 1]) || 1); }   // past the end: keep going the same way
    wayDir.copy(best[i]).lerp(best[i + 1], t).sub(P.pos);
    if (wayDir.lengthSq() > 0.01) return wayDir.normalize();
  }
  // no marked way: slide sideways, away from the wall and from the middle of what is overhead
  world.solids.gradientAt(m, P.pos, wayDir);
  wayDir.y = 0;
  wayDir.x += (P.pos.x - m.sphere.center.x) * 0.06; wayDir.z += (P.pos.z - m.sphere.center.z) * 0.06;
  if (wayDir.lengthSq() < 1e-4) wayDir.set(1, 0, 0);
  return wayDir.normalize();
}
function updatePlayer(dt) {
  const inp = input.state;
  P.inkT = Math.max(0, P.inkT - dt);
  if (P.leap) { leapStep(dt, inp); return; }
  const caveWas = P.cave;
  P.cave = world.inCave(P.pos, 0.7);
  if (P.cave && !caveWas && G.time - (G.caveToast || -99) > 40 && !P.floatUp) { G.caveToast = G.time; hud.toast(`${P.cave.name} <small>Gold specks lead to air</small>`); }
  P.surf = world.surfaceAt(P.pos);
  P.kelp = world.kelpAround(P.pos);
  const cruise = TUNE.CRUISE[P.outfit] * (1 - 0.22 * P.kelp);   // thick kelp drags a little
  P.cool = Math.max(0, P.cool - dt); P.bubbleCd = Math.max(0, P.bubbleCd - dt); P.shakeCd = Math.max(0, P.shakeCd - dt);
  const yaw0 = P.yaw;   // ch3: (moved up: the story's control turns too)
  const ctrl = story.control?.(dt, P, inp) || null;   // ch3: the story steers this frame (the jump onto a stallion; later taming, riding): it has set P.yaw, P.pitch, P.vel itself
  if (ctrl && ctrl.move) { G.lock = null; P.charging = false; P.dashT = 0; setFwd(); }
  else {   // ch3: (everything a swimmer does, up to the air: skipped while the story steers)

  // look and turn
  const dashing = P.dashT > 0;
  const ctl = P.stunT > 0 ? 0 : 1;
  P.yaw -= inp.lookDX * TUNE.LOOK_SENS * ctl;
  P.pitch -= inp.lookDY * TUNE.LOOK_SENS * ctl;
  P.yaw -= (inp.moveX + inp.lookX) * TUNE.TURN * dt * (dashing ? 0.25 : 1) * ctl;
  P.pitch += inp.lookY * TUNE.TILT * dt * ctl;
  P.pitch = clamp(P.pitch, -TUNE.PITCH_CLAMP, TUNE.PITCH_CLAMP);
  setFwd();

  // what a dash would go for
  G.lock = (canAct() || dashing) && P.inkT <= TUNE.INK_BLIND - TUNE.INK_LOSE && !story.noLock?.(P) ? fish.findLock(P.pos, P.fwd, G.lock, TUNE.LOCK_RANGE, TUNE.LOCK_CONE) : null;   // (nothing to aim at for a moment after a splat of ink) ch3: (nor a fish by a grazing stallion: its ring is the only one)

  // the view leans toward the locked fish while you swim at it; otherwise it levels out when you let go
  if (TUNE.CAM_ASSIST > 0 && G.lock && !dashing && inp.lookIdle > 0.7 && Math.abs(inp.moveX) < 0.35 && inp.moveY > 0.15) {
    v1.subVectors(G.lock.pos, P.pos);
    const k = damp(TUNE.CAM_ASSIST, dt);
    P.yaw += angDiff(Math.atan2(v1.x, v1.z), P.yaw) * k;
    P.pitch += (clamp(Math.asin(clamp(v1.y / (v1.length() || 1), -1, 1)), -TUNE.PITCH_CLAMP, TUNE.PITCH_CLAMP) - P.pitch) * k;
  } else if (!inp.moving && !dashing && !P.charging && inp.lookIdle > 1.2) {
    const step = TUNE.AUTO_LEVEL * dt;
    P.pitch = Math.abs(P.pitch) <= step ? 0 : P.pitch - Math.sign(P.pitch) * step;
  }
  setFwd();

  // dash: tap, or hold to charge and let go
  if ((inp.a.pressed || (inp.a.down && !P.charging)) && canAct() && !dashing && P.cool <= 0) { P.charging = true; P.charge = 0; }
  if (P.charging) {
    const before = P.charge;
    P.charge = Math.min(1, P.charge + dt / TUNE.CHARGE_TIME);
    if (Math.floor(P.charge * 4) > Math.floor(before * 4)) audio.chargeTick(P.charge);
    if (!canAct()) P.charging = false;
    else if (inp.a.released || !inp.a.down) {
      const c = P.charge < 0.25 ? 0 : P.charge;
      P.charging = false;
      if (story.takeDash?.(P, c)) { P.charge = 0; return; }   // ch3: the dash was the story's (the jump onto a stallion)
      if (tryLeap(c)) { P.charge = 0; return; }   // rising near open air: out of the water in an arc instead
      P.dashT = lerp(TUNE.TAP_TIME, TUNE.CHARGE_DASH_TIME, c);
      P.dashSpeed = lerp(TUNE.TAP_SPEED, TUNE.CHARGE_SPEED, c);
      P.air = Math.max(0, P.air - lerp(TUNE.TAP_AIR, TUNE.CHARGE_AIR, c));
      P.dashTarget = G.lock; P.dashHits = 0; P.dashMin = Infinity;
      if (G.lock) P.dashDir.copy(G.lock.pos).addScaledVector(G.lock.vel, 0.12).sub(P.pos).normalize();
      else P.dashDir.copy(P.fwd);
      audio.dash(c); G.fovKick = Math.max(G.fovKick, 4 + c * 4);
      fx.bubbles(P.pos, 6, 0.1, 0.6);
      P.charge = 0;
      story.onDash?.(P);   // ch2: a dash has just started (the pups may react); a no-op on the reef
    }
  }

  // bubble ring
  const acted = inp.b.pressed && canAct() && !!story.act?.(P, inp);   // ch3: BUBBLE was used as its context word (TALK, ...): no ring, no air (not while stunned or floating up)
  if (!acted && inp.b.pressed && canAct() && P.bubbleCd <= 0) {
    P.bubbleCd = TUNE.BUBBLE_COOLDOWN;
    P.air = Math.max(0, P.air - TUNE.BUBBLE_AIR);
    beak.copy(P.pos).addScaledVector(P.head, 1.1);
    if (G.lock) v1.subVectors(G.lock.pos, beak).normalize(); else v1.copy(P.fwd);
    fx.fireRing(beak, v1, G.lock);
    audio.bubble();
  }

  }   // ch3: (the story's control ends here: air, the surface, moving and colliding are as ever)

  // air
  const atSurface = P.surf !== null && P.surf - P.pos.y < TUNE.SURFACE_BAND;
  const airMax = TUNE.AIR[P.outfit];
  if (atSurface) {
    if (P.air < airMax * 0.5 && !P.breathed) { audio.breath(); P.breathed = true; }
    P.air = Math.min(airMax, P.air + (airMax / TUNE.REFILL[P.outfit]) * dt);
    if (P.air >= airMax) P.breathed = false;
    if (P.floatUp && P.air > airMax * 0.3) { P.floatUp = false; P.phase = false; P.roofT = 0; P.caveLeft = Infinity; P.pitch = Math.max(P.pitch, -0.1); }   // (bobbed up: looking ahead, not straight back down)
    if (P.surf < -1 && G.time - G.pocketToast > 20 && P.air < airMax - 1) { hud.toast('Air pocket! <small>Breathe easy</small>'); }
    if (P.surf < -1) G.pocketToast = G.time;
  } else if (overVent() || airStops.over(P.pos)) {
    // a vent's bubbles, or a bubble spring's column: both outfits breathe here (a tank fills, a snorkeller gulps)
    if (!P.atVent) {
      P.atVent = true;
      if (P.air < airMax - 1) {
        const spring = airStops.over(P.pos);
        hud.toast(P.outfit === 'scuba' ? `${spring ? 'Bubble spring' : 'Air vent'}! <small>Tank filling</small>` : `${spring ? 'Bubble spring' : 'Air vent'}! <small>Gulp a breath</small>`, 'air');
        audio.refill(); fx.bubbles(P.pos, 10, 0.3, 1.2); vibrate(20);
      }
    }
    const before = P.air;
    P.air = Math.min(airMax, P.air + (airMax / TUNE.VENT_FILL[P.outfit]) * dt);
    if (before < airMax && P.air >= airMax) audio.full();
    if (Math.random() < 0.5) fx.bubbles(P.pos, 1, 0.2, 0.6);
  } else {
    P.atVent = false;
    if (!story.noAir?.()) P.air = Math.max(0, P.air - dt);   // ch3: (a talk card is open: the breath is held, not spent)
    if (P.air <= 0 && !P.floatUp) {
      P.floatUp = true; P.charging = false; P.dashT = 0; G.combo = 0; hud.setCombo(0);
      hud.toast('Out of air! <small>Floating up</small>', 'warn');
      audio.gurgle();
    }
  }
  hud.setFilling(!!P.atVent && !atSurface && P.air < airMax);   // the air bar glows while a vent or a spring fills it
  const lowMark = P.outfit === 'snorkel' ? 6 : 30;
  if (P.air < lowMark && !atSurface && !P.floatUp) {
    G.lowAirT -= dt;
    if (G.lowAirT <= 0) { G.lowAirT = 1.1; audio.lowAir(); }
  }

  // the surface: come up from below into open air (not an air pocket, not a cave) and the penguin floats upright,
  // head and shoulders out; swimming carries it along the top, and tilting the view down ducks it under again
  if (P.pos.y < -1.6) P.dived = true;
  const wasSurfaced = P.surfaced;
  P.surfaced = P.dived && P.surf === 0 && !P.cave && P.pos.y > (wasSurfaced ? -1.2 : -0.75) && (P.pitch > TUNE.DIVE_PITCH || P.floatUp);
  if (wasSurfaced && !P.surfaced && P.pitch <= TUNE.DIVE_PITCH && P.dashT <= 0) { P.vel.y = Math.min(P.vel.y, -2.6); fx.bubbles(P.pos, 8, 0.14, 0.6); }   // ducking under
  if (P.surfaced) {
    G.surfUp += dt;
    const idle = !inp.moving && inp.lookIdle > 0.5 && Math.hypot(P.vel.x, P.vel.z) < 0.6 && !P.charging && P.dashT <= 0;
    const was = G.surfStill;
    G.surfStill = idle ? G.surfStill + dt : 0;
    if (was < TUNE.SURF_STILL && G.surfStill >= TUNE.SURF_STILL) { const at = surfaceNow(); for (const fn of surfaceTalk.slice()) { try { fn(at); } catch (e) { console.error(e); } } }
    if (!wasSurfaced && !G.surfTip && !ctrl) { G.surfTip = true; hud.toast('Surfaced! <small>Tilt down to dive &middot; rise fast and DASH to leap</small>'); }   // ch3: (not while the story steers: taming, riding)
  } else { G.surfUp = 0; G.surfStill = 0; }

  // swim
  if (ctrl && ctrl.move) { /* ch3: the story has set P.vel */ } else if (P.dashT > 0) {
    const t = P.dashTarget;
    if (t && !t.dead) {
      v1.copy(t.pos).sub(P.pos);
      const ang = P.dashDir.angleTo(v1.normalize());
      if (ang > 0.001) P.dashDir.lerp(v1, Math.min(1, (TUNE.DASH_TURN * dt) / ang)).normalize();
    }
    P.vel.copy(P.dashDir).multiplyScalar(P.dashSpeed);
    if (inp.lookIdle > 0.3) {
      const k = damp(9, dt);
      P.yaw += angDiff(Math.atan2(P.dashDir.x, P.dashDir.z), P.yaw) * k;
      P.pitch += (clamp(Math.asin(clamp(P.dashDir.y, -1, 1)), -TUNE.PITCH_CLAMP, TUNE.PITCH_CLAMP) - P.pitch) * k;
    }
    P.dashT -= dt;
    if (Math.random() < 0.6) fx.bubbles(v3.copy(P.pos).addScaledVector(P.head, -0.7), 1, 0.07, 0.4);
    if (P.dashT <= 0) {
      P.cool = TUNE.DASH_COOLDOWN;
      if (t && !t.dead && P.dashHits === 0 && P.dashMin < TUNE.MISS_R) {
        fish.dizzy(t, TUNE.DIZZY);
        hud.toast('So close! <small>It\'s dizzy</small>');
        audio.miss();
      }
      P.dashTarget = null;
    }
  } else if (P.stunT > 0 && !P.floatUp) {
    // stung: adrift, no control, until it wears off
    P.stunT -= dt;
    P.vel.multiplyScalar(1 - damp(1.6, dt));
    P.vel.y += (-0.35 - P.vel.y) * damp(1.2, dt);
    if (Math.random() < 0.25) fx.spark(v1.copy(P.pos).addScaledVector(P.head, 0.6).setY(P.pos.y + 0.7), 1, 0xffe27a, 1.5);
  } else if (P.floatUp) {
    P.stunT = 0;
    // under a cave roof or an iceberg the way up is the way out first
    const way = P.phase ? null : wayOut();
    if (way) {
      v1.copy(way).multiplyScalar(TUNE.FLOAT_SPEED * (P.cave ? 1.25 : 1));
      P.roofT += dt;
      if (P.roofT > TUNE.ROOF_GIVE_UP) P.phase = true;   // never trapped: after a while the rock lets go
    } else {
      P.roofT = Math.max(0, P.roofT - dt * 0.5);
      v1.set(Math.sin(P.yaw), 0, Math.cos(P.yaw)).multiplyScalar(cruise * 0.4 * Math.max(0, inp.moveY));
      v1.y = TUNE.FLOAT_SPEED;
    }
    P.vel.lerp(v1, damp(way ? 6 : 3, dt));
  } else {
    let thr = inp.moveY > 0 ? inp.moveY : inp.moveY * 0.35;
    if (inp.moveY === 0 && inp.moveX !== 0) thr = 0.3 * Math.abs(inp.moveX);
    if (P.charging) thr *= 0.6;
    const ss = story.swimSpeed?.(P, inp, cruise * thr);   // ch3: the creep zone (a number replaces cruise x stick)
    if (P.surfaced) {   // along the top, held at the surface
      v1.set(Math.sin(P.yaw), 0, Math.cos(P.yaw)).multiplyScalar(ss ?? cruise * thr * 0.8);   // ch3: (ss)
      v1.y = clamp((-0.35 - P.pos.y) * 3, -1, 2.5);
    } else v1.copy(P.fwd).multiplyScalar(ss ?? cruise * thr);   // ch3: (ss)
    P.vel.lerp(v1, damp(3.2, dt));
    if (story.hold?.() && !inp.moving) P.vel.multiplyScalar(1 - damp(3, dt));   // ch2: the clam's placing tray: a still hover
  }
  P.dashing = P.dashT > 0;

  vPrev.copy(P.pos);
  P.pos.addScaledVector(P.vel, dt);

  // edges of the world
  // (a cave runs under the sea floor, and its air pockets have a surface of their own)
  let cave = world.inCave(P.pos, 0.7);
  const top = (cave ? world.surfaceAt(P.pos) : 0);
  if (top !== null && P.pos.y > top - 0.35 && (top === 0 || P.pos.y < top + 1.5)) { P.pos.y = top - 0.35; if (P.vel.y > 0) P.vel.y = 0; }
  const fy = floorY(P.pos.x, P.pos.z) + 0.6;
  if (!cave && P.pos.y < fy) { P.pos.y = fy; if (P.vel.y < 0) P.vel.y = 0; }
  for (const c of world.colliders) {
    if (c.kind === 'rock') {
      if (c.boulder && world.solids.withRocks) continue;   // (a big boulder is solid in its own shape: below)
      v1.set(P.pos.x - c.x, P.pos.y - c.y, P.pos.z - c.z);
      const d = v1.length(), min = c.r + 0.5;
      if (d < min && d > 0.001) P.pos.addScaledVector(v1, (min - d) / d);
    } else if ((c.kind === 'floe' || c.kind === 'flat') && !P.phase) {
      const dx = P.pos.x - c.x, dz = P.pos.z - c.z, d = Math.hypot(dx, dz), min = c.r + 0.5;
      if (d < min && P.pos.y > c.bottom - 0.6) {
        if (min - d < P.pos.y - (c.bottom - 0.6) && d > 0.001) { P.pos.x += (dx / d) * (min - d); P.pos.z += (dz / d) * (min - d); }
        else { P.pos.y = c.bottom - 0.6; if (P.vel.y > 0 && !P.floatUp) P.vel.y = 0; if (P.floatUp) { const k = (TUNE.FLOAT_SPEED * dt) / (d || 1); P.pos.x += (dx || 1) * k; P.pos.z += dz * k; } }
      }
    }
  }
  // caves, arches, icebergs and the big boulders
  // (where rock overhangs the sea floor the two can disagree: go round again until both are satisfied)
  for (let pass = 0; pass < 4 && !P.phase && SOL.push(P.pos, TUNE.BODY_R, P.vel); pass++) {
    if (P.pos.y > -0.35) P.pos.y = -0.35;
    const fy2 = floorY(P.pos.x, P.pos.z) + 0.6;
    if (P.pos.y < fy2 && !world.inCave(P.pos, 0.7)) P.pos.y = fy2; else break;
  }
  // wedged where an overhang meets the floor: no way on, so stay where there was room
  if (!P.phase) { const dNow = SOL.dist(P.pos.x, P.pos.y, P.pos.z); if (dNow < 0.2 && SOL.dist(vPrev.x, vPrev.y, vPrev.z) > dNow + 0.05) { P.pos.copy(vPrev); P.vel.multiplyScalar(0.3); } }
  if (world.edge) {
    // a map with walls: the current turns you back before them
    const e = world.edge(P.pos.x, P.pos.z, v1);
    if (e < 0) {
      const k = -e * 2.5 * dt + Math.max(0, -e - 6);
      P.pos.x += v1.x * k; P.pos.z += v1.z * k;
      P.vel.x += v1.x * 14 * dt; P.vel.z += v1.z * 14 * dt;
      if (G.time - G.edgeToast > 5) { G.edgeToast = G.time; hud.toast(world.edgeToast || 'Open ocean <small>The current turns you back</small>'); }
    }
  } else {
  const r = Math.hypot(P.pos.x, P.pos.z);
  if (r > WORLD.radius) {
    const k = (r - WORLD.radius) * 2.5 * dt;
    P.pos.x -= (P.pos.x / r) * (k + Math.max(0, r - WORLD.radius - 6));
    P.pos.z -= (P.pos.z / r) * (k + Math.max(0, r - WORLD.radius - 6));
    P.vel.x -= (P.pos.x / r) * 14 * dt; P.vel.z -= (P.pos.z / r) * 14 * dt;
    if (G.time - G.edgeToast > 5) { G.edgeToast = G.time; hud.toast('Open ocean <small>The current turns you back</small>'); }
  }
  }

  // a squid's ink: the cloud splats the diver's mask, and does it again each time the mask clears, for as long as the diver stays in it
  if (P.inkT <= 0 && fx.inkAt(P.pos) > TUNE.INK_THICK) inked();

  P.turnRate = dt > 0 ? angDiff(P.yaw, yaw0) / dt : 0;
  G.deepest = Math.max(G.deepest, -P.pos.y);

  // the headlamp comes on by itself in the deep
  const lampOn = P.outfit === 'scuba' && (-P.pos.y > TUNE.LAMP_DEPTH || world.shade > 0.45);
  if (lampOn !== P.lampOn) { P.lampOn = lampOn; audio.lamp(); }

  // kelp rustles as the diver pushes through it
  audio.kelp(P.kelp > 0.08 ? P.kelp : 0, clamp(P.vel.length() / 14, 0, 1), dt);

  // bubbles: a scuba regulator burbles, fast swimming leaves a trail
  if (P.outfit === 'scuba' && !atSurface) {
    G.scubaBubbleT -= dt;
    if (G.scubaBubbleT <= 0) { G.scubaBubbleT = 1.7; fx.bubbles(v1.copy(P.pos).addScaledVector(P.head, 0.9), 4, 0.13, 0.25); }
  }

  // back at the surface the catch pops into the journal, one bubble at a time
  if (atSurface && fx.tailCount > 0) {
    G.bankT -= dt;
    if (G.bankT <= 0) { G.bankT = TUNE.BANK_STEP; fx.tailPop(); audio.bankNote(G.bankStep++); G.banked++; }
  } else if (G.banked > 0 && fx.tailCount === 0) {
    hud.toast(`${Math.max(G.banked, G.unbanked)} fish in the journal`, 'new');
    G.banked = 0; G.bankStep = 0; G.unbanked = 0;
  } else if (!atSurface) { G.bankStep = 0; }
}

// Ink on the mask: a few blobs over part of the view (js/hud.js setInk), a dull moment for the ears, and the target is lost.
function inked() {
  audio.blinded(); vibrate(50);
  P.dashTarget = null;   // a dash carries on straight, but it has lost what it was after
  if (G.time - (G.inkToast || -99) > 5) { G.inkToast = G.time; hud.toast('Inked! <small>Swim clear of the cloud</small>', 'warn'); }
  P.inkT = TUNE.INK_BLIND;
}
// What the fish module reports: a squid squirting and jetting, a flatfish breaking out of the sand.
fish.onEvent = (type, f) => {
  if (G.mode !== 'play') return;
  const d = f.pos.distanceTo(P.pos), near = clamp(1.25 - d / 26, 0, 1);
  if (type === 'ink' && d < TUNE.SQUIRT_R && !P.ghost) inked();
  if (type === 'bump' && !P.ghost && P.stunT <= 0) {
    // Grumbletooth charged into the diver: shoved back, nothing worse
    v1.subVectors(P.pos, f.pos); if (v1.lengthSq() < 1e-4) v1.set(0, 1, 0);
    P.vel.addScaledVector(v1.normalize(), 10); P.charging = false; P.charge = 0;
    G.fovKick = 7; G.combo = 0; hud.setCombo(0); vibrate(80);
    hud.toast(`Chomp! <small>${f.sp.name} wants its patch back</small>`, 'warn');
  }
  if (near < 0.01) return;   // (too far off to hear; and a gain ramp to 0 would throw)
  if (type === 'ink') audio.inkPuff(near);
  else if (type === 'jet') audio.squidJet(near);
  else if (type === 'burst') audio.sandPuff(near);
  else if (type === 'splash') { audio.sandPuff(near * 0.9); if (!fish.wv?.calm) topside.splash(f.pos, 0.05, f.vel); }   // sea: a Kite Skipper leaves the water, or comes back
  else if (type === 'bump' || type === 'knock') audio.tag();
  else if (type === 'growl' || type === 'duck') audio.miss();
};

// ---------- leaping out of the water ----------
// Rising near open air, DASH throws the penguin out in an arc: up to LEAP_H over the water and LEAP_D along, turning
// through the arc (a charged leap corkscrews), with a splash going out and coming back in. The arc is worked out first:
// if it would come down on ice, a floe, rock, the shore or shallows, the leap goes straight up instead (a flip, back
// into the same hole), and if even that has no room it is an ordinary dash.
function leapClear(x0, y0, z0, vx, vy, vz) {
  const g = TUNE.LEAP_G, h = 1 / 30;
  let x = x0, y = y0, z = z0, wy = vy, out = false;
  for (let i = 0; i < 180; i++) {
    wy -= g * h; x += vx * h; y += wy * h; z += vz * h;
    if (y > 0) out = true;
    if (out && wy < 0 && y < -0.35) {   // back in: deep enough, open water, inside the map
      v3.set(x, -0.8, z);
      return floorY(x, z) < -1.8 && world.surfaceAt(v3) === 0 && !world.inCave(v3, 0.5) && SOL.dist(x, -0.8, z) > 0.8;
    }
    if (y > -0.6) {
      if (SOL.dist(x, Math.max(y, -0.4), z) < 0.65 || floorY(x, z) > Math.min(y, -0.35) - 1) return false;
      for (const c of world.colliders) {
        if (c.kind === 'rock') { if (Math.hypot(x - c.x, y - c.y, z - c.z) < c.r + 0.6) return false; }
        else if (Math.hypot(x - c.x, z - c.z) < c.r + 0.9) return false;   // floes, flats, bergs: never come down on the ice
      }
      if (world.edge ? world.edge(x, z, v2) < 2 : Math.hypot(x, z) > WORLD.radius - 2) return false;
    }
  }
  return false;
}
// Where the camera watches a leap from: off to one side of the arc's middle, so the arc crosses the view
// (beside the hole for a flip); whichever side is clear.
function leapCamera(sx, sz, D, flip) {
  const mx = P.pos.x + sx * D * 0.5, mz = P.pos.z + sz * D * 0.5;
  vHead.set(mx, 1.2, mz);
  let best = null, bc = -1;
  for (const side of [1, -1]) {
    const away = flip ? 3.8 : 5.4, back = flip ? 2.6 : 1.4;
    vTry.set(mx + sz * side * away - sx * back, flip ? 1.8 : 1.5, mz - sx * side * away - sz * back);
    const c = viewClear(vHead, vTry, 0.5);
    if (c > bc) { bc = c; best = vTry.clone(); }
    if (c >= 1) break;
  }
  if (bc < 1) best.lerpVectors(vHead, best, Math.max(0.3, bc - 0.05));
  return best;
}
function tryLeap(c) {
  if (P.surf !== 0 || P.cave || P.pos.y < -TUNE.LEAP_DEPTH || P.stunT > 0) return false;
  if (!(P.vel.y > TUNE.LEAP_RISE || P.pitch > TUNE.LEAP_PITCH)) return false;   // only on the way up
  if (G.lock && !G.lock.dead && G.lock.pos.distanceTo(P.pos) < TUNE.LOCK_RANGE) return false;   // a fish in your sights: the dash is for it, not a leap
  const g = TUNE.LEAP_G, y0 = P.pos.y, H = lerp(TUNE.LEAP_H[0], TUNE.LEAP_H[1], c);
  const vy = Math.sqrt(2 * g * (H - y0)), T = (vy + Math.sqrt(vy * vy + 2 * g * (y0 + 0.35))) / g;
  const sx = Math.sin(P.yaw), sz = Math.cos(P.yaw);
  let hs = lerp(TUNE.LEAP_D[0], TUNE.LEAP_D[1], c) / T, flip = false;
  if (!leapClear(P.pos.x, y0, P.pos.z, sx * hs, vy, sz * hs)) {
    flip = true;
    hs = [0.35, 0, -0.35].find((h) => leapClear(P.pos.x, y0, P.pos.z, sx * h, vy, sz * h));
    if (hs === undefined) return false;
  }
  P.leap = { t: 0, T, c, flip, spin: !flip && c >= 0.5, out: false, cam: leapCamera(sx, sz, hs * T, flip) };
  P.vel.set(sx * hs, vy, sz * hs);
  P.dashT = 0; P.dashing = false; P.surfaced = false; G.surfStill = 0; G.leaps = (G.leaps || 0) + 1;
  audio.dash(c); G.fovKick = Math.max(G.fovKick, 5 + c * 4); vibrate(25);
  fx.bubbles(P.pos, 10, 0.12, 0.6);
  return true;
}
function leapStep(dt, inp) {
  const L = P.leap;
  L.t += dt;
  P.yaw -= (inp.lookDX * TUNE.LOOK_SENS + (inp.moveX + inp.lookX) * TUNE.TURN * dt * 0.5) * (L.flip ? 0 : 1);   // (the view can look round a little; the arc is set)
  const wasOut = P.pos.y > 0;
  P.vel.y -= TUNE.LEAP_G * dt;
  P.pos.addScaledVector(P.vel, dt);
  const airMax = TUNE.AIR[P.outfit];
  if (P.pos.y > -0.35) P.air = Math.min(airMax, P.air + (airMax / TUNE.REFILL[P.outfit]) * dt);   // a breath on the way
  P.floatUp = false; P.charging = false; P.surf = 0; P.cave = null;
  if (!wasOut && P.pos.y > 0) { L.out = true; topside.splash(P.pos, 0.8 + L.c * 0.5, P.vel); audio.splash(); vibrate(15); }
  if ((L.out || L.t > 0.6) && P.vel.y < 0 && P.pos.y < -0.35) {
    // back in with a splash, carried on down a little way
    topside.splash(P.pos, 0.9 + L.c * 0.7, P.vel); audio.splash(); vibrate(35); fx.bubbles(P.pos, 16, 0.16, 0.9);
    P.pitch = clamp(Math.atan2(P.vel.y, Math.hypot(P.vel.x, P.vel.z)), -TUNE.PITCH_CLAMP, -0.45);
    P.vel.multiplyScalar(0.55);
    P.leap = null; P.cool = 0.25;
  } else if (L.t > 5) P.leap = null;   // (cannot happen: the arc was checked)
  setFwd();
  P.turnRate = 0; P.dashing = false;
}

// ---------- at the surface: a hook for whoever will talk to the diver up there (chapter three) ----------
// surfaceNow(): null unless the diver is floating at the surface (not leaping); else where, which way it faces, how
// long it has been up and how long it has kept still, and what is around (the Berg, a hole in the sea ice, open sea).
// onSurfaceStill(fn): fn(surfaceNow()) once each time the diver settles still at the surface for SURF_STILL seconds;
// returns a function that removes it. (window.__dive.surface has both.)
const surfaceTalk = [];
function onSurfaceStill(fn) { surfaceTalk.push(fn); return () => { const i = surfaceTalk.indexOf(fn); if (i >= 0) surfaceTalk.splice(i, 1); }; }
function surfaceNow() {
  if (G.mode !== 'play' || !P.surfaced || P.leap) return null;
  const ice = world.landmarks.seaIce, hole = ice && [...ice.holes, ...ice.pockets].find((h) => Math.hypot(P.pos.x - h.x, P.pos.z - h.z) < h.r + 1.5);
  return {
    map: MAP_ID, x: P.pos.x, z: P.pos.z, yaw: P.yaw,
    still: G.surfStill >= TUNE.SURF_STILL, stillFor: G.surfStill, upFor: G.surfUp,
    place: MAP_ID === 'reef' && atBerg(P.pos) ? 'berg' : hole ? 'ice hole' : 'open sea',
  };
}

function placePenguin(dt) {
  // upright at the surface (treading water), along the arc on a leap
  const tread = P.surfaced && !P.leap && !P.dashing ? 1 : 0;   // (a dash along the top is swum flat out)
  G.surfK = lerp(G.surfK, tread, damp(tread ? 4.5 : 8, dt)); if (Math.abs(G.surfK - tread) < 0.002) G.surfK = tread;
  G.leapK = lerp(G.leapK, P.leap ? 1 : 0, damp(10, dt));
  // the body follows the view, or the dash, or the arc
  if (P.leap) v1.copy(P.vel).normalize();
  else if (P.dashing) v1.copy(P.dashDir);
  else if (P.surfaced) v1.set(Math.sin(P.yaw), 0, Math.cos(P.yaw));
  else if (P.floatUp) v1.set(Math.sin(P.yaw) * 0.6, 0.8, Math.cos(P.yaw) * 0.6);
  else v1.copy(P.fwd);
  P.head.lerp(v1, damp(P.leap ? 30 : P.dashing ? 18 : 9, dt)).normalize();
  penguin.root.position.copy(P.pos);
  let roll = 0, twirl = 0;
  if (P.leap) {
    const f = smoothstep(0.08, 0.92, P.leap.t / P.leap.T) * Math.PI * 2;
    if (P.leap.flip) twirl = f; else if (P.leap.spin) roll = f;
  }
  const k = G.surfK;
  G.wadeLean = lerp(G.wadeLean || 0, 0.5 * clamp(Math.hypot(P.vel.x, P.vel.z) / 5, 0, 1), damp(4, dt));   // swimming along, it leans into it
  euler.set(lerp(-Math.asin(clamp(P.head.y, -1, 1)), -Math.PI / 2 + 0.05 + G.wadeLean, k), Math.atan2(P.head.x, P.head.z) + twirl, roll);
  penguin.root.quaternion.setFromEuler(euler);
  if (k > 0) {   // bobbing on the waves, the water at the chest
    G.bob += dt;
    penguin.root.position.y = lerp(P.pos.y, topside.waveY(P.pos.x, P.pos.z) - 0.18 + Math.sin(G.bob * 2.1) * 0.035, k);
  }
  const sp = story.pose?.() || null;   // ch3: the story's pose (in a saddle): { ride, lean }
  penguin.update(dt, { speed: P.vel.length(), turn: P.turnRate, dashing: P.dashing, charge: P.charging ? P.charge : 0, lampOn: P.lampOn, stunned: P.stunT > 0, lampPower: 1 + 0.9 * smoothstep(30, 80, -P.pos.y), tread: k, leap: G.leapK, ride: sp?.ride || 0, lean: sp?.lean || 0 });   // ch3: (ride, lean)
}

// The sea floor hides the view as surely as rock does (a cave's water runs under it, and does not).
const vG = new THREE.Vector3();
// (a map with steep, craggy ground says how high it rises within `rad` of a point, so the camera keeps off a cliff beside it too)
const groundY = (x, z, rad) => (world.groundTop ? world.groundTop(x, z, rad) : floorY(x, z));
function underGround(x, y, z, rad) {
  return y < groundY(x, z, rad) + rad && !world.inCave(vG.set(x, y, z), 0.4);
}
// How far from `a` toward `b` the camera can sit before rock, ice or the sea floor gets in the way (0..1).
function viewClear(a, b, rad) {
  const len = a.distanceTo(b), steps = Math.max(1, Math.ceil(len / 0.4));
  const ax = a.x, ay = a.y, az = a.z, bx = b.x, by = b.y, bz = b.z;
  for (let i = 1; i <= steps; i++) {
    const k = i / steps, x = ax + (bx - ax) * k, y = ay + (by - ay) * k, z = az + (bz - az) * k;
    if (SOL.dist(x, y, z) < rad || underGround(x, y, z, rad * 0.7)) return (i - 1) / steps;
  }
  return 1;
}
// Where the camera may sit, tried in turn when the place behind the diver is walled off: [turn to one side (rad), lift, how far back (x the usual)].
const CAM_SPOTS = [[0, 1.9, 1], [0, 0.45, 1], [0.45, 1.3, 1], [-0.45, 1.3, 1], [0, 3.0, 0.65], [0.85, 1.0, 0.85], [-0.85, 1.0, 0.85], [0, -0.8, 0.9]];
const camScore = (i, t) => t * CAM_SPOTS[i][2] * (1 - 0.45 * Math.abs(CAM_SPOTS[i][0]));   // further back is better, and straight behind better than off to one side
const vCam = new THREE.Vector3();
function camSpot(i, dist, portrait, out) {
  const [turn, lift, back] = CAM_SPOTS[i], cp = Math.cos(P.pitch), yaw = P.yaw + turn, d = dist * back;
  out.set(P.pos.x - Math.sin(yaw) * cp * d, P.pos.y - Math.sin(P.pitch) * d + (i === 0 && portrait ? 2.3 : lift), P.pos.z - Math.cos(yaw) * cp * d);
  out.y = Math.min(out.y, (P.cave && P.surf !== null ? P.surf : 0) - 0.3);
  if (i === 0 && !P.cave && !world.inCave(out, 0.4)) out.y = Math.max(out.y, groundY(out.x, out.z, 0.7) + 0.7);
  return out;
}
// The camera over the water: behind the penguin and a little above the waves, looking ahead; kept still a while at the
// surface it swings slowly round to the front for a look at the penguin treading water (any touch brings it back).
const vTop = new THREE.Vector3(), vLook = new THREE.Vector3(), vHead = new THREE.Vector3(), vTry = new THREE.Vector3();
// vHead: the point over the diver the camera works from, as high as `top` but clear of ice and rock (at the rim of a
// hole in the sea ice the ice can be right overhead: then it is lower, at worst the diver itself)
function eyeOver(top) {
  vHead.set(P.pos.x, P.pos.y, P.pos.z);
  for (let y = P.pos.y + 0.2; y <= top + 1e-6; y += 0.15) { if (SOL.dist(P.pos.x, y, P.pos.z) < 0.3) break; vHead.y = y; }
  return vHead;
}
function topCamera(dt, portrait, out, look) {
  if (P.leap) {   // a leap: watched from the side; the camera keeps the penguin in the middle of the view
    eyeOver(Math.max(P.pos.y + 0.6, 0.55));
    out.copy(P.leap.cam);
    look.set(P.pos.x, Math.max(P.pos.y, -0.2) + 0.2 + (portrait ? 0.4 : 0), P.pos.z);
    return;
  }
  const back = portrait ? 5.8 : 4.6;
  const wy = topside.waveY(P.pos.x, P.pos.z);
  const lift = 1.3;
  eyeOver(0.55);
  // the swing round goes whichever way ends clear of ice and rock (and not at all if neither does)
  const busy = !!story.busy?.();   // ch3: somebody is in talking range, or a card is open
  const idle = P.surfaced && G.surfStill > 2.5 && !busy;   // ch3: (no idle swing round while somebody is in talking range or a card is open: they stay in view)
  // ch3: ... and the view holds as it is, swung round or not, until you touch something (talking never moves the camera):
  // taken when they come into range while you are still, or once you have been still a moment and any swing has settled
  // (the camera has caught up with you by then); let go at the first touch
  if (!busy || !P.surfaced || G.surfStill <= 0) G.camHold = null;
  else if (!G.camHold && G.surfStill > 0.4 && (!G.wasBusy || Math.abs(G.orbit) < 0.02)) G.camHold = { lookY: wy + 0.5 };
  G.wasBusy = busy;
  if (idle && Math.abs(G.orbit) < 0.05) {
    G.orbitDir = 0;
    for (const sgn of [1, -1]) {
      const a = P.yaw + sgn * 2.5;
      vTry.set(P.pos.x - Math.sin(a) * back, lift, P.pos.z - Math.cos(a) * back);
      const iced = world.colliders.some((c) => c.kind !== 'rock' && Math.hypot(vTry.x - c.x, vTry.z - c.z) < c.r + 2.5);
      if (!iced && viewClear(vHead, vTry, 0.42) >= 1) { G.orbitDir = sgn; break; }
    }
  }
  G.orbit = idle && G.orbitDir ? clamp(G.orbit + dt * 0.45 * G.orbitDir, -2.5, 2.5) : G.camHold ? G.orbit : G.orbit * (1 - damp(3.5, dt));   // ch3: (held)
  const yaw = P.yaw + G.orbit, near = 1 - 0.28 * Math.abs(G.orbit) / 2.5;   // (swung round, it comes in a little closer)
  let best = -1;
  for (const [b, u] of [[1, 0], [0.85, 1.3], [0.7, 2.6], [0.3, 3.2]]) {   // straight behind; if ice or rock is in the way, higher and closer (last: almost overhead)
    vTry.set(P.pos.x - Math.sin(yaw) * back * b * near, lift + u - (1 - near) * 1.2, P.pos.z - Math.cos(yaw) * back * b * near);
    const c = viewClear(vHead, vTry, 0.42);
    if (c * b > best) { best = c * b; out.copy(vTry); }
    if (c >= 1) break;
  }
  const tt = viewClear(vHead, out, 0.42);
  if (tt < 1) out.lerpVectors(vHead, out, Math.max(0.2, tt - 0.04));
  out.y = Math.max(out.y, wy + 0.4);
  const ahead = 2.2 * (1 - Math.abs(G.orbit) / 2.5);
  look.set(P.pos.x + Math.sin(P.yaw) * ahead, (P.leap ? P.pos.y + 0.3 : G.camHold ? G.camHold.lookY : wy + 0.5) + (portrait ? 0.6 : 0), P.pos.z + Math.cos(P.yaw) * ahead);   // ch3: (held: not riding the waves)
}
// ch3: held still beside a snail (story.peek: where it is), the camera eases round to whichever side shows it best past
// your own penguin, and back again after; only under the water, only where there is room, and never while a card is open
const peekAt = new THREE.Vector3(), vPeek = new THREE.Vector3(), PEEK_TURN = 1.2;
let peekK = 0, peekSide = 0;
function peekSpot(turn, k, dist, portrait, out) {
  const yaw = P.yaw + turn, cp = Math.cos(P.pitch), d = dist * (1 - 0.3 * k);
  out.set(P.pos.x - Math.sin(yaw) * cp * d, Math.min(P.pos.y - Math.sin(P.pitch) * d + (portrait ? 2.3 : 1.9) - 0.5 * k, -0.3), P.pos.z - Math.cos(yaw) * cp * d);
  out.y = Math.max(out.y, groundY(out.x, out.z, 0.7) + 0.7);
  return out;
}
function peekCamera(dt, dist, portrait) {
  const see = G.topK === 0 ? story.peek?.() : null, held = see === 'hold', at = held ? null : see;
  if (held && !peekK) return;
  if (at) peekAt.copy(at);
  if (at && !peekSide) {
    let best = 0.12;   // (radians between you and the snail, seen from there: any less is no better than behind you)
    for (const s of [1, -1]) {
      if (viewClear(P.pos, peekSpot(s * PEEK_TURN, 1, dist, portrait, vPeek), 0.42) < 1 || viewClear(P.pos, peekSpot(s * PEEK_TURN * 0.5, 0.5, dist, portrait, vCam), 0.42) < 1) continue;
      const a = vHead.subVectors(P.pos, vPeek).angleTo(vCam.subVectors(peekAt, vPeek));
      if (a > best) { best = a; peekSide = s; }
    }
  }
  if (!held) peekK += ((at && peekSide ? 1 : 0) - peekK) * damp(at ? 1.7 : 3, dt);
  if (peekK < 0.004) { peekK = 0; if (!at) peekSide = 0; return; }   // (back behind you)
  if (viewClear(P.pos, peekSpot(peekSide * PEEK_TURN * peekK, peekK, dist, portrait, vPeek), 0.42) < 1) return;
  v1.lerp(vPeek, Math.min(1, peekK * 4)); v2.lerp(peekAt, 0.55 * peekK);
}
function updateCamera(dt) {
  const portrait = camera.aspect < 1;
  const dist = portrait ? 6.2 : 5.0;
  // in tight places the camera comes in close, or swings round to wherever there is room, so it never looks through rock or ice
  let pick = G.camPick || 0;
  let t = viewClear(P.pos, camSpot(0, dist, portrait, v1), 0.42);
  if (t >= 1) pick = 0;                                   // the usual place is free again
  else {
    let bt = (pick ? camScore(pick, viewClear(P.pos, camSpot(pick, dist, portrait, vCam), 0.42)) : t) + 0.1;   // (stay put unless another is clearly better)
    if (bt < 0.7) for (let i = 0; i < CAM_SPOTS.length; i++) {
      if (i === pick) continue;
      const ti = camScore(i, viewClear(P.pos, camSpot(i, dist, portrait, vCam), 0.42));
      if (ti > bt) { bt = ti; pick = i; }
    }
    t = viewClear(P.pos, camSpot(pick, dist, portrait, v1), 0.42);
    if (t < 1) v1.lerpVectors(P.pos, v1, Math.max(t - 0.04, 0.16));
  }
  G.camPick = pick;
  G.camIn = t;
  v2.copy(P.pos).addScaledVector(P.fwd, 4.5); v2.y += portrait ? 1.9 : 1.5;
  // at the surface, or in the air on a leap, the camera comes up out of the water
  const top = P.surfaced || P.leap ? 1 : 0;
  G.topK = lerp(G.topK, top, damp(P.leap ? 9 : top ? 4 : 6, dt)); if (Math.abs(G.topK - top) < 0.003 || (!top && P.pos.y < -4)) G.topK = top;   // (well under: no more of the view from the top)
  if (G.camPick === 0 && t >= 1) peekCamera(dt, dist, portrait); else { peekK = 0; peekSide = 0; }   // ch3
  if (G.topK > 0) { topCamera(dt, portrait, vTop, vLook); v1.lerp(vTop, G.topK); v2.lerp(vLook, G.topK); }
  if (!(G.camHold && G.topK >= 1)) camPos.lerp(v1, damp(t < 1 || P.leap ? 14 : 9, dt));   // ch3: (held: the camera stays put)
  const pivot = G.topK > 0 ? vHead : P.pos;   // (coming up, the camera is kept out of ice and rock from over the diver's head)
  if (SOL.dist(camPos.x, camPos.y, camPos.z) < 0.3 || underGround(camPos.x, camPos.y, camPos.z, 0.3)) camPos.lerpVectors(pivot, camPos, Math.max(0.16, viewClear(pivot, camPos, 0.36) - 0.03));
  camera.position.copy(camPos);
  camera.lookAt(v2);
  // squeezed right up against the diver, the view is through the diver's eyes: a screen full of the back of a head helps nobody
  const camGap = camPos.distanceTo(P.pos);
  if (penguin.root.visible ? camGap < 1.2 : camGap > 1.55) penguin.root.visible = !penguin.root.visible;
  G.fovKick = Math.max(0, G.fovKick - dt * 22);
  const fov = (portrait ? 78 : 62) + G.fovKick + (P.dashing ? 5 : 0);
  if (Math.abs(camera.fov - fov) > 0.05) { camera.fov = lerp(camera.fov, fov, damp(12, dt)); camera.updateProjectionMatrix(); }
}

const RIME_WINDOW = new Set(['turn', 'land', 'curious', 'tumble', 'home', 'out']);   // (the Rime Coast's creatures, when a dash will take them)
function updateHud(dt) {
  const depth = Math.max(0, -P.pos.y - 0.35);
  const airMax = TUNE.AIR[P.outfit];
  hud.setScore(G.score);
  if (G.combo > 1 && G.time - G.lastCatch > TUNE.COMBO_WINDOW) { G.combo = 0; hud.setCombo(0); }
  hud.setAir(P.air / airMax, P.air, P.air < (P.outfit === 'snorkel' ? 6 : 30) && -P.pos.y >= TUNE.SURFACE_BAND);
  hud.setDepth(depth, WORLD.maxDepth);
  hud.setButtons({ charge: P.charging ? P.charge : 0, dashReady: true, bubbleReady: P.bubbleCd <= 0 || !!story.word?.(), canAct: canAct() });   // ch3: (a context word is never cooling)
  const airEdge = P.floatUp ? 0.9 : P.stunT > 0 ? 0.7 : 0;
  G.vig = lerp(G.vig, airEdge, damp(5, dt));
  hud.setVignette(G.vig, airEdge > 0);
  // the deep closes in: the edges of the view darken with the pressure
  hud.setPressure(smoothstep(20, 100, -P.pos.y));
  hud.setInk(P.inkT / TUNE.INK_BLIND);
  const zone = zoneAt(-P.pos.y);
  if (zone > G.zone) { G.zone = zone; hud.zone(ZONES[zone].name, ZONES[zone].at + ' m'); audio.zone(zone); }
  if (!G.firstCatch) { G.hintT += dt; if (G.hintT > 14) hud.hideHint(); }

  // lock ring
  const f = G.lock;
  if (!f || f.dead) { hud.setLock(null); return; }
  v1.copy(f.pos).applyMatrix4(camera.matrixWorldInverse);
  const W = window.innerWidth, H = window.innerHeight;
  const focal = H / (2 * Math.tan((camera.fov * DEG) / 2));
  const inFront = v1.z < -0.3;
  const sx = W / 2 + (v1.x / Math.max(0.3, -v1.z)) * focal, sy = H / 2 - (v1.y / Math.max(0.3, -v1.z)) * focal;
  const m = 34;
  if (!inFront || sx < m || sx > W - m || sy < m + 40 || sy > H - m) {
    let dx = inFront ? sx - W / 2 : v1.x, dy = inFront ? sy - H / 2 : -v1.y;
    const len = Math.hypot(dx, dy) || 1; dx /= len; dy /= len;
    const k = Math.min((W / 2 - m) / Math.abs(dx || 1e-6), (H / 2 - m - 30) / Math.abs(dy || 1e-6));
    hud.setLock({ offscreen: true, x: W / 2 + dx * k, y: H / 2 + dy * k, angle: Math.atan2(dx, -dy) });
    return;
  }
  const rpx = clamp(((f.sp.size * 0.75 * f.puff + 0.25) / -v1.z) * focal, 15, 110);
  const squid = f.sp.quirk === 'squid';
  const st = f.state === 'hide' ? 'hide' : f.state === 'stare' || f.state === 'dizzy' ? 'stare' : f.state === 'tired' || f.state === 'glide' || RIME_WINDOW.has(f.state) ? 'tired' : '';
  const label = fish.label(f) ?? (f.state === 'hide' ? 'Hiding: try a bubble' : f.state === 'dizzy' ? 'Dizzy!'
    : squid && (f.state === 'alarm' || f.state === 'jet') ? 'Jetting: wait for the glide' : squid && f.state === 'glide' ? (f.inks > 0 ? 'Gliding: now!' : 'Out of ink: now!')
    : G.counts[f.sp.id] ? f.sp.name : '???');
  hud.setLock({ x: sx, y: sy, r: rpx, state: st, name: label, pips: f.sp.tier === 'L' ? f.tags : -1 });
}

// ---------- title screen: a slow look around the diver ----------
function titleCamera(dt) {
  const a = G.time * 0.12 + 0.6;
  P.ghost = true;
  P.pos.set(SPAWN.x, -1.6 + Math.sin(G.time * 0.8) * 0.12, SPAWN.z);
  P.fwd.set(Math.sin(a + 2.4), -0.05, Math.cos(a + 2.4)).normalize();
  P.head.copy(P.fwd);
  penguin.root.position.copy(P.pos);
  euler.set(0.05, a + 2.4, 0);
  penguin.root.quaternion.setFromEuler(euler);
  penguin.update(dt, { speed: 1.2, turn: 0 });
  camera.position.set(P.pos.x + Math.sin(a) * 4.6, P.pos.y + 0.5, P.pos.z + Math.cos(a) * 4.6);
  camPos.copy(camera.position);
  const portrait = camera.aspect < 1;
  camera.lookAt(P.pos.x, P.pos.y + (portrait ? 1.5 : 0.2), P.pos.z);
}

// ---------- frame ----------
function resize() {
  G.redraw = true;
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.fov = w < h ? 78 : 62;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);
window.visualViewport?.addEventListener('resize', resize);
// Phones play in landscape: a prompt covers the game while the phone is upright (unless it is waved away).
const portraitPhone = window.matchMedia('(orientation: portrait) and (pointer: coarse)');
const rotateUp = () => portraitPhone.matches && !document.body.classList.contains('upright-ok');
portraitPhone.addEventListener?.('change', () => { input.reset(); lastT = performance.now(); });
document.getElementById('rotate-skip').addEventListener('click', () => { document.body.classList.add('upright-ok'); lastT = performance.now(); });
function goLandscape() {   // best effort: only some browsers allow it, and only in full screen
  if (!window.matchMedia('(pointer: coarse)').matches) return;
  try {
    const p = document.documentElement.requestFullscreen?.({ navigationUI: 'hide' });
    Promise.resolve(p).then(() => screen.orientation?.lock?.('landscape')).catch(() => {});
  } catch { /* stays as it is */ }
}
window.addEventListener('orientationchange', () => setTimeout(resize, 200));

let lastT = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  const real = Math.min(0.05, Math.max(0, (now - lastT) / 1000));
  lastT = now;
  // The journal covers the game and the game stands still behind it: the last picture stays on the canvas, so there is no
  // need to draw the whole sea again every frame (only once after a resize, which clears the canvas).
  if (G.journal && !G.redraw) return;
  if (G.mode === 'cutscene') return;   // ch3: a still-picture cutscene covers the game, which stands still behind it
  G.redraw = false;
  step(real);
  if (inkStyle) inkStyle.render(); else renderer.render(scene, camera);   // ink:
}

function step(real) {
  if (G.mode === 'title') {
    G.time += real;
    titleCamera(real);
    fish.update(real, P, G.time, camera);
    fx.update(real, G.time, P.pos, P.head, () => false);
    story.update(real, P, camera);
    world.shellSystem.update(real, camera.position, false, renderer.domElement.height);
  } else if (!G.paused && !rotateUp()) {
    input.poll(real);
    let dt = real;
    if (G.hitStop > 0) { G.hitStop -= real; dt = 0; }
    else if (G.slowT > 0) { G.slowT -= real; dt = real * 0.25; }
    if (dt > 0) {
      G.time += dt;
      updatePlayer(dt);
      fish.update(dt, P, G.time, camera);
      checkCatches();
      for (const sh of world.shellSystem.update(dt, P.pos, !P.ghost, renderer.domElement.height)) takeShell(sh);
      placePenguin(dt);
      fx.update(dt, G.time, P.pos, P.head, (pt) => {
        story.onRing(pt);
        const n = fish.stareAt(pt, TUNE.BUBBLE_R);
        if (n) audio.stare();
        return n > 0;
      });
      input.endFrame();
    }
    updateCamera(real);
    camera.updateMatrixWorld();
    updateHud(real);
    checkBrinewick();
    story.update(dt, P, camera);
    audio.setBlind(P.inkT / TUNE.INK_BLIND);
    audio.setDepth(-P.pos.y);
  }
  for (const vp of world.vents) if (Math.random() < 0.2 && vp.distanceToSquared(P.pos) < 1600) fx.bubbles(vp, 1, 0.16, 0.5);
  airStops.update(real);
  G.lampK = lerp(G.lampK, P.lampOn && G.mode === 'play' ? 1 : 0, damp(4, real));
  lamp.pos.copy(P.pos).addScaledVector(P.head, 0.9); lamp.dir.copy(P.head); lamp.k = G.lampK;
  for (const sp of world.seeps) if (Math.random() < 0.03 && sp.distanceToSquared(P.pos) < 900) fx.bubbles(sp, 1, 0.1, 0.35);
  world.update(real, camera, renderer.domElement.height, lamp, G.mode === 'play' ? P : null, fx.ring);
  topside.update(real, camera, G.mode === 'play' ? { x: P.pos.x, z: P.pos.z, k: G.surfK } : null);
}

// ---------- the map picker ----------
// The map is chosen once, as the page loads (world.js): picking another saves the choice and loads the page again.
// The Rime Coast is chapter two: its card stays locked until chapter one is finished in the save, and it opens the
// moment that happens (save() calls refreshMaps), with no reload.
function switchMap(id) {
  try { localStorage.setItem(MAP_KEY, id); } catch (_) { /* not saved: only this load changes */ }
  const url = new URL(location.href);
  url.searchParams.delete('map');   // (an old ?map= link means nothing now)
  location.replace(url.toString());
}
function refreshMaps() {
  for (const c of document.querySelectorAll('.map-card')) {
    const id = c.dataset.map, locked = id === 'rime' ? !G.chapterOne : id === 'waterville' ? !G.chapterTwo : false;   // ch3: (+ waterville)
    c.classList.toggle('sel', id === MAP_ID); c.classList.toggle('locked', locked);
    c.setAttribute('aria-pressed', String(id === MAP_ID));
    const sub = c.querySelector('.msub');
    if (sub) sub.textContent = id === 'reef' ? (saved.completed?.ch1 ? 'Chapter one complete' : 'Chapter one') : id === 'waterville' ? (locked ? 'Finish chapter two to unlock' : ch3Subtitle(saved)) : locked ? 'Finish chapter one to unlock' : ch2Subtitle(saved, refreshMaps);   // ch2: 'Chapter two complete' / 'Chapter two', by the save; ch3: (+ waterville)
    c.classList.toggle('done', !locked && !!saved.completed?.[id === 'reef' ? 'ch1' : id === 'waterville' ? 'ch3' : 'ch2']);   // replay: a finished chapter keeps its check (ch3: + waterville)
  }
  refreshReplays();   // replay
}
function setupMaps() {
  document.body.classList.add('map-' + MAP_ID);
  refreshMaps();
  for (const c of document.querySelectorAll('.map-card')) {
    c.addEventListener('click', () => {
      const id = c.dataset.map;
      if ((id === 'rime' && !G.chapterOne) || (id === 'waterville' && !G.chapterTwo)) { /* ch3: (+ waterville) */ c.classList.remove('nope'); void c.offsetWidth; c.classList.add('nope'); audio.start(); audio.miss?.(); return; }
      if (id !== MAP_ID) { if (G.chosen !== (saved.outfit || 'snorkel')) saveFromTitle(); switchMap(id); }   // (the outfit just picked comes along)
    });
  }
  if (MAP_ID === 'rime') document.querySelector('#title .lede').innerHTML = '<b>The Rime Coast.</b> A cold shore, a deep trench, and some pups who should know better.';
  if (MAP_ID === 'waterville') document.querySelector('#title .lede').innerHTML = '<b>Waterville.</b> Warm water, rolling shores, and cowboys who look after their seahorses.';   // ch3
  // the Rime Coast was picked, then the journal was started over: world.js opened the reef instead; remember that
  try { if (MAP_ID === 'reef' && MAPS.includes(localStorage.getItem(MAP_KEY)) && localStorage.getItem(MAP_KEY) !== 'reef') localStorage.setItem(MAP_KEY, 'reef'); } catch (_) { /* stay */ }   // ch3: (any locked map, was === 'rime')
  // chapter one finished in another tab: open the card here too
  addEventListener('storage', (e) => {
    if (e.key !== SAVE_KEY) return;
    let one = false, two = false;
    try { const s = JSON.parse(e.newValue || 'null'); one = chapterOneOpen(s); two = chapterTwoOpen(s); } catch (_) { /* unreadable: leave it */ return; }   // replay: (was chapterOneDone(s.story)); ch3: + two
    if (one !== !!G.chapterOne || two !== !!G.chapterTwo) { G.chapterOne = one; G.chapterTwo = two; refreshMaps(); }
  });
}

// ---------- Old Brinewick: the end of chapter one ----------
// With the shard found, coming back to the Berg (the home floes round the start, near the surface) brings up
// Old Brinewick's card. He reads the shard; "Dive the Rime Coast" goes there (the map is built as the page loads,
// so that is a clean reload into the Rime Coast's title screen); "Later" just closes it. Chapter two is open
// either way: finishing chapter one saved that already.
const BERG = { x: 0, z: 8, r: 26, depth: 10 };   // the home floes: the big one at (0, 0), the start at (0, 16)
const brine = { el: document.getElementById('brinewick'), armed: false, open: false };
const atBerg = (p, extra = 0) => Math.hypot(p.x - BERG.x, p.z - BERG.z) < BERG.r + extra && -p.y < BERG.depth + extra;
function showBrinewick(on) {
  if (!brine.el || brine.open === on) return;
  brine.open = on;
  brine.el.classList.toggle('hidden', !on);
  G.paused = on; input.state.enabled = !on;
  if (on) { input.reset(); P.charging = false; P.charge = 0; audio.ghost?.(); saved.brinewick = saved.brinewick || 'met'; save(); }
}
function checkBrinewick() {
  if (MAP_ID !== 'reef' || !story.done || brine.open) return;
  if (!atBerg(P.pos, 12)) { brine.armed = true; return; }   // away from the Berg: the next time back, he is there
  if (brine.armed && atBerg(P.pos) && !G.paused && !G.journal && document.getElementById('ending').classList.contains('hidden')) { brine.armed = false; showBrinewick(true); }
}
document.getElementById('brine-go')?.addEventListener('click', () => {
  saved.brinewick = 'went'; save();
  if (!G.chapterOne) return;   // (cannot happen: the story is done and saved)
  switchMap('rime');
});
document.getElementById('brine-later')?.addEventListener('click', () => { saved.brinewick = saved.brinewick === 'went' ? 'went' : 'later'; save(); showBrinewick(false); });

// ---------- ch3: the hat, and Waterville's first Dive in ----------
// The Shardbearer's hat: worn once it is held (relics.hat), on every map, unless the Hat toggle under the outfit cards
// took it off (saved.look = { hat: false }; no look in the save: on). The toggle shows only once the hat is held.
const hatBtn = document.getElementById('hat-toggle');
function applyHat() {
  penguin.setHat(wearsHat(saved));
  if (!hatBtn) return;
  hatBtn.hidden = !hasHat(saved);
  hatBtn.setAttribute('aria-pressed', String(wearsHat(saved)));
  hatBtn.querySelector('.htxt').textContent = wearsHat(saved) ? 'Hat on' : 'Hat off';
}
function saveFromTitle() { P.outfit = G.chosen; save(); }   // (on the title the outfit picked is the one to keep)
hatBtn?.addEventListener('click', (e) => {
  e.preventDefault(); audio.start();
  if (!hasHat(saved)) return;
  saved.look = { hat: !wearsHat(saved) };
  saveFromTitle(); applyHat(); audio.swap?.();
});
// Waterville's first Dive in (and the first after Replay chapter three) plays the Blubber Bay opening, then starts in
// the water. Panel 13 is the trade (the compass to Tom; the hat, saddle and bridle to you): granted and saved there;
// the last panel marks it seen. Closing the page before panel 13 changes nothing. Skip is offered once the hat is held
// (it has been seen through the trade before). The game stands still behind it (frame() returns early).
const ch3s = () => (MAP_ID === 'waterville' ? story.ch3 : null);
let stills = null;
// ch3: a picture story is on screen (the opening: G.mode, or its overlay is in the page).
// While one is, nothing draws with WebGL: frame() stands still, and so do the title's warm-up drawing and the portraits.
const stillsUp = () => G.mode === 'cutscene' || !!document.querySelector('#stills:not([hidden]):not(.st-gone)');
const loadStills = () => Promise.all([import('./stills.js'), import('./blubberbay.js')]);
async function diveIn() {
  const c3 = ch3s();
  if (!c3 || c3.s.seenOpening) { startDive(); return; }
  if (G.mode !== 'title') return;
  audio.start(); goLandscape();
  G.mode = 'cutscene';
  hud.el.title.classList.add('hidden');
  input.state.enabled = false; input.reset();
  const skippable = hasHat(saved);
  let m;
  try { m = await loadStills(); } catch (err) {   // (the pictures would not load: straight into the water, nothing traded)
    console.warn('the opening did not load', err); G.mode = 'title'; startDive(); return;
  }
  const [{ createStills }, { BLUBBER_BAY }] = m;
  stills ||= createStills();
  await stills.play(BLUBBER_BAY, {
    skippable, label: 'Blubber Bay',
    onGrant: () => { c3.grantTrade(); saveFromTitle(); applyHat(); },
    onDone: () => { c3.seeOpening(); saveFromTitle(); G.mode = 'title'; G.redraw = true; lastT = performance.now(); startDive(); },
  });
}

// ---------- menus ----------
function pickOutfit(name) {
  G.chosen = name;
  document.querySelectorAll('.outfit-card').forEach((c) => c.classList.toggle('sel', c.dataset.outfit === name));
  penguin.setOutfit(name);
}
document.querySelectorAll('.outfit-card').forEach((c) => c.addEventListener('click', () => { pickOutfit(c.dataset.outfit); audio.start(); audio.swap(); }));
document.getElementById('start').addEventListener('click', diveIn);   // ch3: (was startDive: Waterville's first Dive in plays the Blubber Bay opening first)
hud.el.outfit.addEventListener('pointerdown', (e) => { e.preventDefault(); setOutfit(P.outfit === 'snorkel' ? 'scuba' : 'snorkel'); });
hud.el.sound.addEventListener('pointerdown', (e) => { e.preventDefault(); audio.start(); audio.setMuted(!audio.muted); hud.setSound(!audio.muted); save(); });
function openJournal(open) {
  G.paused = open; G.journal = open;
  if (open) audio.kelp(0, 0, 0);
  input.state.enabled = !open;
  if (open) { input.reset(); P.charging = false; P.charge = 0; renderJournal(true); armReset(false); refreshReplays(); }   // replay: refreshReplays
  else if (freshPages().length) { for (const id of freshPages()) G.seen[id] = true; save(); }   // the NEW ribbons have been seen
  hud.setMenuNew(false);
  hud.showJournal(open);
}
const freshPages = () => ALL_SPECIES.filter((sp) => G.counts[sp.id] > 0 && !G.seen[sp.id]).map((sp) => sp.id);
function renderJournal(opening = false) { hud.renderJournal(G.counts, G.records, { firstDepth: G.firstDepth, fresh: freshPages(), bait: G.bait, opening }); }
document.getElementById('menu').addEventListener('click', () => openJournal(true));
// a clear view while swimming: the score, outfit swap and sound live in the menu, the depth sits by the air
{
  const tools = document.getElementById('jtools');
  for (const id of ['scorebox', 'shellbox', 'baitbox', 'outfit', 'sound']) tools.appendChild(document.getElementById(id));
  document.getElementById('air').appendChild(document.getElementById('depthnum'));
}
document.getElementById('jclose').addEventListener('click', () => openJournal(false));
// Main menu: back to the title screen (outfit, map and "Dive in"). Everything is saved first (the story's step and
// ghost hints, fish, shells, points, the outfit) and the page loads afresh on this map, which opens on its title screen:
// nothing is lost, so no "are you sure".
function goHome() {
  if (G.leaving) return;
  G.leaving = true;
  for (const id of freshPages()) G.seen[id] = true;
  save();
  leave(MAP_ID);   // replay: (the reload, shared with Replay chapter)
}
function leave(map) {
  G.leaving = true;
  story.end?.();   // ch2: chapter two puts its '?', pips and cards away; a no-op on the reef
  try { localStorage.setItem(MAP_KEY, map); } catch (_) { /* the map is decided from the save anyway */ }
  G.paused = true; input.state.enabled = false;
  const url = new URL(location.href);
  url.searchParams.delete('map');
  location.replace(url.toString());
}
document.getElementById('jhome').addEventListener('click', goHome);
document.getElementById('ending-home')?.addEventListener('click', goHome);   // the end of chapter one offers it too

// ---------- replay: Replay chapter one / two ----------
// Offered on the title screen (under the map picker: every chapter finished or started) and in the journal (this map's
// chapter), confirmed by a second tap within 4 s. Chapter one: the story back to echo 1 with three ghost hints for
// every echo, Old Brinewick's card to come again, and the reef's fish unknown again. Chapter two: ch2.reset() and the
// Rime Coast's fish unknown again; the relics stay, as keepsakes. Shells, bait, points, the other map's fish, the
// outfit and the finished-chapter checks (saved.completed) are kept, and the Rime Coast stays open. The new save is
// written at once and the page loads afresh on the title screen of that chapter's map, so everything is rebuilt.
const CHAPTERS = {
  1: { map: 'reef', key: 'ch1', label: 'Replay chapter one', confirm: 'Tap again to replay chapter one: its story and the reef\'s fish start over' },
  2: { map: 'rime', key: 'ch2', label: 'Replay chapter two', confirm: 'Tap again to replay chapter two: its story and the Rime Coast\'s fish start over (your treasures stay)' },
  3: { map: 'waterville', key: 'ch3', label: 'Replay chapter three', confirm: 'Tap again to replay chapter three: its story, your stallion and Waterville\'s fish start over (the hat, saddle, bridle and ribbon stay)' },   // ch3:
};
const CHAPTER_HERE = { reef: '1', rime: '2', waterville: '3' };   // ch3: each map's chapter (the journal's replay button)
function chapterStates() {
  const s = snapshot(), c = s.completed || {}, st = s.story && typeof s.story === 'object' ? s.story : null, c2 = s.ch2 && typeof s.ch2 === 'object' ? s.ch2 : null, c3 = s.ch3 && typeof s.ch3 === 'object' ? s.ch3 : null;   // ch3: + c3
  return {
    1: { done: !!c.ch1, started: !!c.ch1 || !!(st && ((st.step | 0) > 0 || st.done || (st.hints | 0) > 0)) },
    2: { done: !!c.ch2, started: chapterOneOpen(s) && (!!c.ch2 || !!(c2 && (c2.done || c2.met || c2.key || (c2.step && c2.step !== 'intro') || c2.clues?.length || c2.held?.length || c2.wrong > 0))) },
    3: { done: !!c.ch3, started: chapterTwoOpen(s) && (!!c.ch3 || !!s.ranch || !!(c3 && (c3.seenOpening || c3.traded || (c3.step && c3.step !== 'arrive') || c3.done))) },   // ch3:
  };
}
const replayBtns = [...document.querySelectorAll('.replay')];
const replayArm = { btn: null, t: 0 };
for (const b of replayBtns) { b.dataset.label = CHAPTERS[b.dataset.ch].label; b.dataset.short = b.dataset.label.replace(/^Replay chapter /, 'Replay '); }   // ch3: on the title an asking button keeps its label's size (style.css: .armed::after)
function armReplay(btn) {
  clearTimeout(replayArm.timer); if (btn) replayArm.timer = setTimeout(() => armReplay(null), 4000);   // the question stands for 4 s
  for (const b of replayBtns) { const on = b === btn; b.classList.toggle('armed', on); if (on) b.querySelector('.rtxt').textContent = CHAPTERS[b.dataset.ch].confirm; else b.querySelector('.rtxt').innerHTML = CHAPTERS[b.dataset.ch].label.replace(/^Replay chapter /, 'Replay <span class="rch">chapter </span>'); }   // ch3: ("chapter" in a span: with three on the title it goes, "Replay three")
  replayArm.btn = btn; replayArm.t = btn ? performance.now() : 0;
}
function refreshReplays() {
  const st = chapterStates(), here = CHAPTER_HERE[MAP_ID];   // ch3: (was a ternary on the reef)
  for (const b of replayBtns) {
    if (b.closest('#journal')) b.dataset.ch = here;   // the journal offers this map's chapter
    b.classList.toggle('hidden', !st[b.dataset.ch].started);
  }
  document.getElementById('replays')?.classList.toggle('hidden', !(st[1].started || st[2].started || st[3].started));   // ch3: (+ 3)
  document.getElementById('replays')?.classList.toggle('three', st[1].started && st[2].started && st[3].started);   // ch3: (all three: short labels, one row)
  armReplay(null);
}
function replayChapter(n) {
  if (G.leaving || G.replayed) return;
  const ch = CHAPTERS[n];
  if (G.mode === 'title') P.outfit = G.chosen;   // (nobody has dived yet: the outfit to keep is the one picked)
  if (n === 2) story.ch2?.reset?.();   // the contract's reset: the pups get their objects back, the clam shuts, the story reads its state again
  const s = snapshot();
  s.counts = { ...G.counts }; s.records = { ...G.records }; s.firstDepth = { ...G.firstDepth }; s.seen = { ...G.seen };
  for (const sp of ALL_SPECIES) if (sp.map === ch.map) { s.counts[sp.id] = 0; s.records[sp.id] = 0; s.firstDepth[sp.id] = 0; s.seen[sp.id] = false; }
  if (n === 1) { s.story = { step: 0, done: false, hints: 0 }; delete s.brinewick; }   // echo 1, three hints; Brinewick comes again once it is done
  else if (n === 2) { delete s.ch2; delete s.ch2clam; }   // chapter two from its start (its key card and ending to come again); s.relics stays
  // ch3: chapter three from its start, as a new player would see it: the story (and with it the trade, so the compass is
  // back in the satchel for Tom), the stallion and the ranch's records go; the hat, saddle, bridle, ribbon (relics), the
  // look, the snails already paid (ch3paid) and Waterville's shells stay, as do shells, bait, points and other maps' fish
  else { delete s.ch3; delete s.ranch; }
  if (n !== 3) for (const k of ['counts', 'records', 'firstDepth', 'seen']) s[k] = saveFish(s[k]);   // sea:
  G.replayed = true; saved = s;
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(s)); } catch (_) { /* storage unavailable: nothing to replay from */ }
  audio.swap?.();
  leave(ch.map);
}
for (const b of replayBtns) b.addEventListener('click', (e) => {
  e.preventDefault(); e.stopPropagation(); audio.start();
  const since = performance.now() - replayArm.t;
  // ch3: on the title the question lies over the other replay buttons: a tap where another one sits asks about that one
  // (as it did when each button kept its own place), it never confirms this one
  if (replayArm.btn === b && e.detail > 0) for (const o of replayBtns) {
    if (o === b || o.parentNode !== b.parentNode || o.classList.contains('hidden')) continue;
    const r = o.getBoundingClientRect(); if (r.width > 0 && e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) { armReplay(o); return; }
  }
  if (replayArm.btn !== b || since > 4000) { armReplay(b); return; }
  if (since < 450) return;   // review: a quick double tap is one tap; the question has to be on screen a moment before it counts
  replayChapter(+b.dataset.ch);
});
let resetArmed = 0;
function armReset(on) {
  const b = document.getElementById('jreset');
  resetArmed = on ? performance.now() : 0;
  b.textContent = on ? 'Tap again to clear every fish, all points and every chapter' : 'Start the journal over';   // ch3: (was "both chapters")
  b.classList.toggle('armed', on);
}
document.getElementById('jreset').addEventListener('click', () => {
  if (!resetArmed || performance.now() - resetArmed > 4000) { armReset(true); return; }
  if (performance.now() - resetArmed < 450) return;   // merge: as Replay: a quick double tap is one tap
  armReset(false);
  for (const sp of ALL_SPECIES) { G.counts[sp.id] = 0; G.records[sp.id] = 0; G.firstDepth[sp.id] = 0; G.seen[sp.id] = false; }
  G.score = 0; hud.setScore(0); G.shells = 0; G.bait = 0; world.shellSystem.reset(); hud.setShells(0); hud.setBait(0); story.restart();
  for (const m of MAPS) delete saved[SHELL_FIELDS[m]];   // (the other maps' shells come back too) ch3: (was a ternary on the Rime)
  delete saved.completed;   // replay: the finished-chapter checks go too, so the Rime Coast closes again as before
  // merge: a full fresh start: chapter two's progress, the clam's and the relics go too (on the Rime its live state is
  // emptied as well, so save() below writes a fresh chapter two and no relics; on the reef they are simply gone)
  delete saved.ch2; delete saved.relics; delete saved.ch2clam;
  // ch3: and chapter three's: its story, the ranch, the Hat toggle, and the snails paid (every pearl shell comes back
  // with the reset, so the snails' pay does too)
  delete saved.ch3; delete saved.ranch; delete saved.look; delete saved.ch3paid;
  story.loadSave?.({});
  applyHat();   // ch3: (no hat any more)
  save();
  if (MAP_ID !== 'reef') { leave('reef'); return; }   // the Rime Coast (and Waterville) is locked again: back to the title, on the reef (ch3: was === 'rime')
  refreshReplays();   // replay
  renderJournal(); hud.renderCards(G.counts, P.outfit);
});
document.addEventListener('visibilitychange', () => { if (document.hidden) { input.reset(); audio.suspend(); } else audio.resume(); lastT = performance.now(); });

const touch = matchMedia('(pointer: coarse)').matches;
document.getElementById('how').textContent = touch
  ? 'Left thumb swims forward and back. Right thumb steers: side to side, up and down. Tap DASH, or hold it to charge.'
  : 'W swims, A and D turn, drag the mouse (or arrow keys) to look. Space dashes: tap, or hold to charge. Shift or E is the BUBBLE button: rings, talking, feeding and more.';
try { localStorage.setItem('pnw-try', '1'); localStorage.removeItem('pnw-try'); } catch (_) { document.getElementById('nosave').hidden = false; }   // (under the controls help: "This browser is not saving ...")

story = (MAP_ID === 'rime' ? createChapter2 : MAP_ID === 'waterville' ? CH3.createChapter3 : createStory)(scene, world, fish, fx, audio, hud, {   // ch3: (+ waterville)
  addScore(n) { G.score += n; }, save, player: P, shells: () => G.shells,
  shellPop(n) { G.shells += n; hud.shellPop(G.shells, n); audio.shell(n); },   // ch3 part 9: pearl shells paid by Hollis (the caller's ch3.pay saves right after)
  sting(from) {
    if (P.stunT > 0 || G.time - (G.stungAt || -99) < TUNE.STUN_TIME + TUNE.STUN_GRACE) return;
    G.stungAt = G.time; P.stunT = TUNE.STUN_TIME;
    v1.subVectors(P.pos, from).setY(0).normalize(); P.vel.copy(v1).multiplyScalar(5); P.charging = false; P.charge = 0; P.dashT = 0; P.dashing = false;
    audio.gurgle(); audio.tag(); vibrate(120); G.fovKick = 6; G.combo = 0; hud.setCombo(0);
    hud.toast(`Stung! <small>Stunned for ${TUNE.STUN_TIME} seconds</small>`, 'warn');
  },
  pause(on) { G.paused = on; input.state.enabled = !on; if (on) { input.reset(); P.charging = false; } },
  home: goHome,   // (chapter two's ending offers Main menu, as chapter one's does)
  slowMo(t) { G.slowT = Math.max(G.slowT, t); },   // ch2: pups (an intercepted pass: a moment of slow motion)
  topside: MAP_ID === 'waterville' ? topside : undefined,   // ch3: the derby clears the sea, seen from above (topside.setClear)
  input: input.state, time: () => G.time, playing: () => G.mode === 'play' && !G.paused && !rotateUp(),   // ch3: for the story's parts (talking: the marks hide when the game stands still)
  penguin, renderer, rewarm: () => warmShaders(renderer, scene, camera, inkStyle, penguin.root),   // ch3: (part 5: the rider's seat; a mesh made mid-dive is built at once)
});
load();
setSatchelSave(saved);   // ch3: the satchel reads the save (relics, ch3.traded, look)
if (MAP_ID !== 'rime') createSatchel(hud, () => saved, MAP_ID);   // ch3: (the Rime Coast keeps chapter two's satchel page, which reads the same)
applyHat();
// ch3: while the title waits, the opening's pictures start on their way (only when it is going to play)
// (every picture fetched, the first three panels' decoded, the player and its style sheet made: panel 1 opens with no long task)
if (ch3s() && !ch3s().s.seenOpening) setTimeout(() => { if (G.mode === 'title') loadStills().then(([st, bb]) => { if (G.mode === 'title') stills ||= st.createStills(); return st.preload?.(bb.BLUBBER_BAY, { decode: 3 }); }).catch(() => {}); }, 2500);
pickOutfit(G.chosen);
hud.setSound(!audio.muted);
hud.setShells(G.shells);
hud.setBait(G.bait);
hud.renderCards(G.counts, G.chosen);
hud.setScore(G.score);
hud.setMenuNew(freshPages().length > 0);
// the journal's portraits: each model drawn once on a small canvas of its own, a few at a time so nothing stutters
const portraits = createPortraits(fish.meshes);
hud.setPortraits(portraits);
{
  const idle = (f) => (window.requestIdleCallback ? requestIdleCallback(f, { timeout: 1500 }) : setTimeout(f, 80));   // (in the gaps between frames, where the browser can say)
  const warm = () => {
    if (stillsUp()) { setTimeout(() => idle(warm), 300); return; }   // ch3: not while a picture story plays (each portrait is a WebGL draw and a long task)
    if (portraits.next()) idle(warm);
  };
  setTimeout(() => idle(warm), 700);
}
resize();
// some fish to look at behind the title
fish.populate(SPAWN.x, SPAWN.z, SPAWN.yaw);
setupMaps();
requestAnimationFrame(frame);
setTimeout(() => warmShaders(renderer, scene, camera, inkStyle, penguin.root, () => (stillsUp() ? 'wait' : G.mode === 'title')), 300);   // hfix: behind the title, once it has drawn

// For tests and tuning from the console.
window.__dive = { penguin, applyHat, replayChapter, armReplay, stills: () => stills, ink: inkStyle, story, P, G, TUNE, fish, fx, hud, portraits, audio, input, world, camera, renderer, scene, step, startDive, setOutfit, SPECIES, ALL_SPECIES, fmtGrams, save, mapId: MAP_ID, showBrinewick, BERG, airStops,
  topside, surface: { at: surfaceNow, onStill: onSurfaceStill }, tryLeap, leapClear };
