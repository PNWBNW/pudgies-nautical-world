# Chapter 3, part 7c: penguins swim

Built in `/home/user/ch3-build`. The live game, the git repo and the Hewn/PNW folders were not touched.
Originals of every file changed are in `ch3c/part7c/before/`; `src/` holds the pieces cowboys.js was assembled from.

## What was built

Joshua's call (CHAPTER3.md "Decided" 10, BRIEF addendum 10): penguins in the water swim. Nobody stands on the sea
floor, a pier, a porch or an island any more.

**Treading water at the surface** (the player's own tread pose: upright, root pitched -PI/2, flippers sculling,
feet paddling; the waterline at the chest, 0.18 over the root, as on you):
- **Ma Hattie**: in the water just south of the pier (2.8 m off its middle line), facing the spawn until you come
  within 30 m, then turned to you. Before her hello she waves (a third baked pose, `twave`: right flipper up and
  waving, the left still sculling). Her hello fires exactly as before (near her, at the top).
- **Hollis**: in the water off Saddle Key's porch (11.5 m south of the key's middle, where it is ~2.2 m deep). His
  rocking chair is gone (he can't sit in it in the water).
- Both ride the surface waves (`topside.waveY`) plus a gentle bob, rock a little, and turn to face you.

**Swimmers below, who come up to talk** (prone swim pose, flippers stroking together, feet kicking; nose a little up
to hover):
- **Dusty** swims slow loops by the stalls in the Wet Barn, about 1.7 m off its floor; he comes up into the barn's air
  pocket and treads there to talk.
- **Pip and Tumble** play in the water off the porch (livelier loops, a little porpoising).
- **Barnaby and Jinx** (mending day) and Dusty there hover inside corral #3's ring with their coral pieces. 'work' nods
  down to the ring, Jinx's 'grumble' hangs back nose-up and sways, then 'hard' strokes fast and nods hard.
- A swimmer comes up (`u` 0 -> 1 at 0.9/s, nose up, then upright treading at their spot) when you are at the top
  within 8 m of their spot, or when you swim right up to them (3.5 m) at any depth, or while their card is open. They
  go back down (nose down, back to their loop) once you are 12 m off or 2.5 m deep, and 5.5 m from where they swim. Mending-day workers come up only
  for someone at the top, so they don't keep popping up while you plant coral beside them.
- TALK (and the speech mark) reaches a swimmer only once they are up (`u >= 0.92`), from their spot at the surface,
  so everyone you can talk to is at the surface. From the Wet Barn's floor Dusty is still talked to: he comes up to
  the pocket and TALK reaches him from there (it is 2 to 3 m above).

**Riders** stay seated on their stallions on the same loops. A rider whose card is open reins in beside you **at the
surface** (the seat lifted so the rider's middle is just under the waterline, never lower than 0.9 m over the sand);
Rosa, who rides under the water, comes up too. Mending day's parked riders (Sunny at the gate, Rosa, Abe) sit at the
surface the same way.

**Looks, names, lines unchanged.** The same pudgy `createPenguin` body, hats, bandanas, Hattie's glasses, Dusty's
straw and gloves, Hollis's moustache, Jinx's black hat, reed and spurs, Abe's too-big hat. On the prone swimmer the
bandana is a ring round the body behind the face, and the straw/reed sit at the beak's side. No line, card or speech
mark was changed.

**Never in the way.** The folk have no colliders (as before): you swim straight through someone treading water.
Talking never moves you or the camera (part 4's talk test passes, desktop and mobile).

**Reduced motion.** No bob, no strokes, no rocking, no wander: those treading float perfectly still at the mean
waterline; swimmers hang still at their spot below. A swimmer still comes up to talk (the rise is how you reach
them), then floats still.

## How it is cheap

Each person is still exactly two meshes (their skin, and one vertex-coloured mesh for the rest), the same triangles
as before. The strokes are **two morph targets** on those meshes: each moving pose (`tread`, `twave`, `swim`) is baked
at four stroke phases a quarter-turn apart, which gives the stroke's first harmonic exactly
(`pos(p) = mid + cos(p) A + sin(p) B`); per frame a person sets two influences (`cos`, `sin` of their own stroke
phase), shared by both meshes. Gloves ride the flipper tips' own offsets. Swapping pose (swim <-> tread) swaps
geometry on the same meshes. No new lights, materials beyond the folk's own, nothing added after load (all poses are
baked at create time and compiled by the title's warm-up; morph variants are present from the start).

## Files touched (all in `/home/user/ch3-build/js`)

- **`cowboys.js`** (rewritten around the old part 4/7 code): the poses `tread`, `twave`, `swim`, `sit`
  (`posed`, `pivotsOf`, `stroke`, `sample`, `bakeMoving`); `personGeo` gives each person's rest mesh the morph
  targets; the cast gets `kind: 'tread' | 'swim' | 'ride'`; new SPOTS (in the water); `place(id, spot)` takes
  `{ x, z, yaw, turn, hx?, hy?, hz?, wander? }` (the surface spot, and for swimmers where they swim); `tread()` and
  `swimmer()` per frame; `holdAt(id, out)` for mend.js; riders rein in / park at the surface (`seatTop`). TUNE gains
  `RISE_R, SINK_R, TOP_BAND, CLOSE_R, RISE, CLEAR, BOB, TREAD_RATE, SWIM_RATE`. API kept: `where, place, setIdle,
  setMount, park, parked, folk, riders, list, SPOTS, LOOPS, CAST`.
- **`mend.js`** (~6 lines, marked `ch3 part 7c`): mending-day spots give swimmers a hover height (2 m over the sand,
  the kids 2.2-2.4 m and a little wander); the workers' coral is held at `cowboys.holdAt` (in front of the flippers
  in any pose).
- **`ch3story.js`, `care.js`**: one comment each (Ma Hattie off the pier; Dusty swims by the stalls). No code.

## How to test

From `/tmp/claude-0/s/926375762468/scratchpad`:
`GAME_ROOT=/home/user/ch3-build node harness.js ch3c/part7c/<scenario>.js [--mobile]`
Batch: `PAR=3 TAG=x bash ch3c/part7c/reg.sh "<path> [--mobile]" ...` (logs in `ch3c/part7c/logs/x/`).

| Scenario | Proves | Desktop | --mobile |
|---|---|---|---|
| `water.js` (`STEPS=...` to pick; ~3 min a step) | For every step arrive..done: a snorkel bot tours every folk (under the water near them, then at the top by them) and talks to each rider. Every 5 frames every vertex of every folk mesh out (skin with its stroke applied, feet, hats) is scanned: none within 0.3 m of the sea floor (closest seen 0.74 m, mending day 0.98 m), none inside a solid; anyone TALK reaches, and every rider reined in or parked, has their middle within 0.6 m of the waterline (worst ~0.31 m); the snorkeller gets TALK for each at the top with no air warning; swimmers stay below while you are deep (where it is deep enough); each moves between frames; swimming through someone is never blocked | 9 steps pass | 9 steps pass |
| `calm.js` | Reduced motion: every folk out of the saddle exactly still (position, rotation, influences) over 2 s; a swimmer still comes up to talk and floats still | 7/0 | 7/0 |
| `look.js` (`STEP=arrive|mend|gallery`) | Screenshots, two frames each 0.25 s apart (`*.png`, `*-b.png`) | shots | |
| `old/p4/{steps,air,fit,quiet,bytes}.js`, `old/p4v3/real.js`, `old/p7/arc.js` | Copies of part 4's and part 7's tests that assumed Dusty stands on the barn floor and answers at once: they now wait ~2 s for him to come up (air.js: "beside Dusty" is by where he swims, deep). quiet.js: the rider stays are 1.5 s x 7 (Rosa's 4 s stays were already flaky on the build before 7c: 1 of 4 in range) | all pass | |

Shots (DPR 1, 844x390) in `shots/`: `hattie`, `hollis` (Hollis treading, the kids swimming by him), `kids-up`,
`dusty-up` (Dusty treading in the air pocket, seen from below), `g-swim-front` / `g-swim-side` (Barnaby and Jinx
swimming, `-b` the next stroke), `g-wave` (Hattie waving), `m-*` (mending day), `zoom-hattie.png`, `zoom1.png`.

## Regressions (GAME_ROOT=/home/user/ch3-build)

All pass (logs in `logs/ra`, `logs/w5`, `logs/perf`, `logs/perf2`):
- `t4.js --mobile` (done, 0 errors), `vfy/title.js`, `vfy/unlock.js`, `ch2/resume.js`, `ch2merge/replay/replay.js` 69/0,
  `STRICT=1 ch2/full.js --mobile` (failed once on chapter 2's opening card, "lacks crowned", nothing of ch3; ALL PASS on
  the rerun).
- `ch3b/part3`: opening 27/0, relics 61/0, replay3 41/0, hat 33/0, titlefit 19/0; `p2/` unlock, swim, bytes, edge, spike.
- `ch3c/part4/talk.js` 34/0 desktop and --mobile, copy, smoke, `verify3/copy3`; `part5/careful.js` 31/0;
  `part6/verify3/e2e.js` 9/0, care-test 16/0, flow 14/0; `part7/mend.js` 16/0 (also --mobile), `replay.js` 18/0 (also
  --mobile), idle 9/0, calm7 4/0, `fix1/ring` 4/0.
- Old tests that assumed standing folk fail as written (steps, air, fit, quiet, bytes, verify3/real, part7 arc: Dusty
  no longer answers the instant you are teleported to the barn floor). Their copies in `old/` pass: steps 23/0, air 9/0,
  fit 45/0, quiet 6/0, bytes 13/0, real 27/0, arc 10/0. The originals were not edited.
- Perf, alone: Waterville's busiest view (`part7/perf7.js`, mending day with all ten folk) 307,105 tris / 135 calls
  (was 293,093 / 131: the same triangles per person, the folk sit elsewhere now); free swim 237,148 / 121;
  `part3b/perf-waterville` 246,955 / 125. Shader programs 114 -> 114 through mending day (was 100: the morph variants,
  all compiled at the title's warm-up, none after). `vfy/perf-reef` 534,384 tris / 217 calls, `vfy/perf-rime` 457,040 /
  170 (no folk there; as before within noise).

## Known gaps

- **Hollis's rocking chair is gone** (doc: "rocking chair"; he treads water now). Part 7's NOTES line "Hollis's chair
  moves to the corral" no longer applies.
- **The Wet Barn's roof is one solid slab** from the eaves (-1.9) to the ridge for collisions, but it is drawn as two
  slopes over the air pocket. Dusty treading in the pocket has his head and hat under the drawn slopes, inside that
  collision slab (water.js treats the space under the drawn slopes as air).
- **Teleporting next to a swimmer** no longer gives TALK in the same frame: they take about a second to come up.
  A swimming player never sees this (they come up from 8 m off), but old tests that teleport had to wait (copies in
  `old/`).
- **The swimmers' pose swap** (prone swim -> upright tread at the top) is a cut at the moment they reach the top,
  nearly vertical; small, but visible if you watch closely.
- **Kids near the porch**: the water there is only ~2 m deep, so a snorkeller there is always "near the top" and the
  kids come up whenever you swim close; water.js's "stay below while you are deep" check is n/a there.
- Hattie's waving flipper: the wave reads at a few metres; from far off it is small.
