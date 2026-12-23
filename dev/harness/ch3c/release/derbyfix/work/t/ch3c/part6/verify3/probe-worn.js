// verify3 probe: what the stallion does right after a worn-out hop off (step mend), far from the barn
const L = require('./vlib.js');
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await L.boot(page, h, L.seed6('mend', { talked: ['hello', 'hattie', 'dusty', 'fed', 'brushed', 'bedded', 'saddled'] }, L.STAL('Pickle', 'plum', 1)));
  const o = await L.ev(page, () => {
    const d = window.__dive, P = d.P, B = window.__b, p = window.__ch3.parts, R = p.ride, st = d.input.state, T = window.__T;
    T.on = true; const out = [];
    P.pos.set(-120, -0.3, -108); P.yaw = 0; for (let i = 0; i < 5; i++) B.tick();
    R.place('near'); R.mount(null, { seated: true }); for (let i = 0; i < 20; i++) B.tick();
    R.log.length = 0; R.energy = 0.155; T.my = 1;
    for (let i = 0; i < 30 * 30 && R.riding; i++) B.tick();
    out.push(['off', R.mode, +R.energy.toFixed(3), JSON.stringify(R.log.slice(-4)), +Math.hypot(P.pos.x - R.h.pos.x, P.pos.z - R.h.pos.z).toFixed(1)]);
    T.my = 0; if (p.story.open) p.story.hide();
    for (let k = 0; k < 6; k++) { for (let i = 0; i < 30; i++) B.tick(); out.push([k, R.mode, +Math.hypot(P.pos.x - R.h.pos.x, P.pos.z - R.h.pos.z).toFixed(1), JSON.stringify(R.log.slice(-2))]); }
    return out;
  });
  for (const x of o) console.log(JSON.stringify(x));
  L.summary(h);
};
