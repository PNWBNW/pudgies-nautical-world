# FINAL2: the second penguin pass

Status: DONE. Only `game/js/penguin.js` differs from the copy of `/home/user/ch3-build` it was made from
(`diff -rq before game`: that one file; `before/` is an untouched copy taken at the same moment, and ch3-build's
penguin.js was still identical to it at the end). To merge: copy `game/js/penguin.js` over `ch3-build/js/penguin.js`.
Nothing else needs to change (MERGE.md of pass 1 still holds: same API, same exports, same seat).

Sheet: `pass2.jpg` (reference / before / after / another view: front, side, back, chase camera, scuba side, hat from
above, dash, seated). Pictures: `shots/after/` and `shots/before/` (my studio, `tools/studio.js`, same poses both
sides, plus `report.json` with counts and a clipping sweep; `clip-summary.txt`), `shots/std-after/` and
`shots/std-before/` (the lab's `shots.js`, studio + real game), `shots/ride*/` (on the real stallion, with pass 1's
`tools/shots.js`), `shots/r1..r3/` (the rounds), `shots/ref-*.png` (the Pudgy crops of ref3d).

## What changed

1. **Closer to the reference**
   - White patch top: a soft M, two round shoulders over the eyes dipping gently to a soft point above the beak, and
     falling away to the temples (was a deep sharp V). Shader `BODY_MASK`; the cut is applied after the belly/throat
     union, front of the head only.
   - The dark line round the white is now a hairline (about 1 px, half strength) instead of a 2.7 px ink band. The ink
     pass's silhouette outline is untouched.
   - Crown slightly flattened: the dome is an ellipsoid (vertical semi-axis CV 0.44 against RH 0.47). The head group
     moves in along the way the face looks by the difference, so the face stays on the skin when it slides up.
   - Taller: underside -0.86, crown 0.795, half-width 0.56, so height to width is 1.48 (was 1.37). The lower body is
     rounder (exponent 1.85, was 2.1), and the widest ring is a little lower (-0.38). Still a fat egg.
   - Chase-camera feet: when swimming they are 0.8 size, trail further back (1.72 rad) and are rolled 0.55 onto their
     edges. Upright, treading or seated they are full size, as before.
   - The back is a plain egg: the tail stub is gone, and the skin's light chunks are written out in its own shader, so
     the ink pass doesn't band them. The skin and flippers now get soft light, with no stepped band wandering over the
     back. The rest of the penguin and the world keep the toon bands.
2. **Strap and hose on the surface in every pose.** Both mask straps and the scuba hose are "live bands": each frame
   their centre line is worked out in body space, pushed out onto the egg (`pushOut`), and written into the first
   vertices of their merged mesh (`liveUpdate`, from `setHead`). The far end of each strap turns back only part of the
   way with the face, so it stays on the back of the head. The hose's last point is fixed at the tank valve, so it
   reaches the valve however far the face slides. Clipping sweep: straps and hose 0% under the skin in every pose
   (were 65% teal strap, 31% hose when prone).
3. **Hat brim clear of the body from above.** The crown is as wide as the head where it sits (0.235 bottom radius, was
   0.19), so no dome shows through the brim. It is tipped back 0.06 (was 0.13) and sits at 0.39 / 0.405. In
   `setHead` it rides out along its own axis by however much further out the skin under it is than when upright.
   Brim under the skin: 0 in every pose (was up to 16% prone, 21% upright).
4. **Dash and leap flippers:** swept back 1.0 rad with a little lift (was 1.3 and pressed into the body). Under the
   skin 24% / 25% (was 74% / 81%); an edge shows from the chase camera.
5. **Seated:** with `ride`, the satchel swings round to the hip (rotation.z 0.62 x ride, scaled out 3% so its strap
   doesn't sink where the egg is fuller), clear of the right foot. Checked on the real stallion (`shots/ride/`).

## Numbers (shots/*/report.json)

| Shown | Triangles before | after | Draw calls before | after |
|---|---|---|---|---|
| No gear | 9,216 | 9,216 | 9 | 9 |
| Snorkel | 13,180 | 13,180 | 15 | 15 |
| Snorkel + hat | 12,984 | 12,984 | 15 | 15 |
| Scuba | 20,236 | 19,900 | 23 | 23 |
| Scuba + hat | 20,040 | 19,704 | 23 | 23 |
| Built | 23,940 | 23,604 | | |

Meshes 28, materials 19, as before. Per frame there is one extra CPU job: rewriting the visible outfit's strap (287
vertices) and, in scuba, the hose (297), each uploaded again. `tools/check.mjs` gives the same API, exports and
LOOKS, the same lean, face direction and glance; seat underside 0.560 (RIDE_SEAT 0.56); the satchel and hat rules
are unchanged.

## Tests (GAME_ROOT = FINAL2/game, run from the scratchpad; logs in test-out/)

- `t4.js --mobile`: errors 0. `vfy/title.js`: 26 PASS, 0 FAIL. `vfy/snorkel.js`: ALL PASS, errors 0.
- `ch2/full.js --mobile` (STRICT=1): ALL PASS, errors 0. `ch2/resume.js`: ALL PASS, errors 0.
- `vfy/perf-reef.js`, `vfy/perf-rime.js`: ran through, errors 0. The before copy was run too
  (`*.before.log`). Run to run the numbers wander with the fish (rime worst 451k tris / 172 calls after against
  463k / 171 before); the penguin's own counts are identical.
- These scenarios write their screenshots into the scratchpad's `story/`, `vfy/`, `ch2/shots/` as usual. Copies of a
  few are in `test-out/pics/`.

## Known weak spots

- Upright, the scuba hose still runs low round the cheek at throat height (the pass 1 path, unchanged at rest). It
  lies on the skin in every pose.
- Scuba fins are smaller and turned, but from the chase camera they still read as two fairly big yellow paddles.
- The headlamp floats about 0.014 off the brow, which is a little flatter now.
- The lab's story.js ghost glow was not retuned. The build is only about 4% taller, so it still fits.
- The white's hairline is faint. If a stronger edge is wanted at a distance, raise the 0.5 in `line` in BODY_MASK.
