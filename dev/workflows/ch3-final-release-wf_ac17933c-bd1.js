export const meta = {
  name: 'ch3-final-release',
  description: 'Final step: check the full merge of every lane, clear the last leftovers, play and audit all three chapters, fix and verify until it is ready to ship',
  phases: [{ title: 'Integrate' }, { title: 'Audit' }, { title: 'Fix' }, { title: 'Verify' }],
}
const S = '/tmp/claude-0/s/926375762468/scratchpad', R = `${S}/ch3c/release`, FN = `${R}/final`, B = `${FN}/build`, W = `${FN}/work`, D = `${FN}/repo`
const COMMON = `
"Pudgies Nautical World" is an unofficial fan-concept underwater browser game for kids (plain ES modules, Three.js r170 vendored, no build step; saves in localStorage). Its creator, Joshua, makes it to impress his daughter, and asked for "a full once through ... make sure everything is 100% ... clean up everything ... lots of details, lots of fish ... ready for release". This is that last pass, just before it goes live.
RULES. Story docs: ${D}/docs/ (STORY_ARC.md, CHAPTER2.md, CHAPTER3.md with its "Decided" list, INK.md). Every spoken line in chapter 3 must be verbatim from CHAPTER3.md; never invent a spoken line. Decided 10: penguins in the water swim; nobody stands on the sea floor; anyone you can talk to treads water or rides AT the surface. Decided 13: squid ink is a few blobs, never a blackout. The whole story must be doable on the snorkel. A chapter 3 replay is a full reset that keeps the hat, saddle, bridle, ribbon and ch3paid. The player is never shown riding another penguin. Joshua said NO to a whistle button and to an extra Ma Hattie line, and "Sawyer's Seal Pups" stays. DO NOT change Old Brinewick's chapter 1 card (index.html #brinewick): Joshua has been asked and hasn't answered; it is not a failure. Use they/them for real people. Never put personal data, session links or model names in any file. Read ${S}/STATUS.md and ${S}/ch3c/BRIEF.md (with addenda) for the rest.
COPIES. The release candidate is ${B}: that is what ships. ${D} is a working copy of the public repository's docs/ and README.md. Notes, tests and pictures go in ${W}/. READ-ONLY: ${FN}/main3 (all ten chapter 3 parts, the finished main build), ${FN}/s1 (+ new fish, details and slimmer penguins), ${FN}/s2 (+ release clean-up), ${FN}/s3 and s4 (+ derby fix, + ink blobs), ${R}/base, ${R}/now, ${R}/merged/build, ${R}/prep, ${R}/derbyfix, ${R}/ink, /home/user/ch3-build, and /home/user/deep-dive (the LIVE game: chapters 1 and 2). Never touch /home/user/hewn, /home/user/hewn-security, /home/user/pnw_mvp_v2, /home/user/pudgies-nautical-world, /home/user/pnw-ch3-branch or ${S}/preview; never commit, push or publish anything.
HARNESS: cd ${S} && GAME_ROOT=<copy> node harness.js <scenario.js> [--mobile]. Only 4 cores, shared: each agent runs ONE harness at a time, in the foreground, each tool call under the 10-minute limit (split long sets over several calls), no servers, no sleep loops, no background processes; stop only programs you started. Rerun a timing failure once, alone, before believing it, and compare with ${FN}/main3, ${R}/merged/build or the live game to tell a real fault from an old test. LOOK at the pictures you take (Read the png). Report honestly what you did not check.
BUDGET at the busiest view: 480k triangles / 210 calls aimed for in Waterville, 600k / 260 the hard limit on any map.`
const F = { type: 'object', properties: { findings: { type: 'array', items: { type: 'object', properties: { what: { type: 'string' }, where: { type: 'string' }, evidence: { type: 'string' }, severity: { type: 'string', enum: ['blocker', 'should', 'nit'] }, fix: { type: 'string' } }, required: ['what', 'evidence', 'severity', 'fix'] } }, checked: { type: 'array', items: { type: 'string' } }, notChecked: { type: 'array', items: { type: 'string' } } }, required: ['findings', 'checked', 'notChecked'] }
const V = { type: 'object', properties: { pass: { type: 'boolean' }, failures: { type: 'array', items: { type: 'object', properties: { what: { type: 'string' }, evidence: { type: 'string' }, fix: { type: 'string' } }, required: ['what', 'evidence'] } }, nits: { type: 'array', items: { type: 'string' } }, tests: { type: 'array', items: { type: 'string' } }, pictures: { type: 'array', items: { type: 'string' } } }, required: ['pass', 'failures', 'nits', 'tests', 'pictures'] }

phase('Integrate')
const integ = await agent(`${COMMON}

YOUR JOB (integrate) in ${B}, which starts identical to ${FN}/s4. How it was merged: merged/merge.sh put sea + slim on main3 (s1); a 3-way with base prep/fix/before and lane merged/build (s2); base now and lane derbyfix/build (s3); base ink/base and lane ink/build (s4). Only js/derby.js conflicted, five places, all about where Ma Hattie waits at the line: part 10's spot (LINE_BACK 12, LINE_LAT 13.5, and the return spot beside her) was kept over the derby fix's (LINE_S), and in riderTarget both were kept (the derby fix's r.early line above part 10's "r.easy ... refNow").
1. Prove the merge: for each lane, every change it made is present and working in ${B}, nothing doubled, undone or left calling something that moved (clean text merges can still be wrong in meaning). Watch the places several lanes touched: derby.js, ride.js, waterville.js, cowboys.js, ch3story.js, hud.js, main.js, chapter3.js, style.css. In particular: does r.early (first derby only) leave the harder tiers alone; do TIERS.ref 12.5 and 14 still give a galloping player a close race; is the spot where you come back after a lost race fine outside the lane rope (the derby fix wanted you inside it; can you ride to the grid?); does the derby fix's exact seabed function agree with every other lane's things on the floor; does the new-toast timing, "only the newest toast while racing", and the result card still work with part 10's cards; do snails (js/snails.js) and the sea lane's details avoid each other.
2. Clear these leftovers (small local edits; check each is real first):
 a. js/mend.js, about line 650: on mending day Ma Hattie speaks two sentences the doc has as narration; make them narration.
 b. The "This browser is not saving" notice replaces the controls help on the title: show it below the help instead.
 c. js/inkstyle.js still reads an old saved ink=0 that nothing can turn back on: ignore and clear it.
 d. Rosa rides 2 to 2.7 m under water after the race; background riders may, but anyone who offers TALK must be at the surface. Check all riders in every step, after a reload, and after the race.
 e. The way-back arrow covers a word of the "A cheer for you!" toast when the race is called while you are off course.
 f. 2 of the 12 sea slugs sit inside coral trunks (js/snails.js slugSpots); one sea star at x -12.1 z -40.2 is just under the drawn sand.
 g. Snails kept in the ranch tank look dull and tiny from the water: make them read clearly as colourful snails.
 h. The snail-shell charm shows on the saddle after a Replay before any snail is found that time: tie it to the current playthrough.
 i. While you hold still beside a snail, your own penguin often hides it: ease the camera a little if that is simple and safe (not while talking: talking never moves the camera).
 j. "Not bad for a first ride" repeats after every loss: on later losses keep only "Let that stallion catch its breath, then again?" (prep/FOR_DERBY.md 1). The blue ribbon in two places (FOR_DERBY 2): make it one clear story using only the doc's words. Remove the unused names (FOR_DERBY 3).
 k. Turning the phone while inked keeps the old blob layout: lay the blobs out again.
 l. tests/part8/full.js "a cheer for every rider": is it real on this build? Fix the game if so, the test if not.
 m. The Tidal Crown's night was called olive-grey with faint lanterns: look at it; make it read as a pretty night if it doesn't.
 n. The dark notch on some folk's bandana ring; a grazing herd stallion should notice you looking within about a second.
3. Docs in ${D}: put every new non-spoken wording into them (prep/FIXES.md lists it; also part 10's cards and the cheer toast); in CHAPTER3.md's side quest table the "Needed?" row says given snails stay on Replay, but Decided 7 says all starts over: say that only the pearl-shell payment stays; add a line on how the harder derbies are tuned; mark chapter 3 as built where the docs still say planned. Rewrite the parts of README.md that describe the older game (three chapters, controls, how to run, unofficial fan-concept notice, credits and licences incl. the Fredoka font); keep its tone, short.
4. Tests: collect the set that should pass on the final game in ${W}/suite/ (list and runner), with mended copies where a test is out of date (tapSel in scratchpad/ch2/lib.js from prep/play/ch2/lib.js; the taming card in input-real and tame-bot; gallop numbers in energy and ride-test; the part 8 and 9 tests that move because of the ending card). Never weaken a check to make it pass: say why each changed.
Then run: syntax check on every file, t4 --mobile, STRICT ch2/full --mobile, ch3c/part8 full, one race set per tier, derbyfix's grid.js and clip.js, part 9's bot, part 10's ending, board and tiers, one ink test. Notes in ${W}/INTEGRATE.md. Return a short report: per item done / not real / left and why, tests with results, anything that worries you.`, { label: 'integrate', phase: 'Integrate' })

phase('Audit')
const ctx = `The integrator's report:\n${integ}\n`
const audits = await parallel([
  async () => {
    const a = await agent(`${COMMON}
${ctx}
YOUR JOB (audit by playing chapter 3, start to finish). Don't edit the game. Use and extend part 10's whole-chapter bot (ch3c/part10/chapter.js). Play the WHOLE chapter from a fresh chapter-2-done save to the ending card, on the snorkel, no teleports, once on --mobile and once on desktop with real keys; include the snail side quest, then each harder derby, then Replay and check what is kept and reset, and free riding after the end. Also: reload the page at every step and carry on; swim off mid-step; lose the derby; run out of air; leave to another map and come back at three different steps. Every console error is a finding. At each story beat take a picture and look at it. Write ${W}/audit/ch3.md. Return findings.`, { label: 'audit play ch3', phase: 'Audit', schema: F })
    const b = await agent(`${COMMON}
${ctx}
YOUR JOB (audit by eye). Don't edit the game. You are a picky art director and also an eight-year-old who loves it. Take fresh pictures of the release candidate at 844x390 touch, 1440x900 and 390x844 upright: title, all three maps at several places (shore, shallow, deep, night and storm where they exist), every character close up (player in each outfit with the hat, saddle and the ranch folk, riders on their stallions), each stallion coat, both new fish and their journal pages, the opening cutscene, taming with the new card, mending day, the Coral Derby, the Reef Cup, the Tidal Crown at night, the ending card, the derby board, the snail tank, the inked view, the journal's tabs, the satchel, the '?' card. LOOK at each. Find: anything clipped, overlapping, unreadable, floating, sunk, passing through, bare, off-model (penguins must look like Pudgy World's: egg body, no neck, tall white face patch, small wide-set eyes, thin flippers, small feet), flickering between two frames, or simply ugly. Contrast of every new button and label (3:1 large, 4.5:1 small). Keep the best 12 pictures for Joshua in ${W}/best/ (1440x900 at deviceScaleFactor 2, no test overlays). Write ${W}/audit/look.md. Return findings with the picture's path as evidence.`, { label: 'audit look', phase: 'Audit', schema: F })
    return [a, b]
  },
  async () => {
    const a = await agent(`${COMMON}
${ctx}
YOUR JOB (regression, all chapters). Don't edit the game. Run ${W}/suite/ and the full old set: t4, t9, t16 --mobile, clue/t, vfy/title, vfy/unlock, e5/vmenu, vfy/snorkel, maze/bot, rime/base (identical to rime/base.json, or explain each difference by a change that was asked for), vfy/rescue, vfy/roam, ch2/full STRICT --mobile and OUTFIT=scuba, ch2/resume, ch2merge/replay, ch2final/t/chirp, adv/tray, adv/keys, adv/trayvcard, keyfix/probe, vfyT/probe, bfix/probe, hprof/crown, and the chapter 3 scenarios in ch3b/part3 and ch3c/part4 to part10 and in the sea, slim, derbyfix and ink work folders. ch3c/regress/ has the runner and the list of tests known to be out of date. Then play chapters 1 and 2 on from a REAL old save of the live game (made on /home/user/deep-dive) into this build. For each failure say whether main3, merged/build or live fails the same way, and whether a player would meet it. Write ${W}/audit/regress.md. Return only real or unexplained faults as findings, and the full list of what ran in checked.`, { label: 'audit regression', phase: 'Audit', schema: F })
    const b = await agent(`${COMMON}
${ctx}
YOUR JOB (speed, loading and shipping). Don't edit the game. 1. Triangles, draw calls, shader programs and frame-time spikes at the busiest view of every map, of each derby tier, mending day and the ending, against the budget and the live game. 2. Leaks: ten map changes and three replays, GPU objects, listeners and heap flat. 3. Loading: size and requests per map; loads from a sub-folder path like GitHub Pages; no request to another site; no wrong-case or missing file; no file in the folder that isn't used or credited. 4. The artifact host serves the same files from its own origin inside a frame with a strict content policy and maybe blocked storage: check the game works with storage blocked, with the local font missing, and without inline-script surprises compared with the live version. 5. A returning player: a browser holding the OLD version's cached files next to the new index.html (GitHub Pages caches for 10 minutes): does a mixed set break, and does the live game have any cache-busting to follow? 6. Saves: old saves from chapters 1 and 2, half-done chapter 3 saves from the private preview build (${S}/preview/build), corrupt and partial saves. Write ${W}/audit/ship.md. Return findings.`, { label: 'audit speed and shipping', phase: 'Audit', schema: F })
    return [a, b]
  },
  async () => [await agent(`${COMMON}
${ctx}
YOUR JOB (audit by reading; small node scripts are fine, NO harness runs). Don't edit. 1. Independently diff ${B} against main3 and against each lane and prove no lane's change was lost or broken by the merge or by the integrator. 2. Bugs in the newest code (js/snails.js, js/ch3end.js, js/derby.js tiers and board, the integrator's edits): wrong state after reload, replay, map change, or doing things in an odd order; per-frame allocations; listeners never removed. 3. Every spoken chapter 3 line against ${D}/docs/CHAPTER3.md, verbatim, by script; every new non-spoken line is in the docs; words a young child can read; button names right for keys and for touch; story consistent across the three chapters and with STORY_ARC.md. 4. Hygiene: no debug leftovers, dev flags, preview.js, personal data, session links or model names in ${B} or ${D}; the README and docs are true of the build; licences present. Write ${W}/audit/read.md. Return findings with file:line.`, { label: 'audit reading', phase: 'Audit', schema: F })],
])
const flat = audits.filter(Boolean).flat().filter(Boolean)
const all = flat.flatMap((x) => x.findings), missed = flat.flatMap((x) => x.notChecked)
log(`${all.length} findings from ${flat.length} of 5 audits`)

const order = { blocker: 0, should: 1, nit: 2 }
all.sort((a, b) => order[a.severity] - order[b.severity])
let todo = JSON.stringify(all, null, 1), v = null
for (let r = 1; r <= 3; r++) {
  const did = await agent(`${COMMON}
${ctx}
YOUR JOB (fix, round ${r}) in ${B} (and ${D} for docs). Check each item yourself first (reproduce or trace it; reject false ones with the reason), then fix the root cause with small local edits. Blockers and shoulds must be fixed; fix nits where it is cheap and safe, and leave the rest with a reason: this is a release, so no rewrites. After the last edit rerun every suite your edits touch, plus t4 --mobile, ch2/full STRICT --mobile, and part 10's whole-chapter bot on --mobile. Notes in ${W}/FIX${r}.md with a table: item, real or not, fix, proof. Items:
${todo}
Return one line per item and the tests with results.`, { label: `fix r${r}`, phase: 'Fix' })
  v = await agent(`${COMMON}
YOUR JOB (verify, round ${r}): decide if ${B} is ready to go live today. Be adversarial and write your own scenarios; don't trust the fixer's word. The items it was given:
${todo}
What it says it did:
${did}
What the audits did not check: ${JSON.stringify(missed).slice(0, 5000)}
1. Confirm every blocker and should is really fixed, with your own test or picture. 2. Look for what the fixes broke, and cover what the audits missed as far as you can. 3. Run ${W}/suite/ and, after the last edit's timestamp, one whole-chapter 3 run on the snorkel from a fresh chapter-2-done save to the ending (--mobile, no teleports), chapter 1 and chapter 2 to their ends, all three derby tiers, one Replay, the ink, and the busiest views against the budget. 4. Check ${D} is true of the build and holds no personal data or session links.
pass = true only if nothing a player or Joshua would call broken is left. Nits go in nits, not failures. Write ${W}/VERIFY${r}.md. List pictures worth showing Joshua.`, { label: `verify r${r}`, phase: 'Verify', schema: V })
  if (v && v.pass) break
  log(`round ${r}: ${v ? v.failures.length + ' still open' : 'the checker died'}`)
  if (v) todo = JSON.stringify(v.failures.concat(v.nits.map((n) => ({ what: n, evidence: 'nit', severity: 'nit' }))), null, 1)
}
return { pass: !!(v && v.pass), verdict: v, integrate: integ, findings: all.length, missed }