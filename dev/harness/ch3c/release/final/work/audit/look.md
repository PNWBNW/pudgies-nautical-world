# Look audit of the release candidate

Pictures are in `audit/look/shots/` (named below), contact sheets are `audit/look/s-*.png`. Sizes: `land` 844x390 touch, `desk` 1440x900, `up` 390x844 touch. Nothing in the game was changed. Rendered in a headless browser with a software renderer, judged from stills.

## Verdict
The new chapter looks good: penguins on model, twelve distinct coats, clear cards, readable tier buttons, a pretty night race, ink that never blacks out the view. No blocker found. Four things are worth fixing before release (1 to 4); the rest are small.

## Should fix
1. **Coral Derby sandbars are half a shape.** From below and from the side riders come from there is only a floating row of shells (`barl-0-near-desk`, `barl-1-near-desk`, `barl-2-near-desk`); from the ends, a sawn-off slab with a grey cut face (`barl-0-endA-desk`); from the race camera, a flat plank on the sand (`st-race-bar-land`, `st-reef-92-land`). `js/derby.js` near line 299: the half cylinder starts at -PI/2, so after the turn it lies on its side. Start it at 0 so the round side is up, and sink the ends about 0.3 m. Same line in main3 (298), so not new. The fix was reasoned from the geometry, not built.
2. **Opening on an upright phone, panels 11 and 14:** Tom's second line is cut off by the bottom of the picture and stays cut (`bub-10-up`, `bub-13-up`). `keepInView()` in `js/stills.js` clamps to the screen, not to the letterboxed picture. Clamp to the picture's box.
3. **Reef: treading water shows a headless penguin,** the head and hat cut flat at the waterline, the first sight of each reef dive (`reef-spawn-land`, `reef-spawn-up`, `head-reef-new-1`). The live game does it too (`head-reef-live-*`). Rime and Waterville show the head faintly through the surface; give the reef's surface material in `js/world.js` (about line 490) the same treatment. In Waterville the riders' hats still vanish at a low angle (`rider-rosa-side-best`).
4. **White words on the orange buttons are too faint:** Close 1.96:1, Keep exploring 1.87:1, Dive in and DASH 1.6 to 2.1:1 before their shadow (3:1 is the floor for large type, 4.5:1 for small). Close is small and new. Old buttons share it. Use the navy the DROP, TALK and tier buttons use (13:1).

## Small
5. A blown-out white spot on the water near the camera at Waterville, like a torch (`blob2-desk`, `best-rideA`, `st-line-land`). It is the sun's reflection: hiding the water surface removes it, hiding light shafts or lanterns does not. `js/surface.js` line 134; warm it and turn it down for Waterville (glint 1.1).
6. Upright, brushing in the barn: the player is mostly off the right edge (`st-brush-up`). In landscape Dusty floats 1.4 m away and their feet cross the player's mask (`st-brush-land`). The player was held at the job point by the test, so check by hand.
7. Upright: the "Surfaced!" pill touches both screen edges and wraps to one orphan word (`waterville-marlow-up`). Give it a side margin.
8. Landscape phone: Dusty's lean card says to watch the head and tail and lies over the rider, the stallion's head and the gauge (`st-tame-card-land`). Clear once closed; clear upright and on desktop.
9. Derby start: the race-name pill covers the front row and clips the top of the 2 and the Go! (`st-count-land`, `st-reef-count-land`).
10. A left-open ? card shows above the journal on desktop (`jour-all-desk`).
11. Upright journal map tile: "Waterville" runs past the tile (`jour-all-up`).
12. A riderless saddled stallion's reins end in mid-air (`mine-side-desk`).
13. Title: Reef's ticked card says only "Chapter one"; the others say "complete" (`title-done-desk`). Snorkel and Scuba names sit about 9 px out of line (`title-new-desk`).
14. Opening panel 14 at 1440x900: the bubble touches the right edge as the camera moves (`open-13-desk`), whole at rest.
15. Pier nets seen from below are loose floating zigzags (`waterville-barnin-desk`).
16. The snail tank's name label is in a plain font, not the game's (`tank-close-desk`).

## Contrast that passes
Tier buttons' small words 6.3 to 7.3; card title 6.5; card body 9.4; gold hint 7.3; word buttons 13; ? 4.1 (large). Toasts 15.7.

## Flicker
One paused scene drawn twice, then with the camera moved 1.5 mm, in 15 places on the three maps: no patch swaps like two faces fighting. Some fine ink lines shimmer (barn planks, corral sign). In the reef's deep (0, -75, 170) two draws of one paused frame differed near a big green jellyfish; seen once, cause not traced.

## Best twelve
`best/01` to `best/12`, 2880x1800, interface hidden. 01, 05, 06, 07 and 09 use a posed camera, and 05's four stallions were lined up for the picture; the others are the game's own camera. 03 is the Reef Cup's grid, 04 the Tidal Crown.

## Not checked
A real phone or real graphics card, sound, motion and animation, frame rate; mending day, the races and the inked view at desktop and upright sizes; the inked view on Rime. There is no storm in the game, and night is only in the Tidal Crown.
