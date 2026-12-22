const L = require('./lib.js');
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await L.gotoWV(page, h, L.seed7()); await L.dive(page); await L.setup(page);
  console.log(JSON.stringify(await page.evaluate(() => { const d = window.__dive; return d.ALL_SPECIES.map((s, i) => [s.id, d.fish.meshes[i].triangles, d.fish.meshes[i].cap]); })));
  console.log(JSON.stringify(await page.evaluate(() => { const d = window.__dive, w = d.world; const t = (n, f) => { const a = performance.now(); for (let i = 0; i < n; i++) f(i); return ((performance.now() - a) / n * 1000).toFixed(2) + 'us'; };
    for (let i = 0; i < 600; i++) d.step(1/30);
    return { floor: t(4000, (i) => w.floorDepth(-100 + i * 0.05, i * 0.03)), push: t(4000, (i) => w.solids.push(d.P.pos.clone().set(-100 + i * .05, -2, i * .03), .5, null)), pushR: t(4000, (i) => w.solids.withRocks.push(d.P.pos.clone().set(-100 + i * .05, -2, i * .03), .5, null)), upd: t(300, () => d.fish.update(1 / 60, d.P, 1, d.camera)), fish: d.fish.fish.length }; })));
};
