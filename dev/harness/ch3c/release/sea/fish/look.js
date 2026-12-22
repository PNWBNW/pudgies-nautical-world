const L = require('./lib.js');
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  const errs = []; page.on('pageerror', (e) => errs.push(String(e))); page.on('console', (m) => { if (m.type() === 'error' || /shader|THREE/i.test(m.text())) errs.push(m.text().slice(0, 600)); });
  await L.gotoWV(page, h, L.seed7()); await L.dive(page); await L.setup(page);
  console.log(JSON.stringify(await page.evaluate(() => { const d = window.__dive; return d.ALL_SPECIES.map((s, i) => [s.id, d.fish.meshes[i].triangles, d.fish.meshes[i].cap]).slice(23); })));
  console.log(await page.evaluate(() => { const d = window.__dive; const o = {}; for (let i = 0; i < 300; i++) d.step(1 / 30); for (const f of d.fish.fish) o[f.sp.id] = (o[f.sp.id] || 0) + 1; return JSON.stringify([o, d.fish.shoals && d.fish.shoals.drawn, d.fish.shoals && d.fish.shoals.mesh.geometry.attributes.position.count / 3, Math.round(d.P.pos.x), Math.round(d.P.pos.z)]); }));
  await page.evaluate(() => { const d = window.__dive, p = d.portraits; window.__port = d.SPECIES.map((s) => s.id); });
  console.log('errors', JSON.stringify(errs));
};
