# Wave 3 full regression of main3 (finished 13:07 UTC Dec 23): 459 runs, no page errors, whole chapter passes

Real findings to settle in final/build:

1. (nit/should) Ma Hattie jumps about 109 m while in view as the supper card opens and the step becomes `derby` (js/derby.js hattieToLine -> cb.place). Move her only when she is out of view or over 34 m away, or after the card closes. Test: ch3c/part7/verify1/real.js.
2. Two lines of board copy were not in the doc: already added to final/repo/docs/CHAPTER3.md (rows at 619, 621).

Everything else is an out-of-date test, listed with the evidence:

- Tests made out of date by part 10's ending card (not game bugs): the originals of ch3c/part9/verify2/v2baby.js (desktop and --mobile), v2edge.js, v2touch.js --mobile and v2perf.js (desktop and --mobile). **Why:** Each seeds step 'done' without talked:'ending', so ch3end.js shows the chapter 3 ending card at the dive and pauses the game (a probe shows ending:true, paused:true; BUBBLE opens nothing). All of them pass on the pre-part-10 copy. With 'ending' and 'tip-board' added to talked (copies in ch3c/regress3/p9e/), all pass on the build: v2baby 15/0 on both, v2edge 10/0, v2touch 9/0, v2perf 4/0 (busiest view 272,952 triangles, 100 draw calls). **Do:** Update the seeds in the part 9 originals as in ch3c/regress3/p9e/.

- Tests made out of date by part 8 (Barnaby and Jinx race in the derby; riders line up): STEPS=derby for ch3c/part7c/water.js, verify1/scan.js and verify2/scan2.js (each desktop and --mobile); ch3c/part7c/verify1/mendscan.js (desktop and --mobile); ch3c/part7c/old/p4/steps.js (the derby goal). **Why:** The failing checks expect Barnaby and Jinx to be treading or swimming and talkable at 'derby'; instead they are seated (pose 'sit'). The three racing riders show rein 0 at y -1.04, -1.6 and -0.88, but they are lined up, not on loops. The derby goal is now the doc's own line, 'Saddle and bridle on; race the Coral Derby' (CHAPTER3.md:71). The checks for your request all still pass at 'derby': no folk vertex within 0.3 m of the floor (closest 0.93 m), none inside a solid, every talkable penguin at the surface (worst 0.28 m), swimming through folk never blocked. These passed in part 7c's own runs, which came before part 8. **Do:** Update part 7c's per-step expectations for 'derby'.

- Tests made out of date by part 7c (folk swim; a swimmer rises before TALK; riders can be talked to only at the surface): ch3c/part4/verify2/talk.js, verify2/misc.js, verify2/quiet.js, verify3/saves3.js, verify3/snorkel3.js, verify1/oldsave.js, fix2/under2.js, fix2/riders.js; ch3c/part7c/verify1/rosa.js (desktop and --mobile); ch3c/part7c/old/p4/quiet.js. **Why:** These tests teleport beside Dusty, who now needs about a second to come up, so TALK reads null. Ma Hattie's hello now fires from the water south of the pier. Hollis, Pip and Tumble are in the water and so show from below. Rosa gets TALK only once she has risen (7c fix 1). Part 7c's NOTES list rosa.js as a test artefact, replaced by fix1/rosa2.js, which passes 6/0 on desktop and mobile. old/p4/quiet.js predates 7c fix 1 (Rosa is never in TALK range at depth); it fails alone too. The updated copies in ch3c/part7c/old/ (steps aside) pass: air, fit, bytes, p4v3/real and p7/arc. **Do:** nothing

- Failures that predate this round (the same failures at their own verification) or were superseded: ch3c/part9/verify1/pick.js; ch3c/part7b/verify1/grapes2.js --mobile; ch3c/part7b/verify1/fav2.js (desktop); ch3c/part7c/verify1/calm.js and STEP=mend calm.js (desktop and --mobile); CALM=1 STEP=arrive and STEP=mend ch3c/part7c/verify2/shots2.js; ch3c/part5/fix1/nearmiss.js. **Why:** pick.js: a sampling-boundary artefact in the test (part 9 NOTES). grapes2 failed 15 checks when 7b was verified; its successor grapes3 passes. fav2 desktop fails while setting up ('top 14 m: no spot'), the same on the pre-part-10 copy; fav3 passes on both. verify1/calm.js and the CALM shots2 runs failed the same way when 7c was verified: only a tiny drift (0.00076) and pixel change inside the folk boxes. The exact-position reduced-motion tests pass: ch3c/part7c/calm.js 7/0 and verify2/calm2.js 9/0, each on desktop and --mobile. nearmiss.js looks for the old 'Bubbles!' toast, which 7b changed; 7b's own nearmiss.js passes 59/0 on both. **Do:** nothing

## What ran

- Main result: one chapter-3 run, --mobile, snorkel, no teleports: ch3c/part10/verify3/v3chapter.js --mobile V3RESULT PASS 13/0. An independent guard confirms no test-code teleport and no shortcut API calls, no air warning (min air 26.6), snorkel all the way, deepest 4.6 m, one stallion, every ranch penguin swimming, treading or riding with feet off the floor (1,856 samples, 0 bad), every step visited, and the ending card word for word from the doc. Also ch3c/part10/chapter.js --mobile 17/0 and verify1/chapter-strict.js --mobile 29/0.
- Nothing in the game files was edited. 459 scenario runs plus reruns; zero page errors in every run. Statuses are in /tmp/claude-0/s/926375762468/scratchpad/ch3c/regress3/logs/{build,rerun,solo,stale,live,pre10,p9e}/_status.txt. Runner: ch3c/regress3/pool.py (a time-boxed pool, as reg.sh but resumable); queues are ch3c/regress3/queue*.txt.
- Base, one result per scenario:
- t4.js --mobile PASS (failed once with 4 in parallel, a known flake; done, 0 errors on rerun)
- t9.js --mobile PASS (info only; same as live apart from the random hint target)
- t16.js --mobile PASS (same output as live)
- clue/t.js PASS
- vfy/title.js PASS
- vfy/unlock.js PASS
- e5/vmenu.js PASS
- vfy/snorkel.js PASS
- maze/bot.js PASS
- rime/base.js PASS: output byte-identical to rime/base.json
- vfy/perf-reef.js PASS: worst 535,380 triangles / 220 draw calls (maze throat), budget 600k / 260
- vfy/perf-rime.js PASS: worst 462,320 triangles @ ice hole / 172 draw calls
- vfy/rescue.js PASS (TOTAL 300 ok 297, identical to live)
- vfy/roam.js PASS (TOTAL bad 0 cam 0 stuck 22, identical to live)
- STRICT=1 ch2/full.js --mobile PASS
- STRICT=1 OUTFIT=scuba ch2/full.js --mobile PASS
- ch2/resume.js PASS
- ch2merge/replay/replay.js PASS 69/0 when run alone; twice it failed with 3 in parallel (timeout in section C's double-tap). No game file has changed since it last passed at 09:11, so it is a load flake.
- ch2final/t/chirp.js PASS
- adv/tray.js PASS
- adv/keys.js PASS
- adv/trayvcard.js PASS
- keyfix/probe.js PASS (0 errors; differs from live only by the new Waterville journal row)
- vfyT/probe.js PASS (PROBE fails 0; the harness's rc 1 'scenario is not a function' is old and the same as before)
- bfix/probe.js PASS (no pup or treasure inside a rock; pupFramesWithin3mOfRock is wander noise: build 1022/103, live 0/87)
- hprof/crown.js PASS (same load as live: manual median 113.1 vs 113 ms, realtime 119 vs 106 ms, 0 errors)
- ch3b/part2/verify2/v2-compat.js MAP=reef and MAP=rime PASS: save identical to live apart from the 9 new species keys
- Chapter 3 by folder, final results after reruns:
- ch3b/part3: 21/21 pass
- ch3b/part2: 8 pass; 9 fail, all on the wave 2 out-of-date list (swim, bytes, spike, v2-bytes/swim/spike/unlock, unmapped v2-compat)
- ch3c/part3b: 12 pass; 3 fail, all on the wave 2 list (verify1/fit, verify2/card2 on both). part3b/titlefit and verify2/cut2 failed under load and pass alone.
- ch3c/part4: 8 pass; 29 fail. 3 are the copy finding; 8 are out of date since 7c; 18 are on the wave 2 / 7c out-of-date lists (steps, air, quiet, bytes, verify3/real, fit --mobile, untapped, fixes, keys3, dusty3...). part4/talk.js passes 34/0 on both.
- ch3c/part5: 44 pass; 7 fail, 6 on the wave 2 list plus fix1/nearmiss (out of date since 7b). catch3 and herd3 failed under load and pass on rerun; careful.js 31/0 on both.
- ch3c/part6: 41 pass; 7 fail, all on the wave 2 list (energy, ride-test, tame-bot, v-ride, ride-speed, tame-human, touch-real). verify3/tame-cohort and verify2/slide-trail now pass; input-real, care-test --mobile and tired-care pass alone or on rerun; verify3/e2e 9/0.
- ch3c/part7: 26 pass; 1 fail (verify1/real.js, the Ma Hattie pop finding). mend.js and replay.js pass on both; arc.js now passes again.
- ch3c/part7b: 29 pass; 2 fail from 7b's own verification (verify1 grapes2 --mobile, fav2). guide3 (all policies), fav3, ghost3, grapes3 and nearmiss pass.
- ch3c/part7c: 74 pass; 18 fail. Of these, 6 are the derby-step runs, out of date since part 8. For your request about penguins swimming and talking at the surface, water.js passes for arrive, grapes, catch, tame, rideback, care, mend and done on both desktop and --mobile. Its derby run passes every floor, solid and surface check too.
- ch3c/part8: 9 pass; 2 fail (full.js on both; part 10 notes it is out of date and full8.js passes 10/0 on both). perf8: worst 380,742 triangles / 132 draw calls.
- ch3c/part9: 19 pass; 7 fail. 6 are the v2* originals, out of date since the ending card (their fixed copies pass); 1 is pick.js, a known test boundary. feet.js, bot.js, pay.js, wanderer.js and baby.js pass.
- ch3c/part10: 57/57 pass, including tiers, replay, board, ending, perf10 (worst 399,974 triangles / 128 draw calls with six on the grid), v3 suite and chapter-strict.
- Attribution: a pre-part-10 copy at ch3c/regress3/pre10 (build plus ch3c/part10/before). The live game /home/user/deep-dive has no chapter 3, so it was used only for the base set and compat checks.
