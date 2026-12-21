# Blubber Bay cutscene: the 16 new pictures, layered (art3)

Changed in the build copy (/home/user/ch3-build), nothing else touched:
- js/blubberbay.js (existing file, rewritten): new CUTS table, per-panel VIEW placement, layers, camera, bubble anchors.
- js/stills.js (existing file, small edit): a bubble can point up (`tail: 'up'`, `tailAt`), used on panels 11 and 14 so the
  bubble sits below Tom's head instead of over a face; one CSS rule, four lines in addWord, keepInView regex, two comments.
- assets/stills/blubber/*: the 41 old WebPs replaced by 43 new ones, 1,280,608 bytes (1251 KB; budget 1.6 MB).
Backups of all three as they were: art3/before/. Build: `F=1.0 QB=82 QC=86 QA=80 python3 build.py` (writes CUTS into blubberbay.js).

## Per panel
1  back plate + lamp + you (breathes) + glow (SVG) + snow. Lamp parallax lowered (0.6 -> 0.32): the filled strip behind it showed as a smear.
2  back + Brinewick (breathes) + lamp glow + snow. Bubbles right of his head.
3  back + lamp post (parallax lowered 1 -> 0.4, same smear) + key (panel 4's key, comes up beside the mark) + snow.
4  back + key bow (turns) + puff. Painted key, no overlays.
5  back + hat on its peg + dust in the beam. Hat now rocks gently (was sway) with parallax 0.36: the wider swing showed a pale rim on the hat's lower right edge. The rim is still in the cut-out (hand polygon, slightly outside the outline there); not re-cut.
6  back + hat (rocks) + dust. Fixed a chopped brim flap right of the note (polygon cut inside the outline).
7  back + folded note (lifts off) + written note (lands) + dust. Ends with the written note visible, also in reduced motion.
8  blank-paper plate + three strips of the painted handwriting fading in (opacity/transform only); code-drawn note removed; words are in the panel label. Reduced motion shows the full note.
9  back + you with hat (hat cut by hand) + glint on the compass + dust.
10 back + boots + Tom + snow. Bubbles left of his head.
11 back + Tom + you + glint + snow. Bubble below, tail up to Tom.
12 back + Tom + saddle. Bubbles on the right wall.
13 white backing + two halves sliding in + glints; grant: true. Saddle fills the right half.
14 back + Tom + you (saddle with the teal stones, as painted) + snow. Bubble over Tom's belly, tail up.
15 back + you + sparkles + snow.  16 back + you (dive) + ring + snow.
Compass needles (9, 11): painted needle left as is, no needle motion; a small glint on the glass instead.
Snow/dust: drift layers; snow outdoors (10-20 specks), dust in the beam in 5, 6, 7, 9 (10-16). Old tile helpers deleted.

## Tests (real results, final state unless noted)
- stills-play.js --mobile: 68 pass, 0 fail (ALL PASS).
- stills-skip.js: 24 pass, 0 fail.
- stills-reduced.js: 10 pass, 0 fail.
- stills-perf.js --mobile, ORIGINAL: 2 FAIL ("every panel has 2 to 4 layers" [5,4,4,3,3,3,4,4,4,5,5,4,4,5,4,4] and "each layer is
  one <img>") because it counts the drift layers the task asked for. Adapted copy art3/stills-perf.js counts picture layers
  (2 to 4, each one <img>) and separately requires at most one drift layer and 24 specks per panel, and adds a 1.6 MB check on
  the WebP folder: 12 pass, 0 fail. Picture layers [4,3,3,3,2,2,3,4,3,4,4,4,4,4,3,3]. mean 59.6 fps, p50 16.7 ms, p95 16.8 ms,
  2 frames over 25 ms (0.1%), two long tasks (190, 188 ms) in the first 200 ms of panel 1.
- fix2/words-sizes.js: 40 pass, 0 fail (8 sizes x panels 2, 10, 11, 12, 14). Run before the last three small edits
  (lamp/post parallax, hat 5 rock, hat 6 re-cut), which do not touch words or bubbles; not rerun after them.
- art3/shots.js --mobile (844x390): all 16 panels viewed at 3.8 s, at 9 s (end of camera move) and in reduced motion;
  grant once at 13, done once, 0 page errors. Sheets: art3/shots/844x390-sheet1..4.png, late-sheet*, calm-sheet*.
- art3/cover.mjs: all 15 full plates cover the stage at both ends of the camera move.

## Not done / open
- fix2/scene.js and fix2/calm-skip.js not run (scene.js reads panel 8's words from the removed code-drawn note and has a 400 KB art limit).
- Panel 5 hat edge rim (above). Chk sheets for p03 post and p13 halves were only judged in the screenshots.
- "Narration for each slide": no voice or new text added; each panel has only its existing caption/bubbles from CHAPTER3.md.
- Upright 390x844 type is 9.6-9.9 px (unchanged behaviour, test passes).

## Round 1 fixes (art4)
Work folder: art4/ (build.py = art3/build.py with the changes below; before/ = the three things as they were; shots/, v/, logs/).
Rebuilt with `ONLY=01,03,04,05,10 F=1.0 QB=82 QC=86 QA=80 python3 art4/build.py` (it merges CUTS into blubberbay.js).
Art folder now 41 WebPs, 1,267,008 bytes (p01-lamp and p03-post removed).
- Panel 4 (key): the bow no longer ends squashed. After the iris has opened it turns half a turn (scaleY 1 -> .14 -> 1, 1150-1970 ms)
  and rests face-on, exactly the approved picture (round bow and crystal in line with the shaft); reduced motion shows that too.
  Back plate: the shaft now runs on to a square end behind the bow (shaft and edge-on bow meet in line mid-turn), wider hole
  behind the bow (no outline/shadow smear), and the place behind the puff is rebuilt by carrying the lock plate's rings round
  (no mirrored smear, no ghost). Puff at 1800 ms, "Click." at about 1850 ms. View raised and the camera drifts up so the
  caption no longer sits on the puff on a phone.
- Panel 11: one wide column along the bottom (max 1400, one line per bubble on a phone), camera held still, view cy 385.
  Compass, hat and both faces clear at 844x390, 667x375, 1280x720, 1024x768 and in reduced motion; Tom's hat clear of the top.
  js/stills.js (3 lines): a column whose max is wider than the screen narrows to the screen (keepInView), so the wide
  column wraps on 4:3 and upright screens instead of running off.
- Panels 3 and 1: the lamp post is no longer cut out; it stays painted in the back plate, which is the untouched picture
  around it (no fill, no band). Panel 1's glow rides the back plate (p .25).
- Panel 13: the halves slide after the cross-fade (delay 560 ms), glints 1450, words 1500, camera 2000 ms.
- Panel 5: hat cut-out loses the lit wall caught between the hand polygon and the outline (pale pixels flooded from the edge).
- Panel 10: the porch post is carried down behind the boots before the fill (no blurred patch).
- Panel 7: the folded note stays solid while it lifts and comes down, fading only in its last 0.2 s where the written note
  appears. The third patch on panel 7's hat is in the approved picture; not changed.
- Panel 14: view cy 382, camera 1.02 with a 12 px pan: the hat no longer touches the top. The bubble still covers Tom's
  body below the bandana on a phone (kept: any other place covers the saddle's teal stones or a face).
- Narration: NOT done, needs Joshua. The doc has no words for panels 7 and 16, and 2, 10, 11, 12, 14 are speech only; no new
  text may be invented here and there is no voice track. (A caption of the note's words on panel 8 was tried and removed: it
  covered the "- X" of the painted note on a phone.)
Tests after the fixes: stills-play --mobile ALL PASS; stills-skip ALL PASS; stills-reduced ALL PASS; art3/stills-perf --mobile
ALL PASS (59.6 fps, p95 16.7 ms, 0.1% > 25 ms); fix2/words-sizes 40 pass 0 fail; fix2/calm-skip --mobile all pass;
art3/cover.mjs all 15 plates cover; art4/walk.js at 844x390, 667x375, 1280x720, 1024x768 and reduced motion: grant once at 13,
done once, 0 page errors. Screenshots viewed: art4/v/s04.png, s13.png, s07.png, s11.png, sA.png, s4.png, big.png, calm.png.

## Round 2 fixes (art5)
Work folder: art5/ (build.py = art4/build.py with the changes below; before/ = blubberbay.js, stills.js and the art as they were;
shots/, chk/, logs/; walk.js, seek.js, shift.js copied from art4 / verify2, seek.js with its own time list and a 700 ms wait).
Rebuilt with `ONLY=01,02,06,09,10,11,12,14 F=1.0 QB=82 QC=86 QA=80 python3 art5/build.py`. CUTS table unchanged. Art folder
41 WebPs, 1,273,432 bytes. js/stills.js not touched. Words unchanged (diff of every cap/say string: identical).
- Panel 15 (hat crown cut on a phone): camera now from [0,34,1.0] to [0,60,1.05] (it sinks as it pushes in), pop overshoot
  1.06 -> 1.03. Crown whole at 844x390 at 350/560/700/1400/1500/4200 ms, at 667x375, 1280x720 and in reduced motion.
- Blurred fill uncovered by parallax (panels 1, 2, 11 and the other character plates): two changes.
  1. build.py sidefill(): the left and right rims of every hole (30 px, row by row) are now the real picture just outside
     the hole carried in (the first px outside drawn out, STRETCH 0.3, lightly smoothed), not the push-pull blur; the middle of
     the hole (never seen) is still the blur. Horizon, deck edge and snow line now run on under the cut-out. Used for the
     plates of 1, 2, 6, 9, 10, 11, 12, 14. (A plain mirror was tried first: it doubled the porch post and the chimney.)
  2. blubberbay.js: cut-out depths brought nearer their plates so the uncovered strip is under about 9 source px:
     p01-you 1 -> .6, p02-brine 1 -> .48, p09-you .9 -> .75, p10 tom/boots .8 -> .7, p11-tom and p14-tom 1 -> .85.
     shift.js at 1280x720, end of move (screen px): p01-you -10.1 (was -21.6), p02-brine -3.9 (was -15.9), p06-hat -11.4,
     p09 -7.6, p10 -7.8, p11 -6.2/-6.9, p12 +3.7, p14 -7.1/-8.0.
  Panel 11: the player's flipper over the hat was outside the hand polygon (chopped in the cut-out, left as dark strokes in
  the plate); polygon redrawn, flipper whole, plate clean.
- Panel 12: view [1.17, 688, 409], camera held still (like 11), par 8: Tom is whole from hat to boots at 844x390; bubbles
  max 470 -> 400, clear of the saddle at 1280x720, 844x390, 667x375.
- Panel 2: bubbles hang 42 source px higher (at 600,106): clear of the flipper tip and pipe at 1280x720.
- Panel 7: the folded note stays solid, shrinks to where the written note opens and is hidden once that covers it
  (no see-through ghost; frames at 1400..2700 ms viewed).
- NOT fixed: the lamp finial at the top of panels 1 and 2 on a phone. From the finial to the feet is about 640 source px;
  at the scale that covers the stage (1.18, plus the push-in) that is more than the 740 stage px a phone shows, so either
  the finial or the feet go. Feet and caption kept.
- NOT done: narration. Every panel shows the doc's words as written; the doc (and the approved story1/story2 sheets) give
  panels 7 and 16 no words, panel 8's words are the painted note, and 2, 10, 11, 12, 14 are speech. Adding a narrator line
  there means new text, which is Joshua's to write.
- Not looked at: panel 16's plate (the diver flies in over his own filled hole for about 1.3 s; still the soft fill).
Tests after the fixes: stills-play --mobile 68 pass, ALL PASS (run alone; a first run beside five other browsers failed two
tap-timing checks and timed out); stills-skip ALL PASS; stills-reduced ALL PASS; art3/stills-perf --mobile ALL PASS (59.6 fps,
p95 16.8 ms, 0.1% > 25 ms); fix2/words-sizes 40 pass 0 fail; fix2/calm-skip --mobile 12 pass 0 fail; art3/cover.mjs all 15
plates cover; art5/walk.js at 844x390, 667x375, 1280x720 and reduced motion: grant once at 13, done once, 0 page errors.
Screenshots viewed: art5/shots/sh-844x390-a.png, sh-1280x720-a.png, sh-1280b.png, sh-667.png, edges-1280.png,
edges2-1280.png, seek07.png; plates: art5/chk/backs-a.png, s-all.png.
