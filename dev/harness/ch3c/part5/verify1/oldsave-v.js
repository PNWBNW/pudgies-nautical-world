// Old saves and the other maps: (1) a pre-chapter-3 save (chapter 2 just finished: no ch3, ranch, look, hat) on the
// reef and on the Rime: no part-5 file is ever fetched, a dive leaves the save's old keys byte-identical. (2) the same
// save on Waterville: loads, the herd and the clusters are there, the old keys stay byte-identical after picking grapes.
// (3) a save stopped mid-'tame' (no tame part) comes back at 'catch' with its trust. (4) reduced motion: no sway, no
// errors through a visit.
const L = require('./vlib.js');
const OLD = () => L.ch2Done();   // exactly a chapter-2-done save, as the shipped game writes it
const FILES = /(grapes|stallions?|sneak|chapter3|ch3story|talk|cowboys)\.js/;
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  const fetched = []; page.on('request', (r) => { const u = r.url(); if (FILES.test(u)) fetched.push(u.split('/').pop()); });
  const keys = ['ch2', 'relics', 'story', 'shellIds', 'rimeShellIds', 'completed', 'score'];
  const pick = (s) => JSON.stringify(keys.map((k) => s[k]));
  for (const map of ['reef', 'rime']) {
    fetched.length = 0;
    await L.goto(page, h, OLD(), map);
    const before = await L.read(page);
    await L.startDive(page, 'snorkel');
    await page.evaluate(() => { const d = window.__dive; for (let i = 0; i < 90; i++) d.step(1 / 30); d.save(); });
    const after = await L.read(page);
    L.check(`${map}: no chapter-3 file fetched`, fetched.length === 0, fetched.join(','));
    L.check(`${map}: old keys byte-identical after a dive`, pick(before) === pick(after), pick(after).slice(0, 200));
    L.check(`${map}: map is ${map}`, await page.evaluate(() => window.__dive.mapId) === map);
  }
  // Waterville with the old save
  await L.goto(page, h, OLD(), 'waterville');
  const b0 = await L.read(page);
  await L.dive(page, 'snorkel');
  await L.setup(page);
  const w = await page.evaluate(() => {
    const d = window.__dive, P = d.P, B = window.__v, g = B.parts.grapes, st = B.parts.stallion, sn = B.parts.sneak;
    const c = g.clusters.find((c) => c.ripe); for (let i = 0; i < 10; i++) { P.pos.set(c.x, c.y + 0.3, c.z); P.vel.set(0, 0, 0); B.tick(); }
    const W = g.patches[0]; for (let i = 0; i < 5; i++) { P.pos.set(W.x, -0.35, W.z); B.tick(); }
    d.save();
    return { parts: Object.keys(window.__ch3.parts), step: window.__ch3.ch3.s.step, n: g.count, word: window.__ch3.C.act.word, herd: st.wild.length, clusters: g.clusters.length, sneak: !!sn };
  });
  const b1 = await L.read(page);
  console.log(JSON.stringify(w));
  L.check('waterville, old save: grapes, stallion, sneak parts loaded; 7 wild; 24 clusters', ['grapes', 'stallion', 'sneak'].every((p) => w.parts.includes(p)) && w.herd === 7 && w.clusters === 24, JSON.stringify(w.parts));
  L.check('waterville, old save: picking works at any step, no DROP before the grapes step', w.n === 1 && w.word !== 'DROP', JSON.stringify(w));
  L.check('waterville, old save: old keys byte-identical after picking and saving', pick(b0) === pick(b1));
  L.check('waterville, old save: only the chapter-3 keys added', Object.keys(b1).filter((k) => !(k in b0)).every((k) => ['ch3', 'ranch', 'ch3paid', 'look', 'watervilleShellIds', 'map'].includes(k)), JSON.stringify(Object.keys(b1).filter((k) => !(k in b0))));
  // mid-tame save
  await L.gotoWV(page, h, L.seedV('tame', { trust: 0.4, grapes: 2 }));
  await L.dive(page, 'snorkel');
  const t = await page.evaluate(() => ({ step: window.__ch3.ch3.s.step, trust: window.__ch3.ch3.s.trust, grapes: window.__ch3.parts.grapes.count }));
  L.check("a mid-'tame' save resumes at 'catch' with its trust and grapes", t.step === 'catch' && t.trust === 0.4 && t.grapes === 2, JSON.stringify(t));
  // reduced motion
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await L.gotoWV(page, h, L.seedV('catch', { grapes: 3 }));
  await L.dive(page, 'snorkel');
  await L.setup(page);
  const rm = await page.evaluate(() => {
    const d = window.__dive, P = d.P, B = window.__v, g = B.parts.grapes, sn = B.parts.sneak, m = d.scene.getObjectByName('ch3-grapes');
    const W = g.patches[1]; const c = g.clusters.find((c) => c.flat === 1);
    for (let i = 0; i < 5; i++) { P.pos.set(c.x + 3, -0.35, c.z); B.tick(); }
    const a = Array.from(m.instanceMatrix.array.slice(0, 16)); B.idle(2); const b = Array.from(m.instanceMatrix.array.slice(0, 16));
    for (let i = 0; i < 5; i++) { P.pos.set(W.x, -0.35, W.z); B.tick(); }
    B.tap('b'); B.idle(0.3); B.tap('b'); B.idle(0.3);
    let T = 0, op = []; while (!(sn.visit && sn.visit.state === 'graze') && T < 20) { P.pos.set(W.x, -0.35, W.z); P.vel.set(0, 0, 0); B.tick(); T += 1 / 30; const s = d.scene.getObjectByName('ch3-shimmer'); if (s.visible) op.push(s.material.opacity); }
    let mono = true; for (let i = 1; i < op.length; i++) if (op[i] > op[i - 1] + 1e-6) mono = false;
    return { calm: window.__ch3.C.calm(), still: JSON.stringify(a) === JSON.stringify(b), shimmerMonotone: mono, shimmerFrames: op.length, graze: !!(sn.visit && sn.visit.state === 'graze') };
  });
  console.log(JSON.stringify(rm));
  L.check('reduced motion: grapes hold still, the shimmer fades without flicker, the visit still plays', rm.calm && rm.still && rm.shimmerMonotone && rm.shimmerFrames > 10 && rm.graze, JSON.stringify(rm));
  L.summary(h);
};
