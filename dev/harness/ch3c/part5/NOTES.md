# Chapter 3, build-plan part 5: grapes, stallions, sneak and catch

Build copy: `/home/user/ch3-build`. The design is `docs/CHAPTER3.md` ("Sea grapes", "Sneak and catch") plus the brief and its addenda 2 to 5. All exit criteria pass on desktop (844x390) and `--mobile`.

## What was built

- **Sea grapes** (`js/grapes.js`, part `grapes`)
  - 24 clusters on the three grape flats, 8 per flat: 6 ripe and 2 young. The young ones stay small and pale and are never picked ("take some, leave some").
  - All clusters are one InstancedMesh (`ch3-grapes`, ink hero, 1212 tris each: 3 stalks of 20, 12 grapes of 80, 12 shines of 16; 29k for all 24; corrected in fix round 1, it read "about 560"). Each cluster has three stalks of plump grapes with a shine, sized so a child can spot it from the surface. It sways gently unless reduced motion is on.
  - Picking needs no button: swim within 1.2 m of a ripe cluster under water. You get a toast "+1 sea grapes" and a spark.
  - A picked cluster goes pale, swells back slowly, and is ripe again 90 s later, so the flats never run dry.
  - You carry 6 at most. A grape pip with the count sits in the air bar slot (`#ch3-pips`, our own SVG).
  - The count is saved as `ch3.s.grapes` through `ch3.patch`. Carrying 2 moves the step from `grapes` to `catch`.
  - DROP: BUBBLE reads DROP inside a Whisper Weed patch, or within 2 m of its edge, while you carry grapes (a talk.js row, prio 2). Each tap drops one bunch with a little falling arc.
  - The bunches pile on the patch's nearest grazing lip. Lips are 36 per patch: the first open floor past the last weed of density 0.5 or more, with dense weed within 2.5 m and deeper floor further out. The pile is a second InstancedMesh (`ch3-bait`).
- **Tide stallions** (`js/stallion.js` = stallion-lab `FINAL/stallion.js`, copied verbatim; `js/stallions.js`, part `stallion`)
  - The wild herd is 7 stallions, about 2k tris and one draw call each.
  - Coats (addendum 3): every stallion has a different coat out of the lab's 12, so at least 5 are out at once. `COAT_LABEL` names them (Seagrass, Mist, Kelp, Coral, Tide blue, Sunpatch gold, Lilac pearl, Mint, Rose, Sky, Sunset, Midnight).
  - Homes: they are spread over the three flats, 3/2/2, each roaming between its weed patch and its flat.
  - The coat shuffle is uniform, and no coat has senses or speeds of its own. Over 3000 rolls each coat is within 8% of the mean.
  - The herd is re-rolled on every page load. Replay chapter reloads the page, so a replay re-rolls it too.
  - Herd brain: wander, graze (nose to the sand), shy (moves away from you within 8 m, or 13 m if you're fast), dart (spooked), and travel (to a new home).
  - Picking a favourite: swim slowly 8 to 24 m from one and look at it. It looks back, curious. After 0.6 s it becomes your favourite, with a toast "<Coat> tide stallion", and the favourite is the one that comes to your pile.
- **Sneak and catch** (`js/sneak.js`, part `sneak`)
  - A pile of 2 or more brings one visitor: the favourite, or the nearest stallion of that band.
  - It arrives 6 to 12 s later, in from open water: a shimmer sprite (an ink glow) and `audio.ghost`, then a curve out past the patch and in to the lip. It grazes with its tail to open water.
  - It eats one bunch every 10 s. Every 3 to 5 s it glances up for 1 s, looking round.
  - Hidden, seen and heard follow the design's table: hidden means in weed 0.5 or thicker and not above the canopy; seen means within 10 m, or 14 m with its head up; heard means hidden but not slow (1.2 m/s or faster), within 7 m.
  - Alarm: seen 0.8/s, heard 0.5/s, plus 0.6/s for every m/s over slow; it drains at 0.25/s. The alarm shows on the stallion: it stops chewing, looks at you, turns, snorts at half, and its crest and mood follow. At full it bolts to open water.
  - A missed dash or a bubble ring within 8 m bolts it (but see fix round 1: a near miss from a hidden, slow penguin dashing straight at it doesn't). The first spook for being seen, heard or too fast shows the tip "Too fast! Stay in the thick weed and creep."; a dash or a bubble ring has its own line (fix round 1).
  - After a bolt the pile stays, and the next stallion is grazing at it 20 s after the bolt.
  - Creeping: with a pile down, inside the patch's creep zone (in at 2 m from the edge, out at 3, so it doesn't flicker), the left stick maps 0 to 60% to 0 to 1.15 m/s, holds 1.15 m/s up to 85%, then ramps to full.
    - A ripple ring shows inside `#stick`.
    - On a keyboard, holding C creeps anywhere.
    - The creep tip shows once: "Creep: push the left thumb just a little." (plus "Keyboard: hold C to creep." on fine pointers).
    - The creep pose (body lower and flatter, nose down) is applied from sneak.js after main places the penguin.
  - The jump:
    - Within 3.5 m of its body the lock ring settles on it, with the coat's name, and DASH throws you onto its back in a 0.5 s arc.
    - Dashing mid-glance still lands, but is marked `offBalance` for taming.
    - Jumping while swimming in faster than 3.2 m/s is a rush: it bolts.
    - Landing shows a toast "On its back! <Coat> tide stallion" and sets the step to `tame`.
  - Hand-off: if a `tame` part exists, sneak hands the stallion over (`C.parts.tame.start(h, { offBalance })`). Until it does, you sit the saddle for 1.6 s with the tail tells, then it gently shakes you off, swims to another patch, and the step goes back to `catch`.

## Files touched

| File | Change |
|---|---|
| `js/grapes.js` | new (284 lines) |
| `js/stallions.js` | new (247 lines): the herd and the part `stallion` |
| `js/stallion.js` | new: the lab model, verbatim (sha256 6716bcb5…) |
| `js/sneak.js` | new (388 lines) |
| `js/chapter3.js` | `PART_FILES` gains grapes, stallion and sneak; the story object forwards four new optional seams (`control`, `takeDash`, `swimSpeed`, `pose`) to the parts. Backup: `chapter3.before.js` |
| `js/main.js` | 19 changed lines, each marked `// ch3:`. Backup: `main.before.js` |
| `js/hud.js` | fix round 1: one line in `setLock`, marked `// ch3:`: an optional `nameUp` puts the lock ring's name above the ring. Backup: `hud.v1.js` |

The `main.js` changes:
- `story.control` steers the penguin for a frame: the jump, and later taming and riding. It skips look, turn, lock, dash and bubble, and sets `P.vel` directly.
- `story.takeDash` is checked at the dash release, before the leap.
- `story.swimSpeed` replaces cruise × stick when the creep is on.
- `story.pose` passes `ride`/`lean` to `penguin.update`.
- The hooks gain `penguin`, `renderer` and `rewarm`.

Every new seam is optional: the reef and the Rime Coast have no such methods, so nothing changes there. `js/penguin.js` was not edited.

Save: no new keys. Only `ch3.s.grapes` (it already existed) and the tip ids `tip-creep` and `tip-spook` in `ch3.s.talked`, all through the ch3state API.

## How to test

Run from `cd /tmp/claude-0/s/926375762468/scratchpad`:
- `bash ch3c/part5/runall.sh [names]` runs part 5's scenarios on desktop and `--mobile` (logs in `ch3c/part5/logs/`).
- `bash ch3c/part5/reg.sh` runs the regression set (logs in `logs/reg/`, a line each in `logs/reg/_status.txt`).

| Scenario | Proves | Desktop | Mobile |
|---|---|---|---|
| `careful.js` | A careful player on the snorkel catches one in under 3 min with the thumbs only: pick 3 at flat B, DROP 3 at weed B, hide in the weed, wait, DASH. Run on 10 seeds. | 31/0, caught in 50 to 55 s, min air 29 s, no warning, alarm 0 | 31/0 |
| `rush.js` | Full stick from open water, along the lip and over the weed always bolts it before reach (at 8.3, 9.2 and 4.9 m). The pile stays, and the next graze comes 20 s after each bolt. A dash within 8 m, a bubble ring within 8 m, and a jump while fast all bolt it. Run on 10 seeds. | 121/0 | 121/0 |
| `creep.js` | From the far side of each patch (8 to 14 m), creeping hidden at 0.86 m/s through weed of 0.5 or more reaches the lock ring with the alarm at 0, and is caught. Hidden but fast is first heard at 7 m or less. In the open and slow it is seen at 10 m or less, or at up to 14 m mid-glance. Run on 3 patches × 2 seeds. | 25/0 | 25/0 |
| `grapes-test.js` | 24/18/6. Not picked from 1.5 m, picked from 1.1 m, with a toast. Pale clusters are never picked. Ripe again at 90 s (not at 85). The carry cap is 6. A stripped flat is full again 90 s later. The count is saved across a reload. | 9/0 | 9/0 |
| `drop.js` | DROP inside and 1.5 m out, but not 3 m out or with no grapes. The lip rule. One bunch makes no visit. Grazing 9 to 11 s after the pile. It comes in from open water, eats a bunch about every 10 to 13 s, then looks happy and leaves. Grapes not dropped stay carried. Run on 3 patches. | 22/0 | 22/0 |
| `stick.js` | The creep mapping (0.28, 0.56, 0.85, 1.13 m/s up to 85%, then 3.5 and 6.4). No pile or out of the zone means a normal stick. The ring. No flicker at the edge. The C key. Each tip once, and not again after a reload. | 11/0 | 10/0 (no keyboard) |
| `herd.js` | 3 loads: 7 coats out, spread 2/3/2, a new herd each load. An even roll. The favourite gets a toast and comes to the pile. The ring and the catch name the coat, and the caught one keeps it. | 14/0 | 14/0 |
| `perf5.js` | Each flat and patch, with a stallion grazing, the pile, the herd of 7 pulled into one view. | worst 197k tris, 100 calls | pass |
| `shots.js`, `shots-m.js` | Pictures (`shots/`, deviceScaleFactor 1): the herd, the flat, grazing from the weed, calm/alarmed/bolting with the HUD hidden, the creep ring on mobile | | |

Regression set: all pass.
- `t4.js --mobile` (and desktop), `vfy/title.js`, `vfy/unlock.js`.
- `STRICT=1 ch2/full.js --mobile`, `ch2/resume.js`, `ch2merge/replay/replay.js` (69/0).
- `vfy/perf-reef.js`: worst 554k to 561k tris, 221 calls. That is the same range as parts 2 to 4's own logs (540k to 567k, 235 calls); the reef loads no chapter 3 code.
- `vfy/perf-rime.js`: 440k, 172 calls.
- `ch3b/part3/{opening,relics,replay3,hat,titlefit}.js`, desktop and mobile.
- `ch3b/part3/p2/{unlock,swim,bytes,edge,spike}.js`, and `swim --mobile`.
- `ch3b/part2/{unlock,edge}.js` on both. `ch3b/part2/{swim,bytes}.js` fail, as part 3's NOTES says they do: they meet the opening cutscene; their `p2/` copies pass.
- Part 4's suite: talk, quiet, air, steps, bytes and fit on both; copy; perf.
- `ch3b/part1/art3/stills-perf.js --mobile`.
- `ch3c/part3b/{perf-waterville,titlefit,cutscene}.js`. Waterville's worst view is 246k tris and 122 calls; free swim 219k/117 meets the aim.

## Deviations from the brief (and why)

- The brief names the part `stallion` in `stallion.js`. The lab's model is `js/stallion.js` (verbatim, so it can be dropped in again), and the part that owns the herd is `js/stallions.js`, registered under the id `stallion`. So `C.parts.stallion` is as the brief says.
- The corral herd (one instanced mesh) is not built (`herd: null`). Nothing in part 5 shows the corrals' stallions; the part that fills the corrals should build it.
- Coats: the brief's `sand, coral, teal, plum` were proposed; addendum 3 supersedes them with every coat the lab module offers (12).
- No tame part yet, so a catch is a moment on its back, then a kind shake-off, and the step goes back to `catch`. A reload mid-`tame` with no tame part also goes back to `catch`.
- The herd is re-rolled on every load, not only after a replay (a replay reloads the page, so this covers it).
- Dropped piles are not saved (no new save keys). After a reload the pile is gone; the grapes still carried are kept.
- The jump-while-fast guard (`RUSH` 3.2 m/s) is our addition. It makes "full speed always spooks" hold even in the short window before the alarm fills.
- Copy that isn't in the design (proposed):
  - "+1 sea grapes"
  - "<Coat> tide stallion" (the favourite)
  - "On its back! <Coat> tide stallion"
  - the keyboard line on the creep tip

## Known gaps

- Saving the coat in `ranch` is for part 6, at the naming step (`ch3.patchRanch({ stallion: { name, coat } })`). Part 5 hands over `h` (`h.coat`) and keeps `sneak.last.coat`.
- `careful.js`'s hide spot at weed B is already within reach (2.8 m), so that bot doesn't creep. `creep.js` covers the creep from 8 to 14 m.
- Hidden and slow means never noticed, "right up to touching". But hidden needs weed of 0.5 or more, and the stallion grazes on the open lip 2.6 m out. So the nearest hidden spot is about 2.5 to 3.5 m from its body: inside the 3.5 m reach, but not touching.
- The stallion model's own idle motion comes from the lab file. Part 5 holds the shimmer and the grape sway still under reduced motion, but doesn't touch the model.

## For the penguin lab

- **A creep pose**: flippers tucked, low and careful (`update(dt, { creep: 0..1 })`). Until it lands, `js/sneak.js` tilts `root` 0.16 rad nose-down and squashes `body` (y × 0.9, x × 1.05) after main places the penguin.
- **The jump arc onto a saddle**: a tuck for the 0.5 s flight would read better than the swim pose.

## Fix round 1 (the verifier's `verify1/`; new tests and shots in `fix1/`)

Backups of the files before this round: `sneak.v1.js`, `grapes.v1.js`, `hud.v1.js`. All in `js/sneak.js` unless named.

| Failure | Result |
|---|---|
| A dash or ring bolt brought the next stallion back 20 s + title time late | **Fixed.** `bolt()` got `hooks.time()` (G.time, which counts the title) while the pile's `nextAt` is compared with the chapter's clock. sneak.js now keeps the frame's time (`now`, set at the top of `update()`) and uses it in `takeDash`, `onDash`, `onRing`, the jump log and `arriveNow`; `hooks.time` is gone from the file. `fix1/timing.js` (60 s on the title first): alarm 20.0 s, dash 19.9 s, ring 19.9 s, desktop and mobile. |
| A DASH while the ring showed could become a "Too fast!" bolt | **Fixed.** The ring comes on at 3.5 m and goes off past 4.0 m. A DASH jumps within 3.5 m, or while the ring shows (to 4.0 m), or within 0.5 s after it showed (to 4.5 m). I kept the jump tied to the ring, not to a bare 4.0 m, so no ring still means no jump. A near miss is also forgiven: a hidden, slow penguin dashing at its body (within 0.6 rad) from up to 5.0 m away "lunges". For 0.6 s the dash's own speed isn't heard. If the dash carries it within 3.5 m, that is the jump. If not, the alarm rises by 0.35 and it bolts only if that fills the alarm. `verify1/ringtap.js`: 36/36 on both. `verify1/careful-v.js`: 37/0 on both, and 55/0 over 9 runs (`fix1/careful-dbg.js`). `fix1/nearmiss.js`: no bolt and no tip from 3.9 to 4.3 m, and the dash carried the penguin in to the catch every time. |
| The grazing stallion couldn't be seen from the weed; the ring's name was clipped | **Fixed.** (1) A ghost: one SkinnedMesh shares the visitor's skeleton and geometry. It is pale and see-through (`MeshBasicMaterial`, `GreaterDepth`, after the ink, `inkKind 0`) and has the same face morphs, so it draws only where weed, the water's surface or the penguin is in front of the stallion. It shows within 18 m while the stallion comes in, grazes, eats or is jumped on, and fades in and out. It is built at create time, so the title warms it. It adds 1 draw call and about 2k tris when on. (2) The view leans in. Within 12 m of the grazing stallion, the camera swings up to 0.4 rad round the penguin, only if that spot is clear water: off the floor and out of rock. It also turns 0.4 of the way toward the stallion. Both ease in and out at 1.5/s, so there is no shake. The penguin and the stallion are no longer on one line. (3) Ring: the ring's name goes above the ring when below would leave the screen (`hud.setLock({ nameUp })`). When the stallion is in reach but off screen, the fish lock's off-screen arrow shows. The ring now stays while its middle is anywhere on screen; before, it needed a 30 to 60 px margin. Shots: `fix1/shots/view-*.png` (EDGE=1 and default, plus `-m`), `alarmed.png`, `graze-from-weed.png`. |
| The favourite popped 36 m in a frame | **Fixed.** `start()` moves a stallion out to open water only if it is out of view: not drawn, off screen, or more than 60 m from the camera. A stallion in view is never moved. If it is near the lip, it swims out and curves in along the same Bezier (S = where it is, E = 10 m past the lip). If it is in view but too far to arrive in time, its arrival takes far/6.5 s. Only a stallion that was moved gets the shimmer. Tests' `arriveNow()` keeps the old quick arrival. `fix1/pop2.js`: favourite 4, 1.5 and 0.5 m past the graze spot, on screen: at most 0.08 m a frame, and it grazes after 11 s. `verify1/pop.js` passes. |
| Grapes picked before Dusty's talk left the story stuck | **Fixed** (`js/grapes.js`). `stepOn()`, the check 'grapes' with 2 or more carried -> 'catch', now also runs at `begin()` (a reload) and every frame (a string compare), not only when the count changes. I used the frame check rather than a `'change'` listener, so `setStep` doesn't re-enter during ch3story's own step change. `verify1/prepick.js`: catch, and '?' reads "Drop grapes by tall seaweed and hide.", on both. |
| Smaller points | **Fixed.** Grape tris corrected to 1212 here and in the `grapes.js` comment. Spook lines by cause: seen, heard, the alarm or a rush show the design's "Too fast!" tip (once ever, as before). A dash or a bubble ring shows a toast once a dive (nothing saved): "Splash! Creep in close through the weed. DASH when the ring is on it." / "Bubbles! The ring made it jump. It will be back soon." (proposed copy). Sounds come from `audio.synth` (audio.js is unchanged, as the pups do it): a soft rustle about every 0.5 to 0.9 s while creeping through weed of 0.3 or more; a crackle (four quick clicks, every 0.3 to 0.4 s) going 1.2 m/s or faster through weed with grapes down; a hard snort (noise and a falling triangle) when the alarm passes half, replacing `squidJet`. The bolt keeps `squidJet` and a splash. `fix1/nearmiss.js` counts them. |

**One verifier test is now out of date:** `verify1/timing.js`'s dash case puts the penguin 6 m behind the lips. The stallion, settling onto its spot, comes within 3.5 m of the penguin, so the lock ring is on and the DASH is now (rightly) the jump. `fix1/timing.js` is the same test with the dash from 7.5 m, and passes on both. Also `drop.js`'s "grazing 6 to 12 s after the pile" read the bot's clock, which starts about 0.34 s after the drop, so a drawn T under 6.34 s failed. It now judges the visit's own T and checks the two agree to within 0.5 s (backup `fix1/drop.before.js`).

**New tests** (`fix1/`): `timing.js`, `pop2.js`, `nearmiss.js` (59/0 on both: the ghost is built at the title, hidden, and is on while you hide; a near miss has no bolt and no tip; aimed away it is "Splash!" and a bolt; a ring is "Bubbles!"; seen is "Too fast!" with a snort; rustles and crackles), `view.js`, `shots-v.js`, `careful-dbg.js`. Run part 5's own set with `bash fix1/runall.sh` and the regression set with `bash fix1/reg.sh` (logs in `fix1/logs/`).

**Results, final code:**
- Part 5's own set, desktop and mobile: smoke 2/0; careful 31/0; rush 121/0; creep 25/0; grapes-test 9/0; drop 22/0; stick 11/0 and 10/0; herd 14/0; perf5 3/0 (worst 196k to 200k tris, 100 calls).
- Verifier: ringtap 3/0 (36/36); careful-v 37/0; prepick 3/0; pop 2/0.
- Regression:
  - `t4.js --mobile` (errors 0, step 4 done), `vfy/title.js` (26 PASS, 0 FAIL), `vfy/unlock.js` (ALL PASS).
  - `STRICT=1 ch2/full.js --mobile`, `ch2/resume.js`: ALL PASS. `ch2merge/replay/replay.js`: 69/0.
  - `vfy/perf-reef.js`: worst 530k tris, 218 calls. `vfy/perf-rime.js`: 454k, 169.
  - `ch3b/part3/{opening (both), relics, replay3, hat, titlefit}.js`, `ch3b/part3/p2/{unlock, swim (both), bytes, edge, spike}.js`, `ch3b/part2/{unlock, edge}.js` (both): all pass.
  - `ch3b/part1/art3/stills-perf.js --mobile`: ALL PASS.

**Still open:** a real player's stick moves the penguin along its own heading. While the view leans in, up to 0.4 rad of swing plus the turn, "forward" is a little off the screen's middle. That is gentle, and it eases out as you leave 12 m, but it is a change to the chase camera worth a play-test. The ghost also shows through the penguin's own body when the stallion is right behind it.

## Fix round 2 (the verifier's `verify2/`; new tests and logs in `fix2/`)

Backups of the files before this round: `fix2/main.before.js`, `fix2/sneak.before.js`, `fix2/chapter3.before.js`.

| Failure | Result |
|---|---|
| Talking to a rider moved the camera (part 4's `verify3/real.js`, addendum 7) | **Fixed** (`js/main.js`, `topCamera`/`updateCamera`, lines marked `// ch3:`). Before: when somebody came into talking range, `story.busy()` stopped the idle swing-round and `G.orbit` *unwound* from 2.5, a swing of about 140 degrees over about 1.5 s. The card opened during the tail of it, and the look target's y followed the waves. Now a **camera hold** (`G.camHold`) is taken when `busy()` turns true while you are still at the surface, or once you have been still 0.4 s with any swing settled. While it holds, `G.orbit` stays where it is (no unwinding), `camPos` is not lerped, and the look target's y is the one at the moment the hold was taken. It lets go at the first touch (`G.surfStill` back to 0), when nobody is in range and no card is open, or when you go under. On the reef and the Rime there is no `busy()`, so `G.camHold` is always null and nothing changes. Reproduced first: desktop cam 0.0284 (FAIL). After: desktop cam 0.0000 and card-up rot 0.0000; `--mobile` cam 0.0121 and rot 0.0000. Both 27/0. |
| A hidden snorkeller who ducks under is "heard" | **Fixed** (`js/sneak.js`). Root cause: "heard" read `P.vel.length()`, and the duck-under is main.js's own push of 2.6 m/s straight down. Now what a stallion hears is `noise(P)` = horizontal speed + only the vertical speed past `DUCK` (2.7 m/s). So ducking under to creep isn't heard, but a full-speed dive (6.4 m/s) still is. The same number drives the frond crackle. `rush`, the jump-while-fast guard (`RUSH`) and the near miss are unchanged. After: `verify2/edge.js` A has 0 heard frames and alarm 0 on all 3 patches. `creep2.js` with DEPTH=-0.35 on patches 0, 1 and 2 has the highest alarm 0 over 108 lips. `human.js` (10 seeds, desktop and `--mobile`) logs no 'heard', alarm 0 and no bolt, caught in 54 to 60 s. `rush.js` 121/0 and `creep.js` 25/0 (hidden but fast is still heard at 7 m) on both. |
| A fish's lock ring beside the grazing stallion | **Fixed.** There is a new optional seam, `story.noLock?.(P)`, in main.js where `G.lock = fish.findLock(...)` is computed. `chapter3.js` forwards it, and `sneak.noLock(P)` is true while a visitor comes in close (`coming` past 60%), grazes or is jumped on, and you are in its patch's creep zone or within `ALWAYS_R` + 1 m (9 m). The only ring near it is then its own. A DASH there is still the jump in reach, or the miss rules out of it. After: `verify2/fishring.js` 3/0 (no fish ring, a DASH not aimed at it never bolts it), and `edge.js` B: 0 of 12 approaches. |
| The shake-off could send it "home" to the patch it was just at | **Fixed** (`js/sneak.js`). `rehome(h, away)` picks the nearest home that is neither its own nor `away`, and `shakeOff` passes `visit.pile.patch`. Part 6 can pass `away` after a slide-off too. After: `edge.js` D: homeBefore 2, homeAfter 0, patch 1. |
| Reduced motion: the lean-in near a grazing stallion, and the lab model's idle | **Fixed for the camera** (`sneak.js` `aim()`): under `C.calm()` the swing round the penguin (`ORBIT`) is 0, and only the slow, eased turn toward it stays, as a tell. New `fix2/calmaim.js` (5/0 on both): reduced motion has a swing of 0 and a turn of 0.14 rad; with motion allowed the swing is 0.396 rad. **The model's idle fin flutter and bob are not changed**: `js/stallion.js` is the lab's file kept verbatim (sha256 in the table above), and its update has no calm input. That small in-place animation is the creature alive, like the fish's tails. It doesn't move the view. If the lab wants it, the lab model should take a `calm` flag. |

**Results, final code** (logs in `fix2/logs/`, a line each in `fix2/logs/_status.txt`; run with `bash fix2/run.sh "<scenario> [--mobile]" ...`, `PAR=n` at a time):
- Verifier: `part4/verify3/real.js` 27/0 on both. `verify2/`: edge 15/0, fishring 3/0, rm 4/0, creep2 (DEPTH=-0.35, PATCH 0/1/2) 4/0 each, human 31/0 on both, rush2 4/0, input 6/0 and `--mobile` 7/0, saves 7/0, reach 20/0, herd2 5/0, perf2 4/0. (`input.js` desktop failed once under PAR=3 with `caught: 1`. The 1.6 s shake-off, with no tame part, had already set the step back to `catch` before the test read it. Run alone, it passes.)
- Part 5's own set, desktop and mobile: smoke 2/0, careful 31/0, rush 121/0, creep 25/0, grapes-test 9/0, drop 22/0, stick 11/0 and 10/0, herd 14/0, perf5 3/0. `fix1/`: nearmiss 59/0, timing 10/0, pop2 4/0. `verify1/`: ringtap, careful-v 37/0, prepick, pop.
- Regression:
  - `t4.js --mobile` (errors 0, step 4 done), `vfy/title.js` (26 PASS, 0 FAIL), `vfy/unlock.js` ALL PASS.
  - `STRICT=1 ch2/full.js --mobile` and `ch2/resume.js` ALL PASS; `ch2merge/replay/replay.js` 69/0.
  - `vfy/perf-reef.js` (run alone): worst 543k tris, 197 calls. `vfy/perf-rime.js`: 439k, 170.
  - `ch3b/part3/{opening (both), relics, replay3, hat, titlefit}`, `ch3b/part3/p2/{unlock, swim (both), bytes, edge, spike}`, `ch3b/part2/{unlock, edge}` (both): all pass.
  - `ch3b/part1/art3/stills-perf.js --mobile` ALL PASS.
  - Part 4's suite: talk, quiet, air, steps, bytes, fit and copy on both; perf; `verify3/{snorkel3, still, look3}`: all pass.
  - `ch3c/part3b/{cutscene, perf-waterville}`: pass. Waterville's worst view is 253k tris and 125 calls; free swim 226k/115.
