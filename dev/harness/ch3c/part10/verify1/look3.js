// verify1 probe: Ma Hattie at the line, seen from where a player really is: home past the arch after a race (the
// next pick is through her), at the surface and 1.5 m down; and from the derby board on the way to her.
const L = require('../lib.js');
module.exports = async (page, h) => {
  const { check } = L;
  await page.setViewportSize({ width: 1280, height: 720 });
  await L.gotoWV(page, h, L.seedDone()); await L.dive(page, 'snorkel'); await L.setup(page); await page.evaluate(L.rbInPage); await page.waitForTimeout(400);
  await L.raceTier(page, 'reef', { seed: 4, help: false, rings: 0.8 });
  await page.evaluate(() => { const c = window.__ch3, B = window.__b; for (let i = 0; i < 30 * 12; i++) { if (c.parts.story.open) { B.press('b'); for (let k = 0; k < 6; k++) B.tick(); } else B.tick(); } });
  const at = await page.evaluate(() => { const c = window.__ch3, R = c.parts.ride, hz = c.parts.cowboys.where('hattie'), f = c.parts.cowboys.folk.hattie, P = window.__dive.P; return { me: [+R.h.pos.x.toFixed(1), +R.h.pos.z.toFixed(1)], p: [+P.pos.x.toFixed(1), +P.pos.y.toFixed(2), +P.pos.z.toFixed(1)], hz: [+hz.x.toFixed(1), +hz.z.toFixed(1)], hf: [+f.pos.x.toFixed(1), +f.pos.y.toFixed(2), +f.pos.z.toFixed(1)], st: c.parts.derby.stateName }; });
  console.log('AFTER RACE', JSON.stringify(at));
  await page.screenshot({ path: __dirname + '/shots/look3-after-race-ride.png', scale: 'css' });
  await page.evaluate(() => { const R = window.__ch3.parts.ride; if (R.mounted) R.dismount(); for (let i = 0; i < 30; i++) window.__b.tick(); });
  const f = await page.evaluate(() => { const f = window.__ch3.parts.cowboys.folk.hattie; return { x: f.pos.x, z: f.pos.z }; });
  const yaw = Math.atan2(f.x - at.me[0], f.z - at.me[1]);
  await L.put(page, at.me[0], -1.5, at.me[1], yaw, 0.15, 40); await page.waitForTimeout(250);
  await page.screenshot({ path: __dirname + '/shots/look3-after-race-below.png', scale: 'css' });
  const b = await page.evaluate(() => window.__ch3.parts.derby.board);
  const yaw2 = Math.atan2(f.x - b.x, f.z - (b.z + 3));
  await L.put(page, b.x, -1.5, b.z + 3, yaw2, 0.12, 40); await page.waitForTimeout(250);
  await page.screenshot({ path: __dirname + '/shots/look3-from-board-below.png', scale: 'css' });
  check('(probe) shots', true);
  L.summary(h);
};
