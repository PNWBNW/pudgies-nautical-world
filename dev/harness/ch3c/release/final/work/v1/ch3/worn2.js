// worn out at the end of a race, played as a player would: close the result, look at what is on screen after. TIER, SEED
const A = require('./lib.js'); const fs = require('fs'); const TI = process.env.TIER || 'reef';
module.exports = async (page, h) => { const { leg } = A, ev = (f, a) => page.evaluate(f, a);
  const s = JSON.parse(fs.readFileSync(__dirname + (TI === 'story' ? '/save-r4-rl.json' : '/save-done-m.json'))); await A.boot(page, h, s); await A.dive(page);
  await leg(page, 'hopOn', 'c');
  if (TI !== 'story') { await ev(() => { const w = __ch3.parts.cowboys.where('hattie'); R.rideTo(-35, -78, 4, 60); R.rideTo(w.x - 0.5, w.z - 3, 2.5, 60, { slow: true }); R.free(); R.wait(1); __ch3.parts.ride.energy = 0.45; R.press('b'); R.wait(0.3); }); await A.tapSel(page, `#ch3-tier-pick button[data-tier="${TI}"]`); await page.waitForTimeout(3000); }
  else { await leg(page, 'toLine'); await ev(() => { __ch3.parts.ride.energy = 0.45; R.press('b'); R.wait(0.3); let n = 0; while (__ch3.parts.story.open && __ch3.parts.derby.stateName === 'line' && n < 8) { R.press('b'); R.wait(0.3); n++; } }); }
  await ev(() => { const rd = __ch3.parts.ride; window.__e0 = rd.energy; }); console.log('energy at the line', await ev(() => __ch3.parts.ride.energy), await ev(() => __ch3.parts.derby.stateName));
  const r = await leg(page, 'race', { gallop: +(process.env.GAL || 2), rings: 0.3, seed: +(process.env.SEED || 5), shots: false }); console.log(JSON.stringify(r), 'energy', await ev(() => __ch3.parts.ride.energy));
  await page.waitForTimeout(300);
  if (TI === 'story') { const q = await leg(page, 'afterRace'); console.log(JSON.stringify(q)); await page.waitForTimeout(500); await A.tapSel(page, '#ch3-ending .go'); await page.waitForTimeout(300); } else { await ev(() => R.wait(+0.5)); await A.tapSel(page, '#story-x'); }
  let t = 0; for (const d of [0.3, 0.7, 1, 2, 3, 4, 6]) { await ev((d) => R.wait(d), d); t += d; await A.shot(page, `worn-${TI}-${t.toFixed(1)}`); console.log(t.toFixed(1), JSON.stringify(await ev(() => { const c = __dive.camera.position, F = __ch3.parts.cowboys.folk; const near = Object.entries(F).filter(([, f]) => f.mesh.visible).map(([i, f]) => [i, +f.pos.distanceTo(c).toFixed(1)]).sort((a, b) => a[1] - b[1]).slice(0, 2); return { st: __ch3.parts.derby.stateName, m: __ch3.parts.ride.mode, card: __ch3.parts.story.open && document.getElementById('story-title').textContent, near, toasts: [...document.querySelectorAll('.toast')].map((x) => x.textContent) }; }))); }
};
