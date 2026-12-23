// Ma Hattie never starts a tired stallion. Tire it the real way (galloping laps of the course before the race), ride to
// her and TALK: her line word for word, no race. Hop off beside her (leading it): the same. Rest it in corral #1, ride
// back: the race starts. Then the boundary (js/ride.js TIRED 0.4): 0.3999 refused, 0.4 starts. On foot, rested: a goal card.
const V = require('./v2lib.js');
const MOB = process.argv.includes('--mobile');
const TIRED = '"Not on a tired horse, partner. Go rest that stallion a spell."';
async function talk(page) {
  if (MOB) await page.tap('#btnB'); else await page.keyboard.press('KeyE');
  return page.evaluate(() => { const V = window.__v2, c = window.__ch3, D = c.parts.derby; const states = []; for (let i = 0; i < 45; i++) { V.tick(); if (states[states.length - 1] !== D.stateName) states.push(D.stateName); }
    return { states, open: c.parts.story.open, title: document.getElementById('story-title').textContent, text: document.getElementById('story-text').textContent, tries: c.ch3.s.tries, energy: +c.parts.ride.energy.toFixed(3), riders: D.riders.map((r) => r.mode).join(',') }; });
}
async function closeCard(page) { for (let k = 0; k < 6; k++) { const o = await page.evaluate(() => window.__ch3.parts.story.open); if (!o) break; if (MOB) await page.tap('#btnB'); else await page.keyboard.press('KeyE'); await page.evaluate(() => { for (let i = 0; i < 10; i++) window.__v2.tick(); }); } }
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await V.L.gotoWV(page, h, V.L.seed8());
  await V.L.dive(page, 'snorkel');
  await V.setup(page);
  if (MOB) await page.evaluate(() => { window.__v2.look = true; });
  await V.rideToLine(page, MOB);
  // gallop laps of the course (before the race) until it is tired
  const t = await page.evaluate(() => {
    const V = window.__v2, c = window.__ch3, D = c.parts.derby, R = c.parts.ride; V.on = true; let s = 30, T = 0;
    while (R.energy >= 0.38 && T < 900) { const p = D.project(R.h.pos.x, R.h.pos.z, s); s = p.s; const q = D.posAt(s + 10, 0); V.my = 1; V.steerTo(q.x, q.z, 3); if (Math.floor(T * 30) % 30 === 0) V.tapA = true; V.tick(); T += 1 / 30; }
    V.my = 0; for (let i = 0; i < 30; i++) V.tick();
    return { T: +T.toFixed(0), energy: +R.energy.toFixed(3), st: D.stateName, riding: R.riding };
  });
  console.log('tiring', JSON.stringify(t));
  V.check('ridden hard, the stallion is tired (< 0.4) and the race has not started', t.energy < 0.4 && t.st === 'line' && t.riding, JSON.stringify(t));
  // back to the line and TALK
  const back = await page.evaluate(() => { const V = window.__v2, c = window.__ch3, D = c.parts.derby, R = c.parts.ride, ls = D.lineSpot; let T = 0;
    while (T < 90) { const d = Math.hypot(R.h.pos.x - ls.x, R.h.pos.z - ls.z); V.my = d > 4 ? 1 : 0; V.steerTo(ls.x, ls.z, 3); V.tick(); T += 1 / 30; if (d < 6 && c.C.act.word === 'TALK') break; } V.my = 0; for (let i = 0; i < 10; i++) V.tick(); return { word: c.C.act.word, energy: +R.energy.toFixed(3) }; });
  const r1 = await talk(page);
  console.log('tired talk', JSON.stringify(back), JSON.stringify(r1));
  V.check(`ridden up tired (${r1.energy}): Ma Hattie's line word for word, from her`, r1.open && /Hattie/.test(r1.title) && r1.text.trim() === TIRED, JSON.stringify(r1));
  V.check('ridden up tired: no line-up, no 3-2-1, tries still 0, riders waiting', r1.states.every((s) => s === 'line') && r1.tries === 0 && /^(wait,?)+$/.test(r1.riders), JSON.stringify(r1));
  await page.screenshot({ path: __dirname + `/shots/tired${MOB ? '-m' : ''}-card.png` });
  await closeCard(page);
  // on foot, leading it (hop off beside her)
  if (MOB) await page.tap('#ch3-mount'); else await page.click('#ch3-mount');
  await page.evaluate(() => { for (let i = 0; i < 40; i++) window.__v2.tick(); });
  const foot = await page.evaluate(() => ({ riding: window.__ch3.parts.ride.riding, word: window.__ch3.C.act.word }));
  const r2 = await talk(page);
  V.check('on foot with the tired stallion: the same line, no race', !foot.riding && r2.open && r2.text.trim() === TIRED && r2.states.every((s) => s === 'line') && r2.tries === 0, JSON.stringify({ foot, r2 }));
  await closeCard(page);
  // rest it in corral #1, then back
  const rest = await page.evaluate(() => {
    const V = window.__v2, c = window.__ch3, D = c.parts.derby, R = c.parts.ride; const L = c.C.L || c.L; const cr = (L.corrals || []).find((k) => k.id === 1);
    return { cr: cr ? [cr.x, cr.z, cr.r] : null };
  });
  console.log('corral', JSON.stringify(rest));
  if (MOB) await page.tap('#ch3-mount'); else await page.click('#ch3-mount');
  const r3 = await page.evaluate(([cx, cz]) => {
    const V = window.__v2, c = window.__ch3, R = c.parts.ride; for (let i = 0; i < 30; i++) V.tick();
    const wps = [[-67, -40], [-66, -64], [cx, cz]]; let wi = 0, T = 0;
    while (T < 90) { const [wx, wz] = wps[wi]; const d = Math.hypot(R.h.pos.x - wx, R.h.pos.z - wz); if (wi < wps.length - 1 && d < 4) { wi++; continue; } V.my = wi === wps.length - 1 && d < 1.5 ? 0 : 1; V.steerTo(wx, wz, 3); V.tick(); T += 1 / 30; if (wi === wps.length - 1 && d < 1.5) break; }
    V.my = 0; for (let i = 0; i < 30; i++) V.tick();
    return { riding: R.riding, at: [R.h.pos.x, R.h.pos.z].map((v) => +v.toFixed(1)), T: +T.toFixed(0) };
  }, rest.cr);
  console.log('to corral', JSON.stringify(r3));
  if (MOB) await page.tap('#ch3-mount'); else await page.click('#ch3-mount');
  const r4 = await page.evaluate(() => { const V = window.__v2, c = window.__ch3, R = c.parts.ride; const e0 = R.energy; let T = 0; while (R.energy < 0.6 && T < 900) { V.my = 0; V.tick(); T += 1 / 30; } return { riding: R.riding, e0: +e0.toFixed(3), e: +R.energy.toFixed(3), T: +T.toFixed(0) }; });
  console.log('rested', JSON.stringify(r4));
  V.check('rested in corral #1 (energy back over 0.4)', !r4.riding && r4.e >= 0.4, JSON.stringify(r4));
  const ar = await V.rideToLine(page, MOB);
  const s = await V.talkStart(page, MOB);
  V.check('rested, ridden back: TALK starts the race', s.states.includes('lineup') && s.states.includes('race') && s.tries === 1, JSON.stringify({ ar, s }));
  V.summary(h);
};
