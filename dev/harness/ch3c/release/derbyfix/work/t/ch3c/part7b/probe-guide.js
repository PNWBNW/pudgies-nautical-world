const L = require('./lib.js');
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await L.gotoWV(page, h, L.seed7());
  await L.dive(page, 'snorkel'); await L.setup(page);
  const r = await page.evaluate(() => { const m = window.__ch3.parts.mend; window.__b.wait(1); return { route: m.route.map((p) => [+p.x.toFixed(1), +p.z.toFixed(1)]), vis: [m.meshes.beacon.visible, m.meshes.floats.visible], op: m.meshes.beacon.material.opacity }; });
  console.log(JSON.stringify(r));
  console.log('errors', L.errors(h).length, L.errors(h).slice(0, 3).join(' | '));
};
