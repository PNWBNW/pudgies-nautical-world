const V = require('../ch3c/part8/verify3/v3lib.js');
module.exports = async (page, h) => {
  await V.L.gotoWV(page, h, V.L.seed8()); await V.L.dive(page, 'snorkel'); await V.setup(page);
  await V.atLine(page, 1); await V.tapB(page);
  console.log(JSON.stringify(await page.evaluate(async () => { const W = await import('./js/world.js'), V = window.__v3, c = window.__ch3, D = c.parts.derby, R = c.parts.ride, SOL = window.__dive.world.solids;
    V.on = true; V.my = 0; for (let i = 0; i < 150; i++) V.tick(); R.warp(4, 52, 2.4); D.me.s = 250; V.my = 1; V.mx = 0; const o = [];
    for (let i = 0; i < 210; i++) { V.tick(); if (i % 12 === 0 || i > 200) { const p = R.h.pos, y = R.yaw, nx = p.x + Math.sin(y) * 1.7, nz = p.z + Math.cos(y) * 1.7; o.push([i, p.x, p.z, y, R.speed, W.floorY(p.x, p.z), SOL.dist(p.x, p.y, p.z), SOL.dist(nx, p.y, nz)].map((k) => +k.toFixed(2)).join(' ')); } }
    const near = SOL.masses.filter((m) => m.sdf(9, -0.4, 35.3) < 4).map((m) => m.name); return { o, near }; }), null, 1));
};
