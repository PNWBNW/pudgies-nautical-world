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

## Fix round 1 (the verifier's three failures, `verify1/`)

Tests and logs for this round: `fix1/` (`fix1/run.sh` = the batch runner, logs in `fix1/logs/<tag>/`).

1. **Riders talkable while deep (fixed, `cowboys.js`).** Rosa rode her whole loop 1.6-2.6 m down and was offered
   TALK and her speech mark there; little Abe's middle reached 0.61 m.
   - `near()` for a rider now returns null unless the rider's middle (`f.pos.y + midOf(f)`) is within `TALK_BAND`
     0.55 m of the waterline (`waveAt`). The only exception is the speaker once reined in (`rein > 0.9`), so BUBBLE
     still pages their card. The speech mark follows the row, so it goes too.
   - Riders come up the same way swimmers do. While you're near the top (`TOP_BAND`) within `RISE_R` across of them,
     `r.u` goes 0 -> 1 at `RISE`/s and the seat eases up to `topSeat` (the middle just under the waterline). It only
     ever moves up. They go back to their own depth past `SINK_R`, or 2.5 m down. So Rosa rises to ride at the
     surface while you snorkel near her loop, and TALK comes once she is up.
   - The surface riders' loop seat is worked out per rider: `-clamp(depth - 1.45, 0.3, min(1.05, midOf + 0.3))`, so
     Abe's middle stays about 0.3 m under at worst. Sunny's is unchanged.
   - `verify1/rosa.js` now gives Rosa 0.30 m at worst, Sunny 0.27 m and Abe 0.38 m. Its last check ("Rosa's mark
     and TALK are not shown while she is deep") still fails as written, but that is a test artefact. Its probe loop
     only breaks when it finds her talkable with her seat under -1.4 m. That never happens now, so after 3000 ticks it
     reads the marks wherever she is: up at the surface (seat -0.81, middle -0.07) and rightly talkable.
     `fix1/rosa2.js` is the same test with that check gated on a real deep moment. It adds one check: a diver deep
     beside her loop (not near the top) is never offered TALK; 200 samples within reach, 0 talkable, and she stays
     at her depth. It passes on desktop and `--mobile`.
2. **Reined-in rider on a solid or in the sand (fixed, `cowboys.js`).**
   - `seatTop` now keeps the seat at least `MOUNT_CLEAR` (`SEAT.y*MOUNT_H + 0.3` = 1.6 m) over the highest sand
     within 1.1 m (`floorUnder`), so the stand-in stallion never reaches the floor. The old limit was floor + 0.9.
   - The rein spot is picked when the card opens, and again only if you swim more than 1.5 m from there, so turning
     no longer swings them round. `reinOk` accepts a spot only if:
     - the water there is deep enough for the surface seat (within 0.3 m of it), and
     - `world.solidDist` is at least 1.1 m at four heights from the rider's head to the stallion's tail, and
     - it is clear of `world.colliders` (boulder spheres, cylinders).
   - Spots are tried in this order: your right side, the left side, further out, ahead, behind (`REIN_TRY`), then a
     ring out to 6 m. If none is clear (the shallows by a shore), they stop where they are on their loop on the first
     pick, or stay where they reined in on a later one.
   - `verify1/shore.js` passes 9/0 on desktop and mobile. Rosa now pulls up in 2.8 m of water, `mountFloorGap` 0.45,
     with no vertex on or in a solid. Abe: 2.4 m, gap 0.36.
3. **Talking to Dusty moved the stall camera (fixed, `care.js`, from part 6).** `stallCam` no longer drops the stall
   view because a card is open. While `story.open`, `camOn` and `camHold` are frozen, so the view holds if it was on
   and doesn't come on if it was off. It picks up again once the card is shut. `verify1/camprobe.js` passes 2/0 on
   desktop and mobile; `scan.js`'s care step passes.

`verify1/scan.js` passes all 9 steps (15/0 each, desktop or mobile across the set), including `riderBelow` and the
waterline check. That check had also flagged Rosa "talkable" while she was the speaker and rising, because the scan
opens riders' cards with a direct `talkTo` while she is deep. In the game, `talkTo` is reached only through a valid
row. The speaker exception now waits for the rein-in.

Regressions after the fix (logs in `fix1/logs/{a..d,scan*,reg1,reg2,reg3,perf,perf2}`):
- All pass: `t4.js --mobile` (done, 0 errors), `vfy/title.js`, `vfy/unlock.js`, `STRICT=1 ch2/full.js --mobile`,
  `ch2/resume.js`, `ch2merge/replay/replay.js` (69/0).
- `ch3b/part3`: opening 27/0, relics 61/0, replay3 41/0, hat 33/0 and titlefit 19/0, plus `p2/` unlock, swim, bytes,
  edge and spike.
- Earlier parts: `part4/talk.js` 34/0 (desktop and mobile), `part5/careful.js` 31/0, `part6/verify3/e2e.js` 9/0,
  care-test 16/0, flow 14/0; `part7/mend.js` 16/0 (desktop and mobile), `part7/replay.js` 18/0 (desktop and mobile).
- 7c's own: `water.js` passes every step (arrive..mend 9/0 each in one run, which hit the batch's 25-minute cap
  after mend; derby and done 10/0 rerun on their own). `calm.js` 7/0.
- Perf, run alone. `part7/perf7.js`: 304,643 tris / 135 calls at the busiest view, free swim 227,466 / 119, shader
  programs 114 -> 114. `vfy/perf-reef` worst 549,562 / 199. `vfy/perf-rime` worst 454,336 / 172.
