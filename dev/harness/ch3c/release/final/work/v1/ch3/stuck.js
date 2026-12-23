const A = require('./lib.js'); const fs = require('fs');
module.exports = async (page, h) => { const { leg } = A, ev = (f, a) => page.evaluate(f, a);
  await A.boot(page, h, JSON.parse(fs.readFileSync(__dirname + '/save-done-m.json'))); await A.dive(page);
  await leg(page, 'hopOn', 'c');
  const r = await ev(() => { const o = []; const rd = __ch3.parts.ride, w = __ch3.parts.cowboys.where('hattie'); R.rideTo(-28, -78, 5, 60); for (let i = 0; i < 12; i++) { R.rideTo(w.x + 1, w.z - 3, 2.5, 1); const q = rd.h.pos; o.push([q.x, q.y, q.z].map((v) => +v.toFixed(2)).concat([+rd.speed?.toFixed?.(1), __ch3.C.world.floorDepth ? 0 : 0, rd.pips])); } const b = __ch3.C.L.pier, wb = __ch3.C.L.wetBarn; return { o, pier: { x0: b.x0, x1: b.x1, z: b.z }, wb: { x0: wb.x0, x1: wb.x1, z0: wb.z0, z1: wb.z1 }, w: [w.x, w.z] }; });
  console.log(JSON.stringify(r)); await A.shot(page, 'stuck'); };
