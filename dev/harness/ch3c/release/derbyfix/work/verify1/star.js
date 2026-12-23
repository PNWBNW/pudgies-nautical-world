// pictures along Marlow's north shore (the changed floor) from several places under water, the grid, the arch, the line; TAG
const V = require('./q.js');
module.exports = async (page, h) => {
  await V.setup(page, h); const T = process.env.TAG || 'new';
  const cam = (x, y, z, tx, ty, tz, n) => page.evaluate(async ([x, y, z, tx, ty, tz]) => { const d = window.__dive, c = window.__ch3; d.G.paused = false; window.__camF = [x, y, z, tx, ty, tz]; if (!window.__camW) { window.__camW = 1; const r = d.renderer, o = r.render.bind(r); r.render = (s, cm) => { if (window.__camF && cm === d.camera) { d.penguin.root.visible = false;  const f = window.__camF; cm.position.set(f[0], f[1], f[2]); cm.lookAt(f[3], f[4], f[5]); cm.updateMatrixWorld(true); cm.matrixWorldInverse.copy(cm.matrixWorld).invert(); } return o(s, cm); }; }
    // the swimmer sits near the camera, so the culling of chunks is right
    if (c.parts.ride.mounted) c.parts.ride.dismount(); for (let i = 0; i < 6; i++) { d.P.pos.set(x, Math.min(y, -0.3), z); d.P.vel.set(0, 0, 0); d.step(1 / 30); } await new Promise((r) => setTimeout(r, 500)); }, [x, y, z, tx, ty, tz]).then(() => V.shot(page, `${n}-${T}`));
  await cam(-10.8, -1.1, -39.4, -12.08, -1.95, -40.24, 'star'); await cam(24, -1.4, -36.6, 21.5, -2, -38.8, 'fan'); await cam(-20.2, -1.1, -40.6, -21.6, -1.5, -42.2, 'shell2');
  V.summary(h);
};
