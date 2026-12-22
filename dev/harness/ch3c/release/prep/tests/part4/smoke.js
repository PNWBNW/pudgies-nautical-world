const L = require('./lib.js');
module.exports = async (page, h) => {
  if (!process.argv.includes('--mobile')) await page.setViewportSize({ width: 844, height: 390 });
  await L.gotoWV(page, h);
  await L.dive(page);
  console.log(JSON.stringify(await page.evaluate(() => { const c = window.__ch3; return { parts: Object.keys(c.parts).map((k) => k + ':' + !!c.parts[k]), tris: c.parts.cowboys.list.map((f) => f.id + ' ' + f.mesh.geometry.userData.triangles), mount: c.parts.cowboys.riders.map((r) => r.mount.geometry.userData.triangles + ' len ' + Math.round(r.len)) }; })));
  const shot = async (name, x, y, z, yaw, pitch = 0) => { await L.put(page, x, y, z, yaw, pitch, 60); await page.waitForTimeout(400); console.log(name, JSON.stringify(await L.st(page))); await page.screenshot({ path: __dirname + '/shots/smoke-' + name + '.png' }); };
  const ha = await L.who(page, 'hattie');
  await shot('hattie', ha.x - 3, -0.35, ha.z - 5, 0.6);
  await page.evaluate(() => window.__ch3.parts.story.hide());
  await shot('hattie2', ha.x - 2, -0.35, ha.z - 4.5, 0.4);
  const du = await L.who(page, 'dusty');
  await shot('dusty', du.x - 4, -3.6, du.z - 0.5, 1.57, -0.25);
  const ho = await L.who(page, 'hollis');
  await shot('porch', ho.x - 1, -0.35, ho.z - 8, 0);
  for (const id of ['sunny', 'rosa', 'abe']) { const r = await L.who(page, id); await shot(id, r.x + 4, id === 'rosa' ? -2 : -0.35, r.z - 4, -0.78); }
  L.summary(h);
};
