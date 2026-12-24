# Pudgies Nautical World

**An unofficial fan concept.** Not affiliated with or endorsed by Pudgy Penguins or Pudgy World. The penguin, fish, seahorses and scenery here are original models built for this prototype.

A 3D underwater game that runs in the browser. You swim a penguin through three seas, warm and cold, catch fish with a dash, blow bubble rings, watch your air, and follow the trail of a legend: PNW.X, the Shardbearer.

## The chapters

| | Where | What happens |
|---|---|---|
| **One** | The reef | Five hidden echoes, found from riddles with no waypoint |
| **Two** | The Rime Coast | Sawyer's seal pups have four treasures and would rather play than give them back; a giant clam keeps a key |
| **Three** | Waterville | Cowboy penguins, sea grapes, and a wild tide stallion to befriend, look after and race in the Coral Derby. Also sea snails, a corral to mend, and harder races once the story is done |

Finishing a chapter opens the next. Any chapter can be replayed from the title screen.

## Play it

There is no build step. The game is plain ES modules plus a vendored copy of Three.js, so it needs to be served over HTTP (opening `index.html` from disk will not load the modules):

```
npx serve .
```

Then open the address it prints. On a phone, turn it sideways.

## Controls

- **Phone:** left thumb swims forward and back, right thumb steers. Tap DASH to catch, or hold it to charge. BUBBLE blows a ring.
- **Keyboard and mouse:** W/S swim, A/D turn, drag the mouse (or the arrow keys, or R/F) to look, Space dashes, Shift or E is BUBBLE. In chapter three, Q hops on and off your stallion and C (held) sneaks.
- **BUBBLE changes its word** when there is something to do: TALK, FEED, BRUSH, HELP and more.
- **Riding:** the same thumbs steer your stallion, and DASH is a gallop.

## What is in it

- Two outfits: a snorkel (30 seconds of air) and a scuba suit (5 minutes of air, refilled at air vents). Chapter three can be done entirely on the snorkel.
- Fish to find on every map, and a journal that records them. Big fish take three dashes.
- Jellyfish that stun you for five seconds, and squid that splat a few blobs of ink on the screen.
- Reduced motion is respected throughout.

## Layout

| Path | What |
|---|---|
| `index.html`, `style.css` | The page, the HUD and the menus |
| `js/main.js` | The game loop, the diver, the camera, tuning numbers |
| `js/world.js`, `js/reef.js`, `js/rime.js`, `js/waterville.js`, `js/wvlife.js` | The three maps: sea floor, water, rocks, coral, kelp, islands |
| `js/fish.js` | The species and how they behave |
| `js/story.js`, `js/ch2story.js`, `js/chapter3.js`, `js/ch3story.js` | The three chapters; `chapter3.js` loads the parts of the third |
| `js/pups.js`, `js/clam.js` | Chapter two's seal pups and giant clam |
| `js/cowboys.js`, `js/talk.js`, `js/stallion.js`, `js/stallions.js`, `js/grapes.js`, `js/sneak.js`, `js/tame.js`, `js/ride.js`, `js/care.js`, `js/mend.js`, `js/derby.js`, `js/snails.js`, `js/satchel.js` | Chapter three's people, stallions, grapes, taming, riding, care, mending day, races, snails and satchel |
| `js/stills.js`, `js/ch3cam.js`, `js/ch3end.js` | Chapter three's opening pictures, its camera moves and its ending card |
| `js/penguin.js` | The diver's model and outfits |
| `js/inkstyle.js` | The hand-inked look |
| `js/fx.js`, `js/hud.js`, `js/audio.js`, `js/input.js`, `js/util.js` | Effects, on-screen display, synthesized sound, touch and keys, helpers |
| `assets/stills/` | The pictures of chapter three's opening |
| `docs/` | The design: `STORY_ARC.md`, `CHAPTER2.md`, `CHAPTER3.md`, `CHAPTER3_LANDSIDE.md`, notes for chapter four, `INK.md` |
| `vendor/` | Three.js r170 and the Fredoka font, with their licences |

## Putting out a new version

`index.html` asks for every script and the style sheet with a version number (`?v=5`), so a browser that has the last release cached fetches the new one. For each release, raise the number everywhere in `index.html` (the import map, the style sheet and `js/main.js`), and give any new file in `js/` its own line in the import map.

## Credits and licences

- [Three.js](https://threejs.org) r170, MIT (`vendor/THREE-LICENSE`).
- [Fredoka](https://fonts.google.com/specimen/Fredoka), SIL Open Font License 1.1 (`vendor/FREDOKA-LICENSE`).
- The models, creatures, scenery and sounds are made in code, for this game. The painted pictures of chapter three's opening are in `assets/stills/`.

## Status

A prototype, playable from start to finish through chapter three. Progress is saved in the browser only: nothing is sent anywhere, and clearing the browser's data clears it.
