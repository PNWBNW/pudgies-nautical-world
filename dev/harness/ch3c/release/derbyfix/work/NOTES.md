# Coral Derby: the last fixes (2026-12-23)

Edited: `build/js/derby.js` (7 hunks), `build/js/ride.js` (3), `build/js/waterville.js` (12), marked `ch3 part 8:`. Nothing else in
`build/` differs from `release/now`. No new files, lights or dependencies. Paths below are relative to this folder.

## The cause (confirmed with verify3/shallow3.js on the base: 3 pass, 5 fail)
Off Marlow's north shore the floor shelved to -1.2 to -1.5 m inside the ropes. js/ride.js needs about 1.5 m and undid the move and halved the
speed every frame, so at lat -4 to -6.5 the stallion fell from 9 m/s to 0.2 and stayed there. Being inside the ropes, it got no arrow.

The survey of the whole loop and both lanes (`t/fix/survey.js`) found no other shallow spot. It did find solid things in the way: the Wet
Barn's roof and its two north corner posts, the arch's posts (standing on the ropes), and one boulder at s 136 (inner rope).

## What changed
1. **The course is rideable rope to rope.**
   - `waterville.js`: `wvFloorDepth` is at least 2.15 m deep from the middle out to 8.6 m, rising back to the old floor by 13 m. It changes
     136 of the 2 m survey points, all off Marlow's north shore; the floor drops 1.04 m at most.
   - Plants are still *placed* by the old depth (`plainDepth`), so none moves sideways. They are then lowered by `sunk()` onto the new floor.
   - The boulder at s 136 sits 1.7 m deeper in the sand.
   - The Wet Barn's two north corner posts are gone (they held up nothing and came up inside the ropes).
   - The arch's posts stand at 8.7 m (were 7, on the ropes), and the arch is turned closer to square with the course.
   - `ride.js`: while racing (`mods.flat`), too shallow slides you along the shore (`alongShore`), slowed to 5.5 m/s at the least, never up the
     beach. While racing, you also ride over the Wet Barn's roof (it is a metre and more under the course's edge).
   - Free riding is unchanged: real shores still stop you.
2. **Sunny is second when she turns back.** First derby only (`early`): up to the tangle Sunny rides 1.5% faster and Jinx 1.8% slower; each
   has it back afterwards, so their averages over the race stay the same.
3. **A called race gets its cheer.** The cheer, sparkles and toast come first, then 2.2 s later Ma Hattie's card. The toast is new interface
   text, not a spoken line: "A cheer for you! / Every rider gets one, last place too".
4. **The line and the grid are clear.** Grid offsets are -1, 2.1, 5.2 (were 0.6, 3.7, 6.8). Ma Hattie and your spot beside her moved to just
   past the arch (`LINE_S` = 4).
5. **Hiding far coral and fish: not done, on evidence.** `t/fix/far70.js` over a whole race: the race camera looks down, so its furthest corner
   is 77 m away. Beyond 70 m it draws 0.17 fish a frame (7 at most) and at most 11k triangles. Culling by the view already does the job; a cut
   at 70 m would save almost nothing and could pop in the top corners.

Also: HELP opens when you pass Abe anywhere inside the ropes. He waits toward the inside, so from the outer rope you were 11 m off and never
got the button (it opened within 10 m).

## Proof (logs in `logs/<tag>/`, tests in `t/fix/`, pictures in `t/fix/shots/`)
| Check | Result |
|---|---|
| `ropes.js`: two full laps at each of 19 offsets, -7 to 7 (`final`) | 100% of cruise everywhere, except 89% at s 136 for +7. The bot trails its offset by up to 1 m in bends |
| `ropes.js` LANES=1: both kelp lanes, 5 offsets (`final`) | 100% of cruise |
| `shallow3.js` (`a4`) | 8/8 (was 3/8) |
| `shore.js`, desktop and mobile (`a5`) | 43/43: racing never stops you, never up the beach, the arrow shows off course; free riding still stops at shores |
| `sunny.js` (`a6`) | Sunny second at the turn 10/10, and 5/5 with a sloppy bot (0/5 on the base) |
| `cheer.js` (`a6`) | 9/9: sitting still and stopping half way both finish 6th, cheered, card, back at the line |
| `clip.js` (`a3`, `a6`) | 13/13 desktop and mobile. Closest: 0.45 m to the rope (you, beside Ma Hattie), 0.84 m to a buoy (Abe) |
| `dump.js` + `diff.py` | Everything on the changed floor keeps its height over it (within 3 cm). Folk, crabs, air stops, landmarks (coral #3, its mending spots) and snail spots are unchanged; the nearest snail spot is 14 m from the course. One shell and about ten small plants and stones went down with the floor |

**Bots winning the first derby: 10 of 10 in every set** (`race`; metres ahead of second place at your finish)

| Bot | Help, desktop | Help, mobile | Ride on, desktop | Ride on, mobile |
|---|---|---|---|---|
| decent.js | win | win | win | win |
| verify3's sloppy bot | 60 to 101 | 60 to 100 | 67 to 145 | 68 to 145 |
| hugging the inner rope (BIAS 5.5) | 61 to 102 | 60 to 101 | 103 to 107 | 102 to 107 |
| hugging the outer rope (BIAS -5.5) | 4 to 20 | 3 to 20 | 4 to 40 | 2 to 41 |

Seeds 11 to 20 on the outer rope, helping, also win 10/10 (`race2`), and so do verify3's seeds 31 to 40 with a 5 s reaction (`v3`; seed 36,
which used to come 5th, wins by 4 m).

**The outer rope is the tightest.** It is the longest way round, and helping costs time too, so some of those wins are by 2 to 4 m. Change 2
costs that bot about 2 m on average (9.6 m against 11.4 without it, `noearly`). To widen it, lower `TUNE.REF` a little.

**Performance:** busiest view 346,761 triangles (corral 1), most draw calls 143 (pier). In the race 332k / 133. Programs steady at 118.

## Scenarios that still fail, and why
None comes from these changes. "Base" means the same test failed the same way on `release/now` (logs `base8`, `regbase`).
| Test | Why |
|---|---|
| verify1 branch, edge, hud, play, surface, tired: 1 check each | Base, the same check in each. branch: the last cheer can come after Jinx's card. hud: counts the empty marks layer as an overlap. play: the slow sandbar from a stand. tired: ride.js's own "Plumb tuckered" card comes first at energy 0. surface: below. edge: the dive adds the ribbon to a hand-made save without one |
| verify2 branch: 3 | Base, the same three (by design since fix2, and riders under water, below) |
| verify3 calm3: 2, tired3: 2 | Base, the same four checks |
| part4 steps: 12, part6 ride-test: 2, part7b grapes2: 6 | Base. steps.js looks for Dusty where they stood before part 7c. grapes2 fails one different colour check from the base run |
| part7c water.js STEPS=derby: 3 | Base (4 there). It expects the riders out on their loops; on derby day they wait at the line |
| ch3b/part2 swim, bytes | Base. The current copies, ch3b/part3/p2, pass |

**Worth a look by whoever owns cowboys.js:** in verify1/surface.js, Rosa sits 2 to 2.7 m under the water after the riders are let go. It is
the same on the base, but it touches the rule that penguins wait at the surface.

Passing: part 8 full, still, tired, calm, done, prog, lanes, perf8; the rest of verify1; verify2 afterview, feats, input, jinxview, latewin,
rosette, still (both orders), tired, one, sitvar, rideonend, series, perf2; verify3 input3 (both), look3, oldsave3, perf3, ribbon3, sit3,
surface3; part4 talk; part5 grapes-test, careful, verify3/grapes3; part6 care-test, flow, e2e; part7 mend (both), replay; part7b grapes3; part7c
shore, water.js (arrive, mend, done); ch3b/part3/p2 swim, edge, bytes; t4 --mobile; vfy/title.
Not run: water.js steps grapes, catch, tame, rideback, care; water.js on mobile; part 9's tests (snails are not in this build).

## Merge notes
- Base `release/now`. A trial `git merge-file` into `/home/user/ch3-build` on Dec 23 had no conflicts in the three files. Only derby.js had
  changed there.
- After merging, anything new placed on the floor near s 515 to 565 should use `wvFloorDepth` (or `world.floorDepth`), which is the real floor.
  Inside `createWatervilleWorld`, the local `floorDepth` is now the *old* depth, for choosing places only; add `sunk(x, z)` to a height made from it.
- Rerun after the merge: `t/fix/ropes.js`, `shore.js`, `clip.js`, `sunny.js`, and part 9's pickup test (a snail near Marlow).
- `./run.sh` runs scenarios one at a time (TAG= names the log folder). `build0/` is a scratch copy without change 2; it can be deleted.
