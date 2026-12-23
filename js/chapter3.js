// Chapter three on Waterville: the glue. It has the face main.js talks to, as js/chapter2.js does (load/saveState/
// begin/update/onCatch/onRing, ...), loads the chapter's parts (PART_FILES below: since part 4 the story card, talking
// and the ranch folk; grapes, stallions, the derby and the snails come in later parts) and hands them one shared
// context; its save (js/ch3state.js) is here since part 3. Only Waterville imports this file
// (main.js loads it with a dynamic import on that map alone), so the reef and the Rime Coast never pay for it.
//
// Also here: the top-down camera spike for the derby (CHAPTER3.md, Performance): a stand-in rider follows the course
// at 1 m depth while the camera looks down at it from about 12 m up and 8 m back, 55 degrees down, the sea made clear
// (topside.setClear). Off unless a test turns it on (window.__dive.story.spike(true)); it saves nothing.
import * as THREE from '../vendor/three.module.min.js';
import { mergeColored, clamp, damp, lerp, mulberry32 } from './util.js';
import { createCh3State } from './ch3state.js';   // ch3: the save (part 3): ch3, ranch, ch3paid, and the relics the trade gives

// ---------- which parts are here (part 4 on; as js/chapter2.js does) ----------
// Each part is one file with one create function, createX(C), given the shared context C (below) and returning
// { begin?(), end?(), update?(dt, P, time, camera), ...its own API }. They are made in this order. A file that fails to
// load, or doesn't export its function, leaves that part off and the rest playable: every call across parts is
// C.parts.x?.method(). Only files that exist are listed (a missing file would be a failed fetch in the console): the
// parts to come add their row here: grapes, stallion, sneak, tame, ride, care, mend, derby, snails.
const PART_FILES = {
  story: ['./ch3story.js', 'createCh3Story'],     // the card, '?', the goals, tips, the steps, the rules board
  talk: ['./talk.js', 'createTalk'],              // speech marks and BUBBLE's context word
  cowboys: ['./cowboys.js', 'createCowboys'],     // the ranch folk, where they stand, the riders out training
  grapes: ['./grapes.js', 'createGrapes'],        // part 5: the grape flats, picking, the carried count, DROP and the bait piles
  stallion: ['./stallions.js', 'createStallions'],   // part 5: the tide stallions (the model is js/stallion.js), the wild herd
  sneak: ['./sneak.js', 'createSneak'],           // part 5: a wild stallion at the pile, hidden/seen/heard, the alarm, creeping, the jump
  tame: ['./tame.js', 'createTame'],              // part 6: the bucks, the calm arc, trust, naming
  ride: ['./ride.js', 'createRide'],              // part 6: riding, the gallop pips, energy, hop on and off, where it stands
  care: ['./care.js', 'createCare'],              // part 6: the Wet Barn's three jobs, the saddle card
  mend: ['./mend.js', 'createMend'],              // part 7: mending day: corral #3's coral pieces, the kelp rope, supper
  derby: ['./derby.js', 'createDerby'],           // part 8: the Coral Derby: the line, the course, the riders, the race, the ribbon, Jinx
  snails: ['./snails.js', 'createSnails'],        // ch3 part 9: the sea snails: finding, Hollis's tank, Old Wanderer, the baby, the slugs
  end: ['./ch3end.js', 'createCh3End'],          // ch3 part 10: the chapter's ending card, the hand-over to chapter four
};
const creators = {};
for (const id of Object.keys(PART_FILES)) {   // (this module is only ever imported on Waterville, so main.js waits here on that map alone)
  const [file, fn] = PART_FILES[id];
  try { const m = await import(file); creators[id] = typeof m[fn] === 'function' ? m[fn] : null; } catch (e) { console.warn('chapter three: ' + file + ' did not load', e); creators[id] = null; }
}

// The Waterville card's subtitle on the title screen (main.js refreshMaps); its lock is main.js's business.
export function ch3Subtitle(saved) {
  return saved && saved.completed && typeof saved.completed === 'object' && saved.completed.ch3 ? 'Chapter three complete' : 'Chapter three';
}

export function createChapter3(scene, world, fish, fx, audio, hud, hooks) {   // eslint-disable-line no-unused-vars
  const el = { card: document.getElementById('story'), cardTitle: document.getElementById('story-title'), cardText: document.getElementById('story-text') };
  let reefState = null, active = false, cardT = 0, told = false;
  // the chapter's progress (js/ch3state.js); it saves itself while a dive is on (the opening's grant and end are saved
  // by main.js, which plays it from the title)
  const ch3 = createCh3State();
  ch3.on('change', () => { if (active) hooks.save(); });
  const far = new THREE.Vector3(0, 1e6, 0);
  function ownSay(title, text, seconds = 0) {   // (the card, only while js/ch3story.js is not here to own it)
    el.cardTitle.textContent = title; el.cardText.textContent = text;
    el.card.classList.remove('hidden'); el.card.classList.remove('in'); void el.card.offsetWidth; el.card.classList.add('in');
    cardT = seconds;
  }

  // ---------- the parts, and what they share ----------
  // C: scene, world, L (the landmarks), fish, fx, audio, hud, hooks (main.js's: save, player, input, time(), playing(),
  // topside, ...), P (the player), ch3 (the save's API), parts (each other, by name), rand (one seeded generator),
  // calm() (prefers-reduced-motion, now), and what the story and talk parts fill in once made: say/card/paged/tip
  // (js/ch3story.js) and act (js/talk.js: act.add({ id, word, near(P), run(P), ... }), act.word). Until then they are
  // plain stand-ins, so a part that is alone still runs.
  const calmQ = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  const C = {
    scene, world, L: world.landmarks || {}, fish, fx, audio, hud, hooks, P: hooks.player, ch3, parts: {},
    rand: mulberry32(0x3c0a57), calm: () => !!(calmQ && calmQ.matches),
    say: ownSay, card: (title, html) => ownSay(title, String(html).replace(/<[^>]*>/g, ' ')), paged: (pages) => ownSay(pages[0].title, String(pages[0].html).replace(/<[^>]*>/g, ' ')),
    tip: (id, html) => hud.toast(html), goal: () => {},
    act: { add() {}, remove() {}, word: null, press: () => false },
    TUNE: {},
  };
  const order = [];
  for (const id of Object.keys(PART_FILES)) {
    if (!creators[id]) continue;
    try { C.parts[id] = creators[id](C); order.push(C.parts[id]); } catch (e) { console.warn('chapter three: the ' + id + ' part did not start', e); C.parts[id] = null; }
  }
  if (!C.parts.story) document.getElementById('story-x')?.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); cardT = 0; el.card.classList.add('hidden'); });   // (never two listeners on the card)
  const say = (title, text, seconds = 0) => C.say(title, text, seconds);
  const each = (fn, ...a) => { for (const p of order) { try { p[fn]?.(...a); } catch (e) { console.warn('chapter three: ' + fn, e); } } };
  let time = 0;
  window.__ch3 = { C, ch3, parts: C.parts };   // (for tests)

  // ---------- the top-down spike ----------
  const spikeState = { on: false, t: 0, speed: 7, rider: null, cam: new THREE.Vector3(), pos: new THREE.Vector3(), look: new THREE.Vector3(), started: false };
  function makeRider() {
    // a seahorse-and-rider sized capsule, bright and bold-outlined, about 2k triangles
    const parts = [
      { geo: new THREE.CapsuleGeometry(0.42, 1.3, 8, 18), rot: [Math.PI / 2, 0, 0], color: '#ff8a3a' },          // the seahorse's body, lying along its swim
      { geo: new THREE.SphereGeometry(0.36, 16, 12), pos: [0, 0.32, 0.95], color: '#ffb066' },                     // its head
      { geo: new THREE.CapsuleGeometry(0.24, 0.42, 6, 12), pos: [0, 0.62, -0.05], color: '#2a2a3a' },             // the rider
      { geo: new THREE.SphereGeometry(0.2, 12, 8), pos: [0, 1.02, 0], color: '#f4f0e6' },
      { geo: new THREE.CylinderGeometry(0.34, 0.34, 0.06, 16), pos: [0, 1.18, 0], color: '#c27a3a' },              // a hat brim
      { geo: new THREE.CylinderGeometry(0.17, 0.2, 0.2, 12), pos: [0, 1.28, 0], color: '#c27a3a' },
    ];
    const geo = mergeColored(parts);
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
    const m = new THREE.Mesh(geo, mat);
    m.userData.inkHero = true;   // ink: bold outline, as the fish and the penguin
    m.visible = false;
    scene.add(m);
    return m;
  }
  const course = world.landmarks?.derby?.course || [];
  function along(s, out) {
    const n = course.length;
    if (!n) return out.set(0, -1, 0);
    const f = ((s % n) + n) % n, i = Math.floor(f), t = f - i, a = course[i], b = course[(i + 1) % n];
    return out.set(lerp(a.x, b.x, t), -1, lerp(a.z, b.z, t));
  }
  const pa = new THREE.Vector3(), pb = new THREE.Vector3(), dir = new THREE.Vector3();
  const segLen = course.length ? (world.landmarks.derby.length || 590) / course.length : 1;
  function spike(on, opts = {}) {
    spikeState.on = !!on;
    if (on && !spikeState.rider) spikeState.rider = makeRider();
    if (spikeState.rider) spikeState.rider.visible = !!on && opts.rider !== false;
    if (typeof opts.at === 'number') spikeState.t = opts.at;
    hooks.topside?.setClear?.(on ? 1 : 0);
    spikeState.started = false;
    return spikeState.on;
  }
  // after main.js has placed the camera: put the rider on the course and the camera above and behind it
  function spikeUpdate(dt, camera) {
    if (!spikeState.on || !camera) return;
    spikeState.t += (dt * spikeState.speed) / segLen;
    along(spikeState.t, pa); along(spikeState.t + 1.2, pb);
    dir.subVectors(pb, pa).setY(0).normalize();
    const r = spikeState.rider;
    if (r) { r.position.copy(pa); r.position.y += Math.sin(spikeState.t * 0.9) * 0.08; r.rotation.set(0, Math.atan2(dir.x, dir.z), 0); }
    const want = spikeState.cam.copy(pa).addScaledVector(dir, -8); want.y = pa.y + 12;
    // its own eased position (main.js puts the camera behind the diver every frame before this runs)
    if (!spikeState.started) { spikeState.pos.copy(want); spikeState.started = true; }
    else spikeState.pos.lerp(want, damp(4, dt));
    camera.position.copy(spikeState.pos);
    // 55 degrees down, along the swim
    spikeState.look.copy(camera.position).addScaledVector(dir, 1).setY(camera.position.y - Math.tan(55 * Math.PI / 180));
    camera.up.set(0, 1, 0);
    camera.lookAt(spikeState.look);
    camera.updateMatrixWorld();
  }

  return {
    chapter: 3,
    get step() { return 0; }, get done() { return false; },
    get target() { return far; }, get where() { return null; },
    ghost: { on: false, visible: false, stop() {} },
    ruins: null, steps: 0, guide: () => [], replay: () => false,
    get hintsLeft() { return 0; },
    // the reef's chapter, kept as it was saved
    load(s) { reefState = s && typeof s === 'object' ? s : null; },
    saveState() { return reefState; },
    restart() { reefState = null; },
    // chapter three's own save (main.js load()/save() pass the whole save): ch3, ranch, ch3paid and new relics
    loadSave(saved) { ch3.load(saved || {}); },
    writeSave(saved) { ch3.write(saved); },
    ch3,
    begin() {
      ch3.rest();   // a new dive: the stallion is rested
      active = true;
      // (part 4: no card opens untapped but Ma Hattie's first hello, so the arrival is a toast; the goal is under '?')
      if (!told) { told = true; if (C.parts.story) hud.toast('Waterville <small>Warm, bright, shallow</small>'); else say('Waterville', 'Warm water, rolling shores. Have a look round: the town is up the pier, and the ranch is just beyond it.', 9); }
      each('begin');
    },
    onCatch() {},
    onRing(pt) { if (active) each('onRing', pt); },
    end() { active = false; spike(false); each('end'); },
    onDash(P) { if (active) each('onDash', P); },
    // main.js's seams (each optional there): a still hover and a held breath while a card is open; BUBBLE as its word
    hold: () => !!C.parts.story?.open,
    noAir: () => !!C.parts.story?.open,
    act: (P, inp) => (active ? !!C.parts.story?.press?.() || !!C.act.press?.(P, inp) : false),   // (a card that is up is read on first)
    word: () => (active ? C.act.word : null),
    // part 5's seams (main.js: each optional): the story steers (the jump), takes a dash, caps the swim (creep), poses the penguin
    control: (dt, P, inp) => { if (!active) return null; for (const p of order) { const r = p.control?.(dt, P, inp); if (r) return r; } return null; },
    takeDash: (P, charge) => { if (!active) return false; for (const p of order) if (p.takeDash?.(P, charge)) return true; return false; },
    swimSpeed: (P, inp, speed) => { if (!active) return null; for (const p of order) { const r = p.swimSpeed?.(P, inp, speed); if (r !== null && r !== undefined) return r; } return null; },
    pose: () => { if (!active) return null; for (const p of order) { const r = p.pose?.(); if (r) return r; } return null; },
    noLock: (P) => { if (!active) return false; for (const p of order) if (p.noLock?.(P)) return true; return false; },   // no fish lock this frame (by a grazing stallion)
    busy: () => active && (!!C.parts.story?.open || !!C.parts.talk?.any),   // somebody is in talking range, or a card is open: the idle camera stays behind you
    say, C, parts: C.parts,
    spike, get spiking() { return spikeState.on; }, get rider() { return spikeState.rider; },
    update(dt, P, camera) {
      if (cardT > 0) { cardT -= dt; if (cardT <= 0) el.card.classList.add('hidden'); }
      if (active) { time += dt; for (const p of order) p.update?.(dt, P, time, camera); }   // (nothing before begin(): on the title the parts sleep)
      if (active || spikeState.on) spikeUpdate(clamp(dt, 0, 0.05), camera);
    },
  };
}
