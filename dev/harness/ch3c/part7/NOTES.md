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

**On Replay.** After `replayChapter(3)`, the corral stands whole until the story reaches `mend` again. Then it breaks again from zero.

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
- **`waterville.js`** (part 2's file; please review, about 9 lines):
  - Corral #3 gains `gaps: [3, 11, 19, 26, 39]`. The coral pieces at those ring positions (and either side) are drawn at size 1e-4, so the random numbers are drawn in the same order and the rest of the map is unchanged. `p2/bytes.js` passes.
  - The corral landmark gains `gaps: [{a, x, z, y}]`.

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
