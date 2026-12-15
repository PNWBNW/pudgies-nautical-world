# Pudgies Nautical World

**An unofficial fan concept.** Not affiliated with or endorsed by Pudgy Penguins or Pudgy World. The penguin, fish and scenery here are original models built for this prototype.

A 3D underwater diving game that runs in the browser. You swim a penguin through a reef, catch fish with a dash, blow bubble rings, watch your air, and follow hidden clues left by a legend: PNW.X, the Shardbearer.

## Play it

There is no build step. The game is plain ES modules plus a vendored copy of Three.js, so it needs to be served over HTTP (opening `index.html` from disk will not load the modules):

```
npx serve .
```

Then open the address it prints. On a phone, turn it sideways.

## Controls

- **Phone:** left thumb swims forward and back, right thumb steers. Tap DASH to catch, or hold it to charge. BUBBLE blows a ring.
- **Keyboard:** W/S swim, A/D turn, arrow keys or R/F tilt, Space dashes, Shift blows a bubble ring.

## What is in it

- Two outfits: a snorkel (30 seconds of air, shallows only) and a scuba suit (5 minutes of air, refilled at air vents on the deep sea floor).
- Nine fish to find and a journal that records them. Big fish take three dashes.
- Jellyfish that stun you for five seconds.
- Chapter one of a story: five hidden echoes, found from riddles with no waypoint.

## Layout

| Path | What |
|---|---|
| `index.html`, `style.css` | The page, the HUD and the menus |
| `js/main.js` | The game loop, the diver, tuning numbers |
| `js/world.js` | Sea floor, water, ice, rocks, coral, kelp |
| `js/fish.js` | The species and how they behave |
| `js/story.js` | The clues, the echoes and the ending |
| `js/penguin.js` | The diver's model and outfits |
| `js/fx.js`, `js/hud.js`, `js/audio.js`, `js/input.js`, `js/util.js` | Effects, on-screen display, synthesized sound, touch and keys, helpers |
| `docs/CHAPTER2.md` | Design draft for chapter 2, Sawyer's Seal Pups (not built yet) |
| `vendor/` | Three.js r170 (MIT, see `vendor/THREE-LICENSE`) |

## Status

A prototype under active work. Progress is saved in the browser only.
