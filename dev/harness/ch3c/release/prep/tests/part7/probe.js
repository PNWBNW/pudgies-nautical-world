const L = require('./lib.js');
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await L.gotoWV(page, h, L.seed7());
  await L.dive(page, 'snorkel');
  await L.setup(page);
  const o = await page.evaluate(() => { const c = window.__ch3, m = c.parts.mend, B = window.__b; for (let i = 0; i < 10; i++) B.tick(); return { st: m.state(), pieces: m.pieces.map(p => [p.x.toFixed(1), p.y.toFixed(1), p.z.toFixed(1)]), gaps: m.gaps.map(g => [g.x.toFixed(1), g.y.toFixed(1), g.z.toFixed(1)]), kelp: m.kelpAt, strand: m.strandAt, log: m.log, folk: Object.fromEntries(Object.entries(c.parts.cowboys.folk).map(([k, f]) => [k, [f.pos.x.toFixed(1), f.pos.y.toFixed(1), f.pos.z.toFixed(1), f.on]])) }; });
  console.log(JSON.stringify(o, null, 0));
  const cr = await page.evaluate(() => window.__dive.world.landmarks.corrals[2]);
  await L.put(page, cr.x, -1.2, cr.z - 16, 0, -0.35, 40);
  await page.screenshot({ path: __dirname + '/shots/probe-a.png' });
  await L.put(page, cr.x - 12, -3.0, cr.z + 2, 1.57, -0.2, 40);
  await page.screenshot({ path: __dirname + '/shots/probe-b.png' });
  const k = await page.evaluate(() => window.__ch3.parts.mend.kelpAt);
  await L.put(page, k.x - 6, -1.0, k.z - 4, 0.9, -0.1, 40);
  await page.screenshot({ path: __dirname + '/shots/probe-c.png' });
  L.summary(h);
};
