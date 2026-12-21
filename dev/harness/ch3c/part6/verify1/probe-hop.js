// probe: what turns main.js's camera on the frame you hop on
const L = require('./vlib.js');
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await L.gotoWV(page, h, L.seed6('derby', { talked: ['hello', 'hattie', 'dusty', 'saddled'] }, L.STAL('Pebble', 'coral', 1)));
  await L.dive(page, 'snorkel');
  const r = await page.evaluate(() => {
    const d = window.__dive, P = d.P, c = window.__ch3, R = c.parts.ride, cam = d.camera, G = d.G;
    const X = -150, Z = -150; R.place('near'); R.h.pos.set(X, -0.85, Z); R.h.yaw = 0.3;
    for (let i = 0; i < 180; i++) { P.pos.set(X + Math.cos(0.3) * 2.6, -0.5, Z - Math.sin(0.3) * 2.6); P.vel.set(0, 0, 0); P.yaw = 0.3; P.pitch = 0; R.h.pos.set(X, -0.85, Z); d.step(1 / 60); }
    const out = []; const pq = cam.quaternion.clone();
    const row = (i) => { out.push({ i, rot: +(cam.quaternion.angleTo(pq) * 57.3).toFixed(2), mode: R.mode, surfaced: P.surfaced, topK: +G.topK.toFixed(2), fwd: [P.fwd.x, P.fwd.y, P.fwd.z].map((v) => +v.toFixed(2)), pitch: +P.pitch.toFixed(2), y: +P.pos.y.toFixed(2), k: +c.C.cam.k.toFixed(3) }); pq.copy(cam.quaternion); };
    row(-1);
    R.toggle();
    for (let i = 0; i < 8; i++) { d.step(1 / 60); row(i); }
    return out;
  });
  for (const x of r) console.log(JSON.stringify(x));
};
