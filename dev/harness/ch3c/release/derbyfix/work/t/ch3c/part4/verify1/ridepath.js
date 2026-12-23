// Riders' loops vs the world: every sample of each loop, the rider (penguin) and its stand-in stallion against the
// world's solids (rock, coral posts, islands: world.solids.dist) and the floor. Also a long real-time run: snapshots.
const V = require('./vlib.js');
module.exports = async (page, h) => {
  if (!process.argv.includes('--mobile')) await page.setViewportSize({ width: 844, height: 390 });
  await V.gotoWV(page, h, V.seedStep('grapes', { talked: ['hello', 'hattie', 'dusty'] }));
  await V.dive(page, 'snorkel');
  const res = await page.evaluate(() => {
    const d = window.__dive, w = d.world, SOL = w.solids.withRocks || w.solids, c = window.__ch3.parts.cowboys, out = {};
    for (const r of c.riders) {
      let hits = 0, minD = 1e9, worstAt = null, under = 0, fence = 0, fenceAt = null;
      for (let i = 0; i < r.n; i++) {
        const x = r.px[i], z = r.pz[i], y = r.py[i];
        // probe the rider's body (seat to hat) and the stallion beneath (about 2.5 m down from the seat)
        for (const dy of [0, 0.8, 1.6, -0.6, -1.3, -2.0]) {
          const dd = w.solidDist({ x, y: y + dy, z });
          if (dd < minD) { minD = dd; worstAt = [x.toFixed(1), (y + dy).toFixed(1), z.toFixed(1)]; }
          if (dd < 0) hits++;
        }
        const fl = -w.floorDepth(x, z); if (y - 1.3 < fl) under++;
        for (const k of w.landmarks.corrals) { const dx = x - k.x, dz = z - k.z, q = Math.hypot(dx, dz), a = Math.atan2(dz, dx), gate = k.id === 1 ? Math.PI / 2 : k.id === 2 ? Math.PI : -Math.PI / 2, off = Math.abs(Math.atan2(Math.sin(a - gate), Math.cos(a - gate)));
          if (Math.abs(q - k.r) < 0.9 && off > 0.2 && y - 1.3 < fl + 1.6) { fence++; fenceAt = fenceAt || [k.id, x.toFixed(1), y.toFixed(2), z.toFixed(1), 'floor', fl.toFixed(1)]; } }
      }
      out[r.id] = { samples: r.n, insideSolid: hits, minDist: +minD.toFixed(2), worstAt, stallionBelowFloor: under, fenceCross: fence, fenceAt };
    }
    return out;
  });
  console.log(JSON.stringify(res, null, 1));
  for (const id of Object.keys(res)) {
    V.check(id + ': loop never inside rock/island solids', res[id].insideSolid === 0, JSON.stringify(res[id]));
    V.check(id + ': loop never rides through a corral\'s coral fence (outside its gate)', res[id].fenceCross === 0, JSON.stringify(res[id].fenceAt));
    V.check(id + ': stand-in stallion never below the sand', res[id].stallionBelowFloor === 0);
  }
  V.summary(h);
};
