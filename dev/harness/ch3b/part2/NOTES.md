# Chapter 3, part 2: Waterville, swimmable, no story

Build copy: `/home/user/ch3-build` (the live game and the git repo were not touched).

## What was built

- **The map** (`js/waterville.js`, new). It is a 344 m square lagoon inside a warm current that turns you back on all four sides (toast "The warm current / It turns you back").
  - Marlow Island with its pier, town and windmill.
  - The Wet Barn: walls, roof, a west door and an air pocket under the roof at -2.5 m, plus one value-5 shell in its stall.
  - Saddle Key with the porch and the snail tank.
  - Three seahorse corrals with staghorn rings and gates.
  - Three Whisper Weed patches, three flats, two pools and the Blue Dip (24 m, with an air spring).
  - The derby course: 240-point loop, 590 m. Floats run ±7 m either side, joined by floating lane ropes (one instanced mesh each). The arch has pennants.
  - 8 snail spots and 2 air stops.
  - Depth: the lagoon is 6 m or less, the blue edge 15 to 18 m before the current, and the Dip 24 m.
  - Zones: Sunny shallows 0 / Ranch reef 6 / Blue edge 15.
  - Solids:
    - island and key footings, flat ledges, pool rims
    - boulders with colliders
    - the barn's walls and roof, the pier pilings and the arch posts
  - The course and the weed grids are computed lazily, so the module does nothing at load on other maps.
- **Unlock.** The map opens only once chapter 2 is finished: `s.ch2.done === true` or `completed.ch2`, on top of chapter 1.
  - There is a third title card, "Chapter three" / "Finish chapter two to unlock"; a locked card shakes.
  - A stale `deep-breath-map` key is sent back to the reef.
  - The title and journal map rows now have three columns. At heights of 340 px or less they show the names and counts only, with no icons (this keeps the 844x300 journal clear).
- **Its own shell field** `watervilleShellIds` (69 placed by depth band + 1 in the barn). A Waterville dive leaves `ch2`, `relics`, `story`, `shellIds`, `rimeShellIds` and `completed` byte-identical (bytes.js).
- **Its own fish** (`js/fish.js` `WV_SPECIES`, appended after the Rime's so old indices keep):
  - sergeant major, boxfish, needlefish (skims the surface), parrotfish, prickle puffer, spotted ray (buries in sand)
  - Lemonade Shark, Sunset Squid (bait)
  - Old Shellback the turtle: tag-only, so no points and no record. "Tagged n" in the journal, and it swims on.
- **A journal section** (`js/hud.js`): a Waterville tab with a windmill icon, the sections Sunny shallows / Ranch reef / Blue edge, and icons for the nine new species.
- **Topside** (`js/surface.js`): Waterville's sky and sea. The scenery is merged lumps: houses, ranch barn, fences, windmill, palms, Saddle Key, far shores. `setClear(k)` makes the sea surface see-through for the derby view; it is injected only on this map.
- **The story stand-in** (`js/chapter3.js`, new). It shows one welcome card and saves nothing.
- **The top-down spike** (`window.__dive.story.spike(true, {at, rider})`):
  - a 2,420-tri inkHero stand-in, a seahorse with a rider, follows the course at 1 m depth, 7 m/s
  - the camera sits 12 m up and 8 m back, looking 55° down (the measured distance back is 9.6 m, with easing)
  - it calls `topside.setClear(1)`
  - Fixed while testing: the eased camera position is now kept by the spike, not taken from the diver camera.

## Files touched (build copy)

- New:
  - `js/waterville.js`
  - `js/chapter3.js`
- Small `// ch3:` hunks:
  - `js/world.js`, `js/main.js`, `js/fish.js`, `js/hud.js`, `js/surface.js`, `js/airstops.js`
  - `index.html`: the third map card
  - `style.css`: `/* ch3 */`

## How to test

`cd /tmp/claude-0/s/926375762468/scratchpad && GAME_ROOT=/home/user/ch3-build node harness.js ch3b/part2/<s>.js [--mobile]`

Or use `./ch3b/part2/runall.sh` (no arguments runs everything; each scenario writes a log in `ch3b/part2/logs/`).

| Scenario | Desktop | Mobile |
|---|---|---|
| unlock.js | 27/0 | 25/0 |
| swim.js | 43/0 | 43/0 |
| bytes.js | 55/0 | 55/0 |
| edge.js | 21/0 | 21/0 |
| spike.js | 13/0 | 13/0 |
| perf-waterville.js | pass | pass |
| jshot.js, smoke.js, tour.js | pass | |

Perf, worst over 4 headings x 2 pitches, at the surface and underwater, at every landmark:

| View | Desktop 844x390 | Mobile |
|---|---|---|
| perf-waterville, busiest | 210,685 tris @ corral 1, 128 calls @ Wet Barn inside | 197k / 106 |
| perf-waterville, free swim | 172k / 124 | 160k / 106 |
| spike | 79k / 67 | 63k / 47 |

Budget 600k/260; the free-swim aim of 350k/190 is met.

Spike contrast: the rider against the water round it, rider shown vs hidden in the same paused frame, as a WCAG luminance ratio.

| | Ink on | Ink off |
|---|---|---|
| Desktop | 2.6 to 3.0 | 2.1 to 2.4 |
| Mobile | 2.9 to 3.35 | 2.37 to 2.82 |

The pass mark is a ratio of 1.6 or a colour distance of 60.

Regression set (logs in `ch3b/part2/logs/`, compared with `ch3b/baseline/`):

| Scenario | Result | Baseline |
|---|---|---|
| t4.js --mobile | pass, same final | same |
| vfy/title.js | 26/26 | 26/26 |
| vfy/unlock.js | ALL PASS | ALL PASS |
| STRICT=1 ch2/full.js --mobile | ALL PASS | ALL PASS |
| ch2/resume.js | ALL PASS | ALL PASS |
| ch2merge/replay/replay.js | 69/0 | 69/0 |
| vfy/perf-rime.js | 424k / 182 | 438k / 183 |
| vfy/perf-reef.js | 540k / 235 | 543k / 236 |

- No existing scenario needed copying: title.js passes with three cards.
- replay.js first failed (844x300 journal: the outfit row overlapped Main menu, because of the three-column map row). Fixed in style.css.
- perf-reef's first run gave 565k at reef2. That was fish-spawn noise: the rerun gave 540k. The reef spawn path is unchanged (it has no `world.edge`).

Screenshots: `ch3b/part2/shots/`. Desktop shots are at DPR 1. The mobile ones come from the harness's iPhone profile, at DPR 3.

- `spike-desktop-ink{1,0}-{8,72,132,192}.png`: the top-down view, ink on and off.
- `tour-*.png` and `contact-tour.png`: the landmarks.
- `unlock-*`: the title cards.
- `journal-*`: the journal head at three sizes.

## Known gaps

- No story yet: the hat, the derby race and the people are part 3. The spike is a dev hook only, with no UI.
- The journal reset's armed text still says "both chapters"; the brief wants "every chapter". There is no "Replay chapter three" button (it is hidden on Waterville).
- Look:
  - The Whisper Weed reads a little ladder-like up close.
  - The barn attic is dark when seen from the pocket.
  - The white floats are small from the derby height; the lane ropes carry the course.
  - `tour-arch.png` frames the barn wall rather than the arch (a tour framing issue only).
- The nine new species' meshes are built on every map, as the existing code does for every creature (for the journal portraits). They draw nothing off Waterville.

## Fixes after verify 1 (2026-12-20)

All in `js/waterville.js` `rawDepth()` and `WV`; tests and logs in `ch3b/part2/fix1/logs/`.

- **Flat A and Whisper Weed A and C were partly on the blue-edge slope** (deepest 14.4 m, 11 m and 7.6 m; flat A's centre 6.25 m).
  - Cause: the blue-edge falloff ran after the flat and weed shaping, and these three sat past `s = 140`, where the edge starts.
  - Fix, both halves:
    - The patch and flat lerps record a `keep` weight, and the edge term is scaled by `(1 - keep)`, so the edge can never pull a patch or flat deeper.
    - Flat A, weed A and weed C were moved inward, so they stand on the lagoon floor and not on a plateau over the drop: flat A to (-92,116), weed A to (-120,96), weed C to (124,70). Snail spot 6, which sits on flat A, went from (-96,128) to (-88,108).
  - `verify1/v-deep.js`: 7/0. Every flat is at most 3.7 m and every patch at most 4.5 m, with nothing over 5 m.
  - `v-map.js`: the flats range from 2.4 to 3.7 m and the weeds from 4.2 to 4.5 m.
- **The derby course was 5.9 m by the arch**, where the barn basin's slope ran under it.
  - Fix: after the basin lerp, the course's 2 to 4 m target wins within 9 m of the course. It is gated off inside the barn's walls (`smoothstep(0.5, 2.5, q)`) and in front of the west door (`smoothstep(3, 7, distance to the door)`), so the barn floor (6 m) and the way in stay as they were.
  - v-map: the course now runs 2.2 to 4.0 m, with no point over 4.2 m (it was 9 of 240). The north-wall and door checks still pass.
- **v-map's "its toast says so" fails**, before and after this fix. It was checked on a copy with the original `waterville.js`.
  - This is a fault in the test, not the game. In its edge block the diver never moves (`far` stays at 150 on all four sides, because `input.state.moveY` does not drive `step()` there), so it never reaches the current.
  - `part2/edge.js`, which drives the edge properly, passes, and it checks the toast.
- **vfy/unlock.js flake** ('lantern not caught'): it passed this round. Waterville code doesn't run on the reef. The notes are as before: if it comes back, run `verify1/unlockdbg.js`.

Reruns after the fix, all on ch3-build:

| Scenario | Result |
|---|---|
| t4.js --mobile | pass |
| vfy/title.js | 26/0 |
| vfy/unlock.js | ALL PASS |
| STRICT=1 ch2/full.js --mobile | ALL PASS |
| ch2/resume.js | ALL PASS |
| ch2merge/replay/replay.js | 69/0 |
| vfy/perf-reef.js | worst 470k / 199 |
| vfy/perf-rime.js | worst 454k / 184 |
| perf-waterville | worst 216k @ corral 3 / 126 calls; free swim 185k / 121 |
| part 2 swim, bytes, edge, spike, unlock (desktop) | all pass |
