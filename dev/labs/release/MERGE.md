# The release merge: main build + sea lane + slim lane

**Result:** `release/merged/build` (94 files, checksum `cce3e1e414c02a1d`, every file's in `release/merged/build.merge.txt`).

## Do it again in one command
    bash release/merged/merge.sh <main build folder> <output folder>
- Three-way merge of every file against `release/base`: first the sea lane, then the slim lane, then `merged/fixes/*.patch`. `BASE= SEA= SLIM=` point it at other copies of the lanes.
- It stops with exit 1 and leaves the output alone on: a conflict without a recorded answer; a file deleted or changed two ways; a fix that no longer goes on; JavaScript that doesn't parse; `life` not last in PART_FILES, or one of the main build's rows lost; Jinx not `wide: 0.92` with `derby: true`; an input that changes while it reads; an output somebody edited by hand since the last merge (`OVERWRITE=1` throws those edits away). **So fixes to the game go in the main build, a lane, or `fixes/`, not in `merged/build`.**
- It never writes to its inputs. `bash release/merged/selftest.sh`: 15 checks, all pass (among them: snails and ending rows added to PART_FILES go through with `life` last).
- Two recorded answers: `chapter3.js` PART_FILES (everybody's rows, `life` last); `cowboys.js` Barnaby and Jinx (the main build's rows, Jinx 0.92).

## What went in (23:31 UTC, Dec 22)
| Input | Checksum | State |
|---|---|---|
| main (`release/now`; `/home/user/ch3-build` was still the same) | `a90a493166a9847b` | derby in; snails, ending, replay not yet |
| base | `f9255212f9d07709` | |
| sea | `ddfe467d2a42e2af` | unchanged since 20:16; its check 2 not finished |
| slim | `2b0535310011e6cc` | unchanged since 22:27 (after its fix 1); its check 2 was running |

If either lane changes again, run merge.sh again. My first merge had the slim lane's files from before its fix 1; everything below is from the final build.

## Merge faults found and fixed (`merged/fixes/`)
1. `01-derby-riders-and-fish.patch` (`wvfish.js`, `wvshoals.js`): Barnaby and Jinx in the derby sat on stallions but fish gave them only a swimmer's room. And a Kite Skipper sailed over Abe mid-race, as near as 0.67 m: racers cover about 16 m while a glide lasts, so none starts over water within 18 m of a racer now. Nearest fish after: 1.7 m.
2. `02-hattie-at-the-derby-line.patch` (`wvlife.js`): a seabed find lay 0.96 m from where Ma Hattie treads water at the line (just outside the lane the details keep clear of). Kept 2.2 m clear now, as for the other folk.

## Proof, on the final build, one at a time (logs in `prep/logs/`; first round in `logs/round1/`)
The tests are copies in `prep/tests`, `detail`, `fish`, `lean`, so nobody else's pictures or logs were written over. `bash prep/go.sh <log name> <scenario> [--mobile]`.

| Test | Result |
|---|---|
| t4 --mobile | errors: 0, chapter one done |
| vfy/title | 26 / 0 |
| part4 talk | 34 / 0 |
| part5 careful | 31 / 0 |
| part8 full (the whole race; there is no `e2e` in part8): help, ride on, help --mobile | 10 / 0 each |
| slim rideclip: you, Sunny, Rosa, Abe against the base; Barnaby and Jinx against `now` | 42 / 0, 18 / 0 |
| slim fit (against `now`, which has the derby's seated poses) | 138 / 1, see below |
| detail clear, rest, tops, budget, leak | 10 / 0, 4 / 0, 3 / 0, 4 / 0, 6 / 0 |
| detail/derbyclear.js (new: details against the line, grid, rings, crates, sandbars, jellies) | 7 / 0 |
| detail/racefish.js (new: a whole race, fish against the five racers); also seed 5 and --mobile on this build | 3 / 0 each |
| fish others, spots, solid | 3 / 0, 2 / 0, 10 / 0 |
| perf7 (`tests/part7/perf7b.js`: the same with one more check, programs just before the supper card; the original gives 5 / 1) | desktop and --mobile 6 / 1, see below |
| perf8 | desktop and --mobile 4 / 0 |
| detail/maps.js (new: a minute on each map) desktop, --mobile | 4 / 0 each |

No console error, warning or page error in any run (the headless renderer's own "GL Driver" lines are left out, as in every lane).


**Busiest views** (limit 600k / 260, aim 480k / 210):
| | Triangles | Calls |
|---|---|---|
| perf8 (the derby) | 352,206 desktop, 360,333 --mobile | 135, 133 |
| perf7 (mending day) | 340,331 desktop, 292,360 --mobile | 148, 128 |
| most seen in any run (perf8, first round; perf7, a rerun) | 365,237 | 153 |

## The two failures left; neither is a merge fault
1. **perf7: "no shader program built", 126 -> 129.** `now` alone fails the same way (116 -> 119); sea and slim alone pass. It is one deliberate warm-up in `derby.js` (`clearWarm`), as the supper card opens and the step becomes `derby`: 12 ms, behind the open card. None is built before that. The test is older than the derby and should allow it.
2. **fit: Jinx's hat to lowest point is 1.0628 of before.** The spurs hang lower from the heels when seated. The body's height passes. The slim lane's notes have the same number.

## For whoever merges next
- Snails and ending: rows go through by themselves. New things they put on the seabed or folk places that aren't in `cowboys.list[].spot` when the parts are made must be added to `keep` in `wvlife.js` (as fix 2). Run clear, derbyclear, rest and tops again.
- Not run here: chapter 2, part 6 and 7 play tests, saves, catch, gliders. That is the regression's job.
