module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await page.addInitScript(() => { let s = 7; Math.random = () => (s = (s * 16807) % 2147483647) / 2147483647; });
  await page.goto(h.url); await page.waitForFunction(() => window.__dive, null, { timeout: 90000 });
  await page.click('#start'); await page.waitForTimeout(800);
  const r = await page.evaluate(() => {
    const d = window.__dive, c = {};
    for (const f of d.fish.fish) if (!f.dead) c[f.sp.id] = (c[f.sp.id] || 0) + 1;
    let tri = 0, n = 0; d.scene.traverse((o) => { if (o.isMesh && o.geometry && o.geometry.index) { tri += o.geometry.index.count / 3 * (o.isInstancedMesh ? o.count : 1); n++; } });
    return { c, n, tri, total: d.fish.fish.length };
  });
  console.log(JSON.stringify(r));
};
