// close-up of a young cluster next to a ripe one, under water, the view's middle on them (for the eye; OUT=old/new)
const L = require('../lib.js');
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await L.gotoWV(page, h, L.seed5('grapes', { grapes: 0 }));
  await L.dive(page, 'snorkel'); await L.setup(page);
  for (const fi of [0, 2]) {
    const r = await page.evaluate((fi) => {
      const d = window.__dive, P = d.P, B = window.__b, g = window.__ch3.parts.grapes, W = d.world, SOL = W.solids.withRocks || W.solids;
      const ys = g.clusters.filter((c) => c.flat === fi && !c.ripe);
      const y0 = ys[0];
      const rp = g.clusters.filter((c) => c.flat === fi && c.ripe).sort((a, b) => Math.hypot(a.x - y0.x, a.z - y0.z) - Math.hypot(b.x - y0.x, b.z - y0.z))[0];
      const mx = (y0.x + rp.x) / 2, mz = (y0.z + rp.z) / 2, my = (y0.y + rp.y) / 2;
      let S = null;
      for (let k = 0; k < 36 && !S; k++) { const a = k / 36 * 6.283, x = mx + Math.sin(a) * 5.5, z = mz + Math.cos(a) * 5.5, y = my + 1.2; if (SOL.dist(x, y, z) > 1.2 && -W.floorDepth(x, z) < y - 0.5 && y < -0.8) S = { x, y, z, a }; }
      if (!S) return { err: 'no spot' };
      B.bot = true; B.thr = 0;
      for (let i = 0; i < 90; i++) { P.pos.set(S.x, S.y, S.z); P.vel.set(0, 0, 0); P.air = 30; P.yaw = Math.atan2(mx - S.x, mz - S.z) + 0.35; P.pitch = -0.2; B.tick(); }
      B.bot = false;
      return { young: [y0.x, y0.z].map((v) => +v.toFixed(1)), ripe: [rp.x, rp.z].map((v) => +v.toFixed(1)) };
    }, fi);
    console.log(JSON.stringify(r));
    await L.freeze(page);
    require('fs').writeFileSync(`${__dirname}/shots/young-${process.env.OUT || 'new'}-f${fi}.png`, await L.canvasShot(page));
    await L.thaw(page);
  }
  L.summary(h);
};
