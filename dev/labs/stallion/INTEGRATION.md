# Putting the tide stallion in the game

## The file
Copy `stallion.js` to `js/stallion.js`. It imports only `../vendor/three.module.min.js`. Nothing else is needed: no
textures, no skeleton file, no new dependency.

```js
import { createStallion, COATS, COAT_NAMES, WILD_COATS, TAME_COATS, RIDER_ACCENTS, accentOn, MOOD_NAMES, TELLS } from './stallion.js';

const s = createStallion({ coat: 'seagrass', saddled: false, seed: 3 });   // a derby mount: { coat, saddled: true, accent: RIDER_ACCENTS[lane] }
scene.add(s.group);                         // forward +Z, up +Y, metres: place and turn `group` as the penguin's root
s.update(dt, { speed, turn, alert, tired, eating, spooked });   // every frame it is on screen
```

## API
| | |
|---|---|
| `createStallion(opts)` | `coat` (a name below or `'yours'`), `saddled`, `seed` (any number: blinks, ear flicks and clocks differ per seed), `scale` (default 1), `lift` (0.44: how flat the shading is), `hatch` (false: keep the ink's hatching off the body), `accent` (the rider's colour: a hex number, a CSS colour string or a `THREE.Color`; none: the saddle's teal) |
| `group` | The `THREE.Group` to add, move and turn. Tagged `userData.inkHero` |
| `update(dt, state)` | `speed` 0..1, `turn` -1..1 (+ toward its own +X), `alert` 0..1, `tired` 0..1, `eating` bool, `spooked` bool. Missing fields are 0 / false |
| `setMood(name)` | `'calm'`, `'curious'`, `'happy'`, `'tired'`, `'spooked'`. The resting pose; `state` pushes on top of it |
| `setColor(name)` | Twelve coats (`COAT_NAMES`): `seagrass`, `mist`, `kelp`, `coral`, `tide`, `sunpatch`, `pearl`, `mint`, `rose`, `sky`, `sunset`, `midnight`. Every one is met wild and can be tamed: `WILD_COATS` and `TAME_COATS` are both all twelve (kept for callers that read them). `'yours'` is `pearl` |
| `setSaddled(bool)` | Saddle, pad, girth, bridle, bonnet, reins and the bow on the tail, on or off. Still one draw call |
| `setAccent(colour \| null)` | The rider's colour, on a bonnet over the top of the head, the saddle pad's border, the noseband and a bow on the tail (so only with the saddle on). Shown in a shade that stands clear of the coat (`accentOn`, below): pass the rider's own colour, whatever the coat. A uniform: no new geometry, material or program |
| `setRidden(bool \| null)` | The reins: held (`true`: they run from the noseband to the rider's flippers) or let go (`false`: they lie back to the pommel). `null` (the default): held while anything *visible* is parented to `seatAnchor` (a rider hidden with `visible = false` is not riding: hide or remove it when the penguin gets off). Ridden, the plumes between the ears also lie back down the neck, so head-on they do not stand in front of the rider's face |
| `accentOn(colour, coat)` | (an export) The hex a rider's colour shows as on that coat: the same colour if it already stands clear of the coat's body and band, else the nearest shade of it that does (lightness moved first, chroma only where the gamut makes it, the hue turned up to 20 degrees toward red where that keeps it vivid; never a brown near the riders' hats) |
| `lookAt(vec3 \| null)` | World point the neck and head turn to (up to about 70 degrees); `null` to stop |
| `setTell(name \| null)` | `'left'`, `'right'`, `'breach'`, `'dive'`: the taming tells of CHAPTER3.md, held until cleared |
| `seatAnchor` | `Object3D` on the trunk: where the rider sits (below) |
| `mouthAnchor` | `Object3D` at the lips: parent the sea grape here, or read its world position |
| `mesh`, `bones` | The one `SkinnedMesh`; the bones by name, if something must be pinned to one (27: `seat` carries `seatAnchor`, the foot rests and the held reins' ends) |
| `triangles` | 1992 (`trianglesBody` 1652, `trianglesTack` 340); `vertices` 1781 |
| `dispose()` | Frees the stallion's material and its bone texture. The geometry is shared by all of them and stays |

## Driving it from the chapter
| Game | Call |
|---|---|
| Grazing at the bait pile | `eating: true`; the grape at `mouthAnchor`. Content: the eyes close to two soft curves over a blush and a smile ("mmm"); a glance up (`eating: false`) opens them again |
| The glance (head up for 1 s) | `eating: false`, `alert: 0.6`, `lookAt(point)` |
| Alarm filling (0..1) | `alert: alarm` (ears up, mane flared, eye wider) |
| Bolting | `spooked: true` with `speed: 1` (the dart). `spooked: true` at `speed: 0` is the startle in place: eyes wide with a big highlight, ears up, a small round "o" of a mouth, mane flat; the squash and stretch plays once, on the change |
| Taming and feeding, face to face | `lookAt(penguin position)`: both eyes, their highlights, the blush and the smile show head-on (`shots/faces-front.png`) |
| Taming: wide eyes early, softer as trust fills | `alert: 1 - trust`; the tell with `setTell`, cleared after the buck |
| Tamed, brushed, fed | `setMood('happy')` for a few seconds, then `'calm'` |
| Energy (0..1) | `tired: clamp((0.4 - energy) / 0.25, 0, 1)` or the like; `setMood('tired')` when worn out. Sleepy, not cross, from the front as well: the head is carried level, the lids come down heavy and level with the lower lid up to meet them, the ears lop, a small smile and a blush stay, and now and then it yawns (eyes shut, the "o", the head tipped up). Half tired (0.5) already has the full heavy lids; below about 0.2 tired the eyes stay open (the upper lid is shown open or at least a quarter shut, never just starting: see NOTES.md, pass 5). A shut eye (a blink, a yawn, eating) is one clean curve, nothing of the eye above it, at every distance, in every mood: a wide eye (alert, curious, spooked) is back to its own size by the time the lid is a quarter shut |
| Cruise 9 m/s, gallop 14 m/s | `speed: 0.65` cruising, `1` in the burst. The gallop's shape (level body, streaming tail, wings) comes in over the top half of `speed` |
| Steering | `turn`: it banks, the neck and tail bend |
| Coat | Any of the twelve, wild or tamed: a herd can mix them all (`shots/herd-chase.png`, `herd-top.png`); a tamed stallion keeps the coat it was met in |

`update` eases everything itself (about 0.2 s; the startle is faster), so states can be set as steps.

## The seat
**Pass 2: the rider is the egg penguin** (`js/penguin.js` today: `createPenguin`, `RIDE_SEAT`, `update(dt, { ride: 1, speed, lean })`,
penguin-lab `FINAL/MERGE.md`). Sit it with its own seated pose; the saddle, the foot rests and the reins are fitted to it:

```js
import { createPenguin, RIDE_SEAT } from './penguin.js';
const p = createPenguin(look);
s.seatAnchor.add(p.root);
p.root.position.set(0, RIDE_SEAT, -0.03);   // its root RIDE_SEAT (0.56 m) over the seat, 3 cm back
p.root.rotation.set(-Math.PI / 2, 0, 0);    // stood upright, belly forward
// every frame while mounted (speed in m/s, as the penguin's own; lean: into the turn)
p.update(dt, { ride: 1, speed: state.speed * 14, lean: -state.turn * 0.5 });
```

- `seatAnchor` now rides a bone of its own (`seat`), 3 cm behind and over the saddle's dip (`seatZ0`), so the egg's
  round bottom sits in the seat and nothing of it sinks into the cantle or the pommel. The seat is lower (cantle and
  pommel 0.14, the dip 0.05, in design units) to match the egg.
- **Feet out on the flaps.** The big shells hanging off the pad are gone; in their place a scallop-shell **foot rest**
  either side (0.2 m, both faces, ribs inked) on a stiff leather flap from the pad, where the seated penguin's feet
  stand (`RIDER.foot` in `stallion.js`: 0.5 m out, 0.28 m forward of the seat, just below it). They ride the seat bone,
  so they stay under the feet whatever the body does.
- **Flippers forward to the reins.** The reins are built held: from the noseband, up the neck, to the flipper tips
  (`RIDER.hand`: 0.47 m out, 0.78 m up, 0.44 m forward, on the seat bone). With no rider they ease back to the pommel
  (a morph channel, `setRidden`).
- **Nothing clips** (`pass4/inside2.js` against today's `js/penguin.js`, 18 moods, gaits and tells, 18 frames each,
  the player and Tom): 0 rider vertices inside the stallion in every pose; 0 stallion vertices inside the egg; 0
  satchel vertices in a foot (see "The satchel").
- **Ridden and standing, the head is carried lower and further forward** (`RIDE_CARRY` 0.9, a third less when tired),
  so head-on at idle the rider's hat and goggles show over it (`pass4/ridefront-final.jpg`); at a gallop the reach
  of the stride does that already.
- The older sections below ("Sitting the game's penguin", "Feet and flippers", "When the penguin changes shape", the
  `seat` field) are about the long penguin and are kept for the record only.

### The satchel (fixed in `js/penguin.js`)
With the egg penguin of 2026-12-20 the seated satchel stood where the near foot sticks out (354 of its vertices
inside the foot). The game's `penguin.js` (2026-12-21) now turns the bag round the egg and loosens its strap itself
in the saddle (`satchel.rotation.z = 0.62 * rideK`, 3% looser), so nothing is needed from outside: measured against
that file (`pass4/inside2.js`, every vertex, 18 poses x 18 frames, player look), **0 satchel vertices in a foot** in
every pose; the same test with the bag left unturned finds 116 to 131, so it does see them. The old suggested patch
(turn 0.35) is kept as `penguin-satchel.patch.obsolete` only for the record, and `viewer.html` no longer turns the
bag itself.

## The seat (before pass 2)
`seatAnchor` is on the saddle's top (0.47 m above the group's origin, 0.54 m behind it, in the calm pose; 0.05 m
lower bareback). Its +Y is up the rider's back and its +Z is forward. It follows the body's heave, bank and turn, and
takes only 38% of the body's lean, so a rider stays near upright when the stallion levels out to gallop. Standing, it
also leans the rider back (0.15 rad, more as the neck arches back: alert, startled, the breach tell). The anchor's
place is as before; the lean it adds for the neck's arch is two thirds of what it was (`SEAT_BACK` in `stallion.js`),
because the rider now sits back by itself.

### Sitting the game's penguin (as `js/penguin.js` is today, no change to it)
`createPenguin()` builds the penguin lying along +Z, face at the +Z end. To sit it proudly upright:

```js
s.seatAnchor.add(penguin.root);
penguin.root.position.set(0, 0.62, -0.03);              // its middle 0.62 m above the saddle: the body rests on the seat
penguin.root.rotation.set(-Math.PI / 2 - 0.15, 0, 0);   // upright, belly forward, sat BACK 0.15 rad
penguin.update(dt, { speed: 0, tread: 0.85, leap: 1 }); // every frame while mounted, in place of the swimming fields
```

What each part does:
- `rotation.x = -PI/2 - 0.15`: stands it up and leans the trunk back, so the head is over the hips. (It was
  `-PI/2 + 0.04`, a lean forward: with the neck bent that made the banana.)
- `tread: 0.85`: `tread` is what bends the neck (the morph `NECK`, 1.3 rad at 1). At 1 the face points at the mane
  and the hat ends up on the back of the head; at 0.85 the chin is up and the hat is on top (0.7 was tried: chin higher still).
- `leap: 1`: holds the flippers swept down at its sides and the feet still. Without it `tread` sculls the flippers
  and kicks the feet, inside the saddle.
- `speed: 0`: no flapping. Pass the hat and outfit as the game already does.

If the penguin must stay in the scene's root (the camera and the game's own code follow `penguin.root`), copy the
seat instead, after `s.update`:

```js
s.group.updateMatrixWorld(true);
s.seatAnchor.matrixWorld.decompose(penguin.root.position, penguin.root.quaternion, tmpScale);
penguin.root.translateY(0.62); penguin.root.translateZ(-0.03); penguin.root.rotateX(-Math.PI / 2 - 0.15);
```

Checked with `verify/inside.js` (the rider's vertices against the stallion's skinned triangles, 18 poses, 3 s each:
calm, alert, happy, curious, tired, cruise, gallop, both turns, the startle, the bolt, and bareback with every tell):
**no vertex of the head, hat or mask is inside the mane or the neck in any of them.** The tail end of the penguin's
body is inside the saddle, as it should be (it sits in it). Pictures: `shots/saddle-rider*.png`,
`shots/rider-moods.png`, `shots/rider-seat.png`.

Seated like that the penguin's hat is a little above the stallion's ears.

### Feet and flippers, without changing `penguin.js`
Sat as above and nothing more, no feet show and the flippers hang: it looks stood on the saddle like a skittle. Until
`penguin.js` has a seated pose of its own (next heading), this does it from outside. Call it **after every
`penguin.update()`** while mounted (`update` sets these pivots again each frame):

```js
// feet turned out and forward onto the front of the saddle, flippers low and forward, as on the reins
function seatRider(penguin) {
  for (const o of penguin.body.children) {
    if (!o.isGroup) continue;
    const s = Math.sign(o.position.x), at = (x, z) => Math.abs(Math.abs(o.position.x) - x) < 0.01 && Math.abs(o.position.z - z) < 0.01;
    if (at(0.17, -0.62)) o.rotation.set(-0.8, -0.75 * s, 0.5 * s);        // a foot's pivot
    else if (at(0.38, 0.2)) o.rotation.set(0, -0.35 * s, -0.8 * s);      // a flipper's pivot
  }
}
```

It finds the four pivots by where `penguin.js` puts them today (feet at x 0.17, z -0.62; flippers at x 0.38, z 0.2),
because the module does not hand them out. If those numbers move it does nothing at all (the rider is back to the
skittle, nothing breaks), so check it after any change to the penguin. Every rider picture in `verify-polish2/` is
this (`sheet-E.png`); `shots/rider-seat.png` shows with and without, side by side.

### When the penguin changes shape
The penguin is being made rounder, with less neck. Everything under "The seat" is fitted to the rig as it was on
2026-12-20 and must be done again on the new one, in this order:
1. `0.62` (how high its middle is above the saddle): set it so the tail end sits just inside the seat, as it does
   now. A rounder, shorter body wants a smaller number.
2. `-0.15` (the lean back) and `tread: 0.85` (the neck's bend): both are there to keep a long neck's face out of the
   mane. With less neck, try `tread` lower first (0.5, then 0), then ease the lean toward 0. If `tread` no longer
   bends a neck, drop it.
3. The four pivot places in `seatRider` (or, better, the `seat` field below, then delete `seatRider`), and whether
   the feet now reach the saddle's flaps: today they are 0.34 m apart on a penguin 0.86 m wide, and only reach the top of them.
4. `SEAT_BACK` in `stallion.js` (how far the seat itself leans the rider back as the neck arches) was cut by a third
   for today's penguin; a round one with a short neck may want it back.
Try numbers with `SEATS='[{"up":0.62,"lean":-0.15,"pose":{"speed":0,"tread":0.85,"leap":1}}]' node shots.js
rider-seat`, then `node verify/inside.js` (no vertex of the head, hat or mask inside the stallion in 18 poses) and
the rider pictures of `verify-polish2/v.js` (`node v.js r-`).

### What `penguin.js` can't do, and the small addition that would fix it
The feet and the flippers are on pivots that only `update()` sets, and nothing in it puts the feet forward: `tread`
kicks them, `leap` holds them pointing straight down, which seated is inside the saddle. So today the feet don't show
and the flippers are not on the reins. A `seat` field would do both (suggested, NOT applied; the right half of
`shots/rider-seat.png` is this, done from outside by `seatPatch` in `viewer.html`):

```diff
-  function update(dt, { speed = 0, turn = 0, dashing = false, charge = 0, lampOn = false, stunned = false, lampPower = 1, tread = 0, leap = 0 }) {
+  function update(dt, { speed = 0, turn = 0, dashing = false, charge = 0, lampOn = false, stunned = false, lampPower = 1, tread = 0, leap = 0, seat = 0 }) {
 ...
-    for (const f of feet) f.pivot.rotation.x = Math.sin(flap * 1.6 + f.s) * (0.25 + Math.min(speed, 8) * 0.03);
+    for (const f of feet) f.pivot.rotation.set(Math.sin(flap * 1.6 + f.s) * (0.25 + Math.min(speed, 8) * 0.03), 0, 0);   // (y and z too: the seat turns them)
 ...
       for (const f of feet) f.pivot.rotation.x = lerpN(f.pivot.rotation.x, 0.15, leap);
     }
+    // seat 0..1: sat in a saddle. Flippers low and forward, as on the reins; feet turned out and forward onto the
+    // saddle's flaps; nothing sculls or kicks
+    if (seat > 0.001) {
+      for (const f of flippers) lerpRot(f.pivot.rotation, 0, -0.35 * f.s, -0.8 * f.s, seat);
+      for (const f of feet) lerpRot(f.pivot.rotation, -0.8, -0.75 * f.s, 0.5 * f.s, seat);
+      body.rotation.z *= 1 - seat;
+    }
-    neckK += (tread - neckK) * Math.min(1, dt * 7);
+    neckK += (Math.max(tread, seat * 0.85) - neckK) * Math.min(1, dt * 7);
```

With it the call is `penguin.update(dt, { speed: 0, seat: 1 })` and the placing above stays the same. The feet then
rest on the front of the saddle, either side of the pommel; they are 0.34 m apart on a penguin 0.86 m wide, so they
reach the top of the flaps, not down them. The reins still end at the pommel; the flippers reach toward them and don't hold them.

With the field in, `seatRider` above is not needed. The rework of the penguin is the moment to add it: see "When the
penguin changes shape".

## Telling riders apart from above
`accent` (or `setAccent`) colours four things: a **bonnet** over the top of the head (a racing horse's ear bonnet:
from behind the ears to a point on the forehead, about 0.75 m across), the saddle pad's border, the noseband, and a
wide **bow on the tail** (1.5 m across), behind the rider.
- Standing, from straight above, the bonnet is the mark; moving, the tail streams and the bow shows too
  (`shots/derby-6.png`, `shots/accents.png`: every rider colour on every coat from above).
- **A colour never vanishes on a coat.** `setAccent` and `setColor` pass the colour through `accentOn(colour, coat)`:
  where it is too near the coat's body or band (CIE76 ΔE with lightness counted twice, under 46) the stallion shows the
  nearest shade of it that is clear, never a brown or olive near the riders' brown hats (Lab distance 30 or more from
  each, `HAT_BROWNS`), turning the hue up to 20 degrees toward red where that keeps it vivid. With `RIDER_ACCENTS`:
  orange on coral and sunset goes red (`0xc71f06`, `0xce270c`), on sunpatch a deeper orange (`0xef6113`); yellow on
  sunset and kelp goes cream (`0xfde09c`, `0xffe9b9`) and on sunpatch near-white (`0xfdf6e8`: nothing vivid clears
  that coat); lime on kelp a deep green (`0x39850d`); pink on rose deep magenta (`0xda028c`); blue on sky and
  midnight `0x2569fd`, `0x7274fb`. All six stay apart on every coat (`pass4/acc-after.png`, `six-top-*.jpg`).
- `RIDER_ACCENTS` is yellow, lime, deep pink, **blue** (`0x2a6bff`), orange, deep violet. White is gone: on the pale
  coats (pearl, mist, sky) there is no shade of white that stands clear.
- With no accent the bonnet, border, noseband and bow are the saddle's teal. Wild and bareback stallions have none of it.

## Scale
Built at 3.4 m from tail curl to ear tips, 3.7 m long, 1.2 m through the barrel (2.2 m across the fins at rest, more
at a gallop). Collision: a capsule about 0.6 m in radius from 1.3 m behind the origin to 1.6 m in front, or a sphere
of 1.6 m at the origin for the lock ring. `opts.scale` resizes one stallion (a foal for Little Abe, say); the rider,
if parented to the seat, then needs `1 / scale`.

## Performance
- **1 draw call a stallion**, saddled or not; one shader program for all of them. Derby: 6 calls. It is opaque, so
  the ink pass draws it once.
- 1,992 triangles saddled, 1,652 bare; 1,781 vertices; 27 bones (one bone texture a stallion, uploaded each frame it
  is drawn). The face is seven morph weights in two uniforms and one more vertex attribute (`aBow`, 21 kB, shared).
- **Frustum culling is on**, with a fixed sphere (3.33 m, times `scale`) on the mesh, so three never recomputes it
  from the bones. Off screen a stallion costs its `update()` only; skip `update()` for ones the game knows are far
  away or hidden (it is about 0.01 ms on a desktop, not measured on a phone).
- Geometry is built once, on the first `createStallion`, and shared; each coat adds one colour buffer (about 20 kB), each
  stallion one material (its glow, face and accent are uniforms). Call `dispose()` when a stallion goes.
- Warm the program behind the title as `js/warm.js` does: create one stallion, add it, `renderer.compile(scene, camera)`.
  The ink patches the material when it first sees it (`inkMaterial`), which recompiles it once: do the warm-up with
  the ink already created.
- The body writes alpha 0.5 into the ink pass's off-screen picture (the sand's "soft surface" mark) so its facets
  draw no crease lines; fin ribs and tack write 1. With the ink off this changes nothing (the game's canvas has no
  alpha). If the ink's soft-surface test changes in `inkstyle.js`, the line `gl_FragColor.a = ...` in `makeMaterial`
  is the one to revisit.
- There is no low-detail model yet. For the corrals (CHAPTER3.md: "distant corral stallions use a simpler one"),
  either freeze far ones (call `update` once a second) or ask for a far model from the same builder.

## Not tried
Inside the game; under the derby's sea surface; on a phone; watched moving at full frame rate (the pictures are
stills and frame sheets). `viewer.html` runs it live with every control.
