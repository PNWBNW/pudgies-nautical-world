const L = require('../verify1/vlib.js');
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await L.gotoWV(page, h, L.seed6('derby', { talked: ['hello', 'hattie', 'dusty', 'saddled'] }, L.STAL('Pebble', 'coral', 1)));
  await L.dive(page, 'snorkel'); await L.setup(page);
  const r = await page.evaluate(() => {
    const d = window.__dive, P = d.P, c = window.__ch3, R = c.parts.ride, h = R.h;
    R.place('near'); h.pos.set(-150, -0.85, -150); h.yaw = 0.5; R.mount(null, { seated: true });
    const st = d.input.state, poll0 = d.input.poll; d.input.poll = (dt) => { poll0(dt); st.moveY = 1; st.lookIdle = 2; };
    const out = [];
    for (let i = 0; i < 120; i++) { d.step(1 / 30); if (i % 30 === 29) { const cp = d.camera.position, rp = d.penguin.root.position; const fx = Math.sin(R.yaw), fz = Math.cos(R.yaw); const dx = cp.x - rp.x, dz = cp.z - rp.z; out.push({ i, k: +c.C.cam.k.toFixed(2), back: +(-(dx * fx + dz * fz)).toFixed(2), side: +(-(dx * fz) + dz * fx).toFixed(2), up: +(cp.y - rp.y).toFixed(2), speed: +R.speed.toFixed(1), mode: R.mode, top: d.G.topK }); } }
    d.input.poll = poll0;
    return out;
  });
  for (const x of r) console.log(JSON.stringify(x));
};
