# Sea lane: two new fish and a full lagoon (Waterville)

Lab copy: `release/sea/build` (diff against `release/base`). Every changed line in an existing file carries `// sea:`.

## What a player sees
- **Kite Skipper** (`skipper`, Sunny shallows, Rare, 60 pts, 110 to 640 g, gangs of up to 6): a slim blue fish with sunset fins like kites, folded back in the water. Startled, the gang goes up one after another, sails about 17 m over the waves (top about 1.1 m, 2 s) and splashes down out of breath for 2.8 s: follow underneath and dash then ("Splashed down: now!"), or leap and meet it in the air. Left in peace it leaps for the fun of it now and then, across the diver's view (never under reduced motion, which also drops the spray).
- **Sweetheart Flutter** (`flutter`, Ranch reef, Uncommon, 25 pts, 45 to 210 g, pairs): a lilac disc with a pink heart. Startled, the two part, swim round and meet nose to nose on the far side for 2.8 s ("Together again: now!"): one dash can take both. Catch one alone and its sweetheart comes looking for the diver.
- Fuller schools nearer by (sergeant 11 x 3, boxfish 3 x 3, needlefish 4, parrotfish 3 x 2), plus **little shoals**: small fish nobody can catch, on some 290 set loops all over the lagoon. They part round the diver and the folk, and hurry off when somebody dashes.

## By file
- `js/wvfish.js` (new): the two kinds' behaviour, glide checks, where fish may not swim (corrals, barn, folk, beaches), a remembered sea floor (1 m grid; pays for the extra fish), spawn distances (`ROOM`), far models (`FAR`).
- `js/wvshoals.js` (new): the little shoals. One instanced mesh, one draw call, 66 triangles a fish.
- `js/fish.js`: loads `wvfish.js` on Waterville only (`WVF`, `W`; null elsewhere); species, shapes and the fin shader; `saveFish`; schools' counts; simpler far models for three schools; boulders solid to fish on Waterville; hooks in `trySpawn`, `populate`, `label`, `startle`, `stareAt`, `findLock`, `update`; api `setFolk`, `shoals`, `wv`.
- `js/main.js` (5 lines): `saveFish` in `snapshot()` and `replayChapter()`, a catch in mid-air in `checkCatches()`, the `splash` event.
- `js/chapter3.js` (1 line): `fish.setFolk?.(C.parts.cowboys?.list)`.
- `js/hud.js`: two flat icons. `js/portrait.js`: two poses.
- `waterville.js`, `mend.js`, `ride.js`, `cowboys.js`: not touched.

## Merge
1. **fish.js**: `WV_SPECIES`: keep `skipper` and `flutter` last, in this order; new kinds from others go after them. If the other side changed a school's `group`/`groups`, take these numbers. Other hunks are one or two lines each; keep both sides.
2. **main.js** `snapshot()` and `replayChapter()`: if the other side added fields, keep them and wrap only `counts`, `records`, `firstDepth`, `seen` in `saveFish(...)`. `checkCatches()`: the mid-air line goes just before `if (P.dashing)`.
3. **chapter3.js**: the `setFolk` line must come after the parts are made. The list is held by reference, so folk added to `cowboys.list` later count. **Derby racers or anybody else in the water who is not in that list**: pass one joined list of `{ on, pos, rider }`, or fish will swim through them. No glide passes within 5.5 m of a rider.
4. New rocks, buildings or islands: added through `world.solids` they are respected by themselves. The pier, barn, corrals, derby buoys and arch are read from `WV` and `landmarks` as the module loads.
5. Slim lane: nothing here depends on the penguin's size except 1.1 m and 1.15 m of room round a swimmer.
6. If the race course gets crowded, the shoals about it are the `LOOPS` and `FILL` tables in `wvshoals.js`.
7. Older tests that say "nine": `ch3b/part3/p2/swim.js` (two checks) wants eleven now.

## Proof (`release/sea/fish/`, desktop and `--mobile`; logs in `logs/`, pictures in `shots/`)
Run with `GAME_ROOT=.../release/sea/build node harness.js ch3c/release/sea/fish/<x>.js [--mobile]`. `saves`, `others`, `budget` need a run on the base first (with the same flag), which keeps its numbers in `logs/`.

| Test | What it proves | Result (desktop / mobile) |
|---|---|---|
| `catch.js` | A bot with a snorkeller's thumbs finds both kinds as the lagoon spawns them, catches them in one dash each, save, card, journal "n of 11 found", both pages | 12 of 12 / 12 of 12 |
| `gliders.js` | 1,300 to 1,400 glides from 220 places, half beside islands, pier, barn, corrals, buoys: none over land, into anything or stuck; fun leaps; none for fun under reduced motion; pictures | 5 / 5 |
| `solid.js` | Three minutes round the story's places with all ten folk out: nobody in rock, sand, barn, corral, folk or diver; pairs within 2.5 m about 99% of the time, apart 1.5 s at most | 10 / 10 |
| `spots.js` | 12 story spots, 3 goes each, slow turn: 3 fish in view inside 5 s | 36 of 36 / 36 of 36 (base 17 of 36, desktop); most at once 83 / 74 (base 4), catchable at once 17 / 14 (base 4) |
| `saves.js` | Reef and Rime saves, order and files fetched the same to the byte, old counts kept, replay | 21 / 21 |
| `others.js` | Same dice: Reef's and Rime's fish swim the same to the last digit, same triangles | 3 / 3 |
| `budget.js` | Fish's own triangles and calls, 20 places | busiest +5k, +5 calls / +19k, +6 calls; half the time about the same as the base (the far models) |
| `part7/perf7.js` | Whole busiest view, base to here | 280,875 to 310,017 tris, 135 to 146 calls / 253,964 to 260,612, 115 to 120 |
| `work.js` | The game's step on the same swim, no drawing (desktop) | see `logs/work-final.txt`: mean 5 to 25% under the base in three pairs of runs, fish's share down about a quarter |

View counts change from run to run with where the schools happen to be: over the runs made, the busiest view came out 10k to 39k triangles and 5 to 11 calls over the base.

Older tests run here: `ch3b/part3/p2/bytes`, `ch3c/part5/careful`, `ch3c/part7/mend`, `vfy/title` pass. `ch3c/part4/bytes` (2) and `ch3c/part6/tame-bot` (1: a tame 0.97 s over its 35 s mark) fail in just the same way, with the same numbers, on the base. `ch3b/part3/p2/swim` fails its two "nine" checks, by design. `vfy/perf-rime` was cut off by a time limit on the busy machine: `others.js` stands in for it.

## Worth knowing
- The p95 of a step is a little higher than the base's (about 2.4 against 2.3 ms in the last runs): more fish near the diver for the aim to choose from.
- Glides are 17 m long, at 8.4 m/s; where there is no room (4 or 5 places in 220) the gang runs under the water instead.
- Not tried on a real phone.
