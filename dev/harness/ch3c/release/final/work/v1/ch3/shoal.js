// where can a ridden stallion be, round the pier? (rock, shore) and where does it stop dead when ridden straight at Ma Hattie from 24 sides
const A = require('./lib.js'); const fs = require('fs');
module.exports = async (page, h) => { const { leg } = A, ev = (f, a) => page.evaluate(f, a);
  await A.boot(page, h, JSON.parse(fs.readFileSync(__dirname + '/save-done-m.json'))); await A.dive(page); await leg(page, 'hopOn', 'c');
  const r = await ev(async () => { const m = await import('/js/world.js?v=3'); const o = []; for (let z = -76; z <= -34; z += 2) { let s = ''; for (let x = -76; x <= -8; x += 2) { const f = m.floorY ? m.floorY(x, z) : -m.floorDepth(x, z); s += f > -0.6 ? '#' : f > -1.5 ? '+' : '.'; } o.push(String(z).padStart(4) + ' ' + s); } return o; });
  console.log(r.join('\n'));
  const q = await ev(() => { const rd = __ch3.parts.ride, w = __ch3.parts.cowboys.where('hattie'), o = []; for (let a = 0; a < 24; a++) { const an = a / 24 * 6.283, x = w.x + Math.sin(an) * 22, z = w.z + Math.cos(an) * 22; rd.warp(x, z, an + Math.PI); R.wait(0.2); R.rideTo(w.x, w.z, 3, 8); const p = rd.h.pos; const d = Math.hypot(p.x - w.x, p.z - w.z); o.push([a * 15, +d.toFixed(1), rd.mode, __ch3.C.act.word, +p.x.toFixed(0), +p.z.toFixed(0)]); if (!rd.mounted) rd.mount(null, { seated: true }); } return o; });
  for (const l of q) console.log(JSON.stringify(l)); };
