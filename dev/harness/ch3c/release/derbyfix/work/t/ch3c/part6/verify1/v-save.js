// Ranch state saves and reloads; saves stay rare; old saves load; the bytes chapters 1 and 2 own don't move; the reef and
// the Rime Coast never fetch a part-6 file.
// node harness.js ch3c/part6/verify1/v-save.js [--mobile]
const L = require('./vlib.js');
module.exports = async (page, h) => {
  if (!process.argv.includes('--mobile')) await page.setViewportSize({ width: 844, height: 390 });
  const fetched = []; page.on('request', (r) => { const u = r.url(); if (/\/js\/(tame|ride|care|ch3cam)\.js/.test(u)) fetched.push(u.replace(/.*\/js\//, '')); });
  // 1. rideback: it waits by you at the spawn; hop on works
  const base = L.seed6('rideback', { talked: ['hello', 'hattie', 'dusty', 'tip-tame'], trust: 1 }, L.STAL('Marble', 'mint', 0.42));
  await L.gotoWV(page, h, base);
  await L.dive(page, 'snorkel'); await L.setup(page); await L.run(page, L.installThumbs);
  const a = await page.evaluate(() => { const c = window.__ch3, R = c.parts.ride, d = window.__dive, P = d.P, B = window.__b; for (let i = 0; i < 20; i++) B.tick(); return { mode: R.mode, vis: R.h.visible, coat: R.h.coat, e: R.energy, dist: +Math.hypot(R.h.pos.x - P.pos.x, R.h.pos.z - P.pos.z).toFixed(1), pill: !document.getElementById('ch3-mount').classList.contains('hidden'), tack: R.h.tack }; });
  console.log('rideback load', JSON.stringify(a));
  L.check('rideback: it waits by you, its coat, no tack, fresh (a new dive)', a.mode === 'near' && a.vis && a.coat === 'mint' && a.dist < 8 && a.e === 1 && !a.tack, JSON.stringify(a));
  L.check('rideback: the Hop on pill shows near it', a.pill);
  // 2. saves stay rare while riding 60 s (gallops included); the energy is written on hop off
  const b = await page.evaluate(() => {
    const c = window.__ch3, R = c.parts.ride, d = window.__dive, B = window.__b, T = window.__T, st = d.input.state;
    let n = 0; const si = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (k === 'deep-breath-v1') n++; return si.call(this, k, v); };
    R.toggle(); for (let i = 0; i < 30; i++) B.tick();
    T.on = true; T.my = 1; const n0 = n;
    for (let i = 0; i < 30 * 60; i++) { T.lx = Math.sin(i / 70) * 0.6; if (i % 150 === 0) st.a.pressed = true; B.tick(); }
    T.on = false; T.my = 0; T.lx = 0;
    const during = n - n0, e = R.energy;
    R.toggle(); for (let i = 0; i < 5; i++) B.tick();
    const saved = JSON.parse(localStorage.getItem('deep-breath-v1'));
    Storage.prototype.setItem = si;
    return { during, e: +e.toFixed(3), savedE: saved.ranch.stallion.energy, keys: Object.keys(saved.ranch.stallion), step: saved.ch3.step };
  });
  console.log('riding 60 s', JSON.stringify(b));
  L.check('riding 60 s: at most 5 saves (every 15 s at most)', b.during <= 5, b.during);
  L.check('hop off writes the energy (to 3 places)', Math.abs(b.savedE - b.e) < 0.002 && b.e < 1, `${b.savedE} vs ${b.e}`);
  L.check('ranch.stallion is exactly { name, coat, energy }', JSON.stringify(b.keys) === '["name","coat","energy"]', JSON.stringify(b.keys));
  // 3. reload: a new dive starts it fresh (energy 1), still waiting by you in rideback
  const sv = await L.read(page);
  await L.gotoWV(page, h, sv); await L.dive(page, 'snorkel'); await L.setup(page);
  const c3 = await page.evaluate(() => { const c = window.__ch3, R = c.parts.ride; window.__b.tick(); return { e: R.energy, mode: R.mode, name: c.ch3.ranch.stallion.name }; });
  L.check('reload: a new dive starts the stallion fresh', c3.e === 1 && c3.mode === 'near' && c3.name === 'Marble', JSON.stringify(c3));
  // 4. care, mid-way (fed already): it is in its stall, FEED is done, BRUSH is offered, one tick on
  await L.gotoWV(page, h, L.seed6('care', { talked: ['hello', 'hattie', 'dusty', 'tip-care', 'fed'] }, L.STAL('Marble', 'mint', 1)));
  await L.dive(page, 'snorkel'); await L.setup(page);
  const d4 = await page.evaluate(() => { const c = window.__ch3, p = c.parts, d = window.__dive, P = d.P, J = p.care.jobPoint; for (let i = 0; i < 20; i++) { P.pos.copy(J); P.vel.set(0, 0, 0); d.step(1 / 30); } return { mode: p.ride.mode, done: { ...p.care.done }, word: c.C.act.word, ticks: document.querySelectorAll('#ch3-ticks i.on').length }; });
  L.check('care resumes mid-way: in its stall, fed kept, BRUSH next, one tick', d4.mode === 'stall' && d4.done.feed && !d4.done.brush && d4.word === 'BRUSH' && d4.ticks === 1, JSON.stringify(d4));
  // 5. mend: in corral #1, tack on; the hand-edited cases
  await L.gotoWV(page, h, L.seed6('mend', { talked: ['hello', 'hattie', 'dusty', 'fed', 'brushed', 'bedded', 'saddled'] }, L.STAL('Marble', 'mint', 1)));
  await L.dive(page, 'snorkel'); await L.setup(page);
  const e5 = await page.evaluate(() => { const c = window.__ch3, R = c.parts.ride, cr = c.C.L.corrals.find((k) => k.id === 1); window.__b.tick(); return { mode: R.mode, tack: R.h.tack, d: +Math.hypot(R.h.pos.x - cr.x, R.h.pos.z - cr.z).toFixed(1) }; });
  L.check('mend: resting in corral #1 with its tack', e5.mode === 'corral' && e5.tack && e5.d < 6, JSON.stringify(e5));
  await L.gotoWV(page, h, L.seed6('care', {}, null));
  await L.dive(page, 'snorkel');
  const f5 = await page.evaluate(() => window.__ch3.ch3.s.step);
  L.check('a hand-edited step past the catch with no stallion falls back to catch', f5 === 'catch', f5);
  await L.gotoWV(page, h, L.seed6('tame', { trust: 0.3 }));
  await L.dive(page, 'snorkel');
  const g5 = await page.evaluate(() => ({ step: window.__ch3.ch3.s.step, trust: window.__ch3.ch3.s.trust, busy: window.__ch3.parts.tame.busy }));
  L.check('a reload mid-taming: back to the catch, the trust kept', g5.step === 'catch' && g5.trust === 0.3 && !g5.busy, JSON.stringify(g5));
  // 6. an old save (chapter 2 done, never on Waterville): loads on Waterville, nothing of part 6 shows or is written
  const old = L.ch2Done();
  const oldRaw = JSON.stringify(old);
  await L.goto(page, h, old, 'waterville');
  await L.startDive(page, 'snorkel');
  const o6 = await page.evaluate(() => { const c = window.__ch3, p = c.parts; for (let i = 0; i < 30; i++) window.__dive.step(1 / 30); return { parts: ['tame', 'ride', 'care'].map((k) => !!p[k]), step: c.ch3.s.step, ride: p.ride.mode, vis: p.ride.h?.visible, pill: !document.getElementById('ch3-mount').classList.contains('hidden'), shoes: !document.getElementById('ch3-shoes').classList.contains('hidden'), ticks: !document.getElementById('ch3-ticks').classList.contains('hidden'), arc: !document.getElementById('ch3-tame').classList.contains('hidden'), beds: window.__dive.scene.children.filter((m) => m.name === 'ch3-bed' && m.visible).length }; });
  const after = await L.read(page);
  console.log('old save', JSON.stringify(o6));
  L.check('old ch2-done save: loads on Waterville, parts up, nothing of part 6 shows', o6.parts.every(Boolean) && o6.ride === null && !o6.vis && !o6.pill && !o6.shoes && !o6.ticks && !o6.arc && o6.beds === 0, JSON.stringify(o6));
  const same = ['ch2', 'relics', 'story', 'shellIds', 'rimeShellIds', 'completed'].filter((k) => JSON.stringify(after[k]) !== JSON.stringify(old[k]));
  L.check('chapter 1 and 2 bytes unchanged by a Waterville dive', same.length === 0, same.join(','));
  L.check('no ranch written for an old save that never caught one', !after.ranch || after.ranch.stallion === null, JSON.stringify(after.ranch));
  // 7. the reef and the Rime Coast never fetch a part-6 file
  fetched.length = 0;
  await L.goto(page, h, old, 'reef'); await L.startDive(page, 'snorkel'); await page.waitForTimeout(800);
  await L.goto(page, h, old, 'rime'); await L.startDive(page, 'snorkel'); await page.waitForTimeout(800);
  L.check('reef and Rime: no tame/ride/care/ch3cam fetched', fetched.length === 0, fetched.join(','));
  L.summary(h);
};
