const A = require('./lib.js'); const fs = require('fs');
module.exports = async (page, h) => { const S = JSON.parse(fs.readFileSync(__dirname + '/save-r1-rl.json')); const s2 = JSON.parse(fs.readFileSync(__dirname + '/save-r2-rl.json')); console.log('r2', JSON.stringify(s2.ch3 && { ...s2.ch3 }), JSON.stringify(s2.ranch));
  s2.ch3 = { ...s2.ch3, step: 'rideback', talked: s2.ch3.talked.filter((x) => x !== 'tip-care') };
  await A.boot(page, h, s2); await A.dive(page); const ev = (f, a) => page.evaluate(f, a);
  const look = () => ev(() => { const rd = __ch3.parts.ride, h = rd.h; return { mode: rd.mode, h: [h.pos.x, h.pos.y, h.pos.z].map((v) => +v.toFixed(1)), P: [__dive.P.pos.x, __dive.P.pos.y, __dive.P.pos.z].map((v) => +v.toFixed(1)), can: rd.canMount(__dive.P), body: +rd.bodyDist(__dive.P.pos).toFixed(2), pill: !document.getElementById('ch3-mount').classList.contains('hidden'), vis: __ch3.parts.ride.state?.() }; });
  for (let i = 0; i < 4; i++) { await ev(() => R.wait(1)); console.log(i, JSON.stringify(await look())); }
  for (let i = 0; i < 6; i++) { await ev(() => { const q = __ch3.parts.ride.h.pos; R.go(q.x, q.z, 2.2, 6); R.wait(0.3); }); console.log('swim', i, JSON.stringify(await look())); await A.shot(page, 'rb-' + i); if ((await look()).pill) break; }
  const r = await A.leg(page, 'rideback'); console.log(JSON.stringify(r)); await A.summary(page, h, 'rb'); };
