// Verifier 2: does talking to Tumble (or anyone by Saddle Key) turn the camera? Same spot, same frames: 2 s idle,
// 2 s with Tumble's card open, 2 s idle again; the camera's turn and the diver's pos/yaw/pitch in each.
const L = require('../../part7/lib.js');
module.exports = async (page, h) => {
  if (!process.argv.includes('--mobile')) await page.setViewportSize({ width: 844, height: 390 });
  await L.gotoWV(page, h, L.seedStep('grapes', { talked: ['hello', 'hattie', 'dusty'] }));
  await L.dive(page, 'snorkel');
  await page.waitForFunction(() => window.__ch3 && window.__ch3.parts && window.__ch3.parts.cowboys, null, { timeout: 60000 });
  await L.setup(page);
  const r = await page.evaluate(() => { const d = window.__dive, P = d.P, B = window.__b, c3 = window.__ch3, cb = c3.parts.cowboys, st = c3.parts.story, V = B.V, out = {};
    const res = {};
    for (const id of ['tumble', 'pip', 'hollis', 'hattie']) {
      const f = cb.folk[id];
      P.pos.set(f.spot.x + 12, -0.4, f.spot.z - 10); P.vel.set(0, 0, 0); B.wait(1);
      B.swim(new V(f.spot.x, -0.4, f.spot.z), 1, 3.5, 30); B.swim(new V(f.spot.x, -0.4, f.spot.z), 0.4, 1.3, 8);
      let t = 0; while (t < 6 && !(c3.C.act.best === f.row)) { B.wait(0.2); t += 0.2; }
      B.wait(3);
      const seg = (talk) => { const q0 = d.camera.quaternion.clone(), p0 = d.camera.position.clone(), pp = P.pos.clone(), y0 = P.yaw, pi0 = P.pitch; if (talk) B.press('b'); B.wait(2); const o = { open: st.open, speaker: st.speaker, dQdeg: +(2 * Math.acos(Math.min(1, Math.abs(d.camera.quaternion.dot(q0)))) * 57.3).toFixed(3), dC: +d.camera.position.distanceTo(p0).toFixed(3), dP: +P.pos.distanceTo(pp).toFixed(3), dYaw: +(P.yaw - y0).toFixed(4), dPitch: +(P.pitch - pi0).toFixed(4) }; if (talk) { let g = 0; while (st.open && g++ < 10) st.hide(); } return o; };
      res[id] = { idle1: seg(false), talk: seg(true), idle2: seg(false) };
    }
    return res; });
  console.log('CAM', JSON.stringify(r));
  L.check('talking turns the camera no more than idling around it (0.3 deg margin)', Object.values(r).every((x) => x.talk.dQdeg <= Math.max(x.idle1.dQdeg, x.idle2.dQdeg) + 0.3), JSON.stringify(r));
  L.summary(h);
};
