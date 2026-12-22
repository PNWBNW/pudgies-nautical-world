# Chapter 3, part 7b: leftovers from parts 5 and 7

All edits are in the build copy `/home/user/ch3-build`. The live game, the repo and the Hewn and PNW folders were not touched.

## What was built

1. **A grazing stallion answers a look** (`js/stallions.js`).
   - New `curious()` helper. It applies when the stallion is 8 to 24 m away, the swimmer moves slower than 2.2 m/s, and the stallion is within 0.42 rad of where the penguin faces or the camera looks (whichever is nearer; the camera direction is cached once a frame).
   - A grazing stallion that is looked at stops eating, lifts its head toward the swimmer (mood 'curious') and builds `seen`. It is favourite after 0.6 s.
   - If two are looked at together, the one nearest the line of sight wins (angle x distance).
   - Look away and it grazes again.
   - Measured: favourite in 0.57 s, from 9 to 23 m, facing it or from the top with a level gaze, on desktop and mobile.

2. **Sea grapes: ripe reads bright, young reads pale** (`js/grapes.js`).
   - Ripe: `#a8ff52` x1.6. Young: `#f0d860` x0.6 (duller and yellower). Bait: `#8cff4a` x1.3.
   - The cluster material writes alpha 0.5 (the existing inkSoft mechanism), so ink keeps the outline but stops tracing each grape facet. Program key `ch3-grapes-soft-1`.
   - On screen:
     - Ripe luma is 119 to 160, against young at 92 to 97.
     - CIE76 dE between them is 30 to 55.
     - Ink covers 0 to 0.6% of a ripe cluster's pixels close up.

3. **The ghost takes its coat's colour** (`js/sneak.js`).
   - The pale ghost is mixed 85% toward the visiting stallion's body colour, in sRGB, and set again when the visitor changes.
   - On screen it measures nearer its coat than white in all 3 patches. Midnight is 50 from its coat vs 242 from white. Sunpatch is 85 vs 106.

4. **`grapes.inPatch` uses one scratch object**, with no allocation per call: 936 B sampled over 300k calls, against about 900 kB for the old code. It uses `Math.sqrt` instead of `Math.hypot`.

5. **New toast:** 'Your bubbles made it jump. <small>It will be back soon.</small>'

6. **Mending-day guide to corral #3** (`js/mend.js`). It shows only on mending day, until all 5 pieces are set, and fades out after.
   - **Floats:** 7 lantern floats (red/cream bob, post, lantern cap, line).
     - They start round the barn island's SW corner and bow outside Marlow's rock by 9 m, so a straight swim from float to float never snags.
     - Each float has a glowing lamp at the top and a glowing weight 1 m down, so they read from the surface and from under the water.
   - **Beacon:** an orange-to-gold column from the corral floor to 10 m above the water, with a ring at the surface.
     - It dims within 18 to 42 m of the corral.
     - It has thin fog, so it reads from 107 m away.
   - Everything is built at create time and hidden: 3 draw calls when shown, no new lights, and the floats bob only if motion is allowed.

No new spoken lines, no new save keys, no new lights, and `js/penguin.js` was not touched. Coat labels are unchanged: the tide coat is still 'Ocean blue'. The swimmer stays in the water and at the surface throughout. The guide is made to be read from the surface on the snorkel.

## Files touched (build)

`js/stallions.js`, `js/grapes.js`, `js/sneak.js`, `js/mend.js`.

- Originals: `part7b/before/`.
- A full pre-7b copy of the build: `part7b/oldbuild/`.

## How to test

`cd /tmp/claude-0/s/926375762468/scratchpad && GAME_ROOT=/home/user/ch3-build node harness.js ch3c/part7b/<file> [--mobile]`

| Scenario | Checks | Result |
|---|---|---|
| `fav.js` | exit 1, 8 cases | 33/0 on desktop and mobile |
| `grapes-look.js` | exit 2, canvas-only diffs for flats A/B/C, close up and from the top; `OLD=1` for the old build | 20/0 on both |
| `ghost.js` | exit 3, 3 patches, against the old pale ghost | 13/0 on both |
| `inpatch.js` | exit 4, heap sampling | 4/0 |
| `guide.js` | exit 6; see below | 15/0 on both |
| `nearmiss.js` | copy of part5/fix1/nearmiss.js expecting the new toast | 59/0 on both |

`guide.js` covers three things:
- **Visibility:** the first float shows from the barn door at the top and from 2 m down. The beacon shows from the top by the barn and from float 1.
- **Bot:** a by-sight bot steers only toward cues that are on screen, within fog and on a clear line. From 4 starts (one facing the barn) it reaches corral #3 in 49 to 53 s on mobile and 21 to 26 s on desktop. It never gets stuck and gets no air warning (lowest air 23).
- **When it shows:** on mending day only.

Regressions (`part7b/reg.sh`, logs in `part7b/logs/reg/`) all pass:
- t4 --mobile
- vfy/unlock, vfy/title
- ch2/resume, ch2merge replay 69/0, STRICT ch2/full --mobile
- ch3b/part3: opening (both), relics 61/0, replay3 41/0, hat 33/0, titlefit 19/0, and p2 unlock, bytes, swim (both), edge, spike
- ch3c/part4 talk (both), part5 careful (both), part6 e2e (both), part7 mend (both), part7 replay (both)

Perf:

| View | Triangles | Draw calls | Part 7 numbers |
|---|---|---|---|
| Mending day (part7/perf7.js), worst | 289,734 | 133 | 293,093 / 131 |
| Free swim on mending day | 225k | 119 | |
| Waterville (perf-waterville) | 264k | 126 | |
| Reef (vfy/perf-reef), worst | 529k | 219 | |

On mending day the shader programs go 110 -> 110 during the dive: they compile at load, with none built mid-dive.

Shots, all at deviceScaleFactor 1, are in `part7b/shots/`:
- `grapes-*`, with `-old` for before and `-m` for mobile.
- `ghost-*`, with `-oldpale` for the old pale ghost.
- `guide-*` and `crop-*` for the guide.

## Known gaps

- **Out-of-date test:** the old `ch3c/part5/fix1/nearmiss.js` now fails its /Bubbles!/ check, by design. The copy here has the new expectation.
- The beacon draws over the swimmer's own fog at range, and is small at the horizon (about 200 px at 107 m).
- In the sunpatch coat the ghost tint is near white because the coat itself is pale gold (85 vs 106). It is still nearer the coat.
- The head lift uses the lab model's lookAt plus the eating flag. There is no separate rear-up animation.
- vfy/perf-rime was not rerun. None of the changed code loads on that map.

## Fix round 1 (after verify1)

Edits in `/home/user/ch3-build`: `js/waterville.js`, `js/mend.js`, `js/grapes.js`. The files as they were before this round are in `part7b/fix1/before/`. Tests, logs and shots are in `part7b/fix1/`.

### Failure 1: the swim from the barn got stuck on its corners. Fixed

**Cause.** The barn's four corner posts stood 0.7 m off each corner, diagonally, just outside the roof slab's corner. Together with the roof (its solid top at -0.7 m, so a swimmer floating at the top, middle at -0.3 m and BODY_R 0.55, touched it) each post made a notch. Two contact normals, the wall face and the post, faced against any heading into the notch, so `SOL.push` cancelled all motion and the swimmer was pinned. That happened at the SW corner at (-54,-55) and the NE corner at (-41,-44).

On top of that, from the north side the floats lie straight across the barn. A heading square onto the roof's north face has nothing to slide along: the portrait 'near' and 'beacon' bots got stuck at (-42,-44).

**Fix** (`js/waterville.js`):
1. The corner posts now stand in the barn's own corners and rise through the roof's edge to the deck. They are solid only from just above the eaves (r 0.2), inside the roof's footprint, so the barn is one convex block at every depth and a swimmer slides on round the corner. Visually each post sits inside the white corner trim below the eaves.
2. The roof slab's solid top is now 0.02 m under the ridge (was 0.2 m over it). A penguin floating at the top glides over the roof, about a metre down, as over any shallows. The slab still caps the air pocket: its underside at the eaves is unchanged, and so are `inBarn` and the pocket. A diver below the top meets the roof as before.

**Also** (`js/mend.js`, lamp program key `ch3-mend-lamp-2`): past 24 m each float's lamp and weight grows about its own middle with distance, in the vertex shader, up to 3.5 times. A float 50 to 60 m off then shows as a few pixels of warm light instead of a lost speck: 7 to 20 px against 2 to 10 px (`fix1/farlamp.js`, `farlamp-oldlamp.log`). No CPU cost and no new draw call.

**Retest** (`verify1/guide2.js`, SURF=1). Every start now reaches corral #3 in 19 to 28 s, on the snorkel, with no air warning, on desktop, portrait and landscape mobile:
- POLICY=centre, STARTS=topbarn,topf1,topnorth: 9/9 reach (logs `fix1/guide2-centre{,-m,-ml}.log`).
- Default near and beacon policies, starts stall, topbarn and topnorth: 18/18 reach (`guide2-surf{,-m,-ml,-ml-b}.log`). Before, the barn and north starts were stuck after 9 to 18 s.
- 'spawn' is report-only and was never reached in 240 s, as before.

**Pixel checks still short.** The check "what it steered by was on screen in pixels" (90% needed) falls short on 1 to 3 picks in a few runs: centre topnorth on desktop and landscape, near or beacon topnorth on desktop, landscape, and topbarn portrait. Every miss is the bot steering by something a child could not see. Its sight line only tests solids and the floor, and these things are none of those:
- floats behind Marlow Island's beach and houses (f3 and f4 at 52 to 64 m from the barn's NE corner; `fix1/shots/dbg-centre-topnorth-5.png` and `-6.png`);
- floats behind the pier deck (f0 and f1 at 1.3 to 1.6 s from the north start);
- a float straight ahead hidden behind the penguin's own hat (f1 at 11 m; `dbg-beacon-topbarn-2-m.png`).

The bot still arrives each time. None of these is a game problem. Before this fix the bot got stuck before it could make those picks.

### Failure 2: from the top, ripe and young sea grapes looked the same. Fixed

**Cause.** Seen from the air, the sea's skin (`surface.js`, alpha 0.8 to 0.97) lays its own colour over everything under it. Brightness and hue gaps between clusters therefore shrink to a tenth or less.

**Fix** (`js/grapes.js`, program key `ch3-grapes-soft-2`):
- A ripe cluster also gives off a green light of its own, `vec3(0.15, 1, 0.06) * 1.8`. A cluster counts as ripe when its instance colour is past 1 in green: ripe and bait, never young or picked.
- The light is on only while the camera is up in the air, `smoothstep(0.1, 0.6, cameraPosition.y)`. It is a uniform per pixel with no per-frame JS, and no program is built mid-dive.
- Under water nothing changes: the `grapes-look` close and from-the-top numbers are as before, e.g. 122 vs 102 and 143 vs 93.

**Retest.** `fix1/grapes-top.js` is verify1/grapes2.js with the top views really surfaced (P.surfaced, camera y 1.29) at 2.5, 3.75 and 5 m:
- Ripe luma is 204 to 218 against young 164 to 184, a gap of 32 to 46 (was 2 to 13).
- dE is 24 to 38 (was 8 to 16).
- Ripe reads green-yellow (a* -25 to -43, b* +10) and young reads cyan (b* -10).
- 54/55 pass on desktop and on mobile. The one miss each is flat 1 at 5 m, where the young cluster is out of view from that spot (0 and 12 px): framing, not colour.
- Shots: `fix1/shots/gtop-new-*`.

Note: verify1/grapes2.js's own 'over' and 'top' poses leave the camera under water on most flats (its pose sets y -0.35 each tick). Only its flat 2 'over' surfaced, and that is the case that failed (`fix1/grapes2-pre*.log` reproduces it). Young clusters are left as they were, dull olive under water. That point was optional and would narrow the under-water gap.

### Regressions after both fixes (logs in `fix1/logs/`, `_status.txt`)

| Group | Scenarios | Result |
|---|---|---|
| Earlier chapters | t4 --mobile; vfy/title; vfy/unlock; ch2/resume | all pass |
| | ch2merge replay | 69/0 |
| | ch2/full --mobile STRICT | the known "crowned" card flake once; passed alone |
| ch3b/part3 | opening (both) | 27/0 |
| | relics | 61/0 |
| | replay3 | 41/0 |
| | hat | 33/0 |
| | titlefit | 19/0 |
| | p2 bytes, unlock, edge, spike, swim (both) | all pass |
| ch3c | part4 talk (both) | 34/0 |
| | part5 careful (both) | 31/0 |
| | part6 verify3 e2e (both) | 9/0 |
| | part7 mend (both) | 16/0 |
| | part7 replay (both) | 18/0 |
| | part7b guide (both) | 15/0 |
| | part7b grapes-look (both) | 20/0, after one run under 4-way load missed a cluster (0 px) and a 14.5 luma gap; passed alone |
| Perf | part7 perf7 | 293k / 133, no program built mid-dive (110 -> 110) |
| | perf-waterville | worst 259k / 123 |
| | vfy/perf-reef | worst 522k tris, 218 draw calls |
| | vfy/perf-rime | worst 460k / 170 |
