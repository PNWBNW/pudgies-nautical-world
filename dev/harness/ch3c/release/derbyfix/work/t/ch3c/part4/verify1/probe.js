const V = require('./vlib.js');
module.exports = async (page, h) => {
  await V.gotoWV(page, h, V.seedStep('arrive', { talked: ['hello', 'hattie'] }));
  await V.dive(page, 'snorkel');
  const o = await page.evaluate(() => { const c = window.__ch3.parts.cowboys, L = window.__dive.world.landmarks; const r = {}; for (const f of c.list) r[f.id] = [f.on, f.pos.x.toFixed(1), f.pos.y.toFixed(2), f.pos.z.toFixed(1), 'at', f.at.x.toFixed(1), f.at.y.toFixed(2), f.at.z.toFixed(1)].join(' ');
    return { r, pocket: L.wetBarn.pocket, barn: { x0: L.wetBarn.x0, x1: L.wetBarn.x1, z: L.wetBarn.z, y: L.wetBarn.y }, pier: L.pier, spawn: L.spawn, P: window.__dive.P.pos }; });
  console.log(JSON.stringify(o, null, 1));
  console.log(await V.st(page));
  V.summary(h);
};
