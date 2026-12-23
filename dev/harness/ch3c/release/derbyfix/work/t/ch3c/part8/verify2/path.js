const V = require('./v2lib.js');
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await V.L.gotoWV(page, h, V.L.seed8());
  await V.L.dive(page, 'snorkel');
  await V.setup(page);
  await page.evaluate(() => { const c = window.__ch3, R = c.parts.ride; const h = R.h; window.__b.swim({ x: h.pos.x, y: h.pos.y + 0.5, z: h.pos.z }, 1, 2.5, 90); });
  await page.click('#ch3-mount');
  const r = await page.evaluate(() => {
    const V = window.__v2, c = window.__ch3, D = c.parts.derby, R = c.parts.ride; for (let i = 0; i < 30; i++) V.tick(); V.on = true;
    const ls = D.lineSpot, out = [];
    for (let k = 0; k < 40; k++) { for (let i = 0; i < 30; i++) { V.my = 1; V.steerTo(ls.x, ls.z, 3); V.tick(); } out.push([R.h.pos.x, R.h.pos.y, R.h.pos.z].map((v) => +v.toFixed(1)).concat([+R.yaw.toFixed(2), c.parts.ride.riding])); }
    return { ls, out, corral: c.L?.corrals || null };
  });
  console.log(JSON.stringify(r));
  await page.screenshot({ path: __dirname + '/shots/path.png' });
};
