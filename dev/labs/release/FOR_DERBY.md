# For the derby team (js/derby.js: I did not touch it)

Line numbers: the build of 2026-12-23 03:25 in /home/user/ch3-build, then (in brackets) the trial merge.

1. **"Not bad for a first ride" after every loss** (line 55 [43], `LINES.kind`). The doc gives this one card for "2nd or lower" (docs/CHAPTER3.md:272), so by the letter it is right, but a child who loses three times hears "first ride" three times. Smallest cure that invents nothing: on the second loss and later (`ch3.tries > 1`) drop the first sentence and keep "Let that stallion catch its breath, then again?".
2. **The blue ribbon is in two places.** After the win: "pinned on your stallion's bridle" ([850]) and then the satchel; the '?' goal and the ending say it "hangs on the gate of corral #1" (js/ch3story.js GOALS.done; docs lines 274 and 287). Both are in the doc, so nothing is invented. It reads as one story if the ribbon on the bridle (`showRibbon`) comes off when the ending has played and one is drawn on the gate. Decide with the ending team.
3. **Unused**: `hattieAt` 472 [370], `derbyDay` 593 [434], the second `rd` [590], `leaderProg` 773 [610]. Safe to delete.
4. **Copies of shared helpers**: `clamp`, `damp`, `lerp` are in js/util.js; `angDiff` and `esc` are still copied in several files. After the release.
5. **Things I changed that show in your race**
   - Toasts now stay as long as they take to read (2 to 9 s; it was 1.1 s for all, and nothing at all with reduced motion), so the item toast ([531]) can be read. While `body.ch3-race` is on, only the newest toast shows, so your stallion is not covered.
   - On a phone held upright the lap and order strip sits under the button row (it lay over the menu and quest buttons). That is in style.css, on `body.ch3-race #ch3-race` and `#ch3-back`; keep those ids.
   - **Sunny, Rosa and Abe now ride your stallions out training** (js/cowboys.js reads `parts.derby.riders[].h` in `begin()` and shows them when `drive(id, false)`). Keep `h` on the riders and keep hiding it when you let go; js/cowboys.js shows it again.
6. **perf7 "no shader program built" 126 -> 129** is your deliberate warm-up (`clearWarm`) as the supper card opens. Not a fault; the test wants an exception.
7. **On your 03:25 build** tests/part8/full.js fails "a cheer at the arch for every rider, last too (six home)": 3 to 5 of 6 cheered when the test stops. It fails the same without any of my edits, and passes on the older derby.js in the trial merge. Either the riders now come home later than the test waits, or the last cheers are lost: please look.
