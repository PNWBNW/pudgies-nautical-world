# Merging the final penguin

## Files that differ from the snapshot (`diff -ru penguin-lab/game penguin-lab/FINAL/game`)

| File | Why |
|---|---|
| `js/penguin.js` | The new penguin. Whole file replaced; copy it over. It imports only `../vendor/three.module.min.js` and `mergeColored` from `./util.js`, as before |
| `js/story.js` | One line (392): the ghost's glow `glow.scale.set(1.1, 0.95, 1.7)` becomes `(1.15, 1.05, 1.3)`, fitted to the egg instead of the long torpedo. If ch3-build's story.js has moved on, make just that one change there |

Nothing else changed: not main.js, inkstyle.js, satchel.js, hud, css or index.html.

## API

Unchanged, same meaning: `root`, `body`, `setOutfit(name)`, `outfit`, `setHat(on)`, `hat`, `update(dt, {...})`,
`headShake()`, `neck`, `gulp()`. The pupils are still colour 0x10131f (story.js finds them by it); the lamp, its
target and cone are still children of `root`; everything else is under `body`.

Added: `head` (the group that carries the face and headgear), `setSatchel(on)`, `satchel`, `lean`,
`update`'s `ride` and `lean`, `createPenguin(opts)`, `export const LOOKS`, `export const RIDE_SEAT`.

Behaviour to know: `setOutfit('none')` shows no satchel unless it was asked for (`opts.satchel: true` or
`setSatchel(true)`), so the story's ghost stays bare.

## The seated pose

```js
import { createPenguin, RIDE_SEAT } from './penguin.js';
// each frame, after stallion.update():
s.group.updateMatrixWorld(true);
s.seatAnchor.matrixWorld.decompose(penguin.root.position, penguin.root.quaternion, tmpScale);
penguin.root.translateY(RIDE_SEAT);      // 0.56: the root's origin above the saddle's top
penguin.root.translateZ(-0.03);
penguin.root.rotateX(-Math.PI / 2);      // upright, belly to the stallion's head (add a lean here if wanted)
penguin.update(dt, { ride: 1, speed, lean });
```

- `ride` 0..1, default 0. Flippers forward as on the reins, big feet out in front to either side with the soles
  showing, face on the front of the head, no lean, bank or scull. `tread` is ignored while riding.
- `speed` (m/s) only gives a bounce in the saddle; `lean` -1..1 tips the rider sideways (toward its own +X when positive).
- This replaces the stallion note's `rotation -PI/2 - 0.15`, `tread: 0.85, leap: 1`, the `0.62` and `seatRider()`:
  none of those are needed. Pictures: `shots/ride-side.png`, `ride-threequarter.png`, `ride-chase.png`,
  `ride-complaint.png`, `ride-scuba.png`, `ride-lean.png`. Not run: the stallion lab's `verify/inside.js` clipping check.

## Other penguins

```js
import { createPenguin, LOOKS } from './penguin.js';
const tom = createPenguin(LOOKS.tom);            // navy, tan cowboy hat on, no gear, no tuft, no satchel
const kid = createPenguin(LOOKS.ranchKid);       // also LOOKS.ranchHand, LOOKS.ranchElder
const own = createPenguin({ color: 0x3f8f86, outfit: 'none', tuft: true, satchel: false,
                            hatOn: true, hat: { brim: 0xc9a26a, crown: 0xd6b27c, band: 0x6b4226, shells: false, scale: 1.16 } });
```

Keys, all optional: `color`, `scubaColor`, `beak`, `feet`, `tuft`, `satchel`, `hat` (`brim`, `crown`, `band`,
`shells`, `scale`), `hatOn`, `outfit`. `createPenguin()` with no argument is the player, unchanged by any of this.
Each penguin is its own set of materials and about 24k triangles built (9k shown with no gear); the builder does not
share geometry between penguins, so a crowd of them wants a lighter path. Pictures: `shots/look-*.png`.

## After merging, check

1. `vfy/title.js`, `t4.js --mobile`, `ch2/full.js --mobile` (they write screenshots into scratchpad folders).
2. Chapter 3's riding code: drop the old seat workaround for the lines above.
3. The title screen: the penguin is still hidden behind the card in landscape; a hero shot needs a title-camera change in main.js.
