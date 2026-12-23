# Fix, round 1

Build: `final/build`; docs: `final/repo`. Before-copies: `work/fix1-before`, `work/fix1-repo-before`. Logs: `work/fix1/logs`; pictures: `work/fix1/look/shots`. `work/fix1/build.sha` is the build every suite below ran on.

## Shoulds
| Item | Real? | Fix | Proof |
|---|---|---|---|
| Worn-out hop-off covers the race's result or Jinx | yes | `ride.js`: it waits while the derby is `busy` or a card is up | `fix1/ch3/odd.js` PART=d; `look/tierfade.js`: the result, then "Plumb tuckered" once it is closed |
| Ma Hattie, Sunny and Rosa jump in view after supper, and at a tier pick | yes | `derby.js`, `mend.js`: they move while the screen is black | `mend-real` 14/0, also --mobile; tier pick in real time: every move at fade opacity 1 |
| Won, then the page shut before Jinx: raced again | yes | `derby.js` `resumeWin()`: opens at the arch, Jinx, the ending | `win-resume` 7/0, also --mobile |
| Sandbars: open, cut-off ends | yes | `derby.js`: a whole mound, its ends run into the sand | 12 pictures `barl-*` |
| Opening pictures 11 and 14 upright: bubble cut off | yes | `stills.js`: bubbles are kept inside the picture's own box | `bub-*`, three sizes |
| Reef: no head at the waterline | yes (Rime too) | `world.js`: the surface is see-through near your head, as in Waterville; `waterville.js` the same at low angles | `head-*`; `ink-rules` x3, `perf-reef`, `perf-rime` |
| White words on orange buttons | yes | navy on `.go`, DASH, Close | pictures. Old Brinewick's card keeps its white button on purpose (that card is not to change) |
| Title under 340 px high runs off the screen | yes | `style.css`: the empty help row goes | `fix1/t300.js`: Dive in is on screen at all 9 sizes. 740x300 still scrolls 30 px of panel |
| Old files from the browser's cache | yes | `index.html`: import map with `?v=3` on all 50 scripts, the style sheet and main.js | the map matches `js/` exactly; every suite ran through it |

## Nits fixed
| Item | Fix | Proof |
|---|---|---|
| Stallion's head through the pier | ridden, it ducks 1.25 m under the deck. Not over the Wet Barn, where the roof is right below | `fix1/ch3/pier.js`, looked at |
| Stallion stuck on a rock near (36, 22) | it goes round after 2 s | `fix1/stuck3.js`: 15 of 150 never arrived before, 0 of 450 now |
| Ma Hattie 56 m off when mending starts; Hollis's words in quotes | moved out of view; told, not spoken | `mend-real` |
| Toasts over the stallion, the grid and the stall | newest only, up under the panel; lower when a card is up | `st-*` |
| Long toasts upright; story dots; card over the journal; "Waterville" tile | `style.css`, `ch3story.js` | `jour-up`, `st-line-up` |
| White glint on Waterville's water | 0.45 (was 1.1), warmer | pictures |
| Brushing upright; Dusty in front of the stall | camera further back; Dusty's place moved north | `st-brush-*` |
| Lean card over the stallion (phone on its side) | at the left | `st-tame-card-land` |
| Title: Reef says "Chapter one complete"; outfit names level | `main.js`, `style.css` | `title-*` |
| Reins end in mid-air | they rest on the saddle | `mine-*` |
| Pier nets hang into the water | shorter, above it | by the numbers only |
| Jinx's spurs 1.2 cm into the body | turned | `fix1/spur/spur.js` 2/0 |
| Tank label's font; dead code in `snails.js`; `inkKnobs`; tangle and standings | done | `p9-*`, `ink-rules`, race suites |
| Search text over long | 500 characters (was 713); the tag stays, the listing uses it | - |
| Docs | CHAPTER3 "As built", README (files, keys, version number), INK (paths, knobs) | read through |

## Left, with the reason
- Reef over budget in rare views: not new, and a rewrite.
- "On its back!" toast is cleared by the lean card, first catch only: the ring has already named the coat.
- Family mentions in the docs: Joshua's to decide.
- Old Brinewick's card: Joshua has been asked.
- Head through the platform right over the Wet Barn: no room to duck.

## Shipping steps
- `js/prof.js` is not in the build but is in the live game: name it for removal when publishing, and delete it when copying to the repo.
- After publishing, check that the host serves files with `?v=3`. Raise the number at each release (README).

## Tests (one build, after the last edit)
All passed: syntax, t4-m, ch2-full-m (STRICT), p10-chapter-m 17/0, p8-full and -m, p8-done, race-coral, race-reef, race-crown, grid, clip, ropes, shore, cheer, sunny, p10-ending and -m, p10-board, p10-replay, p10-perf (worst 428,561 triangles, 132 calls), mend, mend-replay, mend-real and -m, win-resume and -m, care, energy, ride, input and -m, talk and -m, careful, flow6, all six p9, opening, cutscene, titlefit, title, unlock, hat, relics, replay, replay3, ch2-resume, ink-rules x3, perf-reef, perf-rime, perf7, all sea-*, all new-*.
Failed: tame-bot 13/1, the known seed (35.97 s against 35), the same as before. `verbatim.mjs`, before against after: one new string, `resume-win`, a log word nobody sees; no new spoken line.
Along the way: p10-chapter-m failed once, 12 checks, after Dusty was first moved too near the door (TALK came late). Dusty's place was changed and everything run again.

## Not checked
A real phone or a real GPU; Safari; the published host; `tiers` (slow, 2 seeds each); the shorter nets and the tank label by eye; the pier duck beyond one crossing; a riderless stallion under the pier.
