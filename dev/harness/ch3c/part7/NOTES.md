# Chapter 3, part 7: Mending day

Built in `/home/user/ch3-build`. The live game and the git repo were not touched.

## What was built

The doc's "Mending day" section: a big swell has knocked loose the posts of corral #3, and the whole ranch turns out to fix it. The life lesson ("everybody helps, everybody eats") is shown through play. Nobody lectures it.

**The start.** When the step becomes `mend` (Ma Hattie's saddle card in part 6), a toast reads "Mending day *The whole ranch turns out.*". The '?' card shows the goal and a tally: five coral icons and a kelp icon, which fill in as you go.

**Coral pieces.** Corral #3 has five real gaps in its coral ring. Five broken branching-coral pieces lie in the sand nearby (our own art, ink style).
- Swim within 1.2 m of a piece to pick it up. There is no button. You carry it in your right flipper.
- Each gap has a soft gold glowing spot, a ring with a fading column. It brightens while you carry something.
- At a spot, BUBBLE reads **PLANT**. A tap, or E, sets the piece in place: a tock, a chime, a puff of sand.
- `ch3.mended` counts 1 to 5 and is saved at once.
- The ring itself: on mending day the ring's own corals in each gap (30 in all, three ring steps a gap) are gone; when a piece is set there, that gap's corals come back and the set piece stands among them. On every other step the ring is exactly as part 2 drew it, with no set piece (see Fix 1).
- The first time, Hollis's tip toast shows: "A broken piece set back in place will grow again."

**Kelp rope.**
- The gate's rope hangs frayed. A strand waits on a kelp clump by Saddle Key, with a smaller glow.
- Swim to the strand to take it. It trails from your left flipper ("Kelp rope *Hand it to Sunny.*").
- Swim up to Sunny at the gate and she ties it on ("Sunny Marlow *A tip of the hat.*"). The new rope shows and `talked` gets `rope`.

**Supper.** When all five pieces are set and the rope is tied, a two-page card opens:
1. "Supper on the pier", with our own SVG picture (a long table under lanterns, seven hatted penguins, four seahorses munching at the rail) and "Everyone at the long table under lanterns, the stallions munching at the rail below."
2. Ma Hattie Marlow: "Derby's tomorrow. Tonight, we're just neighbours."

Then `talked` gets `supper` and the step becomes `derby`. The goal still reads "The Coral Derby is coming up." (see Known gaps).

**The ranch turns out.** On mending day everyone moves to corral #3:
- Ma Hattie stands by the corral and turns to you.
- Dusty, Barnaby and Jinx work inside the ring, each with a coral piece in their flippers. Jinx grumbles at first, then works hard once two pieces are set or the rope is tied.
- Hollis sits in his chair beside it; Pip and Tumble stand by him.
- Sunny waits at the gate. Rosa and Little Abe sit their stallions nearby. Abe drops his piece now and then (it falls, lies there, and he picks it up).
- Each person moves only while out of sight, or when both places are more than 34 m from the camera. At the start of the step everyone moves at once.
- On `derby` they go home the same way.

**Talking.** While mending day is on:
- Ma Hattie: "A big swell has knocked loose the posts of corral #3." / "Broken coral pieces lie in the sand near the corral." / "Everybody helps, everybody eats."
- Hollis: "...the way real reef keepers replant coral."
- Sunny: "One gate needs new rope." / "Fetch a strand from the kelp by Saddle Key."

Every line is taken word for word from CHAPTER3.md, so the part-4 copy tests pass.

**No way to fail.** There is no timer, no loss and no fail card. A carried piece is never lost. The air stays easy: the bot's lowest air was 27 s of 30, and spots are planted from about 2.4 m above. Riding or swimming both work.

**On Replay.** After `replayChapter(3)`, the corral stands whole (part 2's ring) until the story reaches `mend` again. Then it breaks again from zero.

**Reduced motion.** With prefers-reduced-motion, the glows don't breathe, the kelp and the strand don't sway, the carried piece doesn't wobble, and the folk's work bob stops.

**Performance.** Everything is built at create time:
- `loose` (9) is one InstancedMesh: the five pieces plus four the workers hold. `set` (5) and `glow` (6) are one InstancedMesh each.
- The kelp clump, the strand and the two ropes are one mesh each.
- No lights are added. The glow is unlit, with vertex alpha.

## Files touched (all in `/home/user/ch3-build/js`)

Originals are in `ch3c/part7/before/`.

- **`mend.js`** (new, about 560 lines): the whole part, `createMend(C)`.
  - Test hooks: `state()`, `pickNow(i)`, `plantNow(g)`, `strandNow()`, `giveNow()`, `pieces`, `gaps`, `kelpAt`, `strandAt`, `gate`, `meshes`.
  - Its numbers are in `TUNE`.
- **`chapter3.js`** (1 line): `mend: ['./mend.js', 'createMend']` in `PART_FILES`.
- **`ch3story.js`** (2 lines): `pagesFor` asks `C.parts.mend.pagesFor` first, and the goal at step `mend` adds `C.parts.mend.goalHtml`.
- **`cowboys.js`** (about 30 lines, marked `// ch3 part 7:`):
  - `park(id, spot|null)` and `parked(id)`: a rider holds a spot and turns to face you while talking. Unparking picks the loop up at its nearest point.
  - Two new idle kinds, `'hard'` and `'grumble'`.
- **`waterville.js`** (part 2's file; please review, about 12 lines):
  - Corral #3 gains `gaps: [3, 11, 19, 26, 39]`. The ring's corals are drawn exactly as before (same random stream, same sizes); the ones at those ring steps and either side are registered with `reef.hideable` (Fix 1).
  - The corral landmark gains `gaps: [{a, x, z, y}]`; the landmarks gain `showGap(id, gap, whole)`.
- **`reef.js`** (shared with chapters 1 and 2; about 22 lines, marked `// ch3:`, Fix 1): `hideable(name, index)` before `build()`, and `hide(h, on)`. Hidden, the near copy's matrix is shrunk to nothing and the far copy's vertices fold onto its root; shown, both are restored. Nothing else calls it, so the reef and the Rime Coast are unchanged (`rime/base` fingerprint byte-identical).

## How to test

From `/tmp/claude-0/s/926375762468/scratchpad`, run:

`GAME_ROOT=/home/user/ch3-build node harness.js ch3c/part7/<scenario>.js [--mobile]`

To batch, use `PAR=3 bash ch3c/part7/reg.sh "<path> [--mobile]" ...`. Logs go to `ch3c/part7/logs/reg/`. Run the perf tests alone.

| Scenario | What it proves | Desktop | --mobile |
|---|---|---|---|
| `mend.js` | A bot on the snorkel, from the stall front: five pieces (PLANT each time), the strand, Sunny, supper, `derby`, in 104 s of game time with no air warning. `mended` saved 1..5; a reload after two resumes at two. | 16/0 | 16/0 |
| `idle.js` | 10 minutes doing nothing: no card, no timer, no fail toast, nothing lost, 0 saves; still finishable | 9/0 | 9/0 |
| `replay.js` | Two rounds of Replay 3: the opening plays (Skip), the corral is whole before `mend`, mending day again from 0, played through to `derby` again | 18/0 | 18/0 |
| `arc.js` | One bot in one page, from the opening (tapped through) to `derby` on the snorkel: hello by swimming, Dusty by TALK, grapes by swimming, the tame bot, a name by tap, ridden home, the stall jobs, then mending day (105.9 s). The catch is put in place as part 6's `flow.js` does. | 10/0 | 10/0 |
| `perf7.js` | Ring views at corral #3 with all ten folk (three mounted), carrying a piece, the kelp, Sunny at the gate, free swim | worst 284,403 tris / 131 calls; free swim 221,034 / 120; programs 100→100 to the supper card | 249,860 / 108 |
| `calm7.js` | Reduced motion keeps mending day still; the job works the same | 4/0 | 4/0 |
| `shots.js` | `shots/m1`..`m10` at DPR 1 | done | |

## Regressions (GAME_ROOT=/home/user/ch3-build)

All of these pass:
- `t4 --mobile`, `vfy/title`, `vfy/unlock`, `STRICT=1 ch2/full --mobile`, `ch2/resume`, `ch2merge/replay`.
- `rime/base`: its output equals `bfix/fp-reef-deep-dive.json`.
- ch3b part3: `opening`, `relics`, `hat`, `titlefit` (all on desktop and --mobile), `replay3`.
- `p2/{unlock, swim, swim --mobile, bytes, edge, spike}`, `stills-perf --mobile`.
- `vfy/perf-reef` (worst 549,722 / 219), `vfy/perf-rime` (459,188 / 172).
- `ch3c/part3b/perf-waterville` (255,231 / 125; free swim 217,660 / 116), `part3b/titlefit`, `part3b/cutscene`.
- part4: `talk`, `quiet` (both), `fit` (both), `air`, `bytes`, `steps`, `copy`, `smoke`, `perf`, `verify2/copy`, `verify3/copy3`, `verify3/real`.
- part5: `smoke`, `rush`, `creep`, `grapes-test`, `drop`, `stick`, `herd`.
- part6: `smoke`, `care-test` (both), `flow` (both), `calm`, `input-real`, `perf6` (246,756 / 115), `p5/edge`, `p5/careful-v`.

Known failures and flakes:
- **`ch3c/part4/verify2/steps.js` 25/1, pre-existing.** "BUBBLE reads the hello to its end" fails the same way on a copy of the build without part 7 (`ch3c/part7/base/`: the `before/` files, and no `mend.js`).
- **Part 6's known failures, unchanged:** `ride-test` 17/2 and `energy` 8/2 (gallop 16 against 14; a pip back in 3 s against 4 s), as in its NOTES.
- **Load flake:** `care-test --mobile` failed 7 checks under PAR=3 (real-touch timing). It passed 16/0 when run alone.
- **`ch3b/part2/perf-waterville.js` reads 0 tris after the dive.** Its save has no ch3, so the opening cutscene is playing. This is why part 3b has its own copy, which passes.
- **I overwrote `rime/base.json`.** I ran `rime/base.js` without `OUT=`, so it rewrote that default file. The new content is byte-identical to `bfix/fp-reef-deep-dive.json`, `adv/reg/base.json` and `ch2merge/logs/review/base.json` (the reef fingerprint everyone compares against). An older copy from Dec 15 may have differed.

## Known gaps and deviations

- **The resume fills gaps in order.** A reload shows the first N gaps filled, not the ones you chose. The save holds only the count (`mended`), and no new keys were allowed.
- **The goal after supper** still reads "The Coral Derby is coming up." The brief's "The Coral Derby is tomorrow." is not in CHAPTER3.md, and the copy tests require doc text (`part4/steps.js` asserts it). Ma Hattie's line says "Derby's tomorrow."
- **Rosa, Abe and Sunny work from the saddle** (parked riders). They have no standing pose.
- **Hollis's chair** moves to the corral for the day. It isn't a second chair.
- **No corral #3 herd.** The doc has none; the corral is empty while it is mended.
- **The carried piece is backlit** from the default camera. It reads as a branching coral in the right flipper (`shots/m3`), but it is darker than on the sand.
- **The folk move only out of sight.** If you stare at someone's home spot when the step changes, they stay there until you look away. At the start everyone moves at once, and that happens under the saddle card.

## Fix 1 (verify1: corral #3 never looked whole outside mending day)

**The failure was real.** `waterville.js` drew the 30 ring corals round the five gaps at scale 1e-4 for good, and outside mending day `mend.js` stood one thin set piece in each gap, so from arrival on (and at `derby`, `done`, after Replay) the ring had five wide holes with a twig in each. Reproduced with `verify1/whole.js` (`h1..h3-build.png` against `-base`).

**Root cause and fix.** The gaps were baked into part 2's map instead of being story state. Now:
- `waterville.js` draws the ring as part 2 did (no 1e-4) and registers the 30 gap corals as hideable, per gap.
- `reef.js` gains `hideable` / `hide` (near pool matrix and the far baked copy, so the gaps also show from past 24 m on mending day and close again after).
- `mend.js`: a gap's ring corals are hidden only while `step === 'mend'` and that gap isn't filled (`ringGaps()`, called from `draw` but it touches the reef only when a gap flips). The set pieces show only on mending day, in filled gaps; `set.visible = near && on`. `end()` gives every gap back. `state().ring` = gaps whole (0..5).
- Result: `verify1/whole.js` with `OUT=fix`: `h2-fix` matches `h2-base` except moving fish and caustics; `h1` differs in 131 pixels (fish), `h3` only in the animated surface (`fix1/shots/h*-cmp-fix.png`, top base, bottom fix).

**New test** `fix1/ring.js` (4/0 desktop and --mobile): on mending day the 30 gap corals are hidden in the reef's own data, ring 0; two set gives ring 2 (18 still hidden); at `derby` all back, ring 5, no set piece drawn. Shots `fix1/shots/r0, r2, r5` (near) and `fa, fb` (35 m: the far copies open on mending day, whole after).

**Tests changed** (the old "whole" meant five set pieces drawn; whole now means the ring's corals are all there and no set piece is drawn: `v.ring === 5 && v.set === 0`). Originals in `fix1/orig/`:
- `replay.js` (title, before the dive, after: whole; mending day: `ring 0` too), `mend.js` (after: `ring 5`, set hidden).
- The verifier's `verify1/replay.js` (`R title`, `arrive`, mending day `ring 0`) and `verify1/resume.js` (`F` steps whole; `D` and `B` also check `ring` equals the set count).

**Reruns after Fix 1** (GAME_ROOT=/home/user/ch3-build, logs `logs/reg/fix1_*`):
- part7: `verify1/whole` (shots), `fix1/ring` (4/0 both), `verify1/replay` 15/0, `verify1/resume` 22/0, `verify1/oldsave` 7/0, `verify1/failproof` 11/0, `verify1/real` 13/0 (both), `verify1/calm` 7/0, `replay` 18/0, `mend` 16/0 (both), `calm7` 4/0, `arc` 10/0, `idle` 9/0.
- `t4 --mobile` (errors 0), `vfy/title`, `vfy/unlock`, `ch2/resume`, `ch2merge/replay` (69/0): pass.
- `STRICT=1 ch2/full --mobile`: failed once under PAR=3 ("opening card lacks crowned", a paging-timing flake), passed alone (`fix1b_`).
- ch3b part3: `opening`, `relics`, `replay3`, `hat`, `titlefit` (desktop and --mobile), `p2/{unlock, swim, swim --mobile, bytes, edge, spike}`; ch3b part2 `unlock`, `edge` (both): pass. (Part 2's own `swim`, `bytes`, `spike` fail as they have since part 3: they meet the opening cutscene; part 3's `p2/` copies are the ones to run, and pass.)
- `stills-perf --mobile`: pass. `rime/base` with `OUT=fix1/fp-reef.json`: byte-identical to `bfix/fp-reef-deep-dive.json`.
- Perf, alone: `vfy/perf-reef` worst 544,734 tris / 221 calls; `vfy/perf-rime` 447,182 / 171; `perf7` worst 293,093 / 131 (mend, 0 set), free swim 238,708 / 121, programs 100 -> 100.
