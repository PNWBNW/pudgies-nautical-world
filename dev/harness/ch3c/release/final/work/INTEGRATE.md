# Integrate: the last pass (2026-12-23)

`final/build` is the release candidate. It started identical to `final/s4`; `diff -r final/s4 final/build` is everything below (11 files).

## 1. The merge

- Text: every line each lane added is in the build, except where a later lane replaced it on purpose (`lanes.py`).
- Sea lane: rest, tops, clear and budget pass. Its things and the snails keep apart (nearest 2.06 m). They rest on the derby fix's lowered floor (within 5 cm).
- Derby fix: ropes, shore, clip, grid, cheer pass. Sunny is second on 10 of 10 seeds; the player's bot won all of them.
- `r.early` applies only in the story's race (`storyRace()`); the code is guarded, no separate run.
- Tiers, 2 to 3 seeds each: a rider who gallops at every chance wins the Reef Cup (about 2:08) and comes 1st, 1st and 4th in the Tidal Crown. One who never gallops is 6th in both.
- After a lost race you are 4 m from Ma Hattie, in the saddle, outside the rope. That is fine: TALK puts you on the grid, so there is nothing to ride to. Three losses in a row were played.
- Ink, new toasts, only-the-newest while racing, result card, ending card: pass.

## 2. The leftovers

| | Result |
|---|---|
| a | Done. Ma Hattie's two sentences are narration. So are Sunny's two about the rope: the doc has those as narration too |
| b | Done, below the help, at 6 sizes |
| c | Done. An old saved ink=0 is ignored and cleared; ?ink=0 still works for one page load |
| d | Real, slightly: Rosa offered TALK 0.61 m down (the limit is 0.6). Now 0.5 at most. Checked for all, in 7 steps, at the line, after the race, after a reload |
| e | Done |
| f | Done. All 12 slugs are on the outside of a coral (each looked at). The star, and other small things on the sand, sit on the sand as drawn |
| g | Done. Bigger tank, brighter snails, side on, a plank step for the back row |
| h | Done |
| i | Done. The camera leans to one side over a second or two. Not while a card is open, not with reduced motion, not where there is no room (the Wet Barn's snail) |
| j | Done. The ribbon is on the bridle until the chapter ends, then on a rope across corral #1's gate, as the ending card says. The unused names are gone |
| k | Done |
| l | Not the game: the ending card pauses play. The test's copy closes it |
| m | Real. The night is moonlit blue now, with a warm pool of light round each lantern |
| n | The notch: not real any more (8 folk, 6 sides). The herd: every grazing stallion looks up within a frame from 13 m; not changed |

**Found on the way**
- On a phone held upright with the browser's bars showing, "Dive in" was off the bottom of the title (since the notice was added; s4 too). The outfits' small print goes there now. 24 cases checked, 320x568 to 430x780.
- On a 1280x720 window the title ran 12 px past the bottom. Wider panel now.

## 3. Docs

CHAPTER3.md: built; "Needed?" row; the ribbon; the tuning; a new last section, As built, with all the wording. CHAPTER2.md, INK.md, STORY_ARC.md: small. README.md: rewritten where it was about the older game.

## 4. Tests

`suite/` (README, list, runner). All pass on the final build except the two known ones in its README. After the last change (styles, on the title only) these were rerun: syntax, title, titlefit, t4 on a phone, the whole chapter on a phone, small, clip, ropes, shore and the tiers. The rest ran before it.

Budget: worst 424,851 triangles, 132 calls (aim 480k and 210).

## Not checked

- A real phone, and the sound.
- The derby's night was judged from still pictures.
