// verify3/saves3.js — old saves load, odd values are tamed, and part 5 writes nothing but ch3.grapes / step / talked.
//  a. a pre-chapter-3 save (chapter 2 just finished, no ch3/ranch/look) on Waterville: loads, no errors, opening plays,
//     after it the parts are there with 0 grapes; a pick and a drop then a save: ch2, relics(+ the trade's), story,
//     shellIds, rimeShellIds, completed byte-identical to what the opening's grant wrote
//  b. a part-4-era save at 'grapes' with no grapes key; grapes 9; grapes "abc"; grapes -3; step 'tame' with no tame part
//  c. a catch then a reload: the step is back at 'catch', the tips are kept, the save has no new top-level or ch3 keys
//  d. reef and Rime dives with a part-5 save: no chapter 3 file fetched, ch3 byte-identical after a save there
const L = require('./v3.js');
const B = require('../../../ch3b/part3/lib.js');
module.exports = async (page, h) => {
  if (!L.mobile) await page.setViewportSize({ width: 844, height: 390 });
  const fetched = [];
  page.on('request', (r) => fetched.push(r.url()));
  // ---- a ----
  const old = B.ch2Done();
  await B.goto(page, h, old, 'waterville');
  const before = await B.read(page);
  L.check('a: the chapter-2 save loads on Waterville (no ch3 yet)', before && !before.ch3 && before.ch2 && before.ch2.done, JSON.stringify(Object.keys(before || {})));
  // Dive in: the opening plays; tap through it
  await page.click('#start');
  let played = false;
  try { await B.waitStills(page, 30000); played = true; await B.tapTo(page, Infinity, 400); } catch (e) { console.log('stills', e.message); }
  await page.waitForTimeout(800);
  const a1 = await page.evaluate(() => ({ parts: Object.keys(window.__ch3?.parts || {}).filter((k) => window.__ch3.parts[k]), step: window.__ch3?.ch3.s.step, n: window.__ch3?.parts.grapes?.count, mode: window.__dive.G.mode }));
  L.check('a: the opening played, then the dive: grapes/stallion/sneak parts are in, 0 grapes', played && a1.parts.includes('grapes') && a1.parts.includes('sneak') && a1.parts.includes('stallion') && a1.n === 0, JSON.stringify(a1));
  const granted = await B.read(page);
  await L.setup(page);
  await page.evaluate(() => {
    const d = window.__dive, P = d.P, g = window.__ch3.parts.grapes;
    const c = g.clusters.find((x) => x.ripe);
    for (let k = 0; k < 15; k++) { P.pos.set(c.x, c.y + 0.6, c.z); P.vel.set(0, 0, 0); P.air = 30; d.step(1 / 30); }
    window.__ch3.ch3.setStep('catch'); g.set(3);
    const lip = g.lips[0][3];
    for (let k = 0; k < 4; k++) { P.pos.set(lip.x - lip.dx * 0.5, -0.4, lip.z - lip.dz * 0.5); P.vel.set(0, 0, 0); d.step(1 / 30); }
    g.drop(P); g.drop(P);
    for (let k = 0; k < 30; k++) d.step(1 / 30);
    d.save();
  });
  await page.waitForTimeout(300);
  const after = await B.read(page);
  const same = ['ch2', 'relics', 'story', 'shellIds', 'rimeShellIds', 'completed', 'score'].filter((k) => JSON.stringify(granted[k]) !== JSON.stringify(after[k]));
  L.check('a: picking and dropping left ch2, relics, story, shells, completed, score byte-identical', same.length === 0, same.join(','));
  const newTop = Object.keys(after).filter((k) => !(k in granted) && !['ch3', 'ranch', 'look', 'ch3paid', 'watervilleShellIds', 'counts', 'records', 'firstDepth', 'seen', 'outfit', 'bait', 'shells'].includes(k));
  L.check('a: no new top-level save keys from part 5', newTop.length === 0, newTop.join(','));
  L.check('a: ch3.grapes is the carried count (1 left after 3 - 2)', after.ch3 && after.ch3.grapes === 1, JSON.stringify(after.ch3));
  const ch3Keys = Object.keys(after.ch3 || {});
  const allowed = ['step', 'seenOpening', 'traded', 'talked', 'grapes', 'trust', 'snailsCarried', 'mended', 'helpedAbe', 'derbyWon', 'tries', 'done'];
  L.check('a: ch3 holds only the documented keys', ch3Keys.every((k) => allowed.includes(k)), ch3Keys.join(','));
  // ---- b ----
  const odd = [
    ['no grapes key', (() => { const s = L.seed('grapes'); delete s.ch3.grapes; return s; })(), 0, 'grapes'],
    ['grapes 9', L.seed('catch', { grapes: 9 }), 6, 'catch'],
    ['grapes "abc"', L.seed('catch', { grapes: 'abc' }), 0, 'catch'],
    ['grapes -3', L.seed('catch', { grapes: -3 }), 0, 'catch'],
    ['step tame, no tame part', L.seed('tame', { grapes: 2 }), 2, 'catch'],
  ];
  for (const [name, save, wantN, wantStep] of odd) {
    await L.gotoWV(page, h, save);
    await L.dive(page, 'snorkel');
    await page.evaluate(() => { for (let k = 0; k < 20; k++) window.__dive.step(1 / 30); });
    const r = await page.evaluate(() => ({ n: window.__ch3.parts.grapes.count, step: window.__ch3.ch3.s.step, pip: document.getElementById('ch3-pips').textContent.trim() }));
    L.check(`b: ${name}: loads, ${wantN} carried, step ${wantStep}`, r.n === wantN && r.step === wantStep, JSON.stringify(r));
  }
  // ---- c ----
  await L.gotoWV(page, h, L.seed('catch', { grapes: 4 }));
  await L.dive(page, 'snorkel');
  await L.setup(page);
  const c = await page.evaluate(() => {
    const d = window.__dive, P = d.P, Q = window.__q, V = Q.V, g = window.__ch3.parts.grapes, sn = window.__ch3.parts.sneak;
    const lip = g.lips[1][10];
    for (let k = 0; k < 4; k++) { P.pos.set(lip.x - lip.dx * 0.5, -0.4, lip.z - lip.dz * 0.5); P.vel.set(0, 0, 0); d.step(1 / 30); }
    g.drop(P); g.drop(P); g.drop(P);
    for (let k = 0; k < 4; k++) { P.pos.set(lip.x - lip.dx * 6, -0.35, lip.z - lip.dz * 6); d.step(1 / 30); }
    Q.run(16, () => sn.visit && sn.visit.state === 'graze');
    const hd = new V();
    Q.run(20, () => { const v = sn.visit; if (!v || v.state !== 'graze') return true; v.h.s.mouthAnchor.getWorldPosition(hd); Q.steer(new V(hd.x, -0.35, hd.z)); Q.mY = 0.4; return Q.lockShown(); });
    Q.tapA(); Q.run(0.8);
    const mid = window.__ch3.ch3.s.step;
    Q.run(3);
    d.save();
    return { caught: sn.caught, mid, step: window.__ch3.ch3.s.step, n: g.count };
  });
  await page.waitForTimeout(300);
  const sv = await B.read(page);
  L.check('c: caught, the step went to tame, and (no tame part yet) back to catch after the shake-off', c.caught === 1 && c.mid === 'tame' && c.step === 'catch', JSON.stringify(c));
  L.check('c: the save says catch, grapes 1, the creep tip kept', sv.ch3.step === 'catch' && sv.ch3.grapes === 1 && sv.ch3.talked.includes('tip-creep'), JSON.stringify(sv.ch3));
  await page.reload(); await L.ready(page); await page.waitForTimeout(300); await L.dive(page, 'snorkel');
  const c2 = await page.evaluate(() => ({ step: window.__ch3.ch3.s.step, n: window.__ch3.parts.grapes.count }));
  L.check('c: after a reload: catch, 1 grape', c2.step === 'catch' && c2.n === 1, JSON.stringify(c2));
  // ---- d ----
  const s5 = await B.read(page);
  for (const map of ['reef', 'rime']) {
    fetched.length = 0;
    await B.seed(page, h, s5, map); await page.goto(h.url); await B.ready(page); await page.waitForTimeout(400);
    await page.evaluate(() => window.__dive.startDive()); await page.waitForTimeout(300);
    await page.evaluate(() => { for (let k = 0; k < 60; k++) window.__dive.step(1 / 30); window.__dive.save(); });
    await page.waitForTimeout(300);
    const s = await B.read(page);
    const ch3files = fetched.filter((u) => /(chapter3|ch3story|talk|cowboys|grapes|stallions?|sneak|tame|ride|care|mend)\.js/.test(u));
    L.check(`d: ${map}: no chapter 3 file fetched; ch3 byte-identical after a dive and a save`, ch3files.length === 0 && JSON.stringify(s.ch3) === JSON.stringify(s5.ch3), ch3files.join(' ') + ' ' + (JSON.stringify(s.ch3) === JSON.stringify(s5.ch3)));
  }
  L.summary(h);
};
