# Verify, round 1

**Verdict: pass.** Nothing left that a player or Joshua would call broken. Every should in `FIX1.md` is really fixed. Build `final/build`, last edited 19:41; every run below came after that, and the build's checksums still match `work/fix1/build.sha`. My scenarios, logs and pictures are in `work/v1/`.

## Shoulds, checked with my own tests
| Item | How I checked | Result |
|---|---|---|
| Worn out at the finish covers the result or Jinx | `v1/ch3/worn2.js`: Coral Derby (story), Reef Cup won and lost, Tidal Crown, all ridden to worn out | The result and Jinx come first, you stay mounted, then "Plumb tuckered" |
| Ma Hattie, Sunny and Rosa jump in view | `supper.js`, `viahattie.js` in real frames; `fadebreak.js` opens the journal in the middle of the fade | Every move happens at full black; the fade always clears |
| Won, then closed before Jinx | `win-resume` (desktop, phone), `reloads.js` | Opens at the arch with Jinx; the ending comes once |
| Sandbars | Pictures from above, below and the side | Whole mounds |
| Opening pictures 11 and 14 upright | Pictures | Bubbles inside the picture |
| Head at the waterline (Reef, Rime) | Pictures, beside the live game | Head shows |
| White words on orange | Pictures | Navy. Old Brinewick's card is unchanged on purpose |
| Title on short screens | 9 sizes, 2 maps | Dive in is on screen on all |
| Old cached files | 5 mixes of old and new files; every module's address on 3 maps | All play; each module loads once, with `?v=3` |

## Whole runs after the last edit
- Chapter 3 from a fresh chapter-2-done save to the ending, `--mobile`, touch only, snorkel, no teleports: 18/0. Coral Derby 1st in 2:07.1; least air 18.9 s; no air warning; no errors.
- The same on scuba, desktop: 18/0.
- Chapter 1 (`t4-m`) and chapter 2 (`ch2-full-m`) to their ends: pass. Also chapters 1 and 2 finished from older saves, and a finished save on all three maps: every field kept.
- Derbies on the phone, by touch: Coral 1st, Reef Cup 1st 1:59.6, Tidal Crown 1st 2:08.8. `tiers` 4/0.
- Replay chapter three, `--mobile`: 23/0. Hat, saddle, bridle, ribbon and paid snails kept; the rest starts over.
- Snails, `--mobile`: 11/0, with a reload in the middle.

## Suite
I ran every id in `suite/list.txt`. All pass except `tame-bot` 13/1: one of 20 seeds tames in 35.97 s against a limit of 35. The fixer reports the same. That is the test's limit, not a fault a player would meet.

## Budget (hard limit 600k triangles / 260 calls)
| Map | Worst triangles | Worst calls |
|---|---|---|
| Waterville, races and pier (`p10-perf`) | 420,419 | 132 |
| Waterville, mending day (`sea-budget`) | 392,351 | 153 |
| Reef (`perf-reef`) | 523,800 | 219 |
| Rime (`perf-rime`) | 437,594 | 171 |

Waterville is inside its own 480k / 210 aim. The Reef is over that aim, as the live game is, and inside the hard limit in the views tested. The fixer notes rare Reef views over it, the same as live.

## Ink
The ink rules pass on all three maps. Squid ink is three or four blobs that shrink; no blackout on any map. The squid's soft dark cloud sits round the diver until you swim clear.

## Words and docs
- Chapter 3's spoken lines match `CHAPTER3.md` (`verbatim.mjs`; I read through what it lists as unmatched: narration, labels and code).
- `final/repo`: no session links, model names, emails or local paths. README's files, keys and version steps match the build; "As built" matches what I saw.

## For Joshua to decide (not faults)
- The docs mention family without names, and "near Joshua" for the region. They already did before this pass.
- Old Brinewick's chapter 1 card: unchanged, waiting on an answer.

## Nits
- After a race with a worn-out stallion, a rider passing home can fill the camera for about a second.
- Choosing a harder race at the board while mounted: a rider's stallion overlaps yours until you move.
- Upright: long toasts wrap into two narrow columns; when brushing, the player is half off the right edge.
- Sideways phone: the race-name pill touches the back row of riders. "A cheer for" pills cover part of the "Plumb tuckered" card's lower edge.
- The title at 740x300 scrolls 30 px.
- Over the Wet Barn (pier x -39 to -55) the stallion's head still goes through the planks.
- README's file table leaves out 14 smaller files in `js/`. `INK.md` still cites old line numbers and test scripts that are not in the repo.
- When publishing: `js/prof.js` is in the live game and not in this build, so it has to be removed.

## Not checked
A real phone or its frame rate; Safari and Firefox; the published host with `?v=3`; sound by ear; a child playing it.
