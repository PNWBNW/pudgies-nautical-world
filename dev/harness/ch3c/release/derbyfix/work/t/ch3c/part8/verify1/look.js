// Close looks: (1) Abe tangled, from the ride's own camera beside him; (2) the riders at the line from the surface;
// (3) where Jinx is when his card opens (in view? beside you?).
const V = require('./vlib.js');
const { check } = V;
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await V.gotoWV(page, h, V.seed8());
  await V.dive(page, 'snorkel');
  await V.setup(page);
  await V.talkHattie(page, 1);
  await page.evaluate(V.vbInPage);
  await page.evaluate(() => { window.__vb.start({ still: true }); window.__vb.ticks(140); });
  // the grid from low, the ride camera (camFor off)
  await page.evaluate(() => { const D = window.__ch3.parts.derby; window.__cf = D.camFor; D.camFor = () => false; window.__vb.ticks(40); });
  await page.screenshot({ path: __dirname + '/shots/look-grid-low.png', scale: 'css' });
  // Abe tangled, you 5 m behind him
  const tg = await page.evaluate(() => { const c = window.__ch3, D = c.parts.derby, R = c.parts.ride; D.catchAbe(); const abe = D.riders.find((r) => r.id === 'abe'); const q = D.sample(abe.prog); const yaw = Math.atan2(q.tx, q.tz); R.warp(abe.x - Math.sin(yaw) * 6 + Math.cos(yaw) * 2, abe.z - Math.cos(yaw) * 6 - Math.sin(yaw) * 2, yaw); D.me.prog = abe.prog - 6; D.me.s = abe.prog - 6 - D.LEN; for (let i = 0; i < 30; i++) window.__b.tick(); return { line: D.lineMesh.visible, parent: D.lineMesh.parent && D.lineMesh.parent.type, word: c.C.act.word, abeY: abe.h.pos.y, pitch: abe.h.pitch, roll: abe.h.roll }; });
  console.log('tangle', JSON.stringify(tg));
  await page.screenshot({ path: __dirname + '/shots/look-tangle-low.png', scale: 'css' });
  await page.evaluate(() => { const D = window.__ch3.parts.derby; D.camFor = window.__cf; window.__vb.ticks(30); });
  await page.screenshot({ path: __dirname + '/shots/look-tangle-high.png', scale: 'css' });
  check('tangled: HELP on BUBBLE beside Abe, the line on Pebblefin', tg.word === 'HELP' && tg.line, JSON.stringify(tg));
  V.summary(h);
};
