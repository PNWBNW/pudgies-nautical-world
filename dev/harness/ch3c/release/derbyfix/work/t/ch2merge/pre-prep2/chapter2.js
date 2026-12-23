// Chapter two lives on the Rime Coast (js/story.js is chapter one, and runs only on the reef). This is its glue, with
// the same face main.js talks to as story.js (load/saveState/begin/update/onCatch/onRing, ...), plus the trench's
// jellyfish (which sting, as on the reef). The three parts are built by three teams (docs/CH2_CONTRACT.md):
//   js/pups.js     createPups(scene, world, fx, audio, ch2, opts)            Sawyer's Seal Pups
//   js/ch2story.js createCh2Story(scene, world, fx, audio, hud, ch2, opts)  Brinewick's card, '?', clues, the satchel
//   js/clam.js     createClam(scene, world, fx, audio, ch2, opts)            the clam, its tray, the key, the ending
// Each is imported here only if it is really there (a file that doesn't export its create function is a placeholder),
// so the copy ships at any time: no pups -> js/pups_stub.js stand-ins (only when the story or the clam needs pups);
// no story -> the "early look, pups coming soon" card, as before; no clam -> nothing at the ledge.
// Saves: chapter two's progress in saved.ch2 and the relics in saved.relics (js/ch2state.js), the clam's own in
// saved.ch2clam; main.js load() calls loadSave(whole save), save() calls writeSave(save). The reef's saved story
// passes through untouched, so going back to the reef finds it where it was.
import * as THREE from '../vendor/three.module.min.js';
import { jellyKit } from './story.js';
import { createCh2State } from './ch2state.js';
import { MAP_ID } from './world.js';

// ---------- which parts are here ----------
const PART_FILES = { pups: ['./pups.js', 'createPups'], story: ['./ch2story.js', 'createCh2Story'], clam: ['./clam.js', 'createClam'] };
const parts = { pups: null, story: null, clam: null };   // each the create function, or null
let known = false, probing = null;
async function loadPart(id) {
  const [file, fn] = PART_FILES[id];
  try { const m = await import(file); return typeof m[fn] === 'function' ? m[fn] : null; } catch (e) { console.warn('chapter two: ' + file + ' did not load', e); return null; }
}
function probe(ids) {
  probing ||= Promise.all(ids.map(async (id) => { parts[id] = await loadPart(id); })).then(() => { known = true; });
  return probing;
}
// On the Rime Coast the parts are loaded before main.js runs (top-level await: main.js waits for this module), so
// createChapter2 below is synchronous, as main.js expects. The reef never loads them (see ch2Subtitle).
// js/pups_stub.js stands in for the pups only when the story or the clam is here and the real pups are not.
let stubCreate = null;
if (MAP_ID === 'rime') {
  await probe(Object.keys(PART_FILES));
  if (!parts.pups && (parts.story || parts.clam)) stubCreate = (await import('./pups_stub.js')).createPups;
}

// The Rime card's subtitle on the title screen (main.js refreshMaps). On the reef the story part is looked for only
// when this is first asked (the card is open by then), and `changed` is called once when the answer is in.
export function ch2Subtitle(saved, changed) {
  if (saved && saved.ch2 && saved.ch2.done) return 'Chapter two complete';
  if (!known && changed) { const ids = MAP_ID === 'rime' ? Object.keys(PART_FILES) : ['story']; probe(ids).then(() => changed()); }
  return parts.story ? 'Chapter two' : 'Chapter two · early look, pups coming soon';
}

// The pups when there are none to show: nobody in the water, nothing to win.
const noPups = () => ({ update() {}, scatter() {}, resync() {}, onDash() {}, near: () => Infinity, list: [], objects: [], stats: { intercepted: 0 }, none: true });

export function createChapter2(scene, world, fish, fx, audio, hud, hooks) {
  const el = { card: document.getElementById('story'), cardTitle: document.getElementById('story-title'), cardText: document.getElementById('story-text') };
  let reefState = null, active = false, time = 0, cardT = 0, told = false;
  const far = new THREE.Vector3(0, 1e6, 0);

  // ---------- chapter two: the state, then the pups, the story and the clam (whichever are here) ----------
  const ch2 = createCh2State();
  const live = !!(parts.pups || parts.story || parts.clam);   // anything of chapter two at all (else: the early look)
  let story2 = null;
  const say = (title, text, seconds = 0) => (story2 ? story2.say(title, text, seconds) : ownSay(title, text, seconds));
  const pupsOpts = { slowMo: (t) => hooks.slowMo?.(t), toast: (t, k) => hud.toast(t, k), say: (...a) => say(...a), hud, player: hooks.player };
  let pups = noPups();
  if (parts.pups) pups = parts.pups(scene, world, fx, audio, ch2, pupsOpts);
  else if (stubCreate) pups = stubCreate(scene, world, fx, audio, ch2, pupsOpts);
  // the clam's ending counts throws caught mid-water as pups.stats.intercepted; real pups that only list their wins get it here
  { const st = pups.stats; if (st && typeof st === 'object' && !('intercepted' in st) && Array.isArray(st.wins)) Object.defineProperty(st, 'intercepted', { get: () => st.wins.filter((w) => w.how === 'intercept').length }); }
  story2 = parts.story ? parts.story(scene, world, fx, audio, hud, ch2, { pups, hooks }) : null;
  const clam = parts.clam ? parts.clam(scene, world, fx, audio, ch2, { pups, hud, pause: hooks.pause, player: hooks.player, save: hooks.save }) : null;
  ch2.on('change', () => { if (active) hooks.save(); });   // (while loading, nothing saves: the dive's start saves it all)
  // Replay chapter two (ch2.reset()): the pups get their objects back, the clam shuts, the story reads its state again
  ch2.on('reset', () => { pups.resync(); clam?.sync?.(); story2?.resync?.(); });
  window.__ch2 = { ch2, pups, story: story2, clam, parts: { pups: !!parts.pups, story: !!parts.story, clam: !!parts.clam } };   // (for tests)

  // ---------- jellyfish down the trench ----------
  const kit = jellyKit(), jellies = [];
  (world.jellySpots || []).forEach((sp, i) => {
    const g = kit.make(kit.tints[i % kit.tints.length]);
    g.userData = { x: sp.x, y: sp.y, z: sp.z, s: sp.s, ph: i * 1.7 };
    g.scale.setScalar(sp.s); g.visible = false; scene.add(g); jellies.push(g);
  });

  // ---------- the card (#story), until the story part owns it ----------
  if (!story2) document.getElementById('story-x').addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); cardT = 0; el.card.classList.add('hidden'); });
  function ownSay(title, text, seconds = 0) {
    el.cardTitle.textContent = title; el.cardText.textContent = text;
    el.card.classList.remove('hidden'); el.card.classList.remove('in'); void el.card.offsetWidth; el.card.classList.add('in');
    cardT = seconds;
  }
  const quest = document.getElementById('quest');

  return {
    chapter: 2,
    get step() { return 0; }, get done() { return false; },
    get target() { return far; }, get where() { return null; },
    ghost: { on: false, visible: false, stop() {} },
    ruins: null, steps: 0, guide: () => [], replay: () => false,
    get hintsLeft() { return 0; },
    // the reef's chapter, kept as it was saved
    load(s) { reefState = s && typeof s === 'object' ? s : null; },
    saveState() { return reefState; },
    restart() { reefState = null; },
    // chapter two's own save (main.js load()/save() pass the whole save): untouched while nothing of it is here
    loadSave(saved) {
      if (!live) return;
      ch2.load(saved || {}); clam?.load?.(saved || {}); pups.resync(); story2?.resync?.();
    },
    writeSave(saved) { if (!live) return; ch2.write(saved); clam?.write?.(saved); },
    begin() {
      active = true;
      if (window.__dive && !window.__dive.pups) { window.__dive.pups = pups; window.__dive.ch2 = ch2; }   // (for tests)
      if (story2) { quest?.classList.add('ch2'); story2.begin(); return; }   // Brinewick's story on the first dive, and '?'
      if (!told) {
        told = true;
        if (parts.pups) say('The Rime Coast: an early look', 'Sawyer\'s Seal Pups are in the water under the crowned berg: go and play. Chapter two\'s story is coming soon. Mind the jellyfish.');
        else say('The Rime Coast: an early look', 'Sawyer\'s Seal Pups are still on their way: they are not in the water yet. For now, explore the cold coast, catch its eight creatures, and mind the jellyfish. Chapter two\'s story is coming soon.');
      }
    },
    onCatch() {}, onRing() {},
    // hooks main.js calls (each a no-op on the reef, where story.js has none of them)
    onDash(P) { pups.onDash?.(P); },   // a dash has just started
    hold() { return !!clam?.hold?.(); },   // the clam's placing tray wants the penguin still
    say,
    ch2, pups, story2, clam, parts: { pups: !!parts.pups, story: !!parts.story, clam: !!parts.clam },   // (for tests)
    update(dt, P) {
      time += dt;
      if (active) { pups.update(dt, P, time); clam?.update(dt, P, time); story2?.update(dt, P, time); }
      kit.update();
      for (const g of jellies) {
        const u = g.userData, pulse = Math.sin(time * 1.3 + u.ph);
        g.visible = (u.x - P.pos.x) ** 2 + (u.z - P.pos.z) ** 2 + (u.y - P.pos.y) ** 2 < 75 * 75;
        if (!g.visible) continue;
        g.position.set(u.x + Math.sin(time * 0.11 + u.ph) * 3, u.y + Math.sin(time * 0.4 + u.ph) * 1.4, u.z + Math.cos(time * 0.09 + u.ph) * 3);
        g.scale.set(u.s * (1 + pulse * 0.08), u.s * (1 - pulse * 0.1), u.s * (1 + pulse * 0.08));
        if (active) {   // the bell and the trailing tentacles sting
          const dx = P.pos.x - g.position.x, dz = P.pos.z - g.position.z, dy = P.pos.y - g.position.y;
          if (dx * dx + dz * dz < (u.s * 0.95 + 0.4) ** 2 && dy < u.s * 0.7 && dy > -u.s * 3.4) hooks.sting(g.position);
        }
      }
      if (cardT > 0) { cardT -= dt; if (cardT <= 0) el.card.classList.add('hidden'); }
    },
  };
}
