const L = require('./lib.js');
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await L.gotoWV(page, h, L.seed5('catch', { grapes: 2 }));
  await L.dive(page, 'snorkel');
  await L.setup(page);
  const r = await page.evaluate(() => {
    const d = window.__dive, g = window.__b.parts.grapes, w = d.world, SOL = w.solids.withRocks || w.solids;
    const m = d.scene.getObjectByName('ch3-grapes');
    return { vis: m.visible, count: m.count, inScene: !!m.parent, cl: g.clusters.filter((c) => c.flat === 1).map((c) => [+c.x.toFixed(1), +c.y.toFixed(2), +c.z.toFixed(1), +SOL.dist(c.x, c.y + 0.2, c.z).toFixed(2), c.ripe]) };
  });
  console.log(JSON.stringify(r));
  await page.evaluate(() => { const d = window.__dive, P = d.P, g = window.__b.parts.grapes, c = g.clusters.filter((c) => c.flat === 1)[1]; d.input.state.enabled = false; for (let i = 0; i < 40; i++) { P.pos.set(c.x - 2.2, c.y + 1.0, c.z - 1.5); P.vel.set(0, 0, 0); window.__b.aim(new P.pos.constructor(c.x, c.y + 0.2, c.z), 1); P.air = 30; window.__b.tick(); } });
  await page.waitForTimeout(300);
  await page.screenshot({ path: __dirname + '/shots/probe-cluster.png' });
  L.summary(h);
};
