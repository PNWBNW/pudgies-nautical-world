# Waterville's small life and set dressing (sea lane, details)

One new file, `js/wvlife.js`, and one line in `js/chapter3.js`. Built on top of the fish work already in `sea/build`; `detail/before/` is that build without this, for before/after.

## Where it was bare (from the snorkel, before)
Pier: deck, rail and poles plain. Wet Barn: plain red front, bare walls inside. Corrals: bare sand all round, nothing to say which is which. Saddle Key: bare footing, only a house, tank and palms on top. Weed beds: bare sand round them. Grape flats and pool rocks: bare rock. Open lagoon: long stretches of sand. Arrival: rich, but no landmark.

## What there is now
- **Reacts to you**: garden eels (171, sink as you near), feather worms (over 500, snap shut), clams (27, shut with a puff), crabs with a garden on their backs (dash, then freeze; plain ones on the beaches), gulls (take off from the rail and roofs, circle, come back), pelicans (turn to look, open their beaks). The lagoon's anemones and leaves bend away from you.
- **Pier**: lanterns, strings of bulbs, crates, barrels, rope, nets, ring buoys, a ladder, a laid supper table under bunting; mussels, weed and starfish on the poles.
- **Barn**: painted stallion sign, lanterns, tack with brass tail rings (our horseshoe), planters, a trough; inside, blankets, shelf, broom, buckets, stall signs, hung lanterns.
- **Corrals**: a board with a stallion and 1, 2 or 3 dots, lamp, barrel, crate, basket, rope. Corral 3 has a second board on the side people come from.
- **Islands**: weathervanes, bandanas on lines, boats, wheels, lamps, flowers; on Saddle Key a net, bunting, and a low plank deck with a rocking chair (the game's own porch floor lies under the grass).
- **Flats, pools, weeds, lagoon**: garden boards, baskets, rakes, stone beds; starfish, urchins, anemones, cup corals; wagon wheels, anchors, jars, driftwood, crates. A picture signpost at the arrival points to the windmill.
- No spoken lines, no text on any sign, nothing saved, scored or solid.

## How it works
- All dressing is one mesh, one draw call. Each place is a range of its index; near and in front ones are laid in when that changes, nearest first, never over 26,000 triangles. Life is six instanced meshes, lantern light one Points mesh.
- Own dice (`mulberry32`), so nobody else's random numbers move; each place and kind throws its own, so a change to one doesn't reshuffle the rest.
- What grows on rocks stops 17 cm under the surface (`TOP`): it shrinks near it, and highest up there are only starfish. Its whole foot is on rock (`firm`).
- Beach crabs run only where the ground rises under 7 cm in 12, under 1.6 m, clear of props and folk.
- The barn is two places, front and inside; the inside isn't drawn from up at the surface (its roof hides it).
- `clear()` keeps things off the derby lanes and its two kelp shortcuts (4 m each side; the derby's own `LANES` when it is loaded, else the design's), grapes, weed lips, coral pieces, folk, riders' loops, shells, snail spots and air stops, all read from the live game as the map is made.
- **The game has no low-quality setting.** This thins out when the ink is off (`?ink=0`, the one cheaper way of drawing there is). `parts.life.setThin(true)` is ready for a real setting.
- Reduced motion: sway at 12%; no wandering, breathing, idle puffs or circling. Things still duck when you come close; gulls turn instead of flying.

## Proof (`detail/`; `./go.sh <x> [--mobile]`, `ON=before` for the build without it; logs in `logs/`)
| Test | Proves | Desktop / mobile |
|---|---|---|
| `spots.js` | 12 spots, before and after: `shots/sheet-a.jpg`, `sheet-b.jpg`, `-m` for mobile | looked at, both |
| `closeups.js` | each kind close to: `shots/close-*.png` (desktop) | looked at |
| `react.js` | six kinds react, and recover | 7 / 7 |
| `rest.js` | all 2,201 things within 5 cm of a real face (rays against the old meshes); walking crabs; nothing in the barn's planks | 4 / 4 |
| `tops.js` | nothing growing reaches above 10 cm under the surface (highest -0.18); every beach crab, driven end to end of its run, within 5 mm of the ground | 3 / 3 |
| `level.js` | no corner of a wide thing on the islands over 5 cm up | 2 / 2 |
| `clear.js` | solids unchanged; every corner measured from the lanes, the kelp shortcuts (nearest 4.1 m), grapes, pieces, folk, marks, shells, snails, riders' loops; the diver goes through | 10 / 10 |
| `calm.js` | reduced motion; the thin setting | 5 / 5 |
| `budget.js` | the lane's own share, 20 views by the card's count and 7,744 by sum | 4 / 4 |
| `leak.js` | programs, geometries, textures steady over three rounds of Waterville, Reef, Rime; not fetched on the other two | 6 / 6 |
| `made.js` | cost, no pass mark: 0.5 to 0.8 s to make behind the title (busy machine), 0.1 ms a frame | desktop |

**Budget**: at most 30.6k triangles and 8 calls anywhere by sum; by the card's count 31.1k desktop, 29.1k mobile and 9 calls (`verify1/budget2.js`; two pictures of a paused frame can differ by 2 to 4k by themselves). Half the views under 9k. `perf7` busiest view now 336,818 triangles, 148 calls (300,479 without this in the verifier's run; the fish differ from run to run). The frozen base was 280,875 / 135 (fish lane's figure), so fish and details together are about +48k / +13. Six more shader programs (118 to 124), all built behind the title.

**Older tests on this build, desktop**: grapes-test 9, careful 31, creep 25, rush 121, drop 22, care-test 16, mend 16, talk 34, perf7 6, part3 bytes, fish others 3, spots 2, solid 10: all pass. **Mobile**: grapes-test, careful, mend, talk, perf7 pass.
**`ch3c/part6/care-test --mobile` fails 7 of 16, four runs of four.** It fails the same 7 on `detail/before` and on `release/base` (one run each), so it is not from this. Part 6's notes say it fails like that under load and passes alone; I did not see it pass today. Run it on a quiet machine before release.

## Round 1 (after `verify1/`)
Fixed: the crab on the water tank; growing things out of the water; the rocking chair's rockers (and it stood 30 cm deep in the grass: now on a deck); both kelp shortcuts kept free. Nits done: the windmill picture (white tower, red cap, four sails on blue), a crab that didn't run when nearly home, anemones over edges, garden boards in the open, more room round finds, barrels have a bottom, `barn-door-after.png` retaken without the ink cloud, budget margin.
Left: the arrival and flat C still gain modestly. On the merge: a throwaway copy of `/home/user/ch3-build` (with its derby) plus this file and its line passed `clear`, `tops` and `rest`.
`verify1/tankcrab2.js` looks for a crab that is no longer there; `tankcrab2-moved.js` is the same test on the one that took its place. `verify1/react2.js` fails 'crab runs' and 'pelican turns' on the old file and the new alike: it measures where the crab ends (it had wandered off and ran back home), and the pelican already faced the diver (turned 0.19, asked 0.2). `crab.js` (15 of 15 crabs run 0.6 m or more) and `react.js` cover both.
Not run again this round: `careful --mobile`, part 3 bytes, the fish lane's tests, flow, tame-bot, ride-test, energy, `care-test --mobile`, part 4 and 7b's old tests.

## Worth knowing
- **In the lane's 7 m, on purpose**: the barn itself stands about 5 m from the course's middle line. What is in it or flat on its wall (35 cm at most) counts as the barn. Everything else is 7.7 m away or more.
- `rest.js` measures each thing's foot (its middle). On the sand, wide things lean with the slope; their corners were checked by eye only.
- "Rests" leaves out the two crates standing on other crates.
- Under the pier and at the arrival the change is modest; the pier, barn, corrals and pools gain most.
- `wvlife.js` is 100 KB, fetched only on Waterville.
- Not tried on a real phone.

## MERGE
1. **`js/chapter3.js`, `PART_FILES`**: one line, `life: [...]`. The derby, snails and ending will add rows here too: keep all, with `life` **last**, since it reads where the others put things.
2. **`js/wvlife.js`**: new, no clash. It reads `parts.grapes` (`clusters`, `lips`), `parts.mend` (`pieces`, `gaps`, `kelpAt`), `parts.cowboys` (`list[].spot`, `LOOPS`), `landmarks` (`derby.course`, `snailSpots`, `airStops`, `corrals`, `flats`, `pools`, `weeds`, `pier`, `wetBarn`) and `hooks.topside`. If one is renamed, fix it at the top of the file ("where nothing may stand").
3. **Folk who move** (Hollis, Pip and Tumble, Hattie): kept clear by themselves if their new place is in `spot` when the part is made. If they move during the story, add those places to `keep`.
4. **New things the derby or snails place**: add them to `keep` as `[x, z, metres]`. Deck props on the pier are placed by hand: the notice board (x -26 to -24) is free, a red bucket stands at x -26.6, crates from x -30.6 to -29.
5. **Course moved or lanes wider than 7 m**: `LANE` (8.4) is the free distance for scattered things. Shortcuts wider than 4 m: `CUT`. Run `clear.js` again.
6. **Pier, barn or islands changed in shape**: run `rest.js`; deck and wall heights are written in by hand.
7. After the merge: `clear`, `rest`, `budget`, `leak`, `tops`, then `part7/perf7`.
