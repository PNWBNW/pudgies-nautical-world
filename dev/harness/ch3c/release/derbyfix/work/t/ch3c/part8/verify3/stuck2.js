// What stops a ridden stallion at (9.55, -36.66) heading along the course (yaw -1.55)? Probe floor, solids, barn, edge.
const V = require('./v3lib.js');
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await V.L.gotoWV(page, h, V.L.seed8()); await V.L.dive(page, 'snorkel'); await V.setup(page);
  const r = await page.evaluate(async () => {
    const W = await import('./js/world.js');
    const w = window.__dive.world, R = window.__ch3.parts.ride, D = window.__ch3.parts.derby;
    const out = { floor: [], solid: [] };
    for (let x = 6; x >= -2; x -= 0.5) { const z = -36.66; out.floor.push([x, +W.floorY(x, z).toFixed(2), +(w.solidDist?.({ x, y: -0.4, z }) ?? NaN).toFixed(2), +(w.edge ? w.edge(x, z, new (w.group.position.constructor)()) : NaN).toFixed(2)]); }
    // across the course at s 532: floor depth from lat -8 to 8
    const across = []; for (let lat = -8; lat <= 8; lat += 1) { const p = D.posAt(532, lat); across.push([lat, +W.floorY(p.x, p.z).toFixed(2)]); }
    // along the course: the shallowest floor within |lat|<=6.5 at each 4 m
    const shallow = []; for (let s = 0; s < D.LEN; s += 4) { let mx = -99, at = 0; for (let lat = -6.5; lat <= 6.5; lat += 0.5) { const p = D.posAt(s, lat); const f = W.floorY(p.x, p.z); if (f > mx) { mx = f; at = lat; } } if (mx > -1.7) shallow.push([s, +mx.toFixed(2), at]); }
    return { ...out, across, shallow, TUNE: { FLOOR: R.TUNE.FLOOR, SURF: R.TUNE.SURF } };
  });
  console.log(JSON.stringify(r));
};
