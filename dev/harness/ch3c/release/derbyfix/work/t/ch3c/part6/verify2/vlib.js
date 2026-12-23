// verify2 helpers (adversarial QA of part 6). Save shapes come from the part 4/5/6 libs; every check here is our own.
const L = require('../lib.js');
const ev = (page, f, a) => page.evaluate(f, a);
// a thumb override that runs after the real poll (the ch2/lib.js pattern)
function installThumbs() {
  const d = window.__dive, st = d.input.state;
  if (window.__T) return;
  const T = window.__T = { on: false, lx: 0, ly: 0, mx: 0, my: 0 };
  const poll0 = d.input.poll;
  d.input.poll = (dt) => { poll0(dt); if (T.on) { st.lookX = T.lx; st.lookY = T.ly; st.moveX = T.mx; st.moveY = T.my; st.moving = T.my !== 0; st.lookDX = 0; st.lookDY = 0; if (T.lx || T.ly) st.lookIdle = 0; } };
}
async function boot(page, h, save, outfit = 'snorkel') { await L.gotoWV(page, h, save); await L.dive(page, outfit); await L.setup(page); await ev(page, installThumbs); }
module.exports = { ...L, ev, installThumbs, boot };
