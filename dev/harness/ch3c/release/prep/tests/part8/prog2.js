const L = require('./lib.js');
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await L.gotoWV(page, h, L.seed8());
  await L.dive(page, 'snorkel');
  await L.setup(page);
  await page.waitForTimeout(2000);
  const n = () => page.evaluate(() => window.__dive.renderer.info.programs.length);
  console.log('dived', await n());
  await page.evaluate(() => { window.__ch3.C.hooks.topside.setClear(1); for (let i = 0; i < 5; i++) window.__b.tick(); });
  await page.waitForTimeout(200);
  console.log('clear on', await n());
  await page.evaluate(() => { document.body.classList.add('ch3-race'); for (let i = 0; i < 5; i++) window.__b.tick(); });
  await page.waitForTimeout(200);
  console.log('class', await n());
  await page.evaluate(L.rbInPage);
  await page.evaluate(() => { window.__ch3.C.hooks.topside.setClear(0); document.body.classList.remove('ch3-race'); });
  await L.toLine(page);
  const before = await page.evaluate(() => window.__dive.renderer.info.programs.slice());
  await page.evaluate(() => { window.__ch3.parts.derby.startNow(); window.__rb.start({ still: true }); window.__rb.ticks(45); });
  await page.waitForTimeout(200);
  const info = await page.evaluate(() => {
    const d = window.__dive, ps = d.renderer.info.programs, p = ps[ps.length - 1], out = [];
    d.scene.traverse((o) => { const ms = Array.isArray(o.material) ? o.material : o.material ? [o.material] : []; for (const m of ms) { const pr = d.renderer.properties.get(m); if (pr && pr.currentProgram === p) out.push([o.type, o.geometry && o.geometry.type, Object.keys(m.uniforms || {}).join(","), m.transparent, m.depthWrite, o.renderOrder, o.position.toArray().map((v) => +v.toFixed(1)).join(","), o.parent && o.parent.type, m.fragmentShader.slice(0, 200)]); } });
    return { n: ps.length, name: p.name, key: p.cacheKey.slice(0, 120), out: out.slice(0, 10) };
  });
  console.log(JSON.stringify(info));
  L.summary(h);
};
