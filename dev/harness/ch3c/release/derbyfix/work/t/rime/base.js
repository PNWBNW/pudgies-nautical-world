// Baseline fingerprint of the reef: geometry and placements, to compare before/after.
const fs = require('fs');
module.exports = async (page, h) => {
  const out = process.env.OUT || '/tmp/claude-0/s/926375762468/scratchpad/ch3c/release/derbyfix/work/t/rime/base.json';
  await page.setViewportSize({ width: 844, height: 390 });
  await require('/tmp/claude-0/s/926375762468/scratchpad/ch3c/release/derbyfix/work/t/unlock-helper.js').gotoQuery(page, h, process.env.Q || ''); await page.waitForTimeout(1500);
  const r = await page.evaluate(() => {
    const d = window.__dive, w = d.world;
    const R = (n) => Math.round(n * 1000) / 1000;
    let tris = 0, meshes = 0, vsum = 0;
    w.group.traverse((o) => { if (o.isMesh && o.geometry) { meshes++; const g = o.geometry; const c = g.index ? g.index.count : g.attributes.position.count; tris += c / 3; const p = g.attributes.position; for (let i = 0; i < p.count; i += 97) vsum += p.getX(i) * 0.31 + p.getY(i) * 0.17 + p.getZ(i) * 0.07; } });
    return {
      shells: w.shells.map((s) => [R(s.home.x), R(s.home.y), R(s.home.z), s.value]),
      kelp: w.kelpSpots.map((k) => [R(k.x), R(k.z), R(k.top)]),
      vents: w.vents.map((v) => [R(v.x), R(v.y), R(v.z)]),
      colliders: w.colliders.map((c) => [c.kind, R(c.x), R(c.z), R(c.r)]),
      caves: w.caves.map((c) => c.name), masses: w.solids.masses.length,
      habitats: w.habitats.length, seeps: w.seeps.length, tris, meshes, vsum: R(vsum),
      floor: [R(d.world.solidDist(new d.P.pos.constructor(10, -20, 30)))],
    };
  });
  fs.writeFileSync(out, JSON.stringify(r));
  console.log('written', out, r.shells.length, r.kelp.length, r.vents.length, r.tris, r.meshes, r.vsum);
};
