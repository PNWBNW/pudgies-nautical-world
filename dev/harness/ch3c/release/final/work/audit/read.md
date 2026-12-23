# Audit by reading: final/build and final/repo

No harness runs and no edits. Everything here comes from reading the code and from small scripts, so none of the bugs below was seen on screen by this audit.

## Result
- **Merge:** no lane's change was lost.
- **Two real issues** in `js/derby.js` (1 and 2 below). Neither stops anyone finishing.
- **Words:** no invented lines, but `CHAPTER3.md` says it lists everything the game says, and it doesn't.
- **Hygiene:** clean, apart from small notes.

## Findings
1. **should. Ma Hattie jumps about 109 m, in view, when the supper card opens.** `js/derby.js:622-627` (`hattieToLine`), called from `enterDerbyDay` at 1327-1333 as soon as the step is `derby` (`js/mend.js:433` sets it while the card is up). `cowboys.place()` moves her at once, with no check on view or distance. `FROM_WAVE3.md` item 1 measured this on main3; the code is still the same here. Fix: move her only when she is hidden or both ends are over 34 m from the camera, as `mend.js` `plan()` (489-501) does, and at the latest at the line-up. Recheck with part7/verify1/real.js.
2. **should. Win the ribbon, close the page before Jinx's card, and you have to win again, in a harder race.** `derbyWon` is saved at the finish (`js/derby.js:1073`), but the step becomes `done` only after Jinx's card closes (1099). After a reload the ribbon is on the bridle, yet the goal still says to race. The first-derby help is off, because it needs `!derbyWon`: 814 (pacing), 823 (last stretch), 885 and 910 (the tangle). Fix: when a dive begins at step `derby` with `derbyWon` set, go on to Jinx's card and the ending.
3. **nit. Text on screen that is in no doc,** while `docs/CHAPTER3.md` "As built" says it holds what isn't written above. Main places: `sneak.js:241,371,536`; `tame.js:338,365`; `ride.js:85,157,205,366,438`; `care.js:147,151,194,204,213`; `mend.js:405,415,621,664-665`; `derby.js:729`; `snails.js:657,668,789,795,831`; `ch3end.js:83-85`; `ch3story.js:48-56`; `satchel.js:30-43,115-122`. Fix: add rows (the full list is in `strict.txt`) or soften that sentence.
4. **nit. Hollis's coral line is in quotes, but the doc tells it rather than quoting it.** `mend.js:397,653` against `CHAPTER3.md:221` ("Hollis explains that a broken piece set back in place will grow again, ..."). The words are the doc's. Fix: show it as told, like the lines next to it, or put quotes round it in the doc.
5. **nit. `<meta name="claude:search">` at `index.html:7`** names an AI product. The live game has it too. Keep it only if the host needs it.
6. **nit. Leftover test switches:** `inkstyle.js:64` reads `inkKnobs` from localStorage, and a stale value changes how the game looks. `?ink=0`, `window.__dive` (`main.js:1441`) and `window.__ch3` are used by the tests and do no harm.
7. **nit. README and docs:** the README's docs row leaves out `CHAPTER3_LANDSIDE.md`; its controls leave out Q (hop on and off) and C (creep); its layout table leaves out several chapter 3 files. `INK.md:6,126` names folders on the build machine.
8. **nit. The docs name Joshua and mention Joshua's daughter and mom.** They did before this release as well. This is Joshua's call.
9. **nit. Small code leftovers:** `derby.js:539` compares `tangle.by` (an id) with a rider object, so it is never true (harmless: leaving a dive reloads the page). `snails.js:608,720,735,888` sets `babyWait` and never reads it. The comment at `snails.js:443` still puts snails on the glass and the lettuce. `derby.js:1245-1259` builds small arrays and strings every frame of a race.

## What was checked
- **Merge.** main3 is identical to `/home/user/ch3-build`. A separate `git merge-file` merge of all five lanes differs from s4 in 6 files, and each difference was read and explained. All 11 files changed from s4 to build were read hunk by hunk.
- **State.** Main menu, map change and Replay all reload the page, so a dive never ends and begins again on the same page, and listeners are added once. "Start the journal over" does the same off the reef. Replay three clears `ch3`, `ranch` and Waterville's fish, and keeps the relics, look, `ch3paid` and shells. "Start the journal over" clears everything. The opening is safe to close before or after the trade.
- **Snails and ending card.** Read in full: no fault in the hold, giving, paying once, the baby's name, Replay, or a reload with the ending unread.
- **Spoken lines.** `strict.mjs` is case-sensitive and ignores markup. Finding 4 is the only attributed speech the doc doesn't quote. Two of the doc's own lines gain a full stop (`ride.js:205,422`).
- **Reading level and keys.** Words are short and plain. Q, C, E, Shift and Space are the keys the code listens for, and touch has its own wording.
- **Story.** The three chapters, `CHAPTER2.md`, `CHAPTER3.md` and `STORY_ARC.md` agree. Old Brinewick's chapter 1 card is unchanged, as told.
- **Hygiene.** No console.log, debugger, TODO, preview.js, prof.js, session links, emails or outside addresses the page loads. Every script passes `node --check`, every import exists, every picture is used. The Three.js and Fredoka licences are there.

## Not checked
- Anything on screen: looks, frame rate, triangle and call counts, sound, real phones.
- Findings 1 and 2 were not replayed in the running game.
- The older chapter 1 and 2 code was compared with the live game, not audited again.

Scripts: `lines.mjs`, `strict.mjs` (output `strict.txt`), `remerge.py` (its output folder was deleted).
