// verify2: saves and old saves around part 5.
//  1. a pre-chapter-3 save (chapter 2 done, no ch3/ranch/look keys) loads on the reef title with no errors, and its
//     chapter 1/2 keys come back byte-identical after a reef dive and a save
//  2. part-4-era ch3 saves (step grapes, no 'grapes' key; odd values: "7", -3, 99, null, 2.6) load at Waterville with
//     no errors; the carried count is clamped 0..6; the pip shows it
//  3. picking grapes and a catch on Waterville: the save gains no new keys (top level, ch3), ch2/relics/story
//     byte-identical; the carried count survives a reload; a reload at step 'tame' (no tame part yet) is back at 'catch'
const L = require('./vlib.js');
const B = require('../../../ch3b/part3/lib.js');
module.exports = async (page, h) => {
  if (!process.argv.includes('--mobile')) await page.setViewportSize({ width: 844, height: 390 });
  const errs0 = () => h.log.filter((l) => l.startsWith('[pageerror]') || l.startsWith('[error]')).length;
  // ---- 1 ----
  const old = B.ch2Done();
  delete old.ch3; delete old.ranch; delete old.look;
  await B.goto(page, h, old, 'reef');
  const t1 = await page.evaluate(() => ({ map: window.__dive.mapId, title: !document.getElementById('start')?.classList.contains('hidden') }));
  await B.startDive(page, 'snorkel');
  await page.evaluate(() => { const d = window.__dive; for (let i = 0; i < 60; i++) d.step(1 / 30); d.save?.(); });
  const r1 = await B.read(page);
  const keep = ['story', 'ch2', 'relics', 'shellIds', 'rimeShellIds'];
  const same1 = keep.filter((k) => JSON.stringify(old[k]) !== JSON.stringify(r1[k]));
  L.check('pre-chapter-3 save: the reef loads, dives and saves; chapter 1 and 2 keys unchanged', t1.map === 'reef' && same1.length === 0 && errs0() === 0, JSON.stringify({ t1, changed: same1 }));
  // ---- 2 ----
  const odd = [undefined, '7', -3, 99, null, 2.6, 'abc'];
  const got = [];
  for (const gv of odd) {
    const s = L.seed('grapes'); if (gv === undefined) delete s.ch3.grapes; else s.ch3.grapes = gv;
    await L.gotoWV(page, h, s);
    await L.dive(page, 'snorkel');
    const r = await page.evaluate(() => { const d = window.__dive; for (let i = 0; i < 10; i++) d.step(1 / 30); const g = window.__ch3.parts.grapes, pip = document.getElementById('ch3-pips'); return { count: g.count, step: window.__ch3.ch3.s.step, pip: pip && !pip.classList.contains('hidden') ? pip.textContent : null }; });
    got.push({ gv: gv === undefined ? 'missing' : gv, ...r });
  }
  console.log(JSON.stringify(got));
  const exp = { missing: 0, 7: 6, '-3': 0, 99: 6, null: 0, 2.6: 3, abc: 0 };
  L.check('odd grape counts load clamped to 0..6, the pip shows the count (hidden at 0)', got.every((g) => g.count === exp[String(g.gv)] && (g.count === 0 ? g.pip === null : g.pip === String(g.count))) && errs0() === 0, JSON.stringify(got));
  L.check('2+ carried at step grapes moves on to catch on load', got.filter((g) => g.count >= 2).every((g) => g.step === 'catch'), JSON.stringify(got.map((g) => [g.gv, g.step])));
  // ---- 3 ----
  const base = L.seed('grapes');
  await L.gotoWV(page, h, base);
  await L.dive(page, 'snorkel');
  await L.setup(page);
  const before = await B.read(page);
  await page.evaluate(() => {
    const d = window.__dive, P = d.P, v = window.__v, g = window.__ch3.parts.grapes;
    const cs = g.clusters.filter((c) => c.ripe).slice(0, 4);
    for (const c of cs) for (let k = 0; k < 4; k++) { P.pos.set(c.x, c.y + 0.25, c.z); P.vel.set(0, 0, 0); P.air = 30; d.step(1 / 30); }
    d.save?.();
  });
  const mid = await B.read(page);
  await page.reload(); await B.ready(page); await page.waitForTimeout(300);
  await L.dive(page, 'snorkel');
  const after = await page.evaluate(() => { const d = window.__dive; for (let i = 0; i < 5; i++) d.step(1 / 30); return { count: window.__ch3.parts.grapes.count, step: window.__ch3.ch3.s.step }; });
  const keysB = Object.keys(before).sort().join(','), keysM = Object.keys(mid).sort().join(',');
  const ck = Object.keys(mid.ch3).filter((k) => !(k in before.ch3));
  const changed = ['story', 'ch2', 'relics', 'ranch', 'look', 'shellIds', 'rimeShellIds'].filter((k) => JSON.stringify(before[k]) !== JSON.stringify(mid[k]));
  L.check('picking: no new save keys (top level or ch3); ch1/ch2/relics/ranch/look unchanged', keysB === keysM && ck.length === 0 && changed.length === 0, JSON.stringify({ keysB, keysM, ck, changed }));
  L.check('picked 4 -> saved as ch3.grapes 4, step catch, both survive a reload', mid.ch3.grapes === 4 && mid.ch3.step === 'catch' && after.count === 4 && after.step === 'catch', JSON.stringify({ saved: mid.ch3.grapes, step: mid.ch3.step, after }));
  // a reload at 'tame'
  await L.gotoWV(page, h, L.seed('tame', { grapes: 1 }));
  await L.dive(page, 'snorkel');
  const tm = await page.evaluate(() => { const d = window.__dive; for (let i = 0; i < 5; i++) d.step(1 / 30); return { step: window.__ch3.ch3.s.step, q: null }; });
  L.check('a reload at step tame (no tame part yet) is back at catch', tm.step === 'catch', JSON.stringify(tm));
  L.summary(h);
};
