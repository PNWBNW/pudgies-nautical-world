// probe: where the head, crest, seat and rider are while riding at the top and while taming (world y), and the cameras
const L = require('../verify1/vlib.js');
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await L.gotoWV(page, h, L.seed6('derby', { talked: ['hello', 'hattie', 'dusty', 'saddled'] }, L.STAL('Pebble', 'coral', 1)));
  await L.dive(page, 'snorkel'); await L.setup(page);
  const r = await page.evaluate(() => {
    const d = window.__dive, P = d.P, c = window.__ch3, R = c.parts.ride, h = R.h, V = P.pos.constructor;
    R.place('near'); h.pos.set(-150, -0.85, -150); h.yaw = 0; R.mount(null, { seated: true });
    const st = d.input.state, poll0 = d.input.poll; d.input.poll = (dt) => { poll0(dt); st.moveY = 1; st.lookIdle = 2; };
    for (let i = 0; i < 90; i++) d.step(1 / 30);
    d.input.poll = poll0;
    const w = (o) => { const v = new V(); o.getWorldPosition(v); return [+v.x.toFixed(2), +v.y.toFixed(2), +v.z.toFixed(2)]; };
    const b = h.s.bones;
    const out = { names: Object.keys(b).join(','), pos: [h.pos.x, h.pos.y, h.pos.z].map((x) => +x.toFixed(2)), pitch: +h.pitch.toFixed(2), seat: w(h.s.seatAnchor), mouth: w(h.s.mouthAnchor), rider: w(d.penguin.root), cam: [d.camera.position.x, d.camera.position.y, d.camera.position.z].map((x) => +x.toFixed(2)) };
    for (const k of Object.keys(b)) out[k] = w(b[k]);
    return out;
  });
  console.log(JSON.stringify(r));
};
