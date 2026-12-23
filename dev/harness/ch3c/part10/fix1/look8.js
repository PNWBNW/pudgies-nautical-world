// fix1: Ma Hattie at the line from every side: 8 bearings x (4 m, 1.2 deep), (4 m, 2 deep), (7 m, 1.2 deep), (7 m, 2 deep).
// SPOT="back,lat" moves her line spot for a try (D.lineSpot is the derby's own object); unset = the build's own.
// Shots: fix1/shots/<TAG>-<bearing>-<d>-<y>.png; numbers: her spot, the floor, her feet's gap.
const L = require('../lib.js');
module.exports = async (page, h) => {
  const { check } = L;
  const TAG = process.env.TAG || 'look8';
  await page.setViewportSize({ width: 1280, height: 720 });
  await L.gotoWV(page, h, L.seedDone()); await L.dive(page, 'snorkel'); await L.setup(page); await page.waitForTimeout(400);
  await page.evaluate(() => window.__ch3.parts.derby.choose('reef'));
  if (process.env.SPOT) await page.evaluate(([b, l]) => { const D = window.__ch3.parts.derby, p = D.posAt(D.LEN - b, l); D.lineSpot.x = p.x; D.lineSpot.z = p.z; }, process.env.SPOT.split(',').map(Number));
  await L.run(page, 1);
  const hz = await page.evaluate(() => { const c = window.__ch3, f = c.parts.cowboys.folk.hattie, w = window.__dive.world, fl = -w.floorDepth(f.pos.x, f.pos.z); return { x: f.pos.x, y: f.pos.y, z: f.pos.z, floor: fl, gap: f.pos.y - (f.h || 1.6) * 0.5 - fl }; });
  console.log('HATTIE', JSON.stringify(hz));
  const names = ['n', 'ne', 'e', 'se', 's', 'sw', 'w', 'nw'];
  for (let i = 0; i < 8; i++) for (const [d, y] of [[4, -1.2], [4, -2], [7, -1.2], [7, -2]]) {
    // the bearing from her to you: n = you are north of her (+z), looking south at her
    const bx = Math.sin(i * Math.PI / 4), bz = Math.cos(i * Math.PI / 4);
    const px = hz.x + bx * d, pz = hz.z + bz * d, yaw = Math.atan2(hz.x - px, hz.z - pz);
    await page.evaluate(() => { window.__dive.P.air = 250; });
    await L.put(page, px, y, pz, yaw, y < -1.5 ? 0.3 : 0.15, 40);
    await page.waitForTimeout(150);
    await page.screenshot({ path: __dirname + `/shots/${TAG}-${names[i]}-${d}-${-y}.png`, scale: 'css' });
  }
  check('(probe) shots', true);
  L.summary(h);
};
