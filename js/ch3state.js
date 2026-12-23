// Chapter three's progress, as js/ch2state.js is chapter two's. Saved inside the game's save ('deep-breath-v1'):
//   ch3      the story: the trade with Tom (traded), the opening seen, and the steps on Waterville  (Replay: deleted)
//   ranch    your stallion and the ranch's records                                                 (Replay: deleted)
//   ch3paid  which pearl shells were already paid (snails, Old Wanderer): never reset by Replay
//   relics   the hat, saddle and bridle (from the trade) and the ribbon (the derby) join chapter two's keepsakes
// (`look`, the Hat toggle, is the title's: main.js writes it.) Old saves without any of these load fine.
// Each block is written only once there is something to say (or it was in the save already), so a save that never
// met chapter three is written back as it was; relics only grow, as a new object, and only by what is missing.
export const STEPS = ['arrive', 'grapes', 'catch', 'tame', 'rideback', 'care', 'mend', 'derby', 'done'];
export const SNAILS = ['s1', 's2', 's3', 's4', 's5', 's6', 's7', 's8'];   // the sea snails' spots (js/waterville.js snailSpots, in order)
export const TIERS = ['coral', 'reef', 'crown'];   // the derbies: the story's, then the harder ones (proposed)
export const TRADE = ['hat', 'saddle', 'bridle'];   // what the trade with Tom gives (the compass goes)
export const EXTRAS = ['hat', 'saddle', 'bridle', 'ribbon'];   // chapter three's relics

const isObj = (o) => !!o && typeof o === 'object' && !Array.isArray(o);
const uniq = (a, ok) => (Array.isArray(a) ? [...new Set(a.filter(ok))] : []);
const num = (v, lo, hi) => { v = Number(v); return Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : lo; };
const word = (x) => typeof x === 'string' && /^[a-z][a-z0-9_-]{0,23}$/.test(x);   // an id (who you talked to, ...)
const clone = (o) => JSON.parse(JSON.stringify(o));

export const freshCh3 = () => ({ step: 'arrive', seenOpening: false, traded: false, talked: [], grapes: 0, trust: 0, snailsCarried: [], mended: 0, helpedAbe: null, derbyWon: false, tries: 0, done: false });
export const freshRanch = () => ({ stallion: null, snailsGiven: [], wandererFound: false, best: {}, tiers: [] });
export const freshPaid = () => ({ snails: [], wanderer: false });

function readCh3(c) {
  const s = freshCh3();
  if (!isObj(c)) return s;
  if (STEPS.includes(c.step)) s.step = c.step;
  s.seenOpening = !!c.seenOpening; s.traded = !!c.traded; s.derbyWon = !!c.derbyWon; s.done = !!c.done;
  s.talked = uniq(c.talked, word);
  s.grapes = Math.round(num(c.grapes, 0, 6));
  s.trust = num(c.trust, 0, 1);
  s.snailsCarried = uniq(c.snailsCarried, (x) => SNAILS.includes(x));
  s.mended = Math.round(num(c.mended, 0, 5));
  s.helpedAbe = c.helpedAbe === true || c.helpedAbe === false ? c.helpedAbe : null;
  s.tries = Math.max(0, Math.floor(num(c.tries, 0, 1e6)));
  if (s.done) s.step = 'done';   // (a hand-edited save: done means done)
  return s;
}
function readRanch(r) {
  const o = freshRanch();
  if (!isObj(r)) return o;
  const st = r.stallion;
  if (isObj(st)) o.stallion = { name: typeof st.name === 'string' ? st.name.slice(0, 24) : '', coat: typeof st.coat === 'string' ? st.coat.slice(0, 24) : '', energy: num(st.energy ?? 1, 0, 1) };
  o.snailsGiven = uniq(r.snailsGiven, (x) => SNAILS.includes(x));
  o.wandererFound = !!r.wandererFound;
  if (isObj(r.best)) for (const t of TIERS) {
    const b = r.best[t];
    if (isObj(b) && Number.isFinite(Number(b.time)) && Number(b.time) > 0) o.best[t] = { place: Math.round(num(b.place, 1, 6)), time: Number(b.time) };
  }
  o.tiers = uniq(r.tiers, (x) => TIERS.includes(x));
  return o;
}
function readPaid(p) {
  const o = freshPaid();
  if (!isObj(p)) return o;
  o.snails = uniq(p.snails, (x) => SNAILS.includes(x));
  o.wanderer = !!p.wanderer;
  return o;
}

export function createCh3State() {
  let s = freshCh3(), ranch = freshRanch(), paid = freshPaid();
  const had = { ch3: false, ranch: false, paid: false };   // in the save as it was read
  const dirty = { ch3: false, ranch: false, paid: false };   // changed since
  const subs = {};
  const changed = (k) => { dirty[k] = true; api.emit('change'); };
  const api = {
    get s() { return s; }, get ranch() { return ranch; }, get paid() { return paid; },
    load(saved) {
      saved = isObj(saved) ? saved : {};
      had.ch3 = isObj(saved.ch3); had.ranch = isObj(saved.ranch); had.paid = isObj(saved.ch3paid);
      dirty.ch3 = dirty.ranch = dirty.paid = false;
      s = readCh3(saved.ch3); ranch = readRanch(saved.ranch); paid = readPaid(saved.ch3paid);
    },
    // only what is ours, and only once there is something to say: an old save is written back as it was
    write(saved) {
      if (had.ch3 || dirty.ch3) saved.ch3 = clone(s);
      if (had.ranch || dirty.ranch) saved.ranch = clone(ranch);
      if (had.paid || dirty.paid) saved.ch3paid = clone(paid);
      // the relics only grow: a new object (the snapshot shares saved.relics: never change it in place), with only
      // what is missing added at the end; holding them all already (a replay's trade) leaves it exactly as it was
      const want = [...(s.traded ? TRADE : []), ...(s.derbyWon ? ['ribbon'] : [])];
      const r = isObj(saved.relics) ? saved.relics : null;
      const missing = want.filter((k) => !(r && r[k]));
      if (missing.length) saved.relics = { ...(r || {}), ...Object.fromEntries(missing.map((k) => [k, true])) };
    },
    on(ev, f) { (subs[ev] ||= []).push(f); },
    emit(ev, ...a) { for (const f of subs[ev] || []) f(...a); },
    // ---------- the only ways progress changes (each emits 'change': chapter3.js saves while a dive is on) ----------
    // the Blubber Bay opening: panel 13 (the compass to Tom; the hat, saddle and bridle to you), then its last panel
    grantTrade() { if (!s.traded) { s.traded = true; api.emit('trade'); } changed('ch3'); },
    seeOpening() { s.seenOpening = true; changed('ch3'); },
    setStep(st) { if (STEPS.includes(st) && s.step !== st) { s.step = st; if (st === 'done') s.done = true; changed('ch3'); } },
    // (for the parts to come: talking, grapes, trust, snails, mending, the derby; each clamps as load() does)
    patch(o) { s = readCh3({ ...s, ...o }); changed('ch3'); },
    patchRanch(o) { ranch = readRanch({ ...ranch, ...o }); changed('ranch'); },
    // pearl shells for a snail (or Old Wanderer): true only the first time ever, across replays
    pay(id) {
      if (id === 'wanderer') { if (paid.wanderer) return false; paid.wanderer = true; changed('paid'); return true; }
      if (!SNAILS.includes(id) || paid.snails.includes(id)) return false;
      paid.snails.push(id); changed('paid'); return true;
    },
    // a new dive: the stallion is rested (energy is saved, but only matters within a dive)
    rest() { if (ranch.stallion && ranch.stallion.energy !== 1) { ranch.stallion.energy = 1; dirty.ranch = true; } },
  };
  return api;
}
