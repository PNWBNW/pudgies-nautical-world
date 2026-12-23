# Chapter 3 build: where things stand

Updated 2026-12-22 12:45 UTC. This branch (`chapter3-build`) is a snapshot of the work in progress, pushed as
it goes so nothing is lost if the build session's memory is. `main` (the live game on GitHub Pages) only
changes once the whole chapter passes.

## What is here
- **The repo root** is the chapter 3 build: the game as it stands, playable from `index.html`.
- **`docs/`** is the design. `CHAPTER3.md` is the spec, with its "Decided" list and its "Build plan" of parts
  and exit criteria.
- **`dev/harness/`** holds the test harness and every test scenario.
  - Run a scenario with `GAME_ROOT=<game folder> node harness.js <scenario> [--mobile]`.
  - It needs Playwright Chromium, launched with `--use-angle=swiftshader --enable-unsafe-swiftshader`.
- **`dev/harness/ch3c/BRIEF.md`** is the builders' brief, including its addenda. Each `partN/NOTES.md` covers
  what was built, how it was checked and the fixes made.
- **`dev/labs/`** holds the stallion model's notes and how it plugs in (`INTEGRATION.md`), and the pudgy
  penguin study.
- **`dev/workflows/`** holds the build workflow scripts and the main build's arguments.

## Done and checked
1. Parts 1 to 3: the Blubber Bay cutscene stills, Waterville, saves and the trade.
2. The painted cutscene art swap.
3. Part 3b: the clean-up.
4. The pudgy penguin: one smooth egg, no neck, a tall white face patch, small wide-set eyes. The player and all
   the ranch folk use it.
5. The tide stallion model:
   - 12 coats.
   - One draw call and 2,000 triangles.
   - Blink, tired and eating faces.
   - A rider seat that fits the pudgy penguin.
6. Part 4, cowboys and talking:
   - Ma Hattie, Dusty, Hollis, Pip and Tumble.
   - The riders Sunny, Rosa and Abe, plus Barnaby and Jinx.
   - Speech marks and TALK.
   - Ma Hattie answers "Tom sent you".
7. Part 5, sea grapes and the herd:
   - Grapes, the many-coloured herd, sneaking and catching.
   - The catch keeps its coat.

## Building now
- **Part 6:** taming, riding and care. PASSED verify r3 (22:35 UTC): first-timer bots tame 20/20 on the first try; ride home, feed, brush, bedding, saddle card. Coat label "Tide blue" renamed "Ocean blue" (no "tide blue tide stallion").
- **Part 7:** mending day. PASSED verify r2 (00:35 UTC). Leftover to fix in wave 3: nothing points the player from the barn to corral #3 (glows hidden beyond 95 m, barn door is 113 m away).
- **Full regression** of chapters 1-3: PASSED (02:40 UTC Dec 22), no build regressions; the failures it saw are out-of-date or flaky tests (list in ch3c/regress/).
- **Wave 3 running** (run wf_82b2a8b4-19c, started 02:45 UTC Dec 22): 7b leftovers (grazing stallion notices you, brighter ripe grapes, coat-tinted ghost, a pointer to corral #3), 7c penguins swim (Joshua: nobody stands on the sea floor; talkers tread water at the surface; doc Decided 10, main 2827455), then 8 derby + after the race, 9 snails, 10 replay, tiers and the ending card, then full regression and a whole-chapter snorkel bot. Progress 20:35 UTC: 7b and 7c PASSED; part 8 (derby) check 2 failed (riding on past Abe can leave Sunny circling him for ever, so the race or chapter never ends; same cause lets a player who sits still finish 4th), fix 2 running, then check 3, the last round: if that fails, the release pass must finish it. Required in part 9: treading folk must also LOOK afloat from below (BRIEF addendum 12).
- **Then wave 3:**
  - Part 8: the Coral Derby.
  - Part 9: the sea snails.
  - Part 10: replay, the harder derbies, and the hand-over to chapter 4.

## Release pass (Joshua, Dec 22: a full once-through, 100%, ready for release)
- **Labs running now** beside wave 3 (run wf_4b5e0c32-e59, no args), in copies under ch3c/release/; each lab's changes are saved as a patch in dev/labs/release/:
  - `slim`: every in-play penguin 10% lighter by volume at the same height, still pudgy (doc Decided 11). PASSED 16:35 UTC (penguin.js and cowboys.js must merge together).
  - `sea`: two new Waterville fish and fuller schools, then small details and ambient life (doc Decided 12). Fish PASSED 18:35 UTC (Kite Skipper, a flying fish; Sweetheart Flutter, a butterflyfish). Details check 1 failed (a crab walks on the water tank, bits poke out of the sea, a rocking chair is built upside down, things stand in the derby kelp lanes), fix 1 running.
- **Then, when wave 3 and the labs are done** (a new workflow):
  1. Merge slim and sea into the build (NOTES.md in each lab has merge notes). Check the derby riders and snails too.
  2. Audit the whole game, all three chapters: story and copy against the docs, play and pictures, saves, speed and load, code clean-up, the leftovers below.
  3. Fix, verify, full regression, one bot through all of chapter 3 on the snorkel.
  4. Ship (steps at the bottom).

## The penguins' weight: Joshua picked C (Dec 22)
About 20% less volume, 10% narrower to the eye, for the player and the folk (doc Decided 11; numbers in ch3c/release/slim/option/opt.js). Being refitted and checked in ch3c/release/slim/build by the workflow ch3-release-lean (run wf_2af216e0-f9d, no args). The 10% version is kept in ch3c/release/slim/b10. Merge only the C version.

## Small things to come back to
- Fish nits: some shoals should pass closer to the swimmer; Kite Skippers leap for fun too often and are met too soon for a Rare; Sweetheart Flutter's portrait has a stray yellow sliver and a frayed streamer.
- `ch3c/part6/care-test --mobile` (stall jobs) fails 7 of 16 on the labs' frozen base (taken mid-7c): recheck on the final build.
- Journal's "Replay chapter three" button text spills out of its box on a landscape phone.
- Details picture (sheet-a.jpg, barn door after) shows a big black cloud: confirm it is squid ink, and keep it from spoiling the barn door.
- Slim nits: the bandana ring's normals leave a dark notch on some folk (use a plain radial normal).
- Rosa's underwater loop passes 0.11 to 0.22 m over a seabed decoration.
- Derby pictures from above: check the stallions and riders read clearly and the seabed isn't bare.
- A grazing herd stallion should notice you looking at it within a second, not only once it starts wandering.
- The stallion looks a little stern from the front when it is only slightly tired (tiredness 0.25 to 0.4).
- From a low camera, the mane can cover the rider's beak in the picture. It never touches.
- Cutscene leftovers:
  - Tom's speech bubble covers his lower body on phones (panels 11 and 14).
  - The lamp finial is clipped at 844x390.
- The HUD should be restyled toward the Pudgy look.

## Shipping, once the whole chapter passes
1. Copy the build into the live copy and `main`.
2. Run the full regression.
3. Push `main`.
4. Update the artifact.

## 22:10 UTC Dec 22
Derby fix 2 done, check 3 (last round) running. C body built (check 1 running); merge: penguin.js whole, cowboys.js one conflict (Barnaby/Jinx rows: keep `derby: true`, Jinx wide 0.92), trial merge in slim/lean/merged/js. Detail fix 1 done, check 2 running.
Release pass must also cover: Sunny, Rosa and Abe sit BELOW the surface (y -1.1, -1.66, -0.85) on their stand-in mounts after a reload (breaks Decided 10); STRICT ch2/full --mobile fails "opening card lacks crowned" every run on the build but passes on live (reads 2 of Brinewick's 3 pages; main.js/story.js differ): find out whether it is a real chapter 2 regression.

## 22:25 UTC Dec 22: release prep started
Labs run wf_4b5e0c32-e59 FINISHED: slim (B), fish and details all passed. Release prep run **wf_8da63a37-748** (script ch3-release-prep-*.js, no args): trial-merges now + sea + slim into ch3c/release/merged/build with a repeatable merge.sh, audits all three chapters there, fixes, verifies. `now` = the build frozen at 22:20.
Still running: wave 3 (wf_82b2a8b4-19c), C body check (wf_2af216e0-f9d).
FINAL STEP once wave 3, C and prep are done: rerun merge.sh with the finished ch3-build, carry the prep fixes over (3-way, base `now`), audit snails + ending + the derby, full regression, whole-chapter snorkel bot, ship.

## 22:35 UTC Dec 22
C body check 1: everything proven except Jinx's spurs sinking into the body while treading; fix 1 running. Derby check 3 and the trial merge still running.
ANSWERED 23:47: "No neither of those": no whistle button, no Ma Hattie line, and the name "Sawyer's Seal Pups" stays. (asked about 22:30): free riding already works anywhere in Waterville once tamed, before and after the derby. Offered (a) a whistle button that calls the stallion from anywhere in Waterville and (b) a Ma Hattie line after the derby inviting free riding. Don't build either until Joshua says yes; the line would go in docs/CHAPTER3.md first.

## 23:45 UTC Dec 22
- Slimmer penguins (C) PASSED (run wf_2af216e0-f9d finished); the trial merge already holds the final files.
- Derby check 3 FAILED on one real fault (a shallow bend at s 515-565 stops a stallion dead inside the ropes) and small ones. Being fixed in ch3c/release/derbyfix/build by run **wf_67000f6a-039** (script ch3-release-derbyfix-*.js, no args; 3-way base = release/now). Must be merged in the final step.
- Wave 3 moved on to part 9 (snails). Release prep: trial merge done, words audit and code audit done, play audit running, then fixes.
- FINAL STEP also: any story words the prep fixer changed must be in the docs too; ask Joshua before changing Old Brinewick's reef card or the name "Sawyer's Seal Pups" (it is live in the game and the repo; asked him about 23:50).

## Private chapter 3 preview (Dec 22, about 23:55 UTC)
Joshua wants to play chapter 3 on a laptop before release. preview/build = the trial merge plus js/preview.js (chapter 3 open from the first visit; title buttons start at the beginning, the stallion hunt, or riding and the derby). Its own private artifact, separate from the live one (slug below). Refresh it with preview/make.js after the final merge if he wants. preview.js must never go into the release. No snails, ending, or shallow-bend fix in it.
He also asked how long until it is live: told him about 13 to 23 hours (an estimate from how long earlier parts took).
Preview artifact: slug c3aca7d5-7457-4cb2-a9dd-f8e9e7ed9195, version 1797983617-7135, https://claude.ai/artifact/RASNNHyMXgQA2kbkeGqDRe (private to Joshua). Tried at 844x390 touch and 1440x900 keyboard: all three starts and a ride work.

## 00:35 UTC Dec 23
All three runs still going: wave 3 building part 9 (snails), release prep on the play audit, derby fix round 1. Joshua is playing the preview on a laptop and asked how taming works (answered with keys): more evidence for the words-audit item "taming never says which control leans", so make sure the prep fixer does that one, for keyboard as well as touch.

## 00:45 UTC Dec 23: squid ink change (Joshua's daughter's idea, asked by Joshua)
"When the squid blinds you with ink, let's just have it cover some of the screen with a couple ink blobs instead of a complete screen blackout, because it makes the user think something happened to their computer." Built in its own copy: ch3c/release/ink/build (3-way base ch3c/release/ink/base = the trial merge at 00:42). Applies to all four squid, all maps. MUST be merged in the final step (hud.js, fx.js, main.js, audio.js at most).
Ink run: **wf_ba4c31f4-fb2** (task w4g28p7z4, script ch3-release-ink-blobs-*.js, no args): build, check, fix, up to 3 checks. Decided 13 in docs/CHAPTER3.md, main at 0a29170. When it passes: send Joshua ink/work/shots/before-after.png. The final step now waits on four runs: wave 3, release prep, derby fix, ink.
**JOSHUA ASKED (about 00:50 UTC Dec 23): as soon as the ink run passes, update the private PREVIEW with it, so he can show his daughter.** Don't wait for the other runs. Steps: 3-way the ink change (ink/base -> ink/build) into preview/build (keep preview.js and its index.html), try it at laptop and phone size with a real squid, publish_files to slug c3aca7d5-7457-4cb2-a9dd-f8e9e7ed9195 with base_version 1797983617-7135 (only the changed files; same link, the save is kept). Tell him where to find a squid quickly, and send the before-and-after picture.

## Dec 23, ink PASSED, preview updated
Ink run wf_ba4c31f4-fb2 passed check 1 (3 nits: turning the phone while inked keeps the layout; five clouds in a row still dim a fair bit; sound not heard on a real device). Preview artifact updated with it, plus a title button "Meet a squid" (preview.js only, edited by hand, NOT in make.js: don't rebuild over it). The final step must merge ink/base -> ink/build (hud, main, fx, audio). Left to finish: wave 3, release prep, derby fix.

## 02:10 UTC Dec 23: container restarted, nothing lost
All files survived. The three runs resumed by themselves from where they were (don't restart them): wave 3 on part 9 fix 1 (snails check 1 failed: name tag faces away from the water, and others), release prep on fix 1 (all audits done), derby fix still on round 1.

## 02:36 UTC Dec 23
Part 9 (snails) fix 1 done, check 2 running. Release prep fix 1 still going into merged/build (edited by hand: merge.sh must not overwrite it; carry its changes over 3-way in the final step). Derby fix round 1 on its long race runs. Nothing stuck, no usage limit hit.

## 04:36 UTC Dec 23
- **Part 9 (snails) PASSED check 2** (small nits only). Part 10 (replay, harder derbies, ending card) being built since 03:09.
- Nits for the final step: 2 of 12 sea slugs sit inside coral trunks (snails.js slugSpots); tank snails look dull and small from the water; docs/CHAPTER3.md side-quest "Needed?" row says given snails stay on Replay, but Decided 7 says all start over: reword the row (only the payment stays).
- **Release prep fix 1 DONE**, check 1 running. Carry over 3-way with base prep/fix/before, mine merged/build (script prep/fix/dry/m3.py; dry run onto ch3-build then ink: 0 conflicts). Notes: prep/FIXES.md, prep/FOR_DERBY.md. js/prof.js deleted; vendor/ gains the font.
- **Derby fix 1 DONE** (js/derby.js, ride.js, waterville.js), check 1 running. Outer-rope wins are tight (2 to 4 m).
- Still needs Joshua: Brinewick's reef card wording (chapter 1 against chapter 2).

## Dec 23: DERBY FIX PASSED (run wf_67000f6a-039 finished, check 1, no failures)
Final step: 3-way base release/now, mine release/derbyfix/build (js/derby.js, ride.js, waterville.js).
- **derby.js now conflicts with part 10's edits in ch3-build**, one place, riderTarget: keep part 10's `if (r.easy) return k * refNow;` and put the new `if (r.early && !ch3.s.derbyWon) k *= ...` line ABOVE it. The other two merge cleanly.
- After merging rerun derbyfix/work ropes.js, sunny.js and one race set (verify1/races.js), plus the prep fixer's "a cheer for every rider" failure in tests/part8/full.js (3 to 5 of 6 cheered with the 03:25 derby.js; the derby checker says full passes: confirm on the merged copy).
- Nits to look at then: Rosa rides 2 to 2.7 m under water AFTER the race (cowboys.js loop; prep fix 41 may already cure it, check); way-back arrow hides a word of the cheer toast when off course at the call; steering sideways over the Wet Barn roof ridge stops the stallion (z -50.3, outside the ropes); one sea star 7 cm under the sand at x -12.1 z -40.2.
- New interface text to show Joshua: "A cheer for you! Every rider gets one, last place too".
Still running: wave 3 part 10, release prep check 1.

## 05:50 UTC Dec 23: RELEASE PREP PASSED (wf_8da63a37-748 finished, check 1, no failures)
Carry over with prep/fix/dry/m3.py <base prep/fix/before> <lane merged/build> <main> <out>.
For the final step from its nits: js/mend.js:650 has Ma Hattie speaking two sentences the doc gives as narration (make them narration); blocked-saving notice should sit below the controls help, not replace it; js/inkstyle.js still reads an old saved ink=0 (drop it); put the new non-spoken wording into the docs (prep/FIXES.md lists it); update the repo README; check the local font loads on the artifact page; update tests (input-real, tame-bot for the new card; ch2/lib.js tapSel).
Only wave 3 is still running: part 10 check 1 failed, fix 1 running since 05:45.
Pictures for Joshua sent: taming card, Sunny and Rosa on their real stallions.

## 06:36 UTC Dec 23
Part 10 fix 1 still running (harder derbies too easy with DASH; Ma Hattie lined up over the arch post; the Crown's night looks olive-grey). Derby fix and release prep are finished; the final step waits only on wave 3.
ASKED Joshua about 05:52 (no answer yet): Brinewick's chapter 1 reef card, proposed "There's a story in these marks, and I'll need time with it. But this part's a chart! Here's the Berg, and this line runs on past it…" (index.html #brinewick, rest unchanged). Don't change it until Joshua answers; it doesn't block the final merge.

## 08:36 UTC Dec 23
Part 10: check 2 failed on two small faults (the derby board's tier names are yellow on pastel, hard to read; the result card closes by itself 1.3 to 1.8 s after a harder derby because the stallion coasts more than 14 m). Fix 2 running. The harder derbies are fixed: Reef Cup ref 12.5 (gallop now and then), Tidal Crown ref 14 (gallop every straight).
FOR JOSHUA at the end: someone who never uses DASH comes 6th in both harder derbies (the Coral Derby stays easy to win). To loosen: TIERS.reef.ref about 10.3, TIERS.crown.ref about 12.7.
Final merge: part 10 also moved Ma Hattie at the line and placeAtLine (-49.4, -26.8), so recheck derbyfix's line spot and clip.js.

## 10:37 UTC Dec 23: PART 10 PASSED (check 3, no failures). All ten parts have passed.
Wave 3 is on its last step (full regression of ch3-build; it doesn't edit the game), so ch3-build is final. Frozen copy: ch3c/release/final/main3. FINAL MERGE STARTED in ch3c/release/final/: s1 = main3 + sea + slim (merge.sh), s2 = + prep, s3 = + derby fix, s4 = + ink.
MERGE DONE by hand in final/s4 (derby.js 5 conflicts: kept part 10's line spot, both lines in riderTarget). **FINAL RELEASE RUN: wf_ac17933c-bd1** (task wo1algy78, script ch3-final-release-wf_ac17933c-bd1.js, no args), working in ch3c/release/final/build (what ships), final/repo (docs + README to copy into main) and final/work (notes, suite, best/ pictures). Integrate, 5 audits, fix and verify up to 3 rounds.
WHEN IT PASSES, ship: also read wave 3's regression result (wf_82b2a8b4-19c); copy final/build into deep-dive and git main (no preview.js), final/repo's docs and README into main, push main, update the live artifact (slug 8a609378-9535-4a9a-b7a7-677a0ee10cbc, base_version 1797557954-19fe, read list_files first), check both links, send Joshua final/work/best pictures. Brinewick's card: use Joshua's answer if it has come; it doesn't block.

## 12:36 UTC Dec 23
Both runs alive. Final run: still on its first step (integrate); game edits and docs done, now running the regression suite in final/work/suite (nearly all ok; failures so far were old test expectations that also fail on main3, mended in the suite; p8-done's ribbon check being looked at). Wave 3's full regression is triaging its failures against a pre-part-10 copy (tired look, calm talk to Jinx): read its verdict when it ends. Brinewick: still no answer.

## 13:10 UTC Dec 23
WAVE 3 IS FINISHED (wf_82b2a8b4-19c ended). Its full regression: 459 runs, no page errors, whole chapter passes on the snorkel. Verdict says pass:false for one small real thing: Ma Hattie pops 109 m in view when the supper card opens (derby.js hattieToLine). The other real item (two lines of copy missing from the docs) is already in final/repo. Rest = old tests. Written to final/work/audit/FROM_WAVE3.md and ch3c/regress/WAVE3_RESULTS.md. BEFORE SHIPPING: check the final build no longer has the Ma Hattie pop (ch3c/part7/verify1/real.js, last check); if the final run didn't fix it, fix it.
Only the final run wf_ac17933c-bd1 is still going (integrate, nearly done).

## 14:36 UTC Dec 23
Final run wf_ac17933c-bd1: integrate DONE (notes final/work/INTEGRATE.md). Audits: reading done, play ch3 done, regression and look running, speed/shipping queued after regression; then fix and verify rounds. No blockers so far. "Should" findings the fix round will get:
1. Ma Hattie, Sunny and Rosa vanish in view when the supper card opens (derby.js enterDerbyDay/hattieToLine).
2. Page closed between winning the Coral Derby and Jinx's card: must race and win again (derby.js 1073/1099/1327).
3. Stallion worn out at the finish: the "Plumb tuckered" card replaces the ribbon/result card (ride.js ~363).
Tell Joshua at release: never galloping = 6th in both harder derbies; nobody has tried it on a real phone or by ear; no record of who made assets/stills (docs credit nobody).

## 16:36 UTC Dec 23
Final run wf_ac17933c-bd1 alive. Audits: reading, play ch3 and look DONE (no blockers). Regression still running (second batch of old verify tests, q-v2.txt, 135 left at 16:26, about 16 per 10 min); speed/shipping audit queued behind it, then fix and verify rounds. New "should" findings from the look audit, on top of 1 to 3 above:
4. The three Coral Derby sandbars look like half a shape (unseen from the riders' side, grey cut face at the ends).
5. Opening cutscene, upright phone, panels 11 and 14: second line of Tom's bubble is cut off.
6. Reef: treading water shows a headless penguin (live game too); riders' hats vanish at a low angle at Waterville.
7. White words on orange buttons too faint (1.6 to 2.1:1).
Joshua was told all of this at about 15:15 with an estimate of 4 to 8 more hours. Brinewick's line: asked again then, no answer yet.

## 18:36 UTC Dec 23
Final run wf_ac17933c-bd1 alive. Regression audit DONE at 17:51 (about 366 runs; chapters 1 and 2 pass, real old saves load and finish; no blockers; most failures were out-of-date tests). Speed/shipping audit running since 17:51, then the fix and verify rounds. New finding for the fix round:
8. SHOULD: title screen on a short sideways phone (340 px high or less) with chapter 1 done and chapter 2 begun: 'Dive in' cut and 'Replay chapter two' off the bottom (style.css about 552, .hows; tried fix in audit/regress.md). New in the integrate step.
Nits: a travelling stallion can stick at the rock near (36,22); the first catch's coat toast is wiped by the lean card; Jinx's spurs 1.2 cm into the body.

## 20:36 UTC Dec 23
Final run wf_ac17933c-bd1: all 5 audits DONE, FIX ROUND 1 DONE at 20:33 (final/work/FIX1.md: all "should" items and most nits fixed; only tame-bot fails, known seed 35.97 s vs 35). VERIFY ROUND 1 running since 20:33; it judges the whole build. If it passes, ship.
EXTRA SHIPPING STEPS: remove js/prof.js from the artifact (name it in remove) and from the repo; the build now uses ?v=3 on every script and the stylesheet via an import map: after publishing, check both hosts serve files with ?v=3 (if the artifact host doesn't, take the ?v out). Raise the number at each release.

## 22:16 UTC Dec 23: CHAPTER 3 IS LIVE
Final run wf_ac17933c-bd1 PASSED (verify round 1, no failures). Shipped: GitHub main 8aa60bd (Pages serves all 97 files byte for byte; the live site opened in a browser, Reef and Waterville start, no errors), artifact version 1798063860-e100 (slug 8a609378-9535-4a9a-b7a7-677a0ee10cbc; js/prof.js removed; its index.html has NO ?v=3 / import map, because the host's handling of queries could not be tested; copy in scratchpad/artifact-ship). deep-dive = the release build.
The snapshot trigger is no longer needed. Open: Brinewick's chapter 1 line (Joshua to choose), real phone and sound (Joshua), nits listed in the verify result.
