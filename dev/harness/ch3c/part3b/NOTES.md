# Chapter 3, part 3b: clean-up left from parts 1 to 3

Only the build copy, `/home/user/ch3-build`, was edited. `js/blubberbay.js` and `assets/stills` are untouched (art, words
and layering as approved). Note: `ch3c/BRIEF.md` calls 3b "the seams"; the task text for this run defined 3b as this
clean-up, and the brief says the task text wins. **The seams (loader, `C`, the seven hooks, `ch3c/lib.js` helpers) are
not built here.**

## What was built

1. **A replay button asking "Tap again ..." no longer moves the title.**
   - Before: the asking button took a whole row of its own with the long question in it, the panel grew, and Dive in went
     off the bottom (667x375 and 1280x720 worst).
   - Now: the button keeps its place and its size (its label, unseen, still holds it open: `data-label` / `data-short`
     shown by `::after`), and the question lies over the row of replay buttons, growing upward over the lower part of the
     map cards for its 4 seconds. Nothing else on the title moves by a pixel. The question is part of its button, so the
     second tap can land anywhere on it.
   - The question covers the other replay buttons while it shows. A tap where another replay button sits asks about
     that chapter instead (as in the live game, where each button kept its place); it never confirms the one asking.
     A tap anywhere else on the question confirms (fix round 1; `main.js`, the replay click handler).
   - **The journal's replay button on a phone on its side** (`#jreplay`, 341 to 520 px high): asking, its row now grows
     to hold all its words and the outfit row steps aside for the 4 seconds (fix round 1). Before, the row was 46 to
     50 px and chapter three's five lines (and the Rime Coast's four) ran above the button and behind "Back to the
     water". "Back to the water" does not move. Other sizes of the journal are as they were.
2. **No check or lock covers a card's name.** The check and the lock now sit on the corner by the card's picture (top
   left). On the far corner they lay over the end of "Rime Coast" and "Waterville" at every size, 22 px of it at 667x375.
   - While there: at 667x375 "Rime Coast" was cut short and "Waterville" ran over its card's edge. On a phone on its side
     narrower than 760 px the card is now the picture small beside the name with the line under both; narrower than
     600 px the name alone. The test checks every name and line is inside its card.
3. **Chapter three's question names the bridle**: "... (the hat, saddle, bridle and ribbon stay)".
4. **Nothing draws with WebGL while a stills cutscene plays, and panel 1 opens with no long task.**
   - `main.js` `stillsUp()`: true while `G.mode === 'cutscene'` (the real opening) or while the player's overlay is in the
     page (the dev entry, which plays over the title).
   - `warm.js`: `atTitle()` may now answer `'wait'`. While it does, the one-pixel warm-up drawing and the finishing-off of
     programs are held (looked at again every 250 ms), not dropped. `false` still ends them for good, as before.
   - The journal portraits (a second WebGL canvas, one long task each) wait too. They were the draws that went on after
     `G.mode` became `'cutscene'`.
   - Preload, 2.5 s into the title and only when the opening is going to play: every picture is fetched, the first
     **three** panels' pictures are decoded (it was one), and the player with its style sheet is made. The dev entry
     (`devPlay`) decodes the same three before it shows panel 1.
   - The reef and the Rime Coast fetch nothing of the opening (checked).

## Files touched (build copy)
- `style.css`: the `/* ch3 */` block at the end (the question, the badges' corner, the narrow cards); two earlier ch3
  rules lost their `:not(.armed)` and the `:has(.armed)` wrap.
- `js/main.js`: `stillsUp()`, the preload line, the portraits' wait, the `atTitle` answer, `data-label`/`data-short` on
  the replay buttons, the bridle in `CHAPTERS[3].confirm`, `armReplay` added to the `window.__dive` test hooks.
- `js/warm.js`: the `'wait'` answer (three lines and a comment).
- `js/stills.js`: one line in `devPlay` (preload before play). The player itself is unchanged.

## How to test
`cd /tmp/claude-0/s/926375762468/scratchpad && ./ch3c/part3b/runall.sh` runs everything below, one log each in
`ch3c/part3b/logs/`, results in `logs/_status.txt`. One scenario:
`GAME_ROOT=/home/user/ch3-build node harness.js ch3c/part3b/<s>.js [--mobile]`.

| Scenario (ch3c/part3b/) | What it proves | Desktop | Mobile |
|---|---|---|---|
| titlefit.js | 4 saves (all three done; three started; two replays with a lock and no hat; one replay with two locks) at up to 9 sizes. Unarmed it fits. With each replay armed in turn: Dive in fully on screen, no scroll, every box where it was, the question whole, on screen, on top and clear of Dive in. No check or lock over a name, every name inside its card. The three questions word for word (the bridle). After 4 s the label is back. A real second tap on the question's top edge replays. | 266/0 | 266/0 |
| cutscene.js | The real first Dive in on Waterville, tapped 1.2 s and 9 s into the title: zero WebGL draws in the first 1.5 s and all through panel 1 (3.2 s), no long task over 100 ms, panel 1 up within 600 ms; all pictures fetched before the late tap; the dive draws again afterwards. The dev entry: zero draws and no long task once panel 1 shows. The reef title fetches nothing of the opening. | 18/0 | 18/0 |
| perf-waterville.js | A copy of `ch3b/part2/perf-waterville.js` that starts the dive as `ch3b/part3/p2` does (the original taps Dive in, which now plays the opening, and measures 0/0). | pass | |
| shots.js | The DPR-1 sheets of the small sizes | | |
| probe-long.js, probe-ix.js | Not tests: the probes behind the two notes under "Known gaps" | | |

Measured in `cutscene.js --mobile` (three runs): draws in the first 1.5 s 0, long tasks in panel 1 none (one run had a
single 56 ms task at the tap), panel 1 showing 22 to 76 ms after the tap. Before the fix: 54 to 62 draws and long tasks
of 121 and 198 ms on the real path, 1,766 draws in panel 1 on the dev entry.

Regression (GAME_ROOT=ch3-build, zero page errors in each):
- `ch3b/part1/art3/stills-perf.js --mobile` ALL PASS (59.4 fps, p95 16.8 ms, 0.1% over 25 ms); `stills-play --mobile`,
  `stills-skip`, `stills-reduced` ALL PASS.
- `ch3b/part3/` opening, relics, replay3, hat, titlefit: all pass, desktop and `--mobile`. `ch3b/part3/p2/` unlock, swim
  (+ mobile), bytes, edge, spike: all pass.
- `t4.js --mobile` pass, `vfy/title.js` pass, `vfy/unlock.js` ALL PASS (first run), `STRICT=1 ch2/full.js --mobile` ALL
  PASS, `ch2/resume.js` ALL PASS, `ch2merge/replay/replay.js` 69/0.
- Perf: reef 537,526 tris / 234 calls (baseline 542,974 / 236); Rime 456,416 / 184 (baseline 437,824 / 183, part 3
  measured 442,644 / 184; the difference is the random fish); Waterville 213,759 / 128, free swim 184,996 / 126.
- `logs/_status.txt` holds two lines that are not 0: the first `titlefit.js` run (the fallback-font measurement, see below; the three
  later runs pass) and `ch3b/part2/spike.js` (next line).
- `ch3b/part2/spike.js` and `ch3b/part2/perf-waterville.js` (the originals) do not work since part 3, as part 3's notes
  say: they tap Dive in and meet the opening. Use `ch3b/part3/p2/spike.js` and the copy here.

Shots (`ch3c/part3b/shots/`, deviceScaleFactor 1): `title-<save>-<WxH>.png` and `-armed<n>.png` for 667x375, 844x390
and 1280x720; `sheet-small.png` (568x320 and 844x300, unarmed and armed), `sheet-mid.png` (667x375 with a lock, 750x342),
`sheet-844.png`; `cutscene-panel1.png`.

## Fix round 1 (after verify1)
- Journal question cut off at 844x390 and 667x375 (Waterville and the Rime Coast): fixed in `style.css` (three rules in
  the landscape-phone journal block, marked `ch3:`). `verify1/jr.js` now 13/0 desktop, 4/0 `--mobile`; `titlefit.js`
  has a journal case (Waterville, Rime, reef at 667x375 and 844x390: words inside the button, on screen, on top, no
  scroll, "Back to the water" unmoved and tappable, everything back after 4 s).
- A tap where another replay button sits under the question: now asks about that chapter (see 1). `titlefit.js` checks
  it at 844x390 and 667x375 with a real tap (nothing replayed, save untouched). `verify1/fit.js`'s last check ("armed
  three, then tapped where Replay one was ... replays chapter three") wrote down the old behaviour and fails now by
  design; a tap on the question's top edge still replays (`titlefit.js`'s last check).
- Fix round 1, second pass (the first stopped before its last group): the build was not changed again. Rerun against it:
  `verify1/jr.js` 13/0 and 4/0 `--mobile`; `titlefit.js --mobile` 274/0 (it had not been rerun since the journal case
  was added; desktop passed in the first pass); `stills-skip` and `stills-reduced` ALL PASS; `verify1/fit.js` desktop
  252/1, the one being the by-design check above (the OBSERVE line now reads "map now rime, ch3 ... done": chapter
  three was not replayed). The rest of the regression set is the first pass's, all 0 in `logs/_status.txt`.
- 568x320 without the hat and 360x640 still scroll: not changed (older than part 3, the same in the live game, outside
  the three required sizes; arming moves nothing there).

## Known gaps and things to decide
- **In the journal on a phone on its side the outfit row hides for the question's 4 seconds** (and Main menu, as before).
- **The question covers the lower part of the map cards for its 4 seconds** (and, on screens 340 px high or less where
  the replays sit beside Dive in, the last line of the chapter blurb). That is the price of nothing moving. It never
  touches Dive in. If Joshua would rather it sat somewhere else, it is one CSS rule (`#replays .replay.armed .rtxt`).
- **The check and lock moved to the top-left corner on every screen**, not only at 667x375: the overlap was there at
  every size (2.8 px at 1280x720).
- **`titlefit.js` waits for the game's font** (`document.fonts.ready`) before measuring. Without that wait one desktop
  run measured the title in the fallback font and failed; the same title measured in Fredoka passes. In the fallback
  font the two-replay title at 667x375 scrolls a little for that moment. Not changed.
- **`art3/stills-perf.js` still prints "long tasks during the play 2"**. They are not in panel 1: the test files them
  under "panel 0", which is the moment the scene has ended, and they are the title's first frames drawing again in the
  harness's software WebGL (about 200 to 300 ms a frame there at an iPhone's pixel ratio). `probe-ix.js` shows none
  between panel 1 showing and 2.5 s later.
- **568x320 without the hat** still scrolls with one or two replays (39 px with two; Dive in's last 4 px are under the
  edge), as before part 3 and in the live game. Arming a replay changes nothing there now (`probe-two.js`). That size is
  not in the test's lists for the two- and one-replay saves; with the hat and three replays it is, and it fits.
- The dev entry now waits for three panels' pictures before it covers the title (about a second in the harness).
- Not built: the brief's seams for 3b (see the top).
