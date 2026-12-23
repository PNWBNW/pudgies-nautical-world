# The tests that should pass on the finished game

`run.sh core` before every release (about 20 minutes on a quiet machine); `run.sh more`, `run.sh slow` for the rest; `run.sh <id>` for one (`list.txt`). One at a time. `node verbatim.mjs` lists every string of chapter 3 that is not in its doc: none may be a spoken line.

The originals are untouched. `mk.py` makes the copies in `mended/`:

| Copy | What changed, and why |
|---|---|
| ch2/* | `tapSel` waits 2.5 s before a made-up tap: a real tap already on its way made two presses of one, and a page was skipped |
| part6/energy, ride-test | A gallop is 16 m/s and a pip is back in 3 s (the game's numbers; the tests had 14 and 4). The burst's length is read at the same share of top speed (14.3 of 16, was 12.5 of 14), same limits. The tired cruise is read once the gallop has eased off. main3 fails the old ones the same way |
| part6/input-real | The lean card counts as read; 16 m/s; samples last game seconds, not a loaded machine's |
| part6/tame-bot | The lean card counts as read: the test times the bucks |
| part6/care-slow | Waits on the game's clock |
| part8/full, done | The ending card pauses play, so it is closed as a player would. The ribbon is on the bridle from the win to the chapter's end, then on corral #1's gate: both halves are checked now (one was) |
| part3b/cutscene, replay | The ?stills entry is gone; the Replay two question's new words |
| part7/real | Folk may change places while the screen is black (after supper, and at a tier pick); Ma Hattie at the line once it clears is checked instead |
| sea/clear | The derby fix lowered the ride's channel, so the "distances" number is the one after it (s2 passes the old number, s3 has the new one) |

`new/`: checks made in this pass; `win-resume`: won, and the page shut before Jinx had spoken (it uses `../fix1/ch3/lib.js`).

Known, and not mended: `tame-bot` one seed of 20 takes 35.97 s against a limit of 35; `perf7` three shader programs are built late on purpose (the derby's warm-up; s4 does the same).
