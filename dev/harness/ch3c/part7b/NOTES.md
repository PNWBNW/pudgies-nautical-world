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
