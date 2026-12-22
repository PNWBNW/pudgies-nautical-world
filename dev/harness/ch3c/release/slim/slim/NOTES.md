# Penguins a tenth lighter (lane "slim")

Same height, 0.900 of the volume, still one round egg. Two game files change: `js/penguin.js`, `js/cowboys.js`.

## What changed

`js/penguin.js`
- Girths: `RH` 0.47 -> 0.456 (head), `RX` 0.56 -> 0.5277, `RF` 0.57 -> 0.5407, `RB` 0.51 -> 0.4777 (belly, front, back). `ZH`, `CV`, so the crown and the height, are as they were. New `RH0`, `RX0` keep the first egg's girths, for the paint only.
- `prof()`: the chest runs on from the head a little further (`pow(t, 1.25)`); the bottom is `(1 - t^2)^0.62` (was a superellipse, 1.85), so no kink shows at the widest ring.
- `BODY_MASK` (belly, throat, face): the point is stretched back to the first egg's girth before the paint is worked out. `vec3 c` moved above the first use of `p`.
- Refit: tuft base, flipper root (now read from `prof`), `FOOT.x` 0.225, top of the snorkel (now from `RH`), tank `TY` + 4 mm, regulator, headlamp. Mask, straps, hose, satchel and hats follow the skin by themselves. `RIDE_SEAT`, `HAT_Z` and the rider poses needed no change.
- `m.userData.pgU = uniforms` on the skin material, for cowboys.js.

`js/cowboys.js` (a fault on the base, found while checking the paint)
- A folk swimmer (Dusty, Pip, Tumble, Barnaby, Jinx) who came up to tread kept the swimmer's face paint: white right up to the hat. The paint's uniforms were frozen at the swim pose. Now each person has their own copy and `setPose` sets it with the pose. Same shader, same program, nothing per frame.
- Folk are baked from `createPenguin()`, so they take the new shape by themselves. Barnaby (wide 1.06) and Jinx (0.88) scale from it, so each loses their own tenth.

Not changed on purpose: `BODY_R` 0.55 in main.js (collisions are as before), stallions, pups, fish, stills. `js/portrait.js` draws no penguin.

## Proof (this folder; `bash run.sh ch3c/release/slim/slim/<file> [--mobile]`, `BASE=1` for the base)

| File | What | Desktop | Mobile |
|---|---|---|---|
| fit.js | volume, height, closed skin, everything worn, triangles and calls; player and all 10 folk | 133 / 0 | 133 / 0 |
| rideclip.js | rider against the stallion, with a control that sinks the rider | 42 / 0 | 42 / 0 |
| game.js | in the game: what the penguins cost to draw, same or less than base; pictures | 18 / 0 | 18 / 0 |
| faces.js | face paint moves with the pose; the chapter one ghost | 4 / 0 | 4 / 0 |
| pictures.js, tile.py, game-tile.py | before (left) and after (right) sheets in shots/ and shots/game/ | looked at | ride sheet looked at |

Worn things cut in at most 2.5 mm more than on the base (the eyes; everything else 1.4 mm or less). The rider overlaps the stallion nowhere, before or after.

Older tests through `old.js` / `olds.sh` (logs in old/):
- Pass on desktop and mobile: talk, careful, flow, e2e, mend, perf7. Desktop only: herd, care-test, calm7, hat. Mobile only: t4, vfy/title, vfy/snorkel.
- part7c/water.js, run by step: desktop arrive, grapes (its first full run was cut off by my time limit), tame, rideback, care, mend, done; mobile arrive, grapes, catch, mend, derby. No failures. Desktop catch and derby not finished.
- Fail the same way on the base: part6/ride-test.js, 2 checks (expects a 14 m/s gallop; the game has 16), and part6/care-test.js --mobile, 7 checks (the same 7 on the base; passes on desktop; I did not look into why, and the machine was busy; the first run here, under more load, also failed "a short press on BRUSH does nothing").
- Not run: ch2/resume, ch2/full, ch2merge/replay, part5/rush, part7/idle.

Some of these runs overlapped: two batches ran past the shell's ten minutes and carried on beside the next one, and other lanes' harnesses were running too.

## MERGE

- Nobody else had changed penguin.js or cowboys.js when this was written (ch3-build, detail, sea), so both files can be copied over whole if that still holds.
- penguin.js, if it clashes: take the six girth constants, `prof()` and the `BODY_MASK` hunks together. One without the others puts the face off the face. Then the one-number refits.
- cowboys.js, three hunks: the skin material maker (`own`), `face:` in the `poses[nm]` line, two lines at the end of `setPose`. They need `userData.pgU` from penguin.js. The `poses[nm]` line is the likely clash: keep the other side's line and add `face: bk.skinMat.userData.pgU`. Code that makes a folk skin another way must give the material `userData.pgU`, or `setPose` throws.
- New gear or new folk (derby, snails): place things with `prof`, `surf` or `onSkin`, not 0.47 or 0.56. Anything put down by eye on the old belly now floats about 3 cm. Run fit.js after the merge.
- Jinx's spurs still sit behind the heel, 0.8 cm off when swimming and 1.9 cm treading (1.5 cm before).
