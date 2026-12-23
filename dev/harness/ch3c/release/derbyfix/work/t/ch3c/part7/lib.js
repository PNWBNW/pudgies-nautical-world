// part 7 test helpers, on top of part 6's (seed6, STAL, setup, gotoWV, dive, put, run, check, summary, ...)
const L6 = require('../part6/lib.js');
const TALKED7 = ['hello', 'hattie', 'dusty', 'saddled', 'fed', 'brushed', 'bedded', 'tip-tame'];
// a save at step 'mend' (mended n, `extra` into ch3), with a stallion resting
const seed7 = (extra = {}, step = 'mend') => L6.seed6(step, { talked: TALKED7.slice(), ...extra }, L6.STAL('Clover', 'coral', 1));
const mst = (page) => page.evaluate(() => { const c = window.__ch3, m = c.parts.mend; return { ...m.state(), step: c.ch3.s.step, talked: [...c.ch3.s.talked], word: c.C.act.word }; });
module.exports = { ...L6, seed7, mst, TALKED7 };
