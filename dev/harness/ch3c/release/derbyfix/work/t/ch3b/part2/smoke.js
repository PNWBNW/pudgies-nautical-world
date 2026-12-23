const L = require('./lib.js');
module.exports = async (page, h) => {
  const t0 = Date.now();
  await L.gotoWV(page, h);
  console.log('loaded in', Date.now() - t0, 'ms', await page.evaluate(() => window.__dive.mapId));
  await page.waitForTimeout(1500);
  await page.screenshot({ path: __dirname + '/shots/smoke-title.png' });
  await L.startDive(page);
  const sp = await page.evaluate(() => window.__dive.world.landmarks.spawn);
  await L.place(page, sp.x, sp.y, sp.z, sp.yaw, 0, 60);
  await page.waitForTimeout(400);
  await page.screenshot({ path: __dirname + '/shots/smoke-spawn.png' });
  await L.place(page, sp.x, -3, sp.z, sp.yaw, -0.2, 30);
  await page.screenshot({ path: __dirname + '/shots/smoke-spawn-under.png' });
  console.log(await page.evaluate(() => ({ tri: window.__dive.world.triangles(), shells: window.__dive.world.shells.length, fish: window.__dive.fish.fish.length })));
  L.summary(h);
};
