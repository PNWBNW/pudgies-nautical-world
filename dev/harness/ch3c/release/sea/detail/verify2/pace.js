// How long a frame takes on this machine's software card, at the stall and three more places, with the lane's meshes shown and
// hidden in turn (A B A B), and what the script side of the lane costs. Mobile emulation is the slow one.
const L = require('../lib.js');
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 }); await L.gotoWV(page, h, L.seed6('care', { grapes: 1 }, L.STAL('Pebble', 'lagoon', 0.5))); await L.dive(page); await page.waitForTimeout(1500);
  const r = await page.evaluate(async () => {
    const d = window.__dive, P = d.P, l = window.__ch3.parts.life, J = window.__ch3.parts.care.jobPoint, o = {}; const fr = (n) => new Promise((res) => { let k = 0, t0; const f = (t) => { if (k === 1) t0 = t; if (k++ > n) res((t - t0) / n); else requestAnimationFrame(f); }; requestAnimationFrame(f); });
    for (const [n, x, y, z, yaw] of [['stall', J.x, J.y, J.z, Math.PI / 2], ['corral1', -40, -2.4, -79, 3.14], ['pier', -28, -0.3, -58, -1.1], ['open', 60, -2, 10, 0]]) {
      d.input.state.enabled = false; for (let i = 0; i < 40; i++) { P.pos.set(x, y, z); P.vel.set(0, 0, 0); P.yaw = yaw; P.pitch = -0.2; P.air = 30; d.step(1 / 30); }
      const ms = { on: [], off: [] }; const px = d.renderer.getPixelRatio(); for (let k = 0; k < 3; k++) for (const on of l ? [1, 0] : [1]) { const was = l && l.meshes().map((m) => [m, m.visible]); d.G.paused = true; if (l && !on) was.forEach(([m]) => { m.visible = false; }); ms[on ? 'on' : 'off'].push(+(await fr(6)).toFixed(0)); if (l && !on) was.forEach(([m, v]) => { m.visible = v; }); d.G.paused = false; } o[n] = { ...ms, px };
    }
    if (l) { const cam = d.camera; let t = performance.now(); for (let i = 0; i < 600; i++) l.update(1 / 60, P, 0, cam); o.script = +((performance.now() - t) / 600).toFixed(3); } return o;
  });
  console.log(JSON.stringify(r)); L.summary(h);
};
