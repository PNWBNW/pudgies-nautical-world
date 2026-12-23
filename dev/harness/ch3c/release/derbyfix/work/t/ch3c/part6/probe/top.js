const L = require('../lib.js');
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await L.gotoWV(page, h, L.seed6('derby', { talked: ['hello', 'hattie', 'dusty', 'saddled'] }, L.STAL('Maple', 'kelp', 1)));
  await L.dive(page, 'snorkel');
  const r = await page.evaluate(() => {
    const c = window.__ch3, R = c.parts.ride, d = window.__dive, st = d.input.state, V = d.P.pos.constructor;
    R.place('near'); R.h.pos.set(-150, -0.95, -150); R.h.yaw = 0.4; R.mount(null, { seated: true });
    const poll0 = d.input.poll; d.input.poll = (dt) => { poll0(dt); st.moveY = 1; st.lookIdle = 2; st.lookX = 0; st.lookY = 0; st.moveX = 0; };
    const out = [];
    for (let i = 0; i < 120; i++) { d.step(1 / 30); if (i % 30 === 29) { const h = R.h, m = new V(), s = new V(), b = new V(); h.s.mouthAnchor.getWorldPosition(m); h.s.seatAnchor.getWorldPosition(s); const box = new (Object.getPrototypeOf(h.group.position).constructor)(); out.push({ sp: +R.speed.toFixed(1), y: +h.pos.y.toFixed(2), pitch: +h.pitch.toFixed(2), mouth: +m.y.toFixed(2), seat: +s.y.toFixed(2), P: +d.P.pos.y.toFixed(2), camY: +d.camera.position.y.toFixed(2) }); } }
    d.input.poll = poll0; return out;
  });
  console.log(JSON.stringify(r));
};
