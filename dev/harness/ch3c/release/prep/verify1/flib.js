// shared by the fix pictures
const S = '/tmp/claude-0/s/926375762468/scratchpad/', L = require(S + 'ch3c/part8/lib.js');
const TAG = process.env.TAG || 'after', OUT = S + 'ch3c/release/prep/verify1/shots/';
require('fs').mkdirSync(OUT, { recursive: true });
const snap = (page, n) => page.screenshot({ path: `${OUT}${n}-${TAG}.png`, scale: 'css' });
// what the retired ?stills=blubber entry did: the opening over the title, stepped by hand
const stills = (page) => page.evaluate(async () => {
  const [st, bb] = await Promise.all([import('./js/stills.js'), import('./js/blubberbay.js')]); const G = window.__dive.G; G.journal = true;
  window.__stills = { grants: [], done: 0 }; const s = window.__stillsPlayer = st.createStills(); s.play(bb.BLUBBER_BAY, { skippable: false, onGrant: (i) => window.__stills.grants.push(i), onDone: () => { window.__stills.done++; } }); });
module.exports = { S, L, TAG, OUT, snap, stills };
