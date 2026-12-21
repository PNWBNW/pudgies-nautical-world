# FINAL penguin

Status: DONE (run 2). Nothing is half-finished; a later run only needs this file if it wants to polish further.

Two files differ from the snapshot (`diff -rq ../game game`): `js/penguin.js` (rewritten) and `js/story.js` (one
line: the ghost's glow). See MERGE.md. Pictures: `shots/` (77, plus contact sheets `_s1.jpg` .. `_s6.jpg`, `_g1.jpg`),
`before-after.jpg`. Tools: `tools/` (`shots.js`, `sheets.sh`, `before_after.py`, `check.mjs`, `tests/`). Test output:
`test-out/`.

## What it is

A's egg and colours, B's sliding head, fitted to Joshua's five Pudgy World screenshots (`../ref3d/`).

- **One smooth egg, no neck.** 1.58 tall, 1.15 wide, widest low (z -0.34). The top is a true sphere (radius 0.47 about
  (0, 0, 0.33)) that runs into the belly with no chin line. From the back and the side the colour is one plain egg.
- **The head is a group (`head`) that turns about the centre of that sphere.** Eyes, beak, tuft, mask, strap, snorkel,
  headlamp, regulator, hose and hat are all in it, so the face slides over the dome like a face on a ball. Upright
  (tread, saddle) the face is on the front: exactly the standing Pudgy. Swimming, it slides up to 1.08 rad toward the
  crown so it looks about 15 degrees below straight ahead, whatever the pitch (diving, climbing, floating up).
- **The white is painted in the skin shader**: one tall face-and-belly patch, two lobes with a soft M and a dip
  between the eyes, a clean curved edge at the sides, stopping short of the underside. The face part follows the head
  (uniforms `pgHead`, `pgSl`) and a throat stretches between belly and face, so it stays one patch. It is flat
  (nearly all emissive, dimmed with the daylight so it does not glow in the deep), with one lilac step low on the belly.
  Its ink line is at least 1.35 screen pixels wide at any distance. The ink pass's hatching is kept off the penguin
  (as the stallion does); the ink outlines are untouched.
- Solid black oval eyes set wide (x 0.20, 0.11 x 0.17) with one highlight; a small two-tone beak; three round tuft
  feathers; short thin flippers (0.6) from the shoulders, a shade deeper than the body, hanging at its sides when it
  stands; A's big orange oval feet, flat orange, toes forward when upright.
- Body lean when swimming: 0.50 hanging still (was 0.92), 0.26 at a cruise (was 0.52), 0.06 on a dash.
- Squash and stretch on a soft spring (0.975 at rest, +0.06 at a cruise, 1.10 on a dash, a pulse per stroke, a bounce
  in the saddle); the face glances into turns (up to 0.42 rad); `headShake()` shakes the face, not the body.
- Hat: in the head group, x 1.06, sat back on the crown: a hat on a head from the chase camera and the front. The
  snorkel tube stands outside the brim.
- Snorkel: thinner strap, no clip, the tube runs under the mask and up beside the head.
- Scuba: the hose runs low round one cheek to the tank's valve (never across the chest); a small regulator under the
  beak, which shows above it; fins a quarter shorter; thinner harness.
- Satchel: warm mid brown, flap and brass clasp; MeshLambert with a little emissive so it is not near-black in shade.

## Judges' must-fix list

| Item | State |
|---|---|
| Swim-front frown | Fixed: the face slides to the front (`shots/swim-front.png`, `swim-threequarter.png`, `swim-front-above.png`) |
| Surface: cone head, spike flipper | Fixed (`shots/game-reef-surface-front.png`); it also rides 8 cm higher (TREAD_RISE 0.24) |
| Hat while swimming, hat/snorkel crossing | Fixed (`hat-swim.png`, `hat-swim-back.png`, `hat-scuba-back.png`, `game-waterville-crop.png`, `hat-upright.png`) |
| Idle lean, tilted barrel | Reduced (`swim-idle.png`, `swim-cruise-side.png`); side-on it is still a fat egg, by design |
| Seated feet | Big round soles out in front to either side (`seated-front.png`, `ride-chase.png`) |
| White's ink line thins with distance | Fixed (pixel floor) |
| Tuft | Three rounded feathers (still a small cluster at game distance) |
| Scuba hose, regulator, fins | Fixed (`gear-scuba*.png`) |
| Eyes too small, belly grey, feet brown/spike | Fixed (`plain-front.png`, `tread-side.png`) |
| Satchel colour | Fixed |
| Ghost halo | Retuned in story.js (1.15, 1.05, 1.3); `test-out/story/t4-ghost*.png` |
| On the seahorse | `shots/ride-*.png`: the real `stallion-lab/FINAL/stallion.js`, seated by `seatAnchor` with RIDE_SEAT and `ride: 1`; `ride-complaint.png` is the angle of Joshua's screenshot. The game snapshot has no riding yet, so this is a studio picture, not a game frame |
| `setOutfit('none')` drops the satchel | Now: no satchel with no outfit unless asked (`opts.satchel: true` or `setSatchel(true)`); no player path calls `setOutfit('none')` |
| t4.js overwrote scratchpad/story | Not repeated: the tests ran from redirected copies (`tools/tests/`, output in `test-out/`). The pictures A's run overwrote in `scratchpad/story/` are still A's |
| Title hero shot | NOT done: the title penguin is still behind the card at 1280 x 720 and on a phone in landscape (main.js's title camera; not touched) |

## Numbers (shots/manifest.json against ../before/manifest.json)

| Shown | Triangles before | now | Draw calls before | now |
|---|---|---|---|---|
| No gear | 9,448 | 9,216 (-2%) | 14 | 9 |
| Snorkel | 13,040 | 13,180 (+1%) | 24 | 15 |
| Snorkel + hat | 13,564 | 12,984 (-4%) | 25 | 15 |
| Scuba | 18,280 | 20,236 (+11%) | 35 | 23 |
| Scuba + hat | 18,804 | 20,040 (+7%) | 36 | 23 |
| Built in memory | 22,416 | 23,940 (+7%) | | |

Materials on meshes: 19 (before 19). No morph targets. No new lights. Collision `BODY_R` 0.55 against a half-width of
0.575; nothing else in main.js needed changing.

## Tests on this copy, after the last edit to penguin.js (logs in test-out/)

- `t4.js --mobile`: errors 0. `vfy/title.js`: 26 PASS, 0 FAIL. `vfy/unlock.js`: 23 PASS, ALL PASS.
- `ch2/full.js --mobile` STRICT=1: ALL PASS, errors 0. `ch2/resume.js`: ALL PASS.
- `vfy/perf-reef.js`: ran through, no errors. `vfy/perf-rime.js`: errors 0; pit rim 124 calls (snapshot 136), pit mid
  96 (109); worst 461,140 triangles, 171 calls.
- `node tools/check.mjs`: API, glance direction, seat height (underside 0.565 below the root with ride = 1).

## Known weak spots

- Side-on at a cruise it is a fat egg leaning 15 degrees, not a streamlined swimmer.
- In the saddle from the side the back is nearly straight (a capsule); it reads as a penguin from the hat, face and feet.
- Scuba upright still has several bands (two harness, satchel strap, a short hose under the cheek).
- The glance into a turn is partly cancelled by the bank; it is subtle.
- Not looked at closely: the stunned tumble (`swim-stunned.png` is one frame) and the ghost up close.
