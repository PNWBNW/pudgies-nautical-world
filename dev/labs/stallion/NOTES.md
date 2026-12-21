# Tide stallion, final

## Sixth polish pass, "pass 5" (after the checker's `verify-pass4-1/`; `stallion.before-pass5.js` is what it was; pictures and scripts `pass6/`)
1. **Wide eyes shut cleanly.** The lids are cut for the eye at its own size; `wide` (alert 0.55, curious 0.45, spooked
   1, the startle's jolt to 1.3) made the eye 15% and the highlight 40% bigger, past the lid's root between its five
   columns, so a white hook and a dark ring showed over a closing or shut wide eye (every blink of `setMood('spooked')`,
   steady when it eats). The vertex shader now fades the widening out as the upper lid comes down: by
   (1 - min(1, 4 lu))^2, so the eye is its own size from a quarter shut. Done in the shader, so it holds whoever sets
   the lids (the checker's sweeps set the uniform directly). `pass6/cover.js` (the checker's, with the fade): 0 eye or
   highlight points uncovered at closure 0.9 to 1 for every widening 0 to 1.3 (was up to 14). `pass6/cover2.js` (new:
   at every closure, eye points that lie above the upper lid's edge, or below the lower one's, with no lid over them):
   from closure 0.25 to 1 every widening now gives exactly the count of widening 0 (19, points at the edge's projection, the
   same as before; over closure 0.05 to 1 the old file gave 21 at widening 0, 97 at alert's, 264 at spooked's).
   Pictures: `sweep-spooked-front.jpg`, `sweep-spooked-q3.jpg`, `sweep-alert-q3.jpg`, `nb-spooked-mid-front.jpg`,
   `nb-rose-q3.jpg` (natural blinks: spooked, alert, curious, calm), `st-low.jpg` (eating while spooked), `faces-all.jpg`.
2. **No brows at small closures.** A lid only starting to close is its sheet bunched on the brow over the eye, which
   the ink drew as a thin double arc (raised, worried brows). Lowering its open height or its bow let the eye through
   the lid at closure 0.1 to 0.25 (`cover2.js`: up to 4 cm), so instead the upper lid is never shown less than a
   quarter shut: `update` keeps it open until it would be 0.25, shows 0.25 at once (the first frame of a blink is
   0.36 anyway), and opens it again below 0.18 (`LID_MIN`, `LID_OFF`; the hysteresis stops flicker). So the first and
   last frames of a blink skip the bunched sheet, slight tiredness (up to about 0.2) keeps the eyes open with the lower
   lid a little up, and a mood easing in passes the band in one frame (`st-low.jpg`; `z-low-q3.jpg` shows the closures it skips).
   Values below 0.25 set on the uniform by hand still show the arcs; the module never produces them.
3. **Tired up close: the stroke is gone.** It was the fold between the upper lid's back column (standing up to 5 cm
   off the skin) and its back corner 2 cm under it. The back corner now lies at the skin when shut and 1.7 cm under
   open (`LIDU.back.corner` [0, -0.4]) and the back column is 0.9 of the full height (`back.side`); at 0.6 the eye's
   dark rim showed through (`fb-all.jpg`, `fb13.jpg`: before, 0.6, 0.75, 0.9 at 1.3 m, tired, half, 0.3 and eating).
   At 1.3 m three-quarter, tired and half tired show a tick of a few pixels at most; at 0.3 tired the faint arc over the
   back of the eye is as before.
4. Unchanged and checked again: hidden riders (`hidden.js`), the rider's clipping (`clip.js`: egg 260 to 294 vertices
   0.6 cm into the seat, 2 foot vertices in hard turns, 0 stallion in the egg, 0 satchel in a foot), dispose
   (`leak.js`: geometries 26, textures 2, programs 2, heap flat). Numbers: **1,992 triangles saddled** (1,652 bare,
   340 tack), 1,781 vertices, 1 mesh, 1 draw call bare, saddled or ridden, 6 for six, 0 off screen, 1 more with the ink;
   sphere r 3.33, furthest vertex 3.051 m over 300 NaN cases with none bad; 0 console errors (`metrics.js`, `check.js`).
   The program cache key is `tide-stallion-3`.

## Fifth polish pass, "pass 4" (after the checker's `verify-pass2-2/`; `stallion.before-pass4.js` is what it was; pictures and scripts `pass5/`)
1. **A shut eye is one clean curve.** Pass 3 laid each lid's root row on the skin, and the flat band from it to the
   next row sagged under the top of the eye and its highlight, which showed above a closed lid (every blink, every
   yawn). The lids are rebuilt (`lid`, `LIDU`, `LIDD`): the root and the two corners lie just under the skin and
   sink further as the lid opens, and a row just inside the root (r 0.1) lifts the sheet over the eye's top edge.
   `pass5/clear.js` casts from every eye and highlight vertex along the normal against the morphed lids: 47 cases
   (closure 0.3 to 1, the lower lid to 0.6, both together, widened), 0 eye points through a lid, at least 1.7 mm of
   lid over the eye (pass 3: 38 points at closure 1, up to 6 mm). The lower lid now gives way as the upper one
   shuts (to 40% by closure 1), so a shut eye is the upper lid's curve alone. Pictures: `fin-sweep.jpg` (closure
   0.3 to 1, front, three-quarter, side; shut in four moods), `fin-natblink.jpg` (the lowest frame of a real blink
   in five moods and coats), `fin-yawn.jpg`. No box or worry lines come back: the sheet has no edge off the skin.
   The eye's inner ring went from 12 to 6 points (the eye is dark and flat-lit: the rim is what shows) to pay for
   the lid row, and the lower lid's wall is gone.
2. **`setRidden(null)` counts only visible riders** (`seatAnchor.children.some((c) => c.visible)`), so
   `viewer.html`'s rider 'none' lets the reins go: `check.js` now prints held with the rider shown, hidden,
   forced by `setRidden(true)` and back ([1, 0, 1, 1]); `pass5/viewer-none.js` clicks the select (1, 0, 1, 0, 1).
3. **Tired up close is soft.** The forehead creases came from the chord between the root and the nose-side corner
   floating over the concave skin there; the sunk corners and the sinking root remove them (`fin-tired.jpg`, 1.4 to
   2 m, head-on and three-quarter). The lids turn a little the other way (`lidTurn` -0.1; +0.2 read sad, -0.22
   cross: `cmp-t.jpg`), the upper lid sags into a soft curve as it comes down (`droop`), tired `lidU` 0.62 and
   `lidD` 0.3, and half tired has the full tired lids (`tiredLid` = tired x 2). The three-quarter slit is a curved
   lid over a glint, not a flat bar.
4. **Eating is content head-on**: the eyes close to two soft curves over the blush and the smile ("mmm"; upper lid
   0.95 of the way while eating, the lower lid up 0.45 before it gives way). Half shut from both lids read narrow
   and cross close up, so it is nearly shut (`m-eat-A/B/C.jpg` the three tried, `fin-eat.jpg`, `faces-eating*.jpg`).
5. **The white tuft in front of the rider was the mane, not the forelock**: with the forelock scaled to nothing the
   tuft stayed (`n-fl.jpg`). Ridden, the first four plumes lie back down the neck (`RIDE_LIE`) and do not stand
   up when happy or alert (a plume lying down because it is tired or scared still does); the forelock is swept
   back too. Head-on, idle, happy, tired, alert, curious and gallop, the beak and goggles are clear
   (`fin-ride2.jpg`, `j10.jpg`, `j9.jpg`, `fin-ride.jpg`).
6. Faces in every mood, front, three-quarter and side, tide and midnight: `fin-faces-a.jpg`, `-b`, `-c`
   (`faces.js`, `CAMS=front,3q,side`).
7. Numbers: **1,992 triangles saddled** (1,652 bare, 340 tack), 1,781 vertices, 27 bones, 1 mesh, 1 draw call bare,
   saddled or ridden, 6 for six, 0 off screen; furthest vertex 3.01 m (`check.js`), 3.051 m over 300 NaN cases
   with none bad (`pass5/metrics.js`), in the 3.33 m sphere; dispose numbers as the checker's; 0 console errors
   (`metrics.js`, `viewer-check.js`). Clipping (`pass5/clip.js`, before `clip-before.json`, after
   `clip-after.json`): the egg sits 0.6 cm into the seat as before (2 to 6 more of its vertices counted, the same
   depth); turning hard, 2 foot vertices count as inside, the same with the ridden mane and forelock changes off
   (so from the face's changed open sheets in the winding number, not a new contact); 0 stallion vertices in the
   egg, 0 satchel vertices in a foot.

## Fourth polish pass, "pass 3" (after the checker's `verify-pass2-1/`; `stallion.before-pass3.js` is what it was; pictures and scripts `pass4/`, an earlier unfinished try `pass3/`)
1. **Tired reads sleepy head-on.** The head no longer hangs (tired head +0.3 rad, so the face and the smile face the
   viewer, with `lookAt` too); the lids come down heavy and level (`lidU` 0.57, `lidTurn` 0.04) with the lower lid up
   to meet them (`lidD` 0.36): a drowsy slit with a glint, a small smile and a blush (`pass4/tz.png`,
   `lineup-front.jpg`, `tired-eat-more.jpg`, `faces-tired.jpg`). Every 7 to 13 s a tired stallion yawns: eyes shut,
   the "o", the head tipped up (`yawn.jpg`).
2. **No worry lines.** The upper and lower lid sheets stood 3.6 cm off the skin all round, and the ink drew that step
   as a box over each eye with scribbles under it. Their root row and corners now lie on the skin, so the step is
   gone (`pass4/t2t.png` against `verify-pass2-1/pics/big/tired-coral-zoom.png`). A short faint crease from the
   inner corner upward still shows at 2 m and closer (the lid leaving the skin there; the eye's slope leaves no room
   to soften it within the budget), none at 4 m. The far eye still peeks over the brow's outline in three-quarter
   close-ups, smaller than before.
3. **Half tired shows**: the lids come down at 1.6 times the tiredness (half tired: heavy lids).
4. **Eating smiles head-on**: a smile and a blush while it eats (content), lower lids up a little.
5. **From below, a gasp is the "o" alone.** The front smile band's upper edge rides the "o"'s channel: as the "o"
   opens the band folds shut and turns away, so startle and spooked show the "o" without the wide grin from every
   side (`below3.png`, `faces-startle.jpg`). The eyes from 25 degrees below still sit on the outline as dark
   shapes with their highlights (the eye's slope; unchanged).
6. **The rider shows head-on at idle**: ridden and standing, the head is carried lower and further forward
   (`RIDE_CARRY` 0.9, a third less when tired), so from the front at 7 m the hat and goggles show over the head
   (`ridefront-final.jpg`); a gallop was fine already.
7. **Coats**: mist (baby blue), kelp (lime) and seagrass (fresh green) are brighter; all twelve distinct
   (`coats-now.jpg`).
8. **Accents never go brown**: `accentOn` keeps clear of the riders' brown hats and may turn the hue up to 20 degrees
   toward red: orange on coral and sunset is red, yellow on kelp and sunset cream, on sunpatch near-white
   (`acc-after.png`, `six-top-*.jpg`).
9. **The satchel**: the game's `penguin.js` (rewritten 2026-12-21) turns the bag itself in the saddle (0.62 rad); 0
   satchel vertices in a foot in all 18 poses (`pass4/inside-final.txt`; with the bag unturned the same test finds
   116 to 131). The suggested patch is obsolete (`penguin-satchel.patch.obsolete`) and `viewer.html` no longer turns
   the bag from outside.
10. Numbers (`pass4/metrics.js`, `inside2.js`): **2,000 triangles saddled**, 1,660 bare, 1,793 vertices, 27 bones, 1
   mesh, 1 draw call bare, saddled or ridden, 6 for six; furthest skinned vertex 3.083 m in the 3.33 m sphere; 275
   NaN cases clean; geometries flat over 120 create/dispose cycles; 0 rider vertices in the stallion and 0
   stallion vertices in the egg in 18 poses for the player and Tom; 0 console errors (page and `viewer.html`).

## Third polish pass, "pass 2" (`stallion.before-pass2.js` is what it was; pictures `shots/`, `pass2/pics/`, sheet `pass2-sheet.jpg`)
1. **Tired and eating are sweet from every angle.** The real cause of the cross looks was the head's pitch: an eye
   laid along the skin only looks level from the front while the head is near its rest pitch. Two changes:
   - The eye is no longer laid along the skin's own axes: it is cast onto the skin from an upright plane along a level
     direction (`EYE.face`, solved by Newton steps in `eyeCast`), so its "up" is the world's up and lids built level
     stay level head-on, three-quarter and side. On-screen lid slant measured within ±10 degrees in every mood.
   - The moods' head levels were evened out (tired 0.18, happy -0.05, alert -0.2, spooked -0.32 rad) and eating now
     levels the head as it grazes (0.92 of the bend, was 0.2), so the grazing eye is round and open, not a teardrop.
   Tired: lids half down and level (a small outer droop, `lidTurn` 0.15), a small smile. Eating: round open eyes.
2. **Happy head-on**: round bright eyes, a little wider, no lower-lid squint (the raccoon wedge is gone with it), no
   streaks, no throat slivers. The open upper lid now folds away under the skin: left floating over it, its folded
   edge (no area, but a few pixels of it) drew an ink tick over the eye head-on.
3. **From below and when the head tips up** the eyes stay on the face: they sit nearer the front of the head
   (`EYE.a` 0.34), and the upright cast keeps them from sliding round to the outline (`pass2/pics/below-*.png`).
4. **New rider: the egg penguin** (`js/penguin.js` today, seated with `ride: 1`, read only). A `seat` bone carries
   `seatAnchor`, the foot rests and the reins' ends; the saddle is lower with a dip the egg sits in; the big pad
   shells became scallop foot rests on stiff flaps under the feet; the reins run to the flipper tips when ridden and
   lie back to the pommel when not (`setRidden`). Inside test (`verify/inside2.js`): 0 rider vertices in the
   stallion in all 18 poses. The satchel went through the near foot (187 vertices): the fix is a patch suggested for
   `penguin.js` in `INTEGRATION.md` (turn 0.35, 3% looser), emulated in the viewer; with it 0.
5. **Twelve coats, all wild**: mint, rose, sky, sunset and midnight (navy, with the glow spots as stars) join the
   seven. `WILD_COATS` and `TAME_COATS` are both all twelve; `COATS` and `COAT_NAMES` export them. Each body differs
   from every other by ΔE 23 or more (pearl/sky and mist/tide the nearest) and the fins differ too (`pass2/coatde.js`); `shots/herd-chase.png`,
   `herd-top.png`, `herd-side.png`, `coats.png`.
6. **Rider colours never vanish**: `accentOn(colour, coat)` shows a rider's colour in the nearest shade that stands
   clear of the coat (yellow on gold goes deep gold, orange on coral goes rust, pink on rose deep magenta). White left
   `RIDER_ACCENTS` (no shade of it is clear of the pale coats); blue `0x2a6bff` took its place. `shots/accents.png`.
7. Numbers: **2,000 triangles saddled** (1,660 + 340: the foot rests cost what the girth, noseband and four small
   shells gave back), 1,793 vertices, **27 bones**, 1 draw call bare or saddled, 6 for six, 0 off screen; 120 NaN cases
   clean; furthest vertex 3.01 m (`check.js`), 3.09 m (`verify/verify.js`) in the 3.33 m sphere; update 8 µs.

Still true after it: head-on, the rider is behind the head (the front camera has to be well above to see it);
midnight's eyes are dark on dark and read by their highlights; one saddle vertex touches the egg in the startle's
jolt.

## Second polish pass (after the checker's `verify-polish1/`; `stallion.before-polish2.js` is what it was)
Pictures and numbers after: `verify-polish2/` (the checker's own `v.js` and page, run again; `sheet-A.png` tired,
`sheet-B.png` low front and happy, `sheet-C.png` six from above, `sheet-D.png` calm and spooked, `sheet-E.png` rider).
1. **Tired is sleepy head-on.** The eye lies on a slope that faces half forward, so a lid that was level along the
   head slanted down to the nose seen from the front: a frown. The upper lid now shuts turned by 0.5 rad
   (`EYE.lidTurn`): level head-on, drooping at the outer corner from the side. Tired also lifts the lower lid a
   little, lops the ears instead of laying them flat (-0.3, was -0.85), hangs the head less (0.14 rad, was 0.24) and
   keeps a small smile. Half tired no longer glares. A blink is the same lid: a slanted closed-eye line.
2. **Happy has no streaks.** The "mascara" was not the smile: the lower lid floats 3 cm over the eye, and seen along
   the face the eye showed under its nose-ward edge. A wall now closes that edge to the skin (8 triangles; it folds
   to nothing when the lid is open). Curious no longer raises the lower lid. The smile's corner curls up less
   (`mouth` -0.5 for happy) and is thinner, so it stays clear of the eye.
3. **The slivers at the throat were holes.** Under the jaw the spine turns tighter than the head is deep: three rings
   met at one point and folded, and the folded faces were culled (see-through slits from below, in every mood). The
   undersides of those rings are slid along the head so they follow one another (`UNDER`; `verify-polish2/fold.mjs`
   prints the check). No triangles added.
4. **From below.** Eyes are 12% smaller (also less panda head-on), flatter underneath, and have a second, small
   highlight low and back, which is the one that shows from below. The cheek straps are narrower and dark, not
   bright red. From 25 to 30 degrees below the eyes are still on the head's outline (they are on its sides), but
   they read as eyes with a sparkle, not as pads.
5. **Riders from above, standing.** A bonnet in the rider's colour over the top of the head (28 triangles; the
   headstall's ring under the throat went, and the reins have 4 segments a side, not 6, to pay for it), a bow a
   third bigger, and a deeper pink and violet in `RIDER_ACCENTS`. Six on one coat at idle from 12 m straight above
   are told apart by the bonnet alone.
6. **Rider.** `INTEGRATION.md` has `seatRider`, which shows the feet and brings the flippers forward from outside
   `penguin.js`, and a list of what to refit when the penguin is made rounder.
7. Numbers: 1,996 triangles saddled (1,660 + 336), 1,779 vertices, 26 bones, 1 draw call; 300 pose cases with no
   NaN; furthest vertex 3.09 m in the 3.33 m sphere (`verify-polish2/result.json`).

Still true after it: from steep below the eyes sit on the outline; white is the weakest rider colour on the pearl
coat; the happy eye head-on is a slanted wedge (a smiling squint) because of the same slope.

## Polish pass (after the judges' build; `stallion.before-polish.js` is what it was)
1. **The face, head-on.** The eyes were half-ellipsoids standing 0.1 m proud at the widest part of the head: from the
   front, two black lumps past the outline, highlights out of sight. They are now flat ovals lying in the skin (a
   12-sided patch laid on the head's surface, 0.6 to 1.5 cm above it), moved forward onto the slope from the cheeks in
   to the muzzle and up a little, so both face the front and nothing passes the outline. One white highlight each, on
   the upper, nose-ward part: it shows head-on, three-quarter and side. The cheeks are a little wider (1.08 m) and the
   bridge of the muzzle a little narrower, which is what makes that slope. The blush moved to just under the eye by
   the corner of the smile and lies in the skin too (it was a flat disc that sank into the cheek); the smile's front
   band is taller; the nostrils are on the front of the muzzle; the muzzle's end has one more ring (a dome, not a
   bevel). `shots/front.png`, `face-close.png`, `face-calm.png`, `faces-front.png`, `faces-three-quarter.png`,
   `faces-side.png`.
2. **Tired.** The lids were shells squashed by a bone in the head's axes, so half shut they made a slanted wedge. They
   are sheets over the eye now, built shut and opened by a morph that bows out over the eye on the way (`aBow`), so the
   edge stays on the eye at every stage. The upper lid comes down level, a touch lower at the outer corner, with a dark
   lash along its edge; a sliver of the highlight still shows under it. The tired pose hangs the head less (0.24 rad,
   was 0.42), keeps a small smile and a little blush, and the ears droop less. `face-tired.png`, `mood-tired.png`.
   A blink is the same lid all the way down: a dark closed-eye curve (`faces-side.png`, "blink").
3. **Spooked.** Ears up and a little back (they were pinned flat, which on a horse reads angry), the eye 15% bigger
   with its highlight about 1.6 times the size, a small round "o" of a mouth on the front of the muzzle (six triangles, shut the
   rest of the time), no blush, less lean. `face-spooked.png`, `mood-spooked.png`.
4. **The rider.** The penguin leaned forward with its neck fully bent. It now sits back 0.15 rad with the neck bent
   0.85 of the way, flippers tucked, feet still, 6 cm higher: `INTEGRATION.md`, "The seat", with what `penguin.js`
   can't do (feet on the flaps, flippers on the reins) and the suggested `seat` field. The seat's own lean for the
   neck's arch came down by a third. `verify/inside.js`: nothing of the head, hat or mask inside the stallion in any
   of 18 poses. `saddle-rider*.png`, `rider-moods.png`, `rider-seat.png`.
5. **Riders from above.** `opts.accent` / `setAccent(colour)` / `RIDER_ACCENTS`: the pad's border, the noseband, the
   headstall and a wide bow on the tail take the rider's colour (a uniform; default the saddle's teal). `derby-6.png`,
   `top-12m-herd.png`, `accent.png`.

Three rounds of pictures were looked at for the face (eyes placed, then lids and blush, then the sleepy and startled
faces), two for the rider and the bow.

Built from lab C (`../c/`), with the judges' grafts from A and B. The candidates are untouched.

## The idea
A seahorse you can ride, drawn the way the cutscenes are: one clean ink outline, flat colours, a big dark oval eye
with one highlight, a blush and a smile. It keeps C's S-curve, sea-fan fins, glow spots and dipped tail tip, and now
has a horse's head on it:

- **Head**: about a third bigger than C's, round, with cheeks and a wide soft muzzle (no trumpet snout). The eyes are
  larger and set further forward, so both show head-on; the smile runs round the front of the muzzle as well as along
  its sides; two small nostrils.
- **Ears**: tall and pointed, coat colour outside and the accent inside. They perk, droop to the sides when tired, pin
  flat back when scared or flat out, and flick, each in its own time.
- **Mane**: six swept-back plumes down the neck (A's), each with C's band of white foam along its upper edge and the
  accent colour on its tip, splayed a little left and right in turn so it is a tuft from the front. It flares when
  alert, streams at a gallop, lies flat when scared and hangs to either side when tired. A **forelock** lies on the
  forehead, turned across it and swept to one side: no horn from the front.
- **Eyelids** (B's): an upper lid that comes down when tired and for blinks, a lower lid that rises into a smiling
  arc when happy. Scared is a wide eye in place (the eye and its highlight grow), ears pinned, mane flat, tail coiled,
  a squash and stretch on the start.
- **Body**: a fuller barrel (1.2 m across; C's was 1.1 m at half as long again), cream from the belly up the chest
  to the chin, a stripe in the mane's colour down the spine to the tail tip, bony bands on the tail.
- **Tack**: red saddle on a pad with teal trim and long flaps, a big teal shell on each flap and a small one at each
  back corner, girth, bridle with a teal shell at each end of the cheek strap, reins that run up the side of the neck
  above the shoulder fin (which now sits lower) to the pommel.

Original: no franchise's character was used as a model. B's round head, trumpet snout and teal coat were left out.

## Numbers (`node check.js`)
- **1,992 triangles** saddled (the budget 2,000): 1,652 the animal, 340 the tack. 1,781 vertices (indexed).
- **1 draw call, saddled or not.** The tack is the tail of the index buffer; `setSaddled` swaps to a geometry that
  shares every buffer and differs only in its draw range. Six saddled stallions: 6 calls. Off screen: 0.
- **MeshLambertMaterial, front faces only**, one program for every stallion, no textures, no new dependency. The fins
  and the reins carry their own back faces (counted above).
- **27 bones**, made in code: 14 down the body and tail, 2 ears, 6 mane plumes, the forelock, 3 fins, the seat. Spots, eyes,
  blush, smile, both lids and the startled "o" move by a per-vertex offset and seven weights (two uniforms), not by
  bones; the rider's colour is a third uniform.
- **Frustum culling on**: a fixed sphere of 3.33 m on the mesh; the furthest any vertex got over every mood, tell
  and state was 3.01 m (`check.js`; `verify/verify.js`, which tries more, 3.09 m).
- `update()`: 0.013 to 0.017 ms a stallion here (desktop Chromium, software GL; not measured on a phone).

## Size
`SCALE = 0.74` in `stallion.js` (C was 1.0). Calm pose: **3.4 m** from the tail's curl to the ear tips (about 2.0 m
to the top of the head above the group's origin, the curl 1.0 m below it), 3.7 m nose to tail, 1.2 m through the
barrel (2.2 m across the open fins). CHAPTER3.md says "about a penguin and a half tall", which is 3 m; the judges
asked for about 3.6 m. This is between the two, and is as small as it went with the real penguin sitting clear of
the neck and mane. `opts.scale` changes it for one stallion (the seat scales with the group, so counter-scale a rider).

The rider in the pictures is the game's own penguin (`js/penguin.js`, imported read only by `viewer.html`), sat as
`INTEGRATION.md` says: sat back a little, neck bent most of the way, flippers tucked, hat on. It is shorter
than the 2 m capsule, which is also shown (`saddle-rider-capsule.png`) and also clears the mane.

## API
See `INTEGRATION.md`. The same as lab C's, plus `mouthAnchor`, `vertices`, `WILD_COATS`, `TAME_COATS`, and from the
polish pass `opts.accent`, `setAccent`, `RIDER_ACCENTS`. `bones` no longer has `lidU` and `lidD`. The second
mesh (`api.tack`) is gone: there is one mesh, `api.mesh`.

## Coats
Twelve, every one met wild (pass 2): `seagrass`, `mist`, `kelp`, `coral`, `tide`, `sunpatch`, `pearl`, `mint`,
`rose`, `sky` (cornflower, white spine and fins), `sunset` (tangerine, violet mane), `midnight` (navy, star spots). `setColor('yours')` is `pearl`: lilac, rose mane, aqua glow, chosen so the red saddle and
teal trim both show. `tide` is a blue coat with a navy mane and gold tips.

## What the judges asked for, and where it went
| Asked | Done |
|---|---|
| Plume mane, two-tone, foam edge, streams / flares / flops | Yes |
| Forelock turned sideways, never a horn | Yes (`front.png`, `face-close.png`) |
| Pointed ears that perk and pin, unlike the mane | Yes |
| Spine stripe to the tail tip | Yes (`top-12m-bare.png`) |
| Gallop that changes the silhouette; fins out like wings | Yes (`gait-idle-to-gallop.png`, `top-12m-herd.png`) |
| Real eyelids | Yes (`faces.png`) |
| Bigger, rounder head, cheeks, wider muzzle | Yes |
| Cream belly to the chin, banded tail | Yes |
| Fuller barrel, smaller overall | Yes (0.74 of C's length, wider) |
| One draw call saddled | Yes |
| Lambert, no double-sided material | Yes |
| Real bounds, culling on | Yes |
| More teal shells | Eight (C had four) |
| Spooked redone | Yes (`mood-spooked.png`) |
| Brighter blush and smile on the wild coats | Blush is brighter and by the eye; the smile is thicker and goes round the front. At 20 m the eye still reads, the blush and smile do not (`distance-6-12-20m.png`) |
| mouthAnchor, and the grape shown | Yes (`moods.png`, "eating a grape") |
| Seeded blinks and ear flicks | Yes (a seeded generator per stallion) |
| Seat that stays more upright than the body | Yes (it takes 38% of the body's lean) |
| Blush that grows when happy; cheek puff when munching | Yes |
| Reins clear of the shoulder fan | Yes (`saddle-rider-side.png`) |
| Real seated penguin tried | Yes (every rider picture but the capsule one) |
| Watch the gallop moving | Not done: see below |

## What I would still improve
- **The gallop has still only been looked at as stills**: a six-frame strip, a twelve-frame sheet at 48 ms steps
  (`gait-12-frames.png`) and the idle-to-gallop sheet. Nobody has watched it at 60 fps; `viewer.html` runs it live
  (speed slider), and that is the first thing to do before sign-off.
- **Not tried in the game**: not under the derby's sea surface, not on a phone, not with the game's lights other than
  Waterville's as copied into the viewer.
- **The penguin's flippers are not on the reins and its feet don't show.** `penguin.js` has no seated pose; the
  small `seat` field that would give one is written out in `INTEGRATION.md` (not applied: the game's code is another
  team's). The penguin itself is thin and long for the saddle, and the seat's three numbers are tied to today's rig.
- **At a gallop the lower mane plumes brush the rider's front** for part of the stride (`saddle-rider-gallop.png`
  is clear; some frames of `gait-12-frames.png` touch).
- **No far model.** Every stallion is the full 1,996 triangles and a skinned mesh of its own. For 18 in the corrals
  a 500-triangle version from the same builder (fewer rings, no lids, no tack detail) is the next step.
- **Head-on the eyes are tall and narrow** (each about a quarter of the face's width): they lie on a slope that faces
  forward by some 40 degrees, not on a flat face. Wider would need a flatter, broader forehead, which changes the
  side view. The blush shows head-on as a small patch at each eye's lower corner; from three-quarter it sits low on
  the cheek and, beside the smile's corner, can read as a tongue at a glance.
- The eye's outline is a 12-sided polygon and the highlight an 8-sided one: seen close, they have corners.
- Tired, the head still hangs, so head-on the camera sees mostly forehead (`face-tired.png`).
- The bow is flat: edge-on (straight from the side) it is a thin shape, and standing still, from straight overhead,
  it is thin too.
- Head-on from below, the muzzle's cream end hides the smile's corners.
- The reins are flat ribbons skinned between head and trunk: fine at a distance, stretchy in a hard head turn.
- From straight above with a rider, the hat is the biggest shape; the stallion reads by its stripe, spots, wings and
  tail (`top-12m.png`).

## Files
- `stallion.js`: the module (imports `../vendor/three.module.min.js`, so it drops into the game's `js/`).
- `viewer.html`: drag to orbit, wheel to zoom, controls top left; `?auto=1` for the shot script.
- `shots.js`: `node shots.js [name ...]` writes `shots/*.png` through the game's ink pass; `check.js`: the numbers.
- `INTEGRATION.md`: how the game should load and drive it.
- `stallion.before-polish.js`: the module before the polish pass. `verify/`: the independent checker's scripts; for
  the polish pass `page.html` and `inside.js` seat the rider the new way (three lines; `*.before-polish.*` beside
  them are the originals, `result.before-polish.json` the numbers before).
