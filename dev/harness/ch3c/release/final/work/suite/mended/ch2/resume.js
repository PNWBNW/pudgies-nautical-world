// (a mended copy: suite/README.md says why)  Chapter two survives a reload: plays (player controls only, as full.js) from a fresh save and reloads the page at three
// points, then dives in again and checks the chapter carries on where it was:
//   A. after the three clues      B. with two objects in the satchel      C. after a wrong try at the clam
// At each: ch2.s the same as before the reload (step, clues, met, held, placed, wrong, key, done), the save
// (localStorage 'deep-breath-v1'.ch2) the same, objects in the satchel not in the water and the rest with the pups,
// no Brinewick opening card again, the satchel pips (#ch2-pips, if the build has them) the same, the clam shut and empty.
//   cd scratchpad && GAME_ROOT=/home/user/ch2-merge node harness.js ch2/resume.js [--mobile]     (OUTFIT=scuba too)
const F = require('./flow.js');
const L = require('./lib.js');

async function snap(page) {
  return page.evaluate(() => {
    const C = window.__c2, m = C.mods();
    let saved = null; try { saved = JSON.parse(localStorage.getItem('deep-breath-v1')).ch2 || null; } catch (_) {}
    const objs = m.pups ? m.pups.objects.map((o) => ({ id: o.id, state: o.state })) : null;
    const pips = document.querySelectorAll('#ch2-pips .on, #ch2-pips [class~="on"]').length;
    const hasPips = !!document.getElementById('ch2-pips');
    const card = document.getElementById('story'), cardUp = card && !card.classList.contains('hidden') ? document.getElementById('story-title').textContent : null;
    return { s: C.state(), saved, objs, pips: hasPips ? pips : null, card: cardUp, clam: m.clam ? { open: !!m.clam.open, phase: m.clam.phase || null } : null };
  });
}
const keyOf = (s) => JSON.stringify({ step: s.step, clues: [...s.clues].sort(), met: s.met, held: [...s.held].sort(), placed: s.placed, wrong: s.wrong, key: s.key, done: s.done });

module.exports = async (page, h) => {
  const ctx = F.makeCtx(page, h);
  const maxT = +(process.env.MAXT || 900);
  const results = [];
  ctx.minAir = { v: 1e9, at: '' };
  const reload = async (label) => {
    console.log(`\n== reload ${label}`);
    await page.evaluate(() => window.__c2.wait(0.5));   // (let the last change save)
    const pre = await page.evaluate(() => ({ minAir: window.__c2.minAir, at: window.__c2.minAirAt }));
    if (pre.minAir < ctx.minAir.v) ctx.minAir = { v: pre.minAir, at: pre.at };
    const before = await snap(page);
    if (!before.saved) ctx.fail(label + ': nothing saved before the reload');
    else if (keyOf(before.saved) !== keyOf(before.s)) ctx.fail(label + ': the save differs from the state before the reload ' + keyOf(before.saved) + ' vs ' + keyOf(before.s));
    await ctx.shot('resume-' + label + '-before');
    // review: the game runs on during the screenshot (a scattered object can drift into the penguin and be won): take
    // the state and the save once more in one go, right before the reload, and compare the reloaded game with that
    const last = await page.evaluate(() => { let sv = null; try { sv = JSON.parse(localStorage.getItem('deep-breath-v1')).ch2 || null; } catch (_) {} return { s: window.__c2.state(), saved: sv, pips: document.getElementById('ch2-pips') ? document.querySelectorAll('#ch2-pips .on, #ch2-pips [class~="on"]').length : null }; });
    if (keyOf(last.s) !== keyOf(before.s)) { console.log(`   (the game ran on before the reload: ${keyOf(before.s)} -> ${keyOf(last.s)})`); before.s = last.s; before.pips = last.pips; }
    if (!last.saved || keyOf(last.saved) !== keyOf(last.s)) ctx.fail(label + ': the save differs from the state at the reload ' + (last.saved && keyOf(last.saved)) + ' vs ' + keyOf(last.s));
    const w0 = Date.now();
    await page.reload();
    await page.waitForFunction(() => window.__dive, null, { timeout: 90000 });
    await page.waitForTimeout(800);
    await F.open(ctx, { navigate: false });
    await page.waitForTimeout(400);
    const after = await snap(page);
    await ctx.shot('resume-' + label + '-after');
    const r = { label, before: keyOf(before.s), after: keyOf(after.s), objsBefore: before.objs && before.objs.map((o) => o.id + ':' + o.state).join(' '), objsAfter: after.objs && after.objs.map((o) => o.id + ':' + o.state).join(' '), pips: [before.pips, after.pips], card: after.card, clam: after.clam, wall: +((Date.now() - w0) / 1000).toFixed(1) };
    console.log('   ' + JSON.stringify(r));
    if (r.before !== r.after) ctx.fail(`${label}: state changed over the reload: ${r.before} -> ${r.after}`);
    if (after.objs) {
      for (const id of after.s.held) { const o = after.objs.find((x) => x.id === id); if (o && o.state !== 'won') ctx.fail(`${label}: ${id} is in the satchel but also in the water (${o.state})`); }
      for (const id of ['compass', 'tooth', 'horn', 'lens'].filter((x) => !after.s.held.includes(x))) { const o = after.objs.find((x) => x.id === id); if (!o || o.state === 'won') ctx.fail(`${label}: ${id} should be with the pups, is ${o ? o.state : 'missing'}`); }
    }
    if (after.card && /brinewick reads/i.test(after.card)) ctx.fail(label + ': the opening card came back: ' + after.card);
    if (before.pips !== null && before.pips !== after.pips) ctx.fail(`${label}: satchel pips ${before.pips} -> ${after.pips}`);
    if (after.clam && (after.clam.open || after.s.placed.length)) ctx.fail(label + ': the clam is not shut and empty ' + JSON.stringify(after.clam));
    if (after.card) await L.readCard(page);
    results.push(r);
    return r;
  };

  try { await F.open(ctx); } catch (e) { ctx.fail('open: ' + e.message); return; }
  await F.opening(ctx);
  await F.clues(ctx);
  await reload('A-after-clues');
  const p = await F.pups(ctx, { target: 2, label: 'resume-two', maxT });
  if (p) await reload('B-two-objects');
  if (p) await F.pups(ctx, { target: 4, label: 'resume-four', maxT });
  const w = p ? await F.wrongTry(ctx, { breathe: false }) : null;   // (reload right after the snap: no swim past the scattered objects first)
  if (w && w.after) {
    await reload('C-after-wrong');
    // and it plays on from there: the pups still have all four to win back
    const held = (await ctx.s()).held.length;
    const again = await F.pups(ctx, { target: held + 1, label: 'resume-after-wrong', maxT: 300 });
    if (again && again.held.length <= held) ctx.fail('C: could not win anything back after the reload');
  }
  const S = await F.summary(ctx);
  if (S.minAir < ctx.minAir.v) ctx.minAir = { v: S.minAir, at: S.minAirAt };
  if (ctx.minAir.v <= 0) ctx.fail('breath hit 0 (' + ctx.minAir.at + ')');
  if (S.errors) ctx.fail('page errors: ' + S.errorList.join(' | '));
  console.log('\n================ CHAPTER TWO RESUME (' + ctx.outfit + (ctx.strict ? ', strict' : ', dry run') + ') ================');
  for (const r of results) console.log(`  ${r.label}: ${r.before === r.after ? 'same' : 'CHANGED'} ${r.after} | objects ${r.objsAfter} | pips ${r.pips} | clam ${JSON.stringify(r.clam)} | card ${r.card} | reload+dive ${r.wall} s`);
  console.log('min air', +ctx.minAir.v.toFixed(2), ctx.minAir.at, '| errors', S.errors);
  if (ctx.skips.length) console.log('SKIPPED (module missing in this copy):', [...new Set(ctx.skips)].join(', '));
  console.log(ctx.fails.length ? 'FAILED: ' + ctx.fails.length + ' — ' + ctx.fails.join(' | ') : 'ALL PASS' + (ctx.skips.length ? ' (with skips)' : ''));
};
