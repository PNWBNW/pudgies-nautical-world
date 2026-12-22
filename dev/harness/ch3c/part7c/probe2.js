const L = require('../part7/lib.js');
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await L.gotoWV(page, h, L.seedStep('arrive', { talked: ['hello','hattie'] }));
  await L.dive(page, 'snorkel');
  await L.setup(page);
  const o = await page.evaluate(() => {
    const c = window.__ch3, cb = c.parts.cowboys, B = window.__b; for (let i = 0; i < 30; i++) B.tick();
    const r = { waterAt: cb.B.tread.waterAt, sitProbe: [cb.B.sit.probe.top, cb.B.sit.probe.under], k: cb.B.k };
    for (const f of cb.list) r[f.id] = { pos: f.pos.toArray().map(v => +v.toFixed(2)), at: f.at.toArray().map(v => +v.toFixed(2)), pose: f.pose, on: f.on, u: f.u, water: f.water, vis: f.mesh.visible, infl: f.infl, top: f.top, poses: Object.fromEntries(Object.entries(f.poses).map(([k,q]) => [k, [q.top.toFixed(2), q.bottom.toFixed(2)]])) };
    return r;
  });
  console.log(JSON.stringify(o, null, 0));
  L.summary(h);
};
