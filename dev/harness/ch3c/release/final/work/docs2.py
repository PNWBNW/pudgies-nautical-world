exec(open('/tmp/claude-0/s/926375762468/scratchpad/ch3c/release/final/work/docs1.py').read().split("ed('CHAPTER3.md'")[0])
ed('CHAPTER3.md',[
('| Journal | Old Shellback\'s page says "How to tag it" and "Not met yet": it is never caught. The Headlamp\'s tips begin "Wear the Scuba Suit" |','| Journal | Old Shellback is tagged, never caught, and its page says so: "How to tag it", "Tagged and swam on", "Not tagged yet". Tips that need the headlamp begin "Wear the Scuba Suit" |'),
('| Replay three | "your treasures stay": the hat, saddle, bridle and ribbon do; the stallion, snails and races start over |','| Replay three | "Tap again to replay chapter three: its story, your stallion and Waterville\'s fish start over (the hat, saddle, bridle and ribbon stay)" |'),
("The first buck waits until the card is closed |","The first buck waits for the card to close, 25 seconds at most |"),
])
ed('CHAPTER2.md',[("The card now also says that Waterville is open, and has a **Main menu** button.","The ending card now also says: \"That's chapter three, and it is unlocked: pick Waterville on the title screen any time.\" It has a **Main menu** button. Replay chapter two says \"(your treasures stay)\".")])
ed('STORY_ARC.md',[("### Chapter 3: responsibility (this chapter)","### Chapter 3: responsibility (built)")])
open('/tmp/claude-0/s/926375762468/scratchpad/ch3c/release/final/repo/README.md','w').write('''# Pudgies Nautical World

**An unofficial fan concept.** Not affiliated with or endorsed by Pudgy Penguins or Pudgy World. The penguin, fish, seahorses and scenery here are original models built for this prototype.

A 3D underwater game that runs in the browser. You swim a penguin through three warm and cold seas, catch fish with a dash, blow bubble rings, watch your air, and follow the trail of a legend: PNW.X, the Shardbearer.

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
- **Keyboard and mouse:** W/S swim, A/D turn, drag the mouse (or the arrow keys, or R/F) to look, Space dashes, Shift or E is BUBBLE.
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
| `js/cowboys.js`, `js/stallions.js`, `js/tame.js`, `js/ride.js`, `js/care.js`, `js/derby.js`, `js/snails.js` | Chapter three's people, stallions, care, races and snails |
| `js/penguin.js` | The diver's model and outfits |
| `js/inkstyle.js` | The hand-inked look |
| `js/fx.js`, `js/hud.js`, `js/audio.js`, `js/input.js`, `js/util.js` | Effects, on-screen display, synthesized sound, touch and keys, helpers |
| `docs/` | The design: `STORY_ARC.md`, `CHAPTER2.md`, `CHAPTER3.md`, notes for chapter four, `INK.md` |
| `vendor/` | Three.js r170 and the Fredoka font, with their licences |

## Credits and licences

- [Three.js](https://threejs.org) r170, MIT (`vendor/THREE-LICENSE`).
- [Fredoka](https://fonts.google.com/specimen/Fredoka), SIL Open Font License 1.1 (`vendor/FREDOKA-LICENSE`).
- Models, pictures and sounds are made in code for this game; there are no downloaded assets.

## Status

A prototype, playable from start to finish through chapter three. Progress is saved in the browser only: nothing is sent anywhere, and clearing the browser's data clears it.
''')
