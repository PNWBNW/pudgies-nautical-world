// pictures along Marlow's north shore (the changed floor) from several places under water, the grid, the arch, the line; TAG
const V = require('./q.js');
module.exports = async (page, h) => {
  await V.setup(page, h); const T = process.env.TAG || 'new';
  const cam = (x, y, z, tx, ty, tz, n) => page.evaluate(async ([x, y, z, tx, ty, tz]) => { const d = window.__dive, c = window.__ch3; d.G.paused = false; window.__camF = [x, y, z, tx, ty, tz]; if (!window.__camW) { window.__camW = 1; const r = d.renderer, o = r.render.bind(r); r.render = (s, cm) => { if (window.__camF && cm === d.camera) { const f = window.__camF; cm.position.set(f[0], f[1], f[2]); cm.lookAt(f[3], f[4], f[5]); cm.updateMatrixWorld(true); cm.matrixWorldInverse.copy(cm.matrixWorld).invert(); } return o(s, cm); }; }
    // the swimmer sits near the camera, so the culling of chunks is right
    if (c.parts.ride.mounted) c.parts.ride.dismount(); for (let i = 0; i < 6; i++) { d.P.pos.set(x, Math.min(y, -0.3), z); d.P.vel.set(0, 0, 0); d.step(1 / 30); } await new Promise((r) => setTimeout(r, 500)); }, [x, y, z, tx, ty, tz]).then(() => V.shot(page, `${n}-${T}`));
  await cam(24, -1.0, -36, 0, -1.6, -40, 'shoreE'); await cam(-26, -1.0, -36, 0, -1.6, -40, 'shoreW'); await cam(4, -0.9, -30, 6, -1.8, -42, 'shoreN'); await cam(-14, -0.8, -31, -12, -2, -43, 'shoreN2'); await cam(16, -0.9, -31, 20, -2, -42, 'shoreN3');
  await cam(-20, -1.2, -40, -21.6, -1.5, -42.3, 'shell');
  await cam(-86, -2.2, 60, -90.2, -3, 65.5, 'boulder');
  await cam(-60, 7, -22, -50, 0, -40, 'arch'); await cam(-38, 1.2, -30, -48, -0.5, -46, 'archpost'); await cam(-36, -1.5, -40, -45, -1.6, -48, 'barnNE');
  V.summary(h);
};
