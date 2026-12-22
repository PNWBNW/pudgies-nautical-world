// verify2 probe: a derby-day save, dive; where is everyone, what does BUBBLE say
const L = require('../lib.js');
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await L.gotoWV(page, h, L.seed8());
  await L.dive(page, 'snorkel');
  await L.setup(page);
  await page.evaluate(() => { for (let i = 0; i < 60; i++) window.__b.tick(); });
  const r = await page.evaluate(() => {
    const c = window.__ch3, d = window.__dive, R = c.parts.ride, D = c.parts.derby, cb = c.parts.cowboys;
    const folk = {}; for (const [k, f] of Object.entries(cb.folk)) folk[k] = { x: +f.pos.x.toFixed(1), y: +f.pos.y.toFixed(2), z: +f.pos.z.toFixed(1), on: f.on, vis: f.mesh.visible, pose: f.pose || f.mode || null };
    return { P: [d.P.pos.x, d.P.pos.y, d.P.pos.z].map((v) => +v.toFixed(1)), riding: R.riding, mounted: R.mounted, h: R.h ? [R.h.pos.x, R.h.pos.y, R.h.pos.z].map((v) => +v.toFixed(1)) : null, energy: R.energy, word: c.C.act.word, st: D.stateName, line: D.lineSpot, folk, step: c.ch3.s.step, keys: Object.keys(R).join(',') };
  });
  console.log(JSON.stringify(r, null, 1));
  await page.screenshot({ path: __dirname + '/shots/probe-start.png' });
};
