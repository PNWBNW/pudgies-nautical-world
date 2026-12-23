// part 6 test helpers, on top of part 5's (seed5, setup, gotoWV, dive, put, run, check, summary, ...)
const L5 = require('/tmp/claude-0/s/926375762468/scratchpad/ch3c/part5/lib.js');
const KEY = 'deep-breath-v1';
// a save at `step`, with `extra` in ch3 and `ranch` given (null: none)
const seed6 = (step, extra = {}, ranch = null) => { const s = L5.seed5(step, extra); if (ranch) s.ranch = { stallion: null, snailsGiven: [], wandererFound: false, best: {}, tiers: [], ...ranch }; return s; };
const STAL = (name = 'Pickle', coat = 'coral', energy = 1) => ({ stallion: { name, coat, energy } });
module.exports = { ...L5, seed6, STAL, KEY };
