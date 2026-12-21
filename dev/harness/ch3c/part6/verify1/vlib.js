// verify1 helpers (part 6 adversarial QA). Seeding comes from the part 4/5 libs (save shapes); everything checked is ours.
const L = require('../lib.js');
const run = (page, f, a) => page.evaluate(f, a);
// a human-ish thumb: install a poll override that writes the bot's thumbs (after the real poll)
function installThumbs() {
  const d = window.__dive, st = d.input.state;
  if (window.__T) return;
  const T = window.__T = { on: false, lx: 0, ly: 0, mx: 0, my: 0, idle: 0 };
  const poll0 = d.input.poll;
  d.input.poll = (dt) => { poll0(dt); if (T.on) { st.lookX = T.lx; st.lookY = T.ly; st.moveX = T.mx; st.moveY = T.my; st.moving = T.my !== 0; st.lookDX = 0; st.lookDY = 0; st.lookIdle = (T.lx || T.ly) ? 0 : (T.idle += dt); if (T.lx || T.ly) T.idle = 0; } };
}
module.exports = { ...L, run, installThumbs };
