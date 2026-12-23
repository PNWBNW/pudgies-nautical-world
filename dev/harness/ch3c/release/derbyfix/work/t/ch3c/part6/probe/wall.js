const L = require('../lib.js');
module.exports = async (page, h) => {
  await L.gotoWV(page, h, L.seed6('derby', { talked: ['hello', 'hattie', 'dusty', 'saddled'] }, L.STAL('Marble', 'sunset', 1)));
  await L.dive(page, 'snorkel');
  await L.setup(page);
  const r = await page.evaluate(() => {
    const d = window.__dive, P = d.P, st = d.input.state, B = window.__b, c = window.__ch3, R = c.parts.ride, wb = c.C.L.wetBarn, SOL = d.world.solids.withRocks || d.world.solids;
    const poll0 = d.input.poll; d.input.poll = (dt) => { poll0(dt); st.moveY = 1; st.lookX = 0; st.lookY = 0; st.moveX = 0; st.lookIdle = 0; st.lookDX = 0; st.lookDY = 0; };
    const h = R.h; h.pos.set(wb.x0 - 9, -4.6, wb.z0 + 1.3); h.yaw = Math.PI / 2; R.mount(null, { seated: true });
    const out = [];
    for (let i = 0; i < 150; i++) { if (i % 45 === 0) st.a.pressed = true; B.tick(); const dd = SOL.dist(h.pos.x, h.pos.y, h.pos.z); if (dd < 1.2 || i % 10 === 0) out.push([i, h.pos.x.toFixed(2), h.pos.y.toFixed(2), h.pos.z.toFixed(2), dd.toFixed(2), R.yaw.toFixed(2), R.speed.toFixed(1)].join(' ')); }
    d.input.poll = poll0; return out;
  });
  console.log(r.join('\n'));
};
