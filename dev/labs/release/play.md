# Playing it through: chapters 1 and 2, and the Waterville leftovers

Played on `release/merged/build` (the trial merge), which was not edited. Compared with the live game. Headless browser, software drawing, a busy machine; no real phone.

**Short answer.** Chapters 1 and 2 play to their ends on desktop and phone, and I found no regression. The two "failures" (Brinewick's card, the care test) are the tests. Real things to fix: the derby bar on an upright phone, one button in the sideways journal, and Kite Skippers that are far too common for a Rare. A tried patch for these is `play/proposed.patch` (from the build folder: `patch -p1 < .../prep/play/proposed.patch`; dry run clean against merged/build). It is NOT applied anywhere but `play/fixbuild`, and the full chapters were NOT replayed on it.

## 1. "Opening card lacks crowned": the test
The phone emulation runs at about 5 pictures a second. The test's tap gives up after 3 s and sends a made-up press; the real tap, still queued, lands milliseconds later. Two presses, so a page closes unread. Log, merged, page 2: made-up press at 31239 ms, real one at 31243 ms. The double press is in the live game's log too; which page is lost is luck (live and `now` read 3 pages, merged 2). With one real tap per page `now` and live go 1, 2, 3, closed. (That one-tap run was not done on merged; the pager code and input.js there are the same.)
With the tap mended (`play/ch2/lib.js`, `tapSel`: wait 2.5 s before the made-up press) STRICT ch2/full is ALL PASS on merged phone, merged desktop and live phone. Fix: copy that `tapSel` to `scratchpad/ch2/lib.js`.

## 2. Sunny, Rosa, Abe: the rule holds
-1.1, -1.66 and -0.85 are the SEAT's height, not the penguin's. Over 70 s after a reload (`play/riders.js`):

| | seat | middle of the body | top of the hat |
|---|---|---|---|
| Sunny | -1.16 to -0.93 | -0.41 to -0.19 | +0.52 to +0.74, never under |
| Abe | -0.99 to -0.77 | -0.41 to -0.19 | +0.34 to +0.57, never under |
| Rosa | -2.71 to -1.49 | -1.97 to -0.74 | under in 326 of 350 looks |

Rosa is a background rider under water until you come near the top; then she rises, and only then does TALK show. So nobody breaks the rule. Fix the check (part8/verify2/branch.js) to measure the body, not the seat.
Leftovers: Rosa's stand-in reaches about 0.06 m into the sand at her lowest (box estimate). Dropping `under: true` cures it: 0.54 m clear, rides like the others, part7c/water.js (arrive, care) 19/0. This costs the one rider seen under water, so it is a choice. Also `setMount` is never called, here or in ch3-build, so the riders who roam keep the plain stand-in seahorse.

## 3. Chapters 1 and 2
| Test | Merged |
|---|---|
| ch2/full STRICT (tap mended) | ALL PASS desktop and phone |
| ch2/resume (reloads mid-chapter) | ALL PASS, desktop |
| vfy/snorkel desktop, phone; clue/t, vfy/unlock, unlock-replay phone | ALL PASS |
| vfy/bot, vfy/title, maze/bot, chirp, e5/vmenu, adv/keys, tray, trayvcard | pass |
| vfy/roam (22 stuck), vfy/rescue (297/300) | not perfect; identical on live |
| t1, t4 to t16 | same as live where compared; no errors |
| t2, t3 | fail the same on live: they click a button that is now hidden |
| ch2merge/replay | failed once (30 s timeout, busy machine), alone 69/0 |

Slimmer penguins, HUD, cards, clam, ghosts and endings look right on both maps. From behind the penguin is a bigger, brighter blue than live's. Toasts lying over cards ("Memory echo! +200") are the same on live.

## 4. care-test --mobile: the test
Merged 15/1, then 9/7; base has the same first failure; desktop 16/0. Feeding takes 3.5 s of game time, about 17 s on the slow phone emulation, and the test waits 10. Waiting up to 60 s (`play/part6/care-slow.js`): 16/0 twice.

## 5. Pictures (`play/shots/sheet-*.jpg`)
- **390x844, derby:** the lap and racers bar lies over the horseshoes, "?" and the edge of the menu button. Patched: it sits under that row (`sheet-fix-derby.jpg`).
- **844x390, journal:** "Replay chapter three" spills about 5 px out of its button, top and bottom. Patched: "Replay three".
- **844x390, journal:** the sound button overlaps the Waterville tab by 35x5 px. Patched: smaller and higher.
- **844x390 and 390x844, journal:** a chosen tab at the end (Satchel) stays cut off or out of sight. Patched and seen at 844x390.
- **1280x720, journal:** the replay question's round ends crowd its corner words. Patched.
- **390x844, journal:** "Waterville" fills its tab edge to edge. Tight, not patched.
- **Sweetheart Flutter's page:** a stray yellow sliver by the tail, a ragged top streamer (844x390).
- **844x390, talking:** come straight at Hollis or Ma Hattie and your own penguin hides them; the camera does not step aside (posed test).
- **844x390, derby:** the breath pill is mostly empty while racing. Patched.
- Title, HUD, both fish pages, talk card and satchel are otherwise readable at all three sizes.

## 6. Fish
Bot swimming for real, 6 minutes a run (`play/nits.js`):

| | merged, 4 runs | patched, 5 runs |
|---|---|---|
| first Kite Skippers within 30 m | at once | 2 s in four runs, 17 s in one |
| first on screen | at once | 2 to 34 s, mean 17 s |
| on screen | 27% of the time | 12% |
| leaps for fun, all gangs | 9 to 10 a minute | under 1 a minute |
| leaps near you | 3.7 a minute | 0.3 a minute |

The patch: one gang instead of two, none placed at the start of the dive, 35 to 70 s between leaps. They are still met early, because the spawner fills the gap within seconds; a real delay needs a timer.
Shoals: yes, they come close. Within 5 m 40% of the time, 8 m 70%, 12 m 91%, nearest 1.2 m. **My first figures (never within 5 m) were wrong: that bot was stuck against scenery for most of the run.** One route only, so the shoal numbers are one sample. No change needed.

## Not checked
A real phone; sound; the whole of chapters 1 and 2 on the patched copy; ch2/full in scuba; ch2/resume on a phone; perf-reef and perf-rime; the unfinished derby, snails and ending.
