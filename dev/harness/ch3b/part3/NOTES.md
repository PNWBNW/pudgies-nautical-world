# Chapter 3, part 3: Saves, relics and the trade

I only edited the build copy, `/home/user/ch3-build`. I didn't touch the live game, the git repo, hewn or pnw_mvp_v2.

## What was built
- **`js/ch3state.js`** (new). It holds the save blocks:
  - `ch3`: `{ step, seenOpening, traded, talked, grapes, trust, snailsCarried, mended, helpedAbe, derbyWon, tries, done }`
  - `ranch`: `{ stallion, snailsGiven, wandererFound, best, tiers }`
  - `ch3paid`: `{ snails, wanderer }`
  - The shapes are exactly the doc's. `load()` cleans every field:
    - an unknown step becomes 'arrive'
    - arrays have repeats removed and are filtered to known ids (snails s1..s8, tiers coral/reef/crown; talked takes any short lowercase id)
    - numbers are clamped: grapes 0..6, trust 0..1, mended 0..5, energy 0..1
    - `done` forces the step to 'done'
  - `write()` writes each block only if it was already in the save or has changed. A save that never met chapter three is written back as it was.
  - Relics only grow. They are written as a new object `{ ...saved.relics, missing keys }` and only when something is missing: hat, saddle and bridle once `traded`; ribbon once `derbyWon`. A replay's re-grant leaves `relics` byte-identical.
  - The API: `grantTrade()`, `seeOpening()`, `setStep()`, `patch()`, `patchRanch()`, `pay(id)` (true only the first time ever) and `rest()` (energy back to 1 on each dive). Each emits `change`.
- **`js/satchel.js`** (new). The satchel on every map.
  - It keeps a module view of the save; main.js calls `setSatchelSave` after each load and save.
  - Helpers: `compassTraded`, `keptExtras`, `keptAll`, `hasHat`, `wearsHat` and `keptItem`. `keptItem` draws one row and greys the compass with the tag "Traded to Tom Finley".
  - Original flat-ink SVG art for the hat, saddle, bridle and ribbon.
  - `createSatchel(hud, getSave, map)` adds a "Satchel" journal tab on the reef and on Waterville. The tab is hidden until something is kept, using a new `hidden()` option on journal tabs (hud.js, 2 lines).
- **Rime Coast**:
  - `ch2state.js` now passes unknown relics through: an `extra` object, written as `{ ...relics, ...extra }`. An old save writes exactly what it wrote before.
  - `ch2story.js`: the kept row greys the compass once traded, uses the key's new line, and adds the hat, saddle, bridle and ribbon (from satchel.js).
- **The hat** (`penguin.js`):
  - One merged, vertex-coloured Lambert mesh of about 550 tris: a curled brim, a pinched and dented crown, a band and 7 tiny shells.
  - It is built at create on `body`, hidden, before the neck morph. Its morph is rigid (it follows the head as one piece), so it bends with the head when floating upright, bobs, and tilts on leaps.
  - It sits a little higher over the scuba strap. `setHat(on)` shows it.
  - main.js calls `applyHat()` after load, after the grant and after the toggle: the hat shows if `relics.hat` is held and `look.hat !== false`.
- **Hat toggle** (`#hat-toggle`, in `.outfits` under the cards): `aria-pressed`, an icon, "Hat on"/"Hat off", a switch.
  - It is hidden until the hat is held.
  - It writes `saved.look = { hat }` and saves. The title's save keeps the outfit picked: `P.outfit = G.chosen`.
- **The opening** (main.js `diveIn`, the `#start` handler). If `ch3.seenOpening` is false on Waterville:
  - It calls `audio.start()` and `goLandscape()`, sets `G.mode='cutscene'` (`frame()` returns early: no step, no render), hides the title and disables input. Then it lazily imports stills.js and blubberbay.js.
  - Skip shows only if `relics.hat` is already held.
  - `onGrant` (panel 13): `grantTrade()`, save, hat on.
  - `onDone`: `seeOpening()`, save, then `startDive()` in the water.
  - While the title is idle (after 2.5 s), the pictures are preloaded with `preload(..., {decode:1})`, only when the opening is going to play.
- **Replays**:
  - `CHAPTERS[3]` and `CHAPTER_HERE` (the map-to-chapter lookup).
  - `chapterStates()[3]`, using the brief's rule.
  - `refreshReplays`: the journal's button offers chapter 3 on Waterville, and `#replays` shows if any chapter has started.
  - There is a third `#replays` button. With all three showing, the labels read "Replay one / two / three" in one row: "chapter" is in a span that CSS hides; the full text is unchanged.
  - `replayChapter(3)`: deletes `ch3` and `ranch` and clears Waterville's species. It keeps relics, look, ch3paid, watervilleShellIds, shells, bait, points, other maps' fish and completed. It then leaves for Waterville, where the full cutscene plays again (Skip offered) and the trade happens again.
- **`markCompleted`** now sets `ch3` too.
- **Start the journal over**: also deletes `ch3`, `ranch`, `look` and `ch3paid`, and takes the hat off. Off the reef it goes back to the reef. The armed text now ends "...and every chapter".
- **Title layout**:
  - On a phone on its side, once the hat is held, the outfit cards show only their picture and name (no feature lists) so the toggle fits.
  - With three replays at heights of 340 px or less, the replays sit in one compact row.
  - Everything fits at 844x390, 844x300, 750x342, 667x375, 926x428, 1280x720, 1920x1080, 390x844 and 568x320 (`titlefit.js`, `fitprobe.js`).
  - Exception: 568x320 without the hat still scrolls a little, with two replays (as before part 3, live game too) or three (by 22 px).

## Files touched (build copy)
- New: `js/ch3state.js`, `js/satchel.js`.
- `// ch3:` hunks in:
  - `js/chapter3.js` (the state, loadSave/writeSave, `ch3`, `rest()` at begin)
  - `js/ch2state.js` (extra relics pass through)
  - `js/ch2story.js` (kept row)
  - `js/penguin.js` (the hat, setHat, a rigid neck morph for it)
  - `js/hud.js` (tab `hidden`)
  - `js/main.js` (imports, satchel view, markCompleted, cutscene frame guard, the hat and toggle, diveIn, CHAPTERS/states/replays/replayChapter/reset, and test hooks on `window.__dive`: `penguin`, `applyHat`, `replayChapter`, `stills()`, `ink`)
  - `index.html` (the hat toggle and replay 3)
  - `style.css` (`/* ch3 */` at the end)

## How to test
`cd /tmp/claude-0/s/926375762468/scratchpad && ./ch3b/part3/runall.sh` runs everything, with logs in `ch3b/part3/logs/`. You can also run one scenario: `GAME_ROOT=/home/user/ch3-build node harness.js ch3b/part3/<s>.js [--mobile]`.

| Scenario (ch3b/part3/) | What it proves | Desktop | Mobile |
|---|---|---|---|
| opening.js | The first Dive in plays the cutscene. Nothing passes in game time and there's no Skip. A reload before panel 13 leaves the save byte-identical. Panel 13: traded, relics hat/saddle/bridle, saved, hat on. The end: seenOpening, in the water. The second Dive in goes straight to the water. | 27/0 | 27/0 |
| relics.js | The hat keeps through Rime, reef, Waterville, Rime and reef dives and saves (relics and ch3 byte-identical). The satchel shows the compass traded on all three maps. A ch2 replay after the trade keeps it traded and greyed, also after winning the compass again, finishing ch2 again and a reload. The reef satchel is hidden with nothing kept. Old saves (ch1 only, ch2 done) load on all maps with nothing of ch3 written. A hand-edited ch3 is cleaned. | 61/0 | 61/0 |
| replay3.js | Replay three from the reef title (two taps): ch3 and ranch gone, the 12 kept fields byte-identical, WV fish cleared, other fish kept, the compass back. The cutscene plays from panel 1 with Skip; Esc skips; traded again; relics byte-identical. Replay from the WV journal: all 16 panels tapped through. Journal reset on WV: to the reef, everything of ch3 gone, WV locked, no hat. | 41/0 | 41/0 |
| hat.js | The toggle shows only with the hat; off and on persist via `look` across every map and dive, both outfits. | 33/0 | 33/0 |
| titlefit.js | The title with 3 replays and the toggle fits 9 sizes on the reef and Waterville. | 19/0 | 19/0 |
| hatshot.js, shots.js | Close-ups of the hat and DPR-1 screenshots | pass | |
| p2/*.js | Copies of part 2's unlock, swim, bytes and edge, with `lib.startDive` calling `__dive.startDive()`, because Dive in now plays the opening on Waterville | all pass | swim passes |

Regression set (GAME_ROOT=ch3-build): all pass, zero page errors.
- t4 --mobile, vfy/title, ch2/full --mobile STRICT=1 (ALL PASS), ch2/resume, ch2merge/replay/replay (69/0).
- vfy/unlock failed one run: the chapter-one bot missed a Lantern Skip. It passed on a rerun with 0 FAIL. That bot's catches are random, and nothing in it touches part 3's code.

Perf:
| Map | Worst | Baseline |
|---|---|---|
| Reef | 541,870 tris / 235 calls | 542,974 / 236 |
| Rime | 442,644 / 184 | 437,824 / 183 |

Run-to-run noise comes from the random fish. The hat is one hidden mesh with no new lights.

Shots, in `ch3b/part3/shots/`, all at DPR 1 except the ones whose names end in `-mobile`:
- `hat-close-sheet.png`: snorkel and scuba, swimming and floating
- `dpr1-title-waterville.png`, `dpr1-title-hat-off.png`, `title-sheet.png`, `title-*-WxH.png`
- `dpr1-satchel-waterville*.png`, `dpr1-satchel-rime-end.png`
- `dpr1-replay-opening-skip.png`, `dpr1-opening-p13-trade.png`
- `dpr1-sheet.png`: a contact sheet

## Known gaps and decisions to flag
- **Reset also clears `ch3paid`.** This is the brief's adaptation: Start the journal over zeroes the shells and brings every sea-floor shell back, so the snails' pay comes back too.
- **`ch3` is written only once something changes**, not "always on Waterville". This keeps old saves byte-identical and lets the journal reset leave no `ch3` behind. The effect is the same for every rule (started, replay).
- **Hidden outfit lists.** On a phone on its side, once the hat is held, the outfit cards drop their feature lists. This follows the same idea as "the controls line goes when there is a chapter to replay". With all three chapters started, the title's replay labels read "Replay one/two/three". Joshua may prefer another layout.
- **No sound on the opening yet.** There are no cue sounds: `onCue` isn't wired.
- **No Stories page in the journal** to re-watch the opening. It is proposed in the doc, and not part of part 3.
- **The ribbon has no source yet.** It is granted by `derbyWon` (part 8). The satchel art and row for it are ready.
- **Ids are provisional.** `talked` takes any short lowercase id: the cowboys' ids aren't fixed until part 4. Snail ids s1..s8 follow `snailSpots` order.
- **Part 2's tests need the copies.** Its own `ch3b/part2/*.js` now meet the cutscene on Waterville's Dive in; use the copies in `ch3b/part3/p2/`.
- **Inherited from part 1:** the painted stills art (AI provenance) still needs Joshua's sign-off.
