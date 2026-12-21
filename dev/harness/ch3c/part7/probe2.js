const L = require('./lib.js');
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await L.gotoWV(page, h, L.seed7());
  await L.dive(page, 'snorkel');
  await L.setup(page);
  const k = await page.evaluate(() => window.__ch3.parts.mend.kelpAt);
  for (const [dx, dz, nm] of [[-10, -3, 'd'], [3, -10, 'e']]) {
    const yaw = Math.atan2(-dx, -dz);
    await L.put(page, k.x + dx, -1.6, k.z + dz, yaw, -0.1, 40);
    const vis = await page.evaluate(() => { const m = window.__ch3.parts.mend.meshes; return [m.kelp.visible, m.strand.visible, m.kelp.position.toArray().map(v=>v.toFixed(1)), m.kelp.geometry.attributes.position.count]; });
    console.log(nm, JSON.stringify(vis));
    await page.screenshot({ path: __dirname + '/shots/probe-' + nm + '.png' });
  }
  L.summary(h);
};
