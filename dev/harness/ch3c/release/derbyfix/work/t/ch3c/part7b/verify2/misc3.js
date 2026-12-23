// verify2, my own: (4) grapes.inPatch allocates nothing (its result is one reused object; heap sampled over 400k calls
// against a copy of the old allocating version run the same way); (5) the bubble-ring toast's words; (6) the guide shows
// only on mending day with pieces left, and under reduced motion the floats never move; nothing new in the save.
const L = require('../lib.js');
module.exports = async (page, h) => {
  const mobile = process.argv.includes('--mobile');
  // ---- (4) inPatch ----
  await L.gotoWV(page, h, L.seed5('catch', { grapes: 0 }));
  await L.dive(page, 'snorkel'); await L.setup(page);
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('HeapProfiler.enable');
  const sample = async (fn) => {
    await cdp.send('HeapProfiler.collectGarbage');
    await cdp.send('HeapProfiler.startSampling', { samplingInterval: 256 });
    await page.evaluate(fn);
    const { profile } = await cdp.send('HeapProfiler.stopSampling');
    let bytes = 0; const walk = (n) => { bytes += n.selfSize; n.children.forEach(walk); }; walk(profile.head);
    return bytes;
  };
  const same = await page.evaluate(() => {
    const g = window.__ch3.parts.grapes, a = g.inPatch(0, 0), b = g.inPatch(30, -40);
    return { same: a === b, keys: Object.keys(a).sort().join(','), i: a.i, null: g.inPatch(1e6, 1e6) === null };
  });
  const base = await sample(() => { let s = 0; for (let k = 0; k < 400000; k++) s += k % 7; window.__s0 = s; });
  const newB = await sample(() => { const g = window.__ch3.parts.grapes; let s = 0; (function __run() { for (let k = 0; k < 400000; k++) { const r = g.inPatch((k % 200) - 100, ((k * 7) % 200) - 100); if (r) { s += r.edge; if (k % 1000 === 0) window.__last = r; } } })(); window.__s = s; });
  const oldB = await sample(() => {
    const g = window.__ch3.parts.grapes, W = window.__ch3.C.L.weeds || [];
    const patches = W.map((w) => ({ ...w, cs: Math.cos(w.yaw), sn: Math.sin(w.yaw) }));
    function __old(x, z) { let best = -1, bq = Infinity, be = Infinity; for (let i = 0; i < patches.length; i++) { const w = patches[i], dx = x - w.x, dz = z - w.z; const u = (dx * w.cs - dz * w.sn) / (w.w / 2), v = (dx * w.sn + dz * w.cs) / (w.h / 2), qq = Math.hypot(u, v); const edge = qq <= 1 ? 0 : (qq - 1) * (Math.hypot(dx, dz) / qq); if (edge < be || (edge === be && qq < bq)) { best = i; bq = qq; be = edge; } } return best < 0 ? null : { i: best, q: bq, edge: be }; }
    const keep = []; let s = 0; for (let k = 0; k < 400000; k++) { const r = __old((k % 200) - 100, ((k * 7) % 200) - 100); if (r) { s += r.edge; if (k % 1000 === 0) keep.push(r); } } window.__s2 = s; window.__keep = keep;
  });
  // same answers as the old code
  const agree = await page.evaluate(() => {
    const g = window.__ch3.parts.grapes, W = window.__ch3.C.L.weeds || [];
    const patches = W.map((w) => ({ ...w, cs: Math.cos(w.yaw), sn: Math.sin(w.yaw) }));
    const old = (x, z) => { let best = -1, bq = Infinity, be = Infinity; for (let i = 0; i < patches.length; i++) { const w = patches[i], dx = x - w.x, dz = z - w.z; const u = (dx * w.cs - dz * w.sn) / (w.w / 2), v = (dx * w.sn + dz * w.cs) / (w.h / 2), qq = Math.hypot(u, v); const edge = qq <= 1 ? 0 : (qq - 1) * (Math.hypot(dx, dz) / qq); if (edge < be || (edge === be && qq < bq)) { best = i; bq = qq; be = edge; } } return best < 0 ? null : { i: best, q: bq, edge: be }; };
    let bad = 0; for (let k = 0; k < 5000; k++) { const x = Math.sin(k) * 150, z = Math.cos(k * 1.3) * 150, a = old(x, z), b = g.inPatch(x, z); if (!a !== !b || (a && (a.i !== b.i || Math.abs(a.q - b.q) > 1e-9 || Math.abs(a.edge - b.edge) > 1e-9))) bad++; }
    return bad;
  });
  console.log(JSON.stringify({ same, base, newB, oldB, agree }));
  L.check(`inPatch returns one reused object (${same.keys})`, same.same);
  console.log(`INFO heap sampling (noisy: frames run round it): baseline ${base} B, new ${newB} B, old ${oldB} B`);
  const gsrc = require('fs').readFileSync('/home/user/ch3-build/js/grapes.js', 'utf8'), fsrc = gsrc.slice(gsrc.indexOf('function inPatch'), gsrc.indexOf('function zone'));
  const allocs = fsrc.replace(/\/\/.*$/gm, '').match(/new |\{ *[a-z]+:|[=(,:] *\[|=>|hypot|function [a-z]+\(.*\)[^]*function /gi) || [];
  L.check(`inPatch's body has nothing that allocates (no new, object or array literal, closure; ${allocs.join(' ') || 'none'})`, allocs.length === 0, fsrc.slice(0, 80));
  L.check(`inPatch gives the old code's answers (${agree} differ in 5000)`, agree === 0);
  // ---- (5) the toast words (in the shipped file) and never the old ones ----
  const src = require('fs').readFileSync('/home/user/ch3-build/js/sneak.js', 'utf8');
  L.check('the bubble toast reads "Your bubbles made it jump."', src.includes("'Your bubbles made it jump. <small>It will be back soon.</small>'") && !src.includes('The ring made it jump'));
  // ---- (6) when the guide shows ----
  const vis = async () => page.evaluate(() => { const B = window.__b, m = window.__ch3.parts.mend; window.__ch3.parts.story.hide?.(); B.bot = true; B.thr = 0; for (let i = 0; i < 60; i++) B.tick(); B.bot = false; const mm = m.meshes; return { beacon: mm.beacon.visible, floats: mm.floats.visible, n: m.route.length, op: +mm.beacon.material.opacity.toFixed(2), on: m.state().on, mended: m.state().mended }; });
  const rows = {};
  await L.gotoWV(page, h, L.seed7()); await L.dive(page, 'snorkel'); await L.setup(page); rows.mend = await vis();
  const saveKeys0 = await page.evaluate(() => JSON.stringify(Object.keys(JSON.parse(localStorage.getItem('deep-breath-v1')).ch3 || {}).sort()));
  // all five set: it fades
  rows.allSet = await page.evaluate(() => { const B = window.__b, m = window.__ch3.parts.mend; for (let k = 0; k < 5; k++) { m.pickNow(); m.plantNow(); } B.bot = true; for (let i = 0; i < 90; i++) B.tick(); B.bot = false; const mm = m.meshes; return { beacon: mm.beacon.visible, floats: mm.floats.visible, ring: m.state().ring }; });
  await L.gotoWV(page, h, L.seed6('tame', { talked: ['hello', 'hattie', 'dusty', 'saddled'] }, L.STAL('Clover', 'coral', 1))); await L.dive(page, 'snorkel'); await L.setup(page); rows.tame = await vis();
  await L.gotoWV(page, h, L.seed6('derby', { talked: L.TALKED7.slice(), mended: 5 }, L.STAL('Clover', 'coral', 1))); await L.dive(page, 'snorkel'); await L.setup(page); rows.derby = await vis();
  await L.gotoWV(page, h, L.seed5('catch', { grapes: 0 })); await L.dive(page, 'snorkel'); await L.setup(page); rows.catch = await vis();
  console.log(JSON.stringify(rows));
  L.check(`mending day: beacon and ${rows.mend.n} floats show`, rows.mend.beacon && rows.mend.floats && rows.mend.n >= 4);
  L.check('once the five pieces are set, the guide goes', !rows.allSet.beacon && !rows.allSet.floats, JSON.stringify(rows.allSet));
  for (const k of ['tame', 'derby', 'catch']) L.check(`at '${k}': no guide`, !rows[k].beacon && !rows[k].floats);
  const saveKeys1 = await page.evaluate(() => JSON.stringify(Object.keys(JSON.parse(localStorage.getItem('deep-breath-v1')).ch3 || {}).sort()));
  console.log('save keys', saveKeys0, saveKeys1);
  // reduced motion: the floats hold still
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await L.gotoWV(page, h, L.seed7()); await L.dive(page, 'snorkel'); await L.setup(page);
  const still = await page.evaluate(() => { const B = window.__b, m = window.__ch3.parts.mend, f = m.meshes.floats, M = new (window.__dive.camera.matrix.constructor)(); B.bot = true; for (let i = 0; i < 30; i++) B.tick(); const take = () => { const o = []; for (let i = 0; i < f.count; i++) { f.getMatrixAt(i, M); o.push(...M.elements.map((v) => +v.toFixed(5))); } return o.join(','); }; const a = take(); for (let i = 0; i < 90; i++) B.tick(); const b = take(); B.bot = false; return { same: a === b, calm: window.__ch3.C.calm?.() }; });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await L.gotoWV(page, h, L.seed7()); await L.dive(page, 'snorkel'); await L.setup(page);
  const moves = await page.evaluate(() => { const B = window.__b, m = window.__ch3.parts.mend, f = m.meshes.floats, M = new (window.__dive.camera.matrix.constructor)(); B.bot = true; for (let i = 0; i < 30; i++) B.tick(); const take = () => { const o = []; for (let i = 0; i < f.count; i++) { f.getMatrixAt(i, M); o.push(...M.elements.map((v) => +v.toFixed(5))); } return o.join(','); }; const a = take(); for (let i = 0; i < 20; i++) B.tick(); const b = take(); B.bot = false; return { same: a === b }; });
  console.log(JSON.stringify({ still, moves }));
  L.check(`reduced motion: the floats hold still (calm ${still.calm})`, still.same);
  L.check('full motion: the floats bob', !moves.same);
  L.summary(h);
};
