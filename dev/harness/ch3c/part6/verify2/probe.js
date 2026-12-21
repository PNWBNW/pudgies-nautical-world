const L = require('./vlib.js');
module.exports = async (page, h) => {
  await L.boot(page, h, L.seed6('catch', { trust: 0 }));
  const o = await L.ev(page, () => { const d = window.__dive, c = window.__ch3, C = c.C, p = c.parts; return { P: d.P.pos.toArray().map(v=>+v.toFixed(1)), yaw: d.P.yaw, barn: C.L.wetBarn, weeds: C.L.weeds.map(w => [w.x|0, w.z|0, +(w.floor||0).toFixed(1)]), wild: p.stallion.wild.map(w => [w.coat, w.pos.x|0, w.pos.z|0]), corrals: C.L.corrals, parts: Object.keys(p), swim: d.TUNE.CRUISE || d.TUNE.SWIM, tune: Object.keys(d.TUNE).filter(k=>/SPEED|CRUISE|DASH|SWIM/.test(k)).map(k=>[k,d.TUNE[k]]), penScale: d.penguin.root.scale.toArray() }; });
  console.log(JSON.stringify(o, null, 0));
  L.summary(h);
};
