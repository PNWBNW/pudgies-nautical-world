# Chapter 3, build-plan part 6: Taming, riding and care (notes)

Build copy: /home/user/ch3-build. Nothing in /home/user/deep-dive or /home/user/pudgies-nautical-world was edited.

## What was built

- **Taming** (`js/tame.js`). A landed jump hands the stallion over from the sneak part. It rises, then bucks in bursts of 4 to 6. Each buck gives a 0.6 s tell (head and tail), then a 0.6 s strike, then a 0.3 s gap. The player leans against each buck with left/right (stick, A/D or the arrows). The calm arc above the stallion carries the trust needle.
  - A breather (3 s) comes after each burst, and a FEED row (+0.1 trust) shows if you carry a grape.
  - If the needle stays at the edge for 0.5 s, the stallion slides you off kindly: half the trust is kept, it goes to another patch, and the step is `catch` again.
  - When it is tamed, it nuzzles you. Then comes the "Tamed!" card with three name buttons (tap them, or press keys 1/2/3; there is no text field).
  - Naming writes `ranch.stallion {name, coat, energy:1}` (the coat is kept) and step `rideback`, then puts you in the saddle.
  - The stallion shows its own fear and energy (crest, ears, gait). The HUD shows neither.
- **Riding** (`js/ride.js`).
  - Speeds: cruise 9 m/s, against 6.5 for swimming. A gallop goes to 14 m/s for 1.2 s and uses a pip; the 3 pips come back one every 4 s (6 s when tired).
  - Steering and tilting use the same left stick, keys and right thumb as swimming. Letting go of the tilt brings the stallion back to the surface band.
  - It keeps out of rock (it glances off), the floor, the shore and the map edge. It is never ridden into the barn: it walks in and ducks at the door.
  - Air works as usual: the ticks show while under, and the snorkel band is safe.
  - Energy drains while ridden, slowly, and faster at a gallop. Below 0.4 it is tired: slower, with pips back in 6 s. At 0.15 it is worn out: it hops you off with the card "Plumb tuckered" and can only be led home at a walk.
  - Energy is saved on hop off, at each stall job, and at most every 15 s while riding.
  - Hop on and off: a 44 px `#ch3-mount` pill to the left of '?', or the Q key. Within 7 m of the Wet Barn door, getting off walks the stallion into its stall.
  - Its spots: the stall, corral #1, or "near" (it waits where you left it).
- **Care** (`js/care.js`). There are three jobs at the stall front, each shown on BUBBLE:
  - FEED: a grape if you carry one, else hay from the rack. The food flies 0.7 s, then the stallion munches.
  - BRUSH: hold for 2 s; a hold ring shows on the button, with sparkles and a lean.
  - BEDDING: the old brown bed is swapped for fresh green. Its own bed picture shows on BUBBLE and above the bed.
  - Each job gives +0.25 energy. Ticks show in the air slot.
  - The first evening (step `care`): when all three are done you get the card "Saddle and bridle" with two pictures and the doc's copy. Then the tack goes on, the step becomes `mend`, and Ma Hattie walks the stallion out to corral #1.
  - Later rests end with the toast "All done!" and the stallion leaves the stall.
- **Camera** (`js/ch3cam.js`). One shared camera director eases from main.js's camera and back, so getting on and off never jumps.
  - It keeps the camera out of rock and the floor.
  - While taming, the view is fixed. While riding, the camera sits behind and a little to the side, higher at the top and looking down.
  - The field of view widens a little with speed (+3 cruising, +8 galloping), except under prefers-reduced-motion. There is no shake.
- **Copy** comes from CHAPTER3.md. No card says fail, wrong or lost. Pronouns as the brief says: Ma Hattie and Sunny "she", PNW.X "he", the rest they/them; the stallion is "it", as in the doc.

## Files touched (all in /home/user/ch3-build/js)

- New: `tame.js`, `ride.js`, `care.js`, `ch3cam.js`.
- `chapter3.js`: three rows added to `PART_FILES` (tame, ride, care; lines 27-29, commented "part 6").
- `talk.js` line 74: an act row may bring its own picture (`row.svg || GLYPH[g] || GLYPH.talk`). The copy before the edit is in `ch3c/part6/talk.before.js`.
- Not touched: `stallion.js` (the lab's file, driven through its API; the tack uses `h.tack`), `penguin.js` (`RIDE_SEAT` and `update(dt,{ride,speed,lean})` are used as they are), `waterville.js`, `main.js`, the saves, and the save code.
  - There are no new save keys: everything goes through ch3state (`setStep`, `patchRanch`, `patch` talked ids `fed/brushed/bedded/saddled`).
  - There are no new lights. All meshes are made at create time; programs stayed at 92 → 92 after the rewarm.

## How to test

From `/tmp/claude-0/s/926375762468/scratchpad`, run `GAME_ROOT=/home/user/ch3-build node harness.js ch3c/part6/<scenario>.js [--mobile]`. Or batch them with `bash ch3c/part6/reg.sh "<path> [--mobile]" ...` (PAR=3 at a time; logs and `_status.txt` go to `ch3c/part6/logs/reg/`; run the perf scenarios alone).

| Scenario | Checks | Desktop | --mobile |
|---|---|---|---|
| smoke.js | Tame, name, ride, home, the three jobs | PASS | PASS |
| tame-bot.js | 20 seeds of an 80%-right bot: all tamed within 3 tries, one-try tames take 25 to 35 s; tells 0.6 s; no repeats; do-nothing slides off with half trust; FEED | 14/0 | 14/0 |
| ride-test.js | Cruise vs swim over 50 m (6.57 s vs 8 s), gallop and pips, steering, air, let-go rise, walls, rock, shore, floor, edge, pill and Q | 19/0 | 19/0 |
| care-test.js | The three jobs, the hold ring, energy, the saddle card, corral #1, later rests (PORTRAIT=1 for portrait) | 16/0 | 16/0 |
| energy.js | Drain, tired, worn out, walk home, saves (on hop off, at a job, every 15 s at most) | 10/0 | 10/0 |
| flow.js | From the catch through to step mend, played as a person would | 14/0 | 14/0 |
| input-real.js | Real touch and keyboard events | 7/0 | 7/0 |
| calm.js | prefers-reduced-motion: no field-of-view kick | 3/0 | 3/0 |
| perf6.js | Busiest views | Worst 261,613 tris / 113 calls (riding by corral #1); programs 92→92 | Worst 240,079 / 90 |
| shots.js | Screenshots at DPR 1 in `ch3c/part6/shots/` | done | done |

Regressions all pass:

- t4; vfy/title, unlock; STRICT ch2/full --mobile, resume, replay; perf-reef (553,614 / 218) and perf-rime (457,668 / 172).
- ch3b part2/part3; part3b (perf-waterville worst 254,569 / 124).
- part4 (all, verify3 included).
- part5: smoke, creep, grapes, drop, stick, herd, perf5, careful, rush; verify1, verify2, fix1, fix2.

Three part-5 checks changed meaning, because they asserted "no tame part yet". Part 6's copies, with the new expectation, are in `ch3c/part6/p5/`:

- `edge.js` (15/0): a landed jump → it bucks → doing nothing slides you off → catch.
- `careful-v.js` (13/0 desktop, 19/0 mobile): after the catch the step is `tame` and taming is under way. The catch toast is read from the whole toast stack, since the tame tip now follows it.
- `creep2.js` (4/0 for PATCH 0, 1 and 2): between lips, a stallion being tamed is let slide off first.

The originals in part5 are unchanged.

## Deviations from the brief

- **The hop-on control** is the `#ch3-mount` pill (44 px, by '?') plus the Q key, not the outfit button, as the brief allows. The Q key is new: please flag it in the help card if wanted.
- **The camera** is a small shared helper file (`ch3cam.js`, `C.cam`), not code inside one part, because tame and ride both use it.
- **FEED while taming and at the stall** uses a grape first, else hay (from the rack, at the stall).
- **BEDDING** shows its word on BUBBLE and a bed picture over the bed. That needed the one-line talk.js hunk.
- **The stallion is never ridden inside the barn.** Getting off near the door walks it in (it ducks under the lintel). The doc has you "ride it home"; this is the nearest that keeps it out of the walls.

## Known gaps

- **At the surface, the rider hides the stallion's head.** The camera behind and above shows the penguin and the crest, but not much of the head. Under the surface it reads well. I tried several SURF, TOP_NOSE and camera heights; the current ones are the best trade-off.
- **The stall front rail** sits between you and the stallion's head when you feed or brush. It reads fine, but the rail stays shut.
- **main.js's "Surfaced!" toast** can show while riding along the surface band.
- **At the first naming**, the tame tip toast can sit over the card's top edge for a moment on small phones.
- **The bucking plays at full size under reduced motion.** It is the game; only the camera calms.

## For the penguin lab

Nothing is required: `RIDE_SEAT` and the `ride/speed/lean` pose worked as given. Two things would help the gap at the surface:

- A slightly slimmer or lower seated pose, so the head shows past the rider.
- A quartering camera hint from the stallion rig, for example a head anchor to aim at.

## Fix round 1 (verify1)

The verifier's eight failures, all fixed in `/home/user/ch3-build/js`. Copies of tame.js and ride.js from before the round are in `fix1/tame.before.js` and `fix1/ride.before.js`. Scratch tests and logs are in `fix1/` (`reg.sh`: `RUN=x PAR=n bash fix1/reg.sh "path [--mobile]" ...`, logs in `fix1/logs/<RUN>/`). A copy of the build with the old tame.js and ride.js is in `fix1/base/`; it is used for the A/B checks.

### What changed, file by file

- **tame.js**
  - Judging: the first clear lean inside a buck's window is the one judged. Leaning both ways, or mashing, can't pass. A miss kicks the needle out (WRONG 0.28 the wrong way, KICK 0.1 for doing nothing; trust softens both by 30%). A burst fills only from the leans actually ridden well (GAIN 1.5: each good lean gives GAIN/(3·burst) of trust, capped at a third a burst). Burst ends have no top-up. The needle settles back in a breather only after at least one good lean. FALL table removed. DRIFT 0.05.
  - Camera: it sits behind and to the side, high (CAM_BACK 4.8, CAM_SIDE 2.4, CAM_UP 4.4), looking at the head. During the rise the stallion wheels round to the way you face. The view never swings.
  - The arc is placed after the camera is final (a `cam.after` hook), beside the rider, on the side away from the head's projected position (sticky side, 96 px). It never covers the head or its tells.
  - The rider's tilt on a breach is clamped (pitch × 0.55, at most ±0.8).
  - Dusty's tip has the doc's whole line. The naming card says "lilac pearl" (lower case).
- **ride.js**
  - GALLOP 16 (doc table, marked proposed: 14), ACCEL 6, EASE 3 (after a gallop, held at a run, it slows gently).
  - SURF -0.4 (was -0.85): the stallion rides higher, head and crest out.
  - Camera behind its right shoulder (CAM_BACK 4.2, CAM_SIDE 3.6, CAM_TOP_UP 2.0). It leads by speed, so at a run it stays at your shoulder.
  - Hop-on: the stallion turns to your heading. Your view stays, and rideCam runs from the hop's start.
  - Tired, ridden: it rides lower (TIRED_SINK 0.22) with its head down (TIRED_NOSE 0.16), its gait slows, its wake thins, and every 2.4 to 4 s it sighs (a puff of bubbles and a soft sound).
  - The Giddy-up toast names the keys on desktop (W, A/D or the arrows, Space, Q). The pill's title says "(Q)".
- **ch3cam.js**: `after(fn)` hooks run once the camera is set. On re-engagement more than 30 m from main's camera, the camera starts again from main's view. While easing out, it drifts back toward main's camera, which removes the stale-position jump on hop-on.
- **care.js**
  - The job point is raised to y -3.3, inside the breathing band.
  - The jobs are valid from the last 3.6 m of the walk into the stall, so BUBBLE never blanks or lags.
  - While jobs are due and you are at the job point, Dusty's TALK row stays quiet (it no longer steals BUBBLE).
- **ch3story.js**: a story card clears the toast stack when it opens, so job toasts never cover the saddle card.
- **satchel.js**: the saddle and bridle card art is recoloured to the tack's red #d8362f and teal #18a7a0. Only the two SVG strings changed.
- talk.js was not touched in this round.

### Results (ch3-build)

- verify1, desktop and mobile where the verifier runs both:
  - v-tame 9/0: kid, novice and keys 20/20 within 3 tries; nothing and wrong never tame; mash 2/20; head under at most 0.60 s.
  - v-cam 7/0: hop-on at most 1.24°/frame (was 11.4).
  - v-ride 16/1. Gallop-spam 100 m takes 7.57 s against dash-spam 8.8 to 9.2 s; a 50 m ride takes 6.3 s against 8 s swimming. The one fail is the pinned "tired gallop 12.6": it is now 14.4, which is 90% of 16.
  - v-stall 5/0 (both), v-barnair 5/0, v-e2e 6/0, v-input (both), v-save 15/0, v-calm, v-leap, v-tameseat, v-shots (both) all pass.
  - v-perf passes.
- Part 6's own tests:
  - smoke, care-test, flow and calm 0 fail (both). care-test --mobile failed 7 under PAR=3 load and passed 16/0 when run alone.
  - input-real: desktop 7/0. Mobile fails "it steers" (-0.56 against < -0.6). That is frame-bound: main caps dt at 0.05 and the sample is 1 s of wall time, so 7 frames × 0.05 × 1.6 rad/s = 0.56. The old build (`fix1/base/`) fails go and gallop in the same environment, at about 7 fps in mobile emulation.
  - ride-test 18/1 and energy 8/2: the checks pinned to gallop 14 (and tired 12.6) now read 16 and 14.4.
  - tame-bot 13/1: its 80%-right bot's first-try tames run 28.4 to 37.5 s (median 31.4), against its 25 to 35 s check. The doc says "about 25 to 35 s". The verifier's weaker bots take longer (median 40.5 s), because only well-ridden bursts fill a third.
  - perf6: worst 276,832 tris / 125 calls (riding by the corrals), programs 92→92.

### Deviations to flag

- Gallop 16 m/s (the doc's riding table, marked proposed, says 14). At 14, gallop-spam was no faster than dash-spam swimming (dash 14, cooldown 0.5).
- First-try tames take longer for less accurate players (median about 40 s for the verifier's bots), the price of mashing not winning.
- The stallion rides higher at the surface (SURF -0.4) and the ride camera sits off its right shoulder.

## Fix round 2 (verify2)

Six failures from `verify2/`. Copies of the files from before this round are in `fix2/<file>.before.js` (tame, ride, care, ch3cam, stallions, sneak, main; sneak.js was not changed in the end). New tests and shots are in `fix2/`. Logs are in `fix2/logs/<run>/` (`RUN=x PAR=n bash fix2/reg.sh "path [--mobile]" ...`).

### What changed, failure by failure

1. **The stallion went back into its stall after a later rest.** Fixed in `ride.js`.
   - `leaveStall()` (after "All done!") sets a `restDone` flag.
   - While the flag is set, the follow/wait logic never sends it into the stall. The flag clears when you hop on, when the test's `place()` runs, at `begin()`, or when you are more than 16 m from the door and out of the barn (`REST_CLEAR`).
   - The `P.pos.x > barn.x0` clause is gone. It now goes in by itself only at `rideback`, or when its energy is below 0.999.
   - So `newRest()` is not called again during the same visit, and the jobs stay done.
   - `verify2/care-energy.js`: 13/0 (it was 12/1). The trace is now toDoor → near → near…, with done [true, true, true].
2. **No trail and a slow rehome after a slide-off.** Fixed in `stallions.js`.
   - `rehome()` marks the stallion `rehoming`. While it travels rehomed, the shy/dart override is skipped and it swims at 5.6 m/s (`TRAVEL`; a swimmer cruises at 6.5, so a kid can follow it), easing to 4.5 m/s within 25 m. It keeps an eye on a follower.
   - When it arrives it grazes for 10 to 15 s, then stays near its new patch for 60 s (`SETTLE`: `pickTarget` uses the patch, within 8 m, and ignores its band-mates), so whoever followed the sand finds it.
   - Travel after a bolt or a meal (`release(h, true)`) is unchanged, so part 5's herd, rush, careful and creep tests are unaffected.
   - Results:
     - `verify2/slide-trail.js` is now 6/3. All 4 runs leave 85 to 180 puffs, and both stay-put cases arrive (0 m and 4 m).
     - Its two remaining "following" failures come from the test, not the game. `B.swim()` returns without a tick when the bot is already within its radius of the follow point. When the bot keeps up perfectly, the game freezes (stallion 0: 1,800 loop turns, about 5 ticks).
     - After arrival, the bot keeps charging at 6.5 m/s toward a point 6 m behind a grazing stallion, so it darts. That is part 5's sneak rule working as designed.
     - The corrected copy, `fix2/slide-trail2.js`, ticks when the bot is already in place, stops chasing once the stallion has arrived, and uses "nearest distance < 15 m (and < 20 m at 60 s)". It passes 9/0, with the nearest distance 0 m in all 4 runs.
3. **A sticky thumb never tamed.** Fixed in `tame.js`.
   - If a lean has been held the same way for at least 0.45 s (`STALE`) when a tell begins, that buck doesn't judge it. Once the thumb comes back under `LEAN_MIN` or swings another way, the normal "first clear lean" judging resumes.
   - A held lean neither wins nor loses a buck. Holding one way forever gives a kick on every buck and slides you off, so it is no exploit.
   - The 0.45 s threshold is there because ignoring every carried-over lean let mashing win more often (5/20 within 3 tries at GAIN 1.8). Mash flips every 0.3 s, so its leans are never older than that.
   - `verify2/tame-human.js`:
     - sticky 20/20 within 3 tries (18 on the first try); it was 0/20.
     - kid 20/20, slow 20/20, keys 20/20; nothing and wrong never tame.
   - `verify1/v-tame.js` 9/0: mash 2/20, the limit is 3.
4. **You couldn't see the stall jobs.** Fixed in `care.js`.
   - The job point moved out to 2.2 m from the stall's front rail (`JP_BACK`; it was 1.5 m). The stallion's head now reaches toward you, not up under your penguin.
   - While you are at the job point with your stallion in its stall, care asks `ch3cam` for a three-quarter view from the stall front's south side (`CAM_X -0.5, CAM_Z -3.9, CAM_Y -2.9`, rate 3), aimed at its head and flank with a little of you in the frame. It holds 1.2 s after a job ends or the stallion walks out, then eases back to the chase camera.
   - Dusty is now fully in the frame, beside you; the hat no longer clips.
   - Under prefers-reduced-motion it is the same ease, with no field-of-view change.
   - `care.munching` was a getter copied once by `Object.assign` (it was always false). It and the new `care.camOn` are now live getters. `jobPoint` and `bedPoint` are plain properties, the same objects as before.
   - `fix2/stallcam.js`: 4/0 on desktop and mobile. Its body sits 0.92 (desktop) and 1.5 (mobile) screen units from your penguin, its snout is clear, and the camera lets go within 2 s of swimming off.
   - Shots: `fix2/shots/stall-{at,munch,brush}final*.png`, and `care-brushed.png` / `touch-brush-holding.png` re-shot by the verifier's tests.
5. **Riding was only a little faster than spam-swimming.** Partly fixed in `ride.js`; the rest is not a problem.
   - `PIP_BACK` 4 → 3 s. This departs from the doc's proposed "one back every 4 s".
   - Gallop riding over 300 m now takes 21.5 s, against 24.77 s for the best charge-dash spam: 13% faster (it was 6%).
   - Cruise stays at 9, as in the doc and in the verifier's own pinned checks (`care-energy`: 9 and 8.1; `ride-speed`: "cruise tops at 9").
   - "Stick riding beats dash-spam swimming" is not a fair bar:
     - Dash-spam swimming averages about 11.5 m/s. Stick riding could only beat it with a cruise above about 12, which would make the gallop pointless and break the doc's 9 against 6.5.
     - Riding at 9 is 36% faster than stick swimming and needs no tapping.
6. **Copy and feel.**
   - (a) Tame time: GAIN 1.5 → 1.8 (in `tame.js`). A burst now fills its third when a little over half its bucks are ridden in time; it was two in three.
     - First-try tames: kid median about 35 s (29.9 to 43.5), slow about 34 s, sticky about 37 s.
     - The 80% bot in `tame-bot.js` gives a median of 29 s (25.4 to 36.0).
     - Mash stays at 2/20.
     - Burst size stays at 4 to 6, as the doc says.
   - (b) The "Surfaced!" toast: a one-line `// ch3:` hunk in `main.js:515`. The once-per-dive surface tip does not fire while the story steers (`ctrl` non-null: taming, riding, the jump). It still fires the first time you surface swimming.
     - On the reef and the Rime there is no `story.control`, so `ctrl` is always null and the behaviour is byte-identical.
     - The game logic doesn't change. `vfy/title`, `vfy/unlock`, `t4`, `ch2/*` and `replay` all pass.
   - (c) The rider hid the head at the surface: `ride.js` now has camera values for the top only (`CAM_TOP_BACK 3.6, CAM_TOP_SIDE 5.4, CAM_TOP_UP 2.4, CAM_TOP_LOOK 4, CAM_TOP_LOOK_Y -0.2`). The view comes more round its side, and the head, eye and bridle show beside the rider. Underwater values are unchanged.
     - `ch3cam` now eases back to main's camera at 3/s at most (`EASE_OUT`). Without the cap, hop-off from the wider top view moved 0.91 m in one frame. `v-ride`'s camera check reads 0.77 m and 3.4° a frame (the limit is 0.9 m and 12°).
     - `fix2/ridecam.js`: 4/0 on desktop and mobile. Shots: `fix2/shots/ridecam-*final*.png`.

### Results (all with GAME_ROOT=/home/user/ch3-build)

- **Regressions the task named:**
  - `t4 --mobile` passes alone (first run under PAR=3: "the ending screen closed by itself", a load flake).
  - `vfy/title`, `vfy/unlock`, `STRICT=1 ch2/full --mobile`, `ch2/resume` and `ch2merge/replay` pass.
  - `vfy/perf-reef` (worst 515,875 tris / 219 calls) and `vfy/perf-rime` (440,903 / 172) pass, p95 16.7 ms.
  - ch3b part2 and part3 pass: `p2/{unlock,swim,swim --mobile,bytes,edge,spike}`, `opening` (both), `relics` (both), `replay3`, `hat`, `titlefit`, and `perf-waterville` (part2 and part3b).
  - `ch3b/part1/art3/stills-perf --mobile` passes.
- **Part 6's own tests:**
  - smoke, care-test, flow (both), calm, input-real and perf6 pass. perf6's worst is 246,059 tris / 115 calls; programs 92 → 92.
  - `verify2/perf.js` passes (229,787 / 102).
  - `verify1/v-cam`, `v-stall`, `v-e2e`, `v-barnair` and `v-save` pass.
  - `verify2/keys` and `saves` pass.
  - Part 5's herd, rush, careful, creep, smoke, drop and stick pass, as do `p5/edge` and `p5/careful-v`.
- **Known failures, pinned to the doc's or older numbers:**
  - `ride-test` 17/2, `energy` 8/2 and `v-ride` 15/2: gallop 14 against 16 (from fix round 1), and a pip back in 4 s against 3 s (this round).
  - `tame-bot` 13/1: one first-try tame took 35.97 s against its 25 to 35 s check.
  - `ride-speed` 7/2:
    - "stick beats dash-spam" (point 5 above).
    - "worn out (0.1) hops you off". The test sets energy to 0.1 and mounts. The worn-out hop-off fires once a dive, and the walk-home ride after it is allowed by design. Not this round's.
    - The run is flaky: in some runs swim-tap's dash locks onto a fish and dives (minY -3.7 / -6.6), which sets the sticky air warning for every later trial. With the old main.js it fails the same way, and two more runs were clean.
- **Not in the list, flagged:**
  - `tame-human`'s "camera fixed while it bucks (<= 3°)" reads 3.6 to 3.9° of pitch and 0.21 m. In the verifier's run it was 8.6° and 1.49 m. The heading check (yaw <= 2°) passes.
  - `touch-real --mobile`'s "left thumb up: it goes at 9 m/s" reads 7.45. It was the same in the verifier's run: a wall-time sample at about 7 fps in mobile emulation.
  - `e2e-snorkel` at its default SEED=3 slides off. The bot's own LCG makes it lean the wrong way on its first three bucks whatever the build, so the slide-off is correct. SEED 2, 4, 5, 6 and 7 all tame and pass 7/0.

### Deviations to flag

- Pips come back every 3 s (the doc proposes 4).
- The stall job point is 2.2 m out from the rail, and the stall jobs have their own camera.
- The rider's camera at the surface sits further round to the side.
- A lean held for 0.45 s or more from before a tell is not judged until it moves.
- `main.js` has one more small `// ch3:` hunk: no surface tip while the story steers.
