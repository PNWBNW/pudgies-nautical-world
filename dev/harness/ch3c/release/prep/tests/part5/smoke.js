// part 5 smoke: the parts load, the herd, the clusters, the lips
const L = require('./lib.js');
module.exports = async (page, h) => {
  await L.gotoWV(page, h, L.seed5('grapes'));
  await L.dive(page, 'snorkel');
  await L.run(page, 2);
  const r = await page.evaluate(() => {
    const p = window.__ch3.parts;
    return { parts: Object.keys(p).filter((k) => p[k]), clusters: p.grapes?.clusters.length, ripe: p.grapes?.ripe(), lips: p.grapes?.lips.map((l) => l.length),
      herd: p.stallion?.wild.map((h) => [h.coat, h.home, +h.pos.x.toFixed(1), +h.pos.y.toFixed(1), +h.pos.z.toFixed(1), h.group.visible]),
      homes: p.stallion?.homes.map((h) => [h.id, +h.x.toFixed(1), +h.z.toFixed(1)]), progs: window.__dive.renderer.info.programs.length };
  });
  console.log(JSON.stringify(r));
  L.check('parts loaded', ['grapes', 'stallion', 'sneak'].every((k) => r.parts.includes(k)), r.parts.join());
  L.summary(h);
};
