// reduced motion by the real media query, nobody near and the diver still: the instance matrices and poses the card is given
// may not change in 6 s; and the sway is turned down; the sum of moves without it, for contrast. The dressing is never relaid.
const L = require('../lib.js');
module.exports = async (page, h) => {
  const res = {};
  for (const red of [false, true]) {
    await page.emulateMedia({ reducedMotion: red ? 'reduce' : 'no-preference' }); await L.gotoWV(page, h, L.seed7({}, 'grapes')); await L.dive(page); await L.setup(page);
    res[red] = await page.evaluate(() => {
      const d = window.__dive, P = d.P, l = window.__ch3.parts.life, o = {};
      for (const [n, x, y, z, yaw] of [['arrival', -98, -1.6, -128, 0.6], ['pier', -33, 0, -60, 0], ['saddle', 0, 0, 26, 0], ['pools', -46, -1.2, -112, 3.5], ['weed', -117, -2, -26, 4.5]]) {
        const hold = (k) => { for (let i = 0; i < k; i++) { P.pos.x = x; P.pos.z = z; if (y || i < 2) P.pos.y = y || -0.3; if (!y) P.dived = true; P.vel.set(0, 0, 0); P.yaw = yaw; P.pitch = 0; P.air = 30; d.step(1 / 30); } };
        const snap = () => Object.fromEntries(Object.values(l.kinds).map((k) => [k.name, [k.mesh.count, ...k.mesh.instanceMatrix.array.slice(0, k.mesh.count * 16), ...k.k.array.slice(0, k.mesh.count * 3)]]));
        hold(300); const a = snap(), laid = l.laid; let mv = {}; for (let t = 0; t < 12; t++) { hold(15); const b = snap(); for (const k in a) { let m = a[k][0] === b[k][0] ? 0 : 9; if (!m) for (let i = 0; i < a[k].length; i++) m = Math.max(m, Math.abs(a[k][i] - b[k][i])); mv[k] = Math.max(mv[k] || 0, +m.toFixed(3)); } } o[n] = { mv, drawn: Object.fromEntries(Object.entries(a).map(([k, v]) => [k, v[0]])), sway: l.move.value, laid: l.laid - laid };
      } return o;
    }); console.log(red ? 'REDUCED' : 'usual', JSON.stringify(res[red]));
  }
  const all = Object.values(res.true), was = Object.values(res.false);
  L.check('reduced motion: no creature moves by itself', all.every((o) => Object.values(o.mv).every((v) => v < 0.005)), '');
  L.check('reduced motion: sway turned down to a hint', all.every((o) => o.sway <= 0.15) && was.every((o) => o.sway === 1), '');
  L.check('without it they do move', was.some((o) => o.mv.clams > 0.02 || o.mv.crabs > 0.1), '');
  L.summary(h);
};
