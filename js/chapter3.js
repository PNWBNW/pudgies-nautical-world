// Chapter three on Waterville: the glue. It has the face main.js talks to, as js/chapter2.js does (load/saveState/
// begin/update/onCatch/onRing, ...), loads the chapter's parts (PART_FILES below: since part 4 the story card, talking
// and the ranch folk; grapes, stallions, the derby and the snails come in later parts) and hands them one shared
// context; its save (js/ch3state.js) is here since part 3. Only Waterville imports this file
// (main.js loads it with a dynamic import on that map alone), so the reef and the Rime Coast never pay for it.
import * as THREE from '../vendor/three.module.min.js';
import { mulberry32 } from './util.js';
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
  life: ['./wvlife.js', 'createLife'],            // sea: small life and set dressing (keep it last: it stands clear of everybody else's things)
};
const creators = {};
// (this module is only ever imported on Waterville, so main.js waits here on that map alone; every file is asked for at once, as js/chapter2.js does)
await Promise.all(Object.entries(PART_FILES).map(async ([id, [file, fn]]) => {
  try { const m = await import(file); creators[id] = typeof m[fn] === 'function' ? m[fn] : null; } catch (e) { console.warn('chapter three: ' + file + ' did not load', e); creators[id] = null; }
}));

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
  fish.setFolk?.(C.parts.cowboys?.list);   // sea: fish swim round the folk in the water
  if (!C.parts.story) document.getElementById('story-x')?.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); cardT = 0; el.card.classList.add('hidden'); });   // (never two listeners on the card)
  const say = (title, text, seconds = 0) => C.say(title, text, seconds);
  const each = (fn, ...a) => { for (const p of order) { try { p[fn]?.(...a); } catch (e) { console.warn('chapter three: ' + fn, e); } } };
  let time = 0;
  window.__ch3 = { C, ch3, parts: C.parts };   // (for tests)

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
    end() { active = false; each('end'); },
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
    peek: () => (active ? C.parts.snails?.peek?.() || null : null),   // a snail you hold still beside: the camera leans to one side of you
    say, C, parts: C.parts,
    update(dt, P, camera) {
      if (cardT > 0) { cardT -= dt; if (cardT <= 0) el.card.classList.add('hidden'); }
      if (active) { time += dt; for (const p of order) p.update?.(dt, P, time, camera); }   // (nothing before begin(): on the title the parts sleep)
    },
  };
}
