// what a player sees: each of the folk from where you would talk to them, real frames, 844x390 (or --mobile)
const V = require('./vlib.js');
module.exports = async (page, h) => {
  const mobile = process.argv.includes('--mobile'), tag = mobile ? 'm' : 'd';
  if (!mobile) await page.setViewportSize({ width: 844, height: 390 });
  await V.gotoWV(page, h, V.seedStep('grapes', { talked: ['hello', 'hattie', 'dusty'] }));
  await V.dive(page, 'snorkel');
  const face = async (name, x, y, z, tx, tz, pitch = 0) => { await V.put(page, x, y, z, Math.atan2(tx - x, tz - z), pitch, 60); await page.waitForTimeout(1500); await page.screenshot({ path: __dirname + `/shots/look-${tag}-${name}.png` }); const s = await V.st(page); console.log(name, s.btn, s.marks.join(',')); };
  const ha = await V.who(page, 'hattie'), du = await V.who(page, 'dusty'), ho = await V.who(page, 'hollis');
  await face('hattie', ha.x - 2, -0.3, ha.z - 4.5, ha.x, ha.z, 0.15);
  await face('dusty', -47, -2.6, -51.5, du.x, du.z, -0.35);
  await face('porch', ho.ax - 1, -0.3, ho.az - 1, ho.x - 1, ho.z, 0.1);
  await face('board', -25, -0.3, -45.5, -25, -48.7, 0.2);
  for (const id of ['sunny', 'rosa', 'abe']) { const r = await V.who(page, id); await face(id, r.x + 3, Math.min(-0.3, r.y), r.z + 3, r.x, r.z, 0); }
  V.summary(h);
};
