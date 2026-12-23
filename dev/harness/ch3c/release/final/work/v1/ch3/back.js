const A = require('./lib.js'); const fs = require('fs');
module.exports = async (page, h) => { const { check, leg } = A;
  await A.boot(page, h, JSON.parse(fs.readFileSync(__dirname + '/save-r2-rl.json'))); await A.dive(page);
  const st = () => page.evaluate(() => { const rd = __ch3.parts.ride, P = __dive.P, h = rd.h; const e = document.getElementById('ch3-mount'); return { mode: rd.mode, d: h && +P.pos.distanceTo(h.pos).toFixed(2), body: h && +rd.bodyDist(P.pos).toFixed(2), can: rd.canMount(P), pill: e && !e.classList.contains('hidden'), p: R.st().pos, h: h && [h.pos.x, h.pos.y, h.pos.z].map((v) => +v.toFixed(1)), t: +R.t.toFixed(1), open: __ch3.parts.story.open, pips: 1 }; });
  console.log('start', JSON.stringify(await st()));
  for (let i = 0; i < 8; i++) { await page.evaluate(() => R.wait(0.5)); console.log(JSON.stringify(await st())); }
  await A.shot(page, 'back-0');
  for (let i = 0; i < 10; i++) { const s = await st(); if (s.pill) break; await page.evaluate(() => { const q = __ch3.parts.ride.h.pos; R.top(q.x, q.z, 1.5, 1.5); }); console.log('near', JSON.stringify(await st())); }
  await A.shot(page, 'back-1'); if (A.MOB) await A.tapSel(page, '#ch3-mount'); else await page.keyboard.press('KeyQ'); await page.evaluate(() => R.wait(1)); check('hopped on after a reload', (await st()).mode === 'ridden', await st());
  const r = await leg(page, 'rideback'); check('home', r.step === 'care', r); };
