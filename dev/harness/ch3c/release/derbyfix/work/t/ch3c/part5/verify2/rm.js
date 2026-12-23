// verify2: prefers-reduced-motion. The grape clusters hold still (no sway), the creep ring and the pip have no CSS
// animation, the shimmer does not flicker; with motion allowed, the clusters do sway (the test can tell).
const L = require('./vlib.js');
module.exports = async (page, h) => {
  if (!process.argv.includes('--mobile')) await page.setViewportSize({ width: 844, height: 390 });
  const out = {};
  for (const rm of ['reduce', 'no-preference']) {
    await page.emulateMedia({ reducedMotion: rm });
    await L.gotoWV(page, h, L.seed('catch', { grapes: 4 }));
    await L.dive(page, 'snorkel');
    out[rm] = await page.evaluate(() => {
      const d = window.__dive, P = d.P, g = window.__ch3.parts.grapes, sn = window.__ch3.parts.sneak;
      const c = g.clusters[9];
      const mesh = window.__dive.scene.getObjectByName('ch3-grapes');
      const m = () => Array.from(mesh.instanceMatrix.array.slice(9 * 16, 9 * 16 + 16)).map((x) => +x.toFixed(4)).join(',');
      for (let k = 0; k < 5; k++) { P.pos.set(c.x + 4, -0.5, c.z + 4); P.vel.set(0, 0, 0); d.step(1 / 30); }
      const m0 = m(); for (let k = 0; k < 20; k++) { P.pos.set(c.x + 4, -0.5, c.z + 4); d.step(1 / 30); } const m1 = m();
      // the creep ring and the pip animation
      const lip = g.lips[1][3];
      for (let k = 0; k < 6; k++) { P.pos.set(lip.x - lip.dx * 0.6, -0.4, lip.z - lip.dz * 0.6); P.vel.set(0, 0, 0); d.step(1 / 30); }
      g.drop(P); g.drop(P);
      for (let k = 0; k < 6; k++) { P.pos.set(lip.x - lip.dx * 3, -0.4, lip.z - lip.dz * 3); d.step(1 / 30); }
      const ring = document.querySelector('#stick .ch3-creep'), pip = document.querySelector('#ch3-pips svg');
      document.getElementById('ch3-pips').classList.add('pop');
      // the shimmer: force a moved arrival and sample its opacity over frames
      for (let k = 0; k < 30; k++) { P.pos.set(lip.x - lip.dx * 60, -0.4, lip.z - lip.dz * 60); d.step(1 / 30); }
      const shim = window.__dive.scene.getObjectByName('ch3-shimmer');
      const ops = []; for (let k = 0; k < 12; k++) { d.step(1 / 30); ops.push(+shim.material.opacity.toFixed(3)); }
      const diffs = ops.slice(1).map((o, i) => +(o - ops[i]).toFixed(3));
      return { sway: m0 !== m1, ringAnim: getComputedStyle(ring).animationName, pipAnim: getComputedStyle(pip).animationName, shimVisible: shim.visible, ops, monotone: diffs.every((x) => x <= 0.001), calm: window.__ch3.C.calm() };
    });
  }
  console.log(JSON.stringify(out));
  L.check('reduced motion: clusters hold still; motion allowed: they sway', !out.reduce.sway && out['no-preference'].sway, JSON.stringify([out.reduce.sway, out['no-preference'].sway]));
  L.check('reduced motion: no creep ring or pip animation', out.reduce.ringAnim === 'none' && out.reduce.pipAnim === 'none', JSON.stringify(out.reduce));
  L.check('reduced motion: the shimmer only fades (no flicker)', !out.reduce.shimVisible || out.reduce.monotone, JSON.stringify(out.reduce.ops));
  L.summary(h);
};
