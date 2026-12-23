// (a mended copy: suite/README.md says why)  Chapter two, start to finish, played with the player's controls only (see lib.js for what that means and what the
// build must expose). From a fresh save with chapter one done, on the snorkel (OUTFIT=scuba for the scuba suit):
//   Brinewick's opening card (every page) -> the three clue carvings -> the pups: win all four (two-dash catches, and
//   intercept tries on thrown objects) -> the clam: a WRONG order once (scatter: held empty, wrong 1, objects back with
//   the pups) -> win them back -> the right order (compass, tooth, horn, lens) -> the key -> the key card -> the ending.
// Breathes by route planning (open sky, bubble springs, vents, air pockets: whichever is nearest). Asserts breath never
// hits 0, nobody is floated up, the outfit never changes, no page errors. Prints in-game time per milestone, min air,
// wins (how each was won), intercept tries, fumbles seen, and the screenshots (ch2/shots/).
//   cd scratchpad && GAME_ROOT=/home/user/ch2-merge node harness.js ch2/full.js [--mobile]
// Dry runs on a team's copy (missing modules are SKIPs there, FAILs on the integrated build or with STRICT=1).
// MAXT=<s> caps each pups chase (default 900 in-game seconds).
const F = require('./flow.js');

module.exports = async (page, h) => {
  const ctx = F.makeCtx(page, h);
  const maxT = +(process.env.MAXT || 900);
  const w0 = Date.now();
  let m;
  try { m = await ctx.step('open the Rime Coast (fresh save, chapter one done)', () => F.open(ctx)); }
  catch (e) { ctx.fail('open: ' + e.message); return; }
  await ctx.step("Brinewick's opening card", () => F.opening(ctx));
  const clues = await ctx.step('the three clues', () => F.clues(ctx));
  const p1 = await ctx.step('the pups: all four', () => F.pups(ctx, { target: 4, label: 'pups-all-four', maxT }));
  const wrong = await ctx.step('the clam: a wrong order', () => F.wrongTry(ctx));
  let p2 = null;
  if (wrong && wrong.after) p2 = await ctx.step('the pups: win them back', () => F.pups(ctx, { target: 4, label: 'pups-again', maxT }));
  const right = await ctx.step('the clam: the right order, the key, the ending', () => F.rightTry(ctx));

  const S = await F.summary(ctx);
  // the checks over the whole run
  if (S.minAir <= 0) ctx.fail('breath hit 0 (' + S.minAirAt + ')');
  if (S.floats) ctx.fail('floated up for ' + S.floats + ' frames');
  if (S.outfitBad) ctx.fail('outfit was not ' + ctx.outfit + ' for ' + S.outfitBad + ' frames');
  if (S.errors) ctx.fail('page errors: ' + S.errorList.join(' | '));
  const wins = [...((p1 && p1.wins) || []), ...((p2 && p2.wins) || [])];
  const how = wins.reduce((a, w) => ((a[w.how] = (a[w.how] || 0) + 1), a), {});
  if (p1) {
    if (!wins.some((w) => w.how === 'two-dash')) ctx.warn('no win was a two-dash catch (by observation): ' + JSON.stringify(how));
    if (!S.stats || S.stats.passes === undefined) ctx.need('pups that throw (pups.stats: the stub pups never throw, so no intercept try)', false);
    else if (!S.watch.interceptTries) ctx.fail('never tried a mid-throw intercept');
  }

  console.log('\n================ CHAPTER TWO PLAYTHROUGH (' + ctx.outfit + (ctx.strict ? ', strict' : ', dry run') + ') ================');
  console.log('modules', JSON.stringify(m));
  for (const s of ctx.steps) console.log(`  ${String(s.game).padStart(6)} s game  ${String(s.wall).padStart(6)} s wall   ${s.name}`);
  console.log(`total in-game time ${S.gameTime} s (bot-driven ${S.botTime} s), wall ${((Date.now() - w0) / 1000).toFixed(0)} s`);
  console.log(`min air ${S.minAir} s of ${ctx.outfit === 'scuba' ? 300 : 30} (${S.minAirAt}); floats ${S.floats}; stings ${S.stings}; frames in rock ${S.inRock}; dashes ${S.dashes}`);
  console.log(`wins ${wins.length}: ${wins.map((w) => w.id + ' by ' + w.how).join(', ')}  ${JSON.stringify(how)}`);
  console.log(`intercept tries ${S.watch.interceptTries}, intercepts ${how.intercept || 0}; releases seen (two dashes) ${S.watch.releases}; fumbles seen ${S.watch.fumblesSeen} (flying->drifting ${S.watch.flyToDrift}); pups' own stats ${JSON.stringify(S.stats)}`);
  const longest = S.legs.reduce((a, l) => (l.secs > a.secs ? l : a), { secs: 0 });
  for (const l of S.legs.filter((l) => l.minAir < 10)) console.log(`   low: ${l.secs} s gap, air left ${l.minAir}, ${l.task}: ${l.leg}`);
  console.log(`breath gaps ${S.legs.length}, longest ${longest.secs} s (${longest.task}: ${longest.leg}, air left ${longest.minAir})`);
  console.log('cards seen', S.cards.map((c) => c.title).join(' | '));
  console.log('events', S.events.join(' '));
  console.log('final state', JSON.stringify(S.state));
  if (S.notes.length) console.log('notes', S.notes.join(' | '));
  console.log('screenshots', ctx.shots.length, ctx.shots.length ? ctx.shots[0].replace(/[^/]+$/, '') : '');
  console.log('errors:', S.errors);
  if (ctx.skips.length) console.log('SKIPPED (module missing in this copy):', ctx.skips.join(', '));
  if (ctx.warns.length) console.log('WARNINGS:', ctx.warns.join(' | '));
  console.log(ctx.fails.length ? 'FAILED: ' + ctx.fails.length + ' — ' + ctx.fails.join(' | ') : 'ALL PASS' + (ctx.skips.length ? ' (with skips)' : ''));
};
