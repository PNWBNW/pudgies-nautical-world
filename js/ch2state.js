// Chapter two's progress, shared by the pups, the story and the clam. One object, saved inside the game's save
// ('deep-breath-v1') as `ch2`, and the relics (kept for later chapters) as `relics`. Old saves without them load fine.
export const OBJECTS = ['compass', 'tooth', 'horn', 'lens'];   // also the right order at the clam (the order of the story)
export const OBJECT_INFO = {
  compass: { name: 'Brass compass', symbol: 'star' },
  tooth: { name: 'Whale-tooth carving', symbol: 'wave' },
  horn: { name: 'Shell horn', symbol: 'spiral' },
  lens: { name: 'Lantern lens', symbol: 'sun' },
};
export const PUPS = [   // who starts with what
  { id: 'scoot', name: 'Scoot', holds: 'compass', style: 'fastest' },
  { id: 'nook', name: 'Nook', holds: 'tooth', style: 'hides in ice' },
  { id: 'tootles', name: 'Tootles', holds: 'horn', style: 'show-off' },
  { id: 'glimmer', name: 'Glimmer', holds: 'lens', style: 'goes deep' },
  { id: 'puddle', name: 'Puddle', holds: null, style: 'clumsy fumbler' },
  { id: 'fizz', name: 'Fizz', holds: null, style: 'trickster' },
  { id: 'pebble', name: 'Pebble', holds: null, style: 'goalkeeper near the clam' },
];
export const STEPS = ['intro', 'clues', 'pups', 'clam', 'done'];

export function createCh2State() {
  const fresh = () => ({ step: 'intro', clues: [], met: false, held: [], placed: [], wrong: 0, key: false, done: false });
  let s = fresh(), relics = {}, extra = {};   // ch3: extra: relics this chapter doesn't know, kept verbatim
  const subs = {};
  const api = {
    get s() { return s; }, get relics() { return relics; },
    get kept() { return relics.key ? [...OBJECTS, 'key'] : []; },   // keyfix: the inventory for later chapters: all five once the clam has given them back
    load(saved) {
      const c = saved && saved.ch2;
      s = fresh();
      if (c && typeof c === 'object') {
        if (STEPS.includes(c.step)) s.step = c.step;
        const uniq = (a, ok) => (Array.isArray(a) ? [...new Set(a.filter(ok))] : []);   // (a hand-edited or broken save: no repeats, nothing unknown)
        s.clues = uniq(c.clues, (x) => typeof x === 'string');
        s.met = !!c.met; s.key = !!c.key; s.done = !!c.done; s.wrong = Math.max(0, c.wrong | 0);
        if (s.key) { s.done = true; s.step = 'done'; }   // keyfix: the key taken means the chapter is done (a hand-edited save: else the clam could never finish it)
        s.held = uniq(c.held, (x) => OBJECTS.includes(x));
        s.placed = uniq(c.placed, (x) => s.held.includes(x));
      }
      relics = {}; extra = {};   // only the known relics (the four treasures and the key), as true
      const r = saved && saved.relics;
      if (r && typeof r === 'object' && !Array.isArray(r)) for (const k of [...OBJECTS, 'key']) if (r[k]) relics[k] = true;
      // ch3: what later chapters keep there (the hat, saddle, bridle, ribbon) passes through as it was saved
      if (r && typeof r === 'object' && !Array.isArray(r)) for (const k of Object.keys(r)) if (![...OBJECTS, 'key'].includes(k)) extra[k] = r[k];
      // keyfix: a save from before the relics (or a hand-edited one): what it says was won, and the key with all four
      for (const o of s.held) relics[o] = true;
      if (s.key) for (const k of [...OBJECTS, 'key']) relics[k] = true;
    },
    write(saved) { saved.ch2 = JSON.parse(JSON.stringify(s)); saved.relics = { ...relics, ...extra }; },   // ch3: (+ extra)
    withPups() { return OBJECTS.filter((o) => !s.held.includes(o)); },   // objects still being played with
    on(ev, f) { (subs[ev] ||= []).push(f); },
    emit(ev, ...a) { for (const f of subs[ev] || []) f(...a); },
    // the only ways progress changes (each emits 'change' so the game saves)
    addClue(id) { if (!s.clues.includes(id)) { s.clues.push(id); api.emit('clue', id); api.emit('change'); } },
    meet() { if (!s.met) { s.met = true; api.emit('met'); api.emit('change'); } },
    win(obj) { if (OBJECTS.includes(obj) && !s.held.includes(obj)) { s.held.push(obj); relics[obj] = true; api.emit('win', obj); api.emit('change'); } },
    setPlaced(list) { s.placed = list.filter((x) => s.held.includes(x)); api.emit('change'); },
    scatter() { const lost = s.held.slice(); s.held = []; s.placed = []; s.wrong++; api.emit('scatter', lost); api.emit('change'); return lost; },
    // the key, and the four treasures back out of the sockets with it: all five kept (relics) for later chapters
    takeKey() { s.key = true; s.done = true; s.step = 'done'; for (const k of [...OBJECTS, 'key']) relics[k] = true; api.emit('key'); api.emit('change'); },
    // Replay chapter two: the story starts over (relics stay, as keepsakes; the clam shuts, pups get their objects back).
    // keyfix: the pups play with their own copies of the four again (s.held starts empty); the kept ones stay in relics.
    reset() { s = fresh(); api.emit('reset'); api.emit('change'); },
    setStep(st) { if (STEPS.includes(st) && s.step !== st) { s.step = st; api.emit('change'); } },
  };
  return api;
}
