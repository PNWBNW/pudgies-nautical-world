const V = require('../verify2/vlib.js');
module.exports = async (page, h) => {
  await V.gotoWV(page, h, V.seedStep('grapes', { talked: ['hello', 'hattie', 'dusty'] }));
  await page.waitForTimeout(800);
  await V.dive(page, 'snorkel'); await V.run(page, 0.5);
  const r = await page.evaluate(() => {
    const d = window.__dive, c = window.__ch3.parts.cowboys, R = d.renderer;
    const u = (m) => { const p = R.properties.get(m); return p.uniforms ? { sl: p.uniforms.pgSl && p.uniforms.pgSl.value.toArray(), head: p.uniforms.pgHead && Array.from(p.uniforms.pgHead.value.elements).map(v=>+v.toFixed(3)) } : 'none'; };
    let pl = null; d.penguin.root.traverse(o => { if (o.userData.eggRatio) pl = o.material; });
    return { player: u(pl), hattie: u(c.folk.hattie.near.material), hollis: u(c.folk.hollis.near.material), key: c.folk.hattie.near.material.customProgramCacheKey(), pkey: pl.customProgramCacheKey() };
  });
  console.log(JSON.stringify(r));
};
