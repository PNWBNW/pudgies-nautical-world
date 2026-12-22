# Story and words: audit by reading

Dec 22. Paths are in `ch3c/release/merged/build`. Nothing was run or edited for this. "Live" = the same words are in `/home/user/deep-dive`.
Overflow is judged from CSS plus screenshots left by earlier runs, not from a fresh run.

**Result:** no blocker. The story wording is faithful: apart from one invented line (3), every chapter 3 spoken line matches CHAPTER3.md. The most useful fixes are 1, 2 and 4.

## Should fix

1. **Long tips vanish after 1.5 seconds, and most never come back.** `js/hud.js:509` removes every toast at 1500 ms (`style.css:94` fades it from about 1.1 s). `tip()` in `js/ch3story.js:145` shows each tip once ever.
   - `js/tame.js:150`, 146 characters: the only place that says to lean while taming. A young reader needs far longer.
   - `js/tame.js:329` (90), `js/ride.js:205` (87), `js/derby.js:531` (80), `js/ride.js:402` (76), `js/mend.js:397` (64), `js/ride.js:157` (59).
   - With `prefers-reduced-motion` (`style.css:186`) the animation lasts 0.01 s and ends at opacity 0, so by the CSS no toast can be read at all. Live too.
   - Fix: lifetime from length (about 1.5 s + 60 ms a character, up to 9 s), matching animation length; no fade under reduced motion; put the taming tip on a card.
2. **Taming never says which control leans.** `js/tame.js:150` "Lean against each buck." and the '?' goal (`js/ch3story.js:50`) name no control. The doc does (CHAPTER3.md:169). Fix: "Right thumb leans" on touch, "A, D, W, S or the arrows lean" on keys.
3. **A spoken line that is not in the doc.** `js/care.js:150` "Tom's saddle and bridle? Let's see how they sit." No speaker is named. Fix: keep only narration: "Tom's saddle and bridle fit like they were made for it."
4. **Ma Hattie says her first hello at the wrong times.** `js/ch3story.js:154` returns HELLO on every step but 'derby' (mending day has its own words). At rideback and care she still says "You'll have to catch your own"; at 'done' she says the derby is coming up. Dusty (`:155`) still teaches grapes after the taming. Fix with doc lines: rule 1 at rideback and care, "Win fair, lose kind." at done. The 'done' half may belong to the ending team.
5. **Old Brinewick contradicts himself.** `index.html:170` "Not a language at all. It's a chart!"; `js/ch2story.js:31` "Shardbearer's hand, sure as tide. It's a story. Listen." Live. Fix the reef card; needs Joshua's wording.
6. **Chapter 2's ending doesn't say Waterville is open.** `js/clam.js:478` "Its door is somewhere back on shore. That's chapter three." with only "Keep exploring" (`:479`). Chapter 1's ending says what unlocked and has Main menu. Fix: say it is open on the title screen, and add Main menu.
7. **The fan-concept notice is thin.** Players see only "PNW · unofficial fan concept" (`index.html:79`) and the tab title (`:6`). "Not affiliated with or endorsed by Pudgy Penguins or Pudgy World" is only in the README. Fix: one small line on the title screen or at the journal's foot.
8. **A first name on screen: "Sawyer's Seal Pups"**, `js/ch2story.js:412`. Live, and the chapter 2 doc intends it. The docs don't say who Sawyer is. Question for Joshua: is he happy with that name on a public page? No text calls his daughter by name.
9. **Desktop help never says BUBBLE is E or Shift.** `js/main.js:1361` says only "Shift blows a bubble ring", but the button also becomes TALK, FEED, DROP and more. Fix: "Shift or E is the BUBBLE button."
10. **"on Waterville".** `js/hud.js:299, 300, 339, 382, 383` build "on " + the map's name. Fix: "in Waterville"; keep "on the Reef" and "on the Rime Coast".
11. **"Replay chapter three" spills out of its button** at 844x390: seen in `part8/shots/full-help-m-satchel.png` ("three" crosses the lower edge). `style.css:540`. Known in STATUS.md. Fix: "Replay ch. 3", or a taller row.

## Nits

12. `js/tame.js:27`: names to pick clash with the cast. Biscuit is Sunny's stallion (`js/derby.js:56`); Pebble and Puddle are seal pups (`js/ch2state.js:15, 17`).
13. `js/sneak.js:535`: desktop players also see "push the left thumb". Show one line per device.
14. `js/fish.js:45, 61, 89, 123`: "best bait there is for rod fishing", but there is no rod fishing.
15. Old Shellback is tagged, never caught (`js/fish.js:117`), but its page says "How to catch it" (`js/hud.js:395`) and "you have not caught yet" (`:384`).
16. Hard words: "bommies" `fish.js:30`, "abyssal plain" `:62`, "keels" `:86`, "keel" `ch2story.js:480`, "relics" and "keepsakes" `main.js:1266`, "This needs WebGL" `index.html:180`.
17. `js/fish.js:53` and `:93` say to use the lamp; only the scuba suit has one (`js/main.js:638`).
18. The ribbon is in two places: the corral gate (`js/ch3story.js:56`) and the bridle, then satchel (`js/derby.js:850`). Both are in the doc. For the ending team.
19. `js/derby.js:43, 852` "Not bad for a first ride" shows after every loss, not just the first. For the derby team.
20. `index.html:7`: the description covers chapter 1 only.
21. At 844x390 the talk card's right edge touches the "Hop off" pill (`part8/shots/s15-jinx-m.png`); no words are covered.
22. At 568x320 the naming card's three buttons stack: about 267 of 320 px by arithmetic. Tight; look at it once.

## Checked

- Chapter 3's spoken lines, captions and the painted note against CHAPTER3.md; chapter 2's story, clues and key text against CHAPTER2.md.
- Chapter 1 and 2 wording against the live game: unchanged except "both chapters" to "every chapter" and chapter 3's additions.
- Pronouns, spelling, button names, '?' goals by step, journal and fish pages, aria labels, satchel text on all three maps.

## Not checked

- Nothing was run. Older screenshots come from earlier builds, not this merge.
- The snails, the ending and replay (not built yet). `derby.js` may have moved on since the merge.
- CHAPTER3_LANDSIDE.md and CHAPTER4_NOTES.md.
- Chapter 1's directions (depths, distances) against the map.
- Of the painted pictures, only the note was looked at.
- `strings.mjs` and `verbatim.mjs` in this folder are the two readers used.
