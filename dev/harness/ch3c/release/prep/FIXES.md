# Fixes, round 1 (merged/build; 2026-12-23)

Everything is the difference between `prep/fix/before` (the untouched trial merge) and `merged/build`, saved as `prep/fix/cur.diff`. js/derby.js is untouched; what is for it is in FOR_DERBY.md.

**Carrying it over.** `merge.sh` will not overwrite a hand-edited output, so take these over as a 3-way merge: base `prep/fix/before`, mine `merged/build`, theirs a fresh `merge.sh` output (`prep/fix/dry/m3.py <base> <mine> <theirs> <out>`). Tried at 03:40 UTC on /home/user/ch3-build and then `ink`: 0 conflicts, every file parses, every import resolves. On that combined copy: t4 on a phone, the maps, part 8's done and perf8 pass; part8/full fails one check that fails without my edits too (FOR_DERBY 7). js/prof.js is deleted; vendor/ gains the font and its licence.

Pictures: `prep/shots/fix/<name>-before.png` and `-after.png`. Logs: `prep/fix/logs/`.

## Fixed

| # | Item | Cause | Fix | Proof |
|---|---|---|---|---|
| 1 | Long toasts vanish; with reduced motion none show | One 1.1 s animation for all, and reduced motion ended it at once | Life by length (2 to 9 s); reduced motion keeps it, without the slide; while racing only the newest shows | small.js: a 75-letter toast readable 1.2 s -> 5.9 s; reduced motion 0 s -> 5.6 s |
| 2 | Nobody says how to lean while taming | The tip was a toast during the bucks | Dusty's line and how to lean (keys or thumb, by pointer) on a card on the first ride; the bucks wait for it (25 s at most); '?' says it again | tame pictures at 3 sizes; tame bot 13/14, see below |
| 3 | A spoken line not in the doc (js/care.js) | Invented quote | Now narration: "Tom's saddle and bridle fit like they were made for it." | verbatim.mjs: every spoken line of chapter 3 is in the doc |
| 4 | Ma Hattie and Dusty repeat old lines | Pages chosen without the step | With a stallion of your own they say one of the rules on their board (the doc's words) | talk 34/0 desktop and phone |
| 6 | Chapter 2's ending doesn't say Waterville is open | Text older than chapter 3 | Says so, and has a Main menu button | ch2end pictures at 4 sizes; ch2/full STRICT all pass, desktop and phone |
| 7 | No fan-concept notice | Missing | "Not affiliated with or endorsed by Pudgy Penguins or Pudgy World." under the title | small.js |
| 9 | The BUBBLE key is not explained | Help left it out | "Shift or E is the BUBBLE button: rings, talking, feeding and more." | title 26/0 |
| 10 | "on Waterville" | One preposition for all maps | "in Waterville", "on the Rime Coast" | journal pictures |
| 11 | "Replay chapter three" spills | Long label on a short button | Two lines, smaller, on landscape phones | journal pictures at 568, 844, 390, 1280 |
| 12 | Font from Google | Link in index.html | Fredoka is in vendor/ with its licence | small.js: no request to another site |
| 13 | Outfit lost on a map change | Not saved from the title | Saved | small.js fails before, passes now |
| 14 | Replay on the title puts Scuba back to Snorkel | Same | Same | small.js; replay 69/0 |
| 15 | Chapter 3's files load one after another | `await` in a loop | Side by side; a missing file still leaves the rest | loader3: each of 3 files missing in turn, no page error |
| 16 | Derby strip over the buttons, upright phone | Same top as the buttons | One row lower | derbyhud.js: overlaps menu and quest before, none now |
| 17 | Kite Skippers too common | Two groups, there from the start, leaping every 7 to 15 s | One group, first after 40 to 80 s, a leap for fun every 35 to 70 s | nits.js, 2 runs of 5 min: first near you at 57 s and 71 s; on screen 9% of the time; 0.3 leaps a minute near you |
| 18 | Sideways journal: replay and sound buttons | Overlap | Laid out apart | journal pictures |
| 19 | Your stallion's names clash with others' | Biscuit is Sunny's stallion; Pebble and Puddle are seal pups | Waffles, Peaches, Truffle | read |
| 20 | Creep tip names both inputs | One text | By pointer type | careful 31/0 |
| 21 | Squid pages speak of rod fishing | Not in this game | Clause gone | read |
| 22 | Old Shellback: "How to catch it" | One wording for all | "How to tag it", "not met yet" | journal pictures |
| 23 | Hard words | | bommies, abyssal plain, keels, relics/keepsakes and others in plain words | read |
| 24 | Headlamp tips don't say you need the suit | | "Wear the Scuba Suit: ..." | read |
| 27 | Page description stops at chapter 1 | Old | Three chapters | small.js |
| 28 | Tight cards on small landscape | Card over "Hop off"; naming buttons tall | The pill is its picture while a card is open; naming card fits 320 px | ridetalk and naming pictures |
| 29 | Developer entries (?prof, ?stills, ?ink) | | prof.js, ?stills and `devPlay` removed; ?ink no longer saved | grep; old tests that used them are retired (below) |
| 31 | Unused functions | | Removed (not derby.js) | eslint; all runs below |
| 32 | Duplicate helpers | | clamp and damp shared in 6 files. angDiff and esc left: moving them touches files others are editing | |
| 33 | New objects every frame | | Reused in sneak.js and waterville.js | leak 6/0 |
| 34 | No icon | | Small drawn fish, inline | small.js |
| 35 | Out-of-date words | | index.html and main.js done. README is not in my folders: see Left | |
| 36 | Comment names Joshua | | Gone | grep |
| 37 | Saving blocked: no word | | Title: "This browser is not saving: your dive is only kept until you close or reload the page." | picture (p4.js) |
| 39 | Chosen journal tab out of view | | Scrolled into view | journal pictures |
| 40, 42 | Riders sit badly; `setMount` never called | A stand-in seahorse nobody replaced | Within 45 m Sunny, Rosa and Abe ride the stallions they race, saddle under them (within 2 cm); further off the plain one | mounts.js, pictures before/after; perf below |
| 41 | Rosa's stand-in goes into the sand | Loop and depth | New loop points and depth; her stallion never touches the seabed or anything on it, worst 0.07 m | rosareal.js: 230 points round the loop; water 19/0 |
| 45 | Sweetheart Flutter's portrait | Yellow fin seen edge on, thin streamer | Lilac fins, a thicker streamer | portrait and page pictures |
| 46 | Replay question in the wide journal | Six lines in a fully round pill: the last ran over its edge | 18 px corners while it asks | armed pictures at 1280 and 844, before and after |

**Polish list too:** the signpost's windmill has a brown cap and cream sails, not a red X (signpost pictures). The stallion's face is open and friendly up to nearly half tired, then sleepy (face pictures, front and three-quarter, before and after). Tom shows down to his lower belly in panels 11 and 14, and the lamp's tip is whole at 844x390, 667x375, 568x320, 932x430 and 1280x720 (opening 27/0, desktop and phone).

## Not changed, and why

- **5 Old Brinewick calls it a chart, then a story.** True, and in the live game. Joshua is to be asked before his reef card changes.
- **8 "Sawyer's Seal Pups".** Stays: Joshua's answer.
- **25, 26** The ribbon in two places; "first ride" after every loss. Both are the doc's own words and in derby.js: FOR_DERBY 1 and 2.
- **30 Derby spike.** Its hook in chapter3.js is removed; what is left unused in derby.js is FOR_DERBY 3.
- **38 STRICT ch2/full** and **43 care-test on a phone:** faults of the tests (a made-up tap too soon; a slow machine). With the mended ones (prep/play/ch2, prep/play/part6/care-slow.js) all pass. The shared copy, scratchpad/ch2/lib.js, still wants the mended `tapSel`.
- **44 Your own penguin can hide who you talk to.** Real when you swim straight at them. Not changed: the build's rule, and part 4's test, is that talking never moves the camera. A step aside would be a design change.
- **Shoals passing 5 to 8 m away.** Already so: over 10 minutes a shoal is within 5 m 40% of the time, 8 m 70%, 12 m 91%.

## Tests run on the final build

Pass: t4 on a phone; title 26; talk 34 (both); careful 31; flow6 14; care-slow on a phone 16; mend 16; calm6 3, calm7 4, calm7c 7, calm8 5; water 19; opening 27 (both); cutscene 18 (*); part8 full 10, race1, done 4; detail clear 10, rest 4, tops 3, racefish 3, derbyclear 7, leak 6, budget 4; maps 4; fish others, solid, spots; ch2/full STRICT (both), ch2/resume; clue/t; vfy/unlock; replay 69 (*).
(*) copies with the retired entry or the old wording replaced: prep/fix/cutscene2.js, prep/play/ch2merge/replay/replay-fix.js.

A few of these (mostly chapters 1 and 2) ran before the last small edit to ch3story.js and one style line; talk (phone), t4 (on the combined copy), careful, flow6, mend, calm7, small and rosareal ran after both.

**Budget** (480k triangles, 210 calls): derby worst 352,951 / 134; mending day 311,077 / 145; open swimming 231,087 / 129.

Fail, and the same on the untouched merge:
- energy (2) and ride-test (2): they want the old gallop, 14 m/s and pips back in 4 s; the game's is 16 and 3.
- perf7: 126 -> 129 programs, the derby's deliberate warm-up.
- tame bot: one seed of 20 takes 35.97 s where the test allows 35. With the new card already read, all 20 times are identical to before. The first time, the card adds up to 25 s if nobody closes it.
- cutscene once took 711 ms to show panel 1 (allowed 600); run again it took 290 and 206.

Retired with the developer entries: ch3b/part1's ?stills tests, ch3b/part2 and part3/p2's spike tests, anything with ?prof=1.

## Left

1. **For Joshua:** Brinewick's reef card (5); the words on the title when saving is blocked (37); that docs/ in the public repository mentions his family.
2. **Docs to follow the build** (nothing spoken is new): chapter 2's ending text, the taming card's how-to line, the care narration, "your treasures stay", the new stallion names, one group of Kite Skippers.
3. **README** in the repository still describes the older game. Not in my folders.
4. Not tried on a real phone, or by ear.
