// verify3 helpers: save seeding and the bot ticker come from the part 4/5/6 libs; a thumb override after the real poll
const L = require('../lib.js');
const ev = (page, f, a) => page.evaluate(f, a);
function installThumbs() {
  const d = window.__dive, st = d.input.state;
  if (window.__T) return;
  const T = window.__T = { on: false, lx: 0, ly: 0, mx: 0, my: 0 };
  const poll0 = d.input.poll;
  d.input.poll = (dt) => { poll0(dt); if (T.on) { st.lookX = T.lx; st.lookY = T.ly; st.moveX = T.mx; st.moveY = T.my; st.moving = T.my !== 0; st.lookDX = 0; st.lookDY = 0; st.lookIdle = (T.lx || T.ly) ? 0 : st.lookIdle + 0.05; } };
}
async function boot(page, h, save, outfit = 'snorkel') { await L.gotoWV(page, h, save); await L.dive(page, outfit); await L.setup(page); await ev(page, installThumbs); }
module.exports = { ...L, ev, installThumbs, boot };
