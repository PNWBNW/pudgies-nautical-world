const L = require('../lib.js');
module.exports = async (page, h) => {
  await L.gotoWV(page, h); await L.dive(page);
  const r = await page.evaluate(() => { const c = window.__ch3, cb = c.parts.cowboys, w = window.__dive.world.landmarks;
    return { L: { pier: w.pier, wetBarn: w.wetBarn, saddleKey: w.saddleKey, spawn: w.spawn, corrals: w.corrals }, folk: cb.list.map((f) => ({ id: f.id, on: f.on, pos: [f.pos.x, f.pos.y, f.pos.z].map((v) => +v.toFixed(2)), at: [f.at.x, f.at.y, f.at.z].map((v) => +v.toFixed(2)), air: f.air })), P: [window.__dive.P.pos.x, window.__dive.P.pos.y, window.__dive.P.pos.z], s: c.ch3.s, keys: Object.keys(window.__dive.P).slice(0, 80) }; });
  console.log(JSON.stringify(r, null, 0));
};
