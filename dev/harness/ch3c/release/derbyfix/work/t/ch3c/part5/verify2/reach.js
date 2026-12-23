// verify2 probe: can every ripe cluster on every flat be picked by a snorkeller diving at it with the thumbs from
// the surface straight above (and from 4 sides at the surface 5 m out)? For each, the closest the penguin got and
// whether it was picked. Also: the young (pale) ones are never picked even if you sit on them for 10 s.
const L = require('./vlib.js');
module.exports = async (page, h) => {
  if (!process.argv.includes('--mobile')) await page.setViewportSize({ width: 844, height: 390 });
  await L.gotoWV(page, h, L.seed('grapes'));
  await L.dive(page, 'snorkel');
  await L.setup(page);
  const r = await page.evaluate(() => {
    const d = window.__dive, P = d.P, v = window.__v, V = v.V, g = window.__ch3.parts.grapes;
    const rows = [];
    const SOL = d.world.solids?.withRocks || d.world.solids;
    g.clusters.forEach((c, i) => {
      if (c.young) return;
      const res = { i, flat: c.flat, y: +c.y.toFixed(2), floor: null, picks: [] };
      for (const [ox, oz] of [[0, 0], [5, 0], [-5, 0], [0, 5], [0, -5]]) {
        // fresh: ripe, nothing carried, full air, at the surface
        c.ripe = true; c.regrow = 0; g.set(0);
        for (let k = 0; k < 10; k++) { P.pos.set(c.x + ox, -0.4, c.z + oz); P.vel.set(0, 0, 0); P.air = 30; P.floatUp = false; d.step(1 / 30); }
        let minD = 99;
        const n0 = g.count;
        v.swimTo(new V(c.x, c.y + 0.3, c.z), 0.9, 0.2, 14, () => { minD = Math.min(minD, Math.hypot(P.pos.x - c.x, P.pos.y - (c.y + 0.25), P.pos.z - c.z)); return g.count > n0; });
        res.picks.push(g.count > n0 ? 1 : +minD.toFixed(2));
      }
      res.solid = SOL?.dist ? +SOL.dist(c.x, c.y + 0.25, c.z).toFixed(2) : null;
      rows.push(res);
    });
    // young: sit right on each for 10 s
    const young = [];
    g.set(0);
    g.clusters.forEach((c) => { if (!c.young) return; let n0 = g.count; for (let k = 0; k < 300; k++) { P.pos.set(c.x, c.y + 0.25, c.z); P.vel.set(0, 0, 0); P.air = 30; d.step(1 / 30); } young.push({ picked: g.count > n0, ripe: c.ripe }); });
    return { rows, young, ripeNow: g.ripe() };
  });
  for (const row of r.rows) {
    const ok = row.picks.filter((p) => p === 1).length;
    L.check(`flat ${row.flat} cluster ${row.i} (y ${row.y}, rock clearance ${row.solid}): picked diving from above and the 4 sides`, ok === 5, JSON.stringify(row.picks));
  }
  L.check('young clusters never picked even sitting on one for 10 s, and never ripen', r.young.length >= 6 && r.young.every((y) => !y.picked && !y.ripe), JSON.stringify(r.young));
  L.summary(h);
};
