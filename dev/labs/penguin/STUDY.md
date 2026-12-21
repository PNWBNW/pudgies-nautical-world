# The player penguin today: facts for the redesign

Source: `/tmp/claude-0/s/926375762468/scratchpad/penguin-lab/game` (snapshot; `js/` was byte-identical to
`/home/user/ch3-build/js` when this was written). File:line references are to that snapshot. Pictures of today's
model: `/tmp/claude-0/s/926375762468/scratchpad/penguin-lab/before/` (list at the end). Counts are measured
(`before/manifest.json`), not estimated.

## 1. The one-paragraph version

`js/penguin.js` (537 lines) exports one function, `createPenguin()`. It builds a **torpedo lying along +Z, belly
down (-Y)**: tail tip at z = -1.04, crown at z = +0.98, beak tip at z = +1.22, the face on the **front end** of the
torpedo (looking along +Z, the way it swims). Everything else in the game treats it as "a thing about 2 m long whose
nose is 0.95 m in front of `P.pos`". To float upright at the surface (and to sit on the stallion) the whole model is
pitched -90 degrees, which would leave the face staring at the sky, so a **morph target bends everything in front of
z = 0.16 forward by 1.3 rad (74 degrees)**. That bend is the "crook neck" in Joshua's screenshot, and the torpedo
proportions (0.86 wide, 0.80 deep, 2.0 long) are the "too skinny". The approved art has the face on the **belly side**
of an egg, so upright needs no bend at all; that is the central decision for the designers (section 9).

## 2. Public API and who uses it

`createPenguin()` returns (penguin.js:526-536):

| Member | What | Used by |
|---|---|---|
| `root` | `THREE.Group`: world position + heading. Children: `body`, the headlamp `SpotLight`, its target, the (always hidden) beam cone | main.js:88 (added to scene), :89 `root.userData.inkHero = true`, :206 / :916 `root.visible`, :220 / :1387 passed to `warmShaders` as the diver, :793-805 and :973-975 position + quaternion every frame; story.js:387-393, :401-441 (the ghost) |
| `body` | `THREE.Group` under root: bank, wobble, squash. All meshes hang off it | story.js:387 (keeps `body`, removes root's other children). Nobody else |
| `setOutfit(name)` | `'snorkel'`, `'scuba'`, anything else = no gear (hat y falls back to the snorkel's) | main.js:193 (in-dive swap), :1192 (title cards); story.js:386 `setOutfit('none')` |
| `outfit` (getter) | current name | nobody outside (main.js keeps its own `P.outfit`) |
| `setHat(on)` | shows the cowboy hat | main.js:1143 (`applyHat`: `wearsHat(saved)`) |
| `hat` (getter) | the hat mesh | nobody in the build (test scripts read `.hat.visible`) |
| `update(dt, pose)` | animates; see section 3 | main.js:807 (play), :976 (title: `{ speed: 1.2, turn: 0 }`); story.js:440 (ghost: `{ speed, turn: 0 }`) |
| `headShake()` | 0.7 s head shake | **no caller** in the build |
| `neck` (getter) | current neck-bend weight 0..1 | nobody in the build |
| `gulp()` | a pop (body swells 22% for ~0.3 s) | main.js:243 (on every catch) |

Also exported to tests/tools: `window.__dive.penguin` (main.js:1390).

Things other modules do to the returned object that a new model must survive:

- **story.js:385-393, the ghost (chapter one)**: a second `createPenguin()`, `setOutfit('none')`, removes every child
  of `root` except `body`, then **replaces every mesh's material**: a mesh whose `material.color` hex is exactly
  `0x10131f` (the pupil black; also the scuba hose and regulator tip, hidden here) gets the pale "eyes" material,
  every other mesh the gold ghost skin. So: pupils must be separate meshes with colour `0x10131f`, or story.js:390
  needs changing. It scales root by 1.15 and adds a glow halo scaled (1.1, 0.95, 1.7), sized for today's long body.
  The ghost collides with radius 0.7 (story.js `world.solids.push(pos, 0.7)`) and trails sparks 0.9 m behind.
- **warm.js:23-49** hides and shows `root` to compile shaders with and without the headlamp: the `SpotLight` must stay
  a descendant of `root`. Project rule (ch3c/BRIEF.md:145): no new lights; hemisphere + sun + this spot is the count.
- **main.js:916** hides `root` when the camera is closer than 1.2 m (shows again past 1.55 m).
- `root.userData.inkHero = true` is set (main.js:89) but **nothing reads `inkHero`** anywhere in `js/`; the penguin
  gets exactly the same ink treatment as the rest of the scene.
- Planned, not yet in the build (ch3c/BRIEF.md:33-34, :104): `story.pose?.() -> { creep, ride, lean }` passed into
  `penguin.update` ("creep pose", "riding pose" owned by penguin.js). Unknown keys are ignored today.
- `penguin.js` imports only three.js and `mergeColored` from `util.js` (for the hat).

## 3. Pose inputs and animation (`update`, penguin.js:479-524)

`update(dt, { speed = 0, turn = 0, dashing = false, charge = 0, lampOn = false, stunned = false, lampPower = 1, tread = 0, leap = 0 })`

What main.js feeds it (main.js:807): `speed` = |velocity| m/s (cruise 6.5 snorkel / 6 scuba, tap dash 14, charged 20),
`turn` = yaw rate rad/s, `dashing`, `charge` 0..1 while holding DASH, `lampOn` (scuba below 15 m or in shade),
`stunned`, `lampPower` 1..1.9 with depth, `tread` = `G.surfK` 0..1 (upright at the surface), `leap` = `G.leapK` 0..1.

The only moving parts are **two flipper pivots, two foot pivots, the `body` group (rotation + scale) and one morph
weight**. No bones, no skinning.

| State | Flippers (pivot at +-0.38, 0.02, 0.2) | Feet (pivot at +-0.17, -0.08, -0.62) | Body |
|---|---|---|---|
| Swimming (prone) | flap about Z: `sin(flap) * amp - 0.15`, amp 0.35 + 0.06 x speed (max 0.77); rate 3.5 + 1.15 x speed rad/s; swept back 0.15 about Y | rotate about X `sin(1.6 flap +- 1) * (0.25 + 0.03 speed)` | banks `-turn * 0.35` (clamp +-0.6) about Z; yaw wiggle 0.05; pitch nod 0.025 |
| Charging | held down by `charge * 0.9`, swept back `+ 0.5 charge` | as above | squash: z x (1 - 0.16 charge), x/y x (1 + 0.1 charge) |
| Dashing | pinned: z = -1.15, swept back 0.9; rate 20 | as above | stretch: z x 1.16, x/y x 0.92 |
| Treading (`tread` 1) | scull: x = 0.25 sin(2 ph), y = (0.05 + 0.55 sin ph) alternating sides, z = 0.42 held out | kick alternately `sin(1.3 ph) * 0.75 - 0.25` | bank cancelled; gentle 0.04 nod; **neck morph -> 1** (eased at rate 7/s) |
| Leap (`leap` 1) | swept tight back (y = 1.0, z = -0.35) | together, 0.15 | none of its own (main.js rolls or flips root) |
| Stunned | flail `sin(14 t)`, mixed by `stunK` | - | tumbles: pitch 0.5 +- 0.25, roll +-0.9, yaw wobble |
| Catch (`gulp()`) | - | - | x/y x 1.22, z x 1.1 decaying at 3.2/s |
| `headShake()` | - | - | yaw `sin(38 t) * 0.5` for 0.7 s (unused) |

Where root is put (main.js `placePenguin`, :780-808; euler order YXZ):

- Prone: `root.position = P.pos`; pitch `-asin(head.y)`, yaw `atan2(head.x, head.z)`: +Z of the model is the heading.
- **Upright (treading)**: pitch lerps to `-PI/2 + 0.05 + wadeLean` (wadeLean 0..0.5 with horizontal speed), so the
  crown points up and the **belly faces the heading**; `root.y = waveY - 0.18 + bob`, i.e. the waterline crosses the
  model at about z = +0.18 of body space ("the water at the chest"): what is in front of z = 0.18 is what shows above
  the water. A dash along the surface is swum prone (`tread` is 0 while dashing).
- Leap: heading along velocity, plus a roll or a forward flip of 2 PI.
- Title screen (main.js:968-981): prone, pitch 0.05, slowly orbited at 4.6 m; this is the one place the player sees
  the face for long, with the outfit cards switching gear live.
- **There is no seated pose in the module.** The stallion's integration notes
  (`stallion-lab/FINAL/INTEGRATION.md:55-74`) seat today's model by hand: `root` parented to `seatAnchor` at
  (0, 0.56, -0.03), rotation (-PI/2 + 0.04, 0, 0), `update(dt, { speed: 0, tread: 1 })`; "the penguin has no pose for
  holding [the reins]"; the hat ends level with the stallion's ears; the seat leans the rider back 0.15 rad "which is
  what keeps the penguin's face out of the mane". The 0.56 is today's distance from the body's middle to where it
  meets the saddle (tail and feet hang below it). `before/seated-*.png` reproduce exactly that pose.

## 4. Geometry: what is built, and its dimensions (metres, body space, prone)

Helpers (penguin.js:13-95): `grid` (parametric surface, auto-wound), `blob` (deformed sphere), `ribbon` (band swept
along a frame), `mergeGeos`, `weldNormals`. All geometry is procedural; no textures, no UVs.

- **Skin** (penguin.js:98-112, :188-192): one `grid(46, 36)` lathe-like surface from `profile(z)`: half-widths
  `rx`, `ry` and centre height `cy` along Z. Torso ellipse: half-length 0.65, **rx 0.43, ry 0.40**. Head ellipse:
  centre z 0.62, half-length 0.36, **rx 0.37, ry 0.35**, raised 0.1 (`cy`). They are joined with a smooth max
  (k = 0.16), which leaves a waist between them at z ~ 0.35: a **visible neck**. Tail: a flat wedge (0.21 wide, 0.06
  thick) from z = -0.66 to the tip at -1.04, sweeping up 0.13. `HEAD = { c: (0, 0.1, 0.62), r: (0.37, 0.35, 0.36) }`
  is also exported inside the module to `headFront(x, y)`, which the mask, strap and glint sit on.
  Overall: 0.86 wide x 0.80 deep x 2.02 long (2.26 with the beak): **length is 2.35x the width**. The approved art is
  roughly 1.25-1.35x taller than wide.
- **Beak** (:195-201): flattened cone, radius 0.118, from z = 0.92 to 1.22, vertex-coloured (0xff8a1c to 0xffc45a).
  Long and pointed; the art's is small and flat.
- **Eyes** (:204-214): per eye a group at (+-0.152, 0.165, 0.928) turned 0.42 rad outward: white disc 0.168 x 0.2,
  pupil 0.118 x 0.148 (colour 0x10131f), two white highlights. The art has no eye white: solid black ovals with one
  highlight, on the white face.
- **Flippers** (:217-227): `blob(14, 22)` each, 0.69 long, up to 0.37 wide, 0.12 thick, on pivots at
  (+-0.38, 0.02, 0.2); tip-to-tip span about 2.0 m, more than twice the body's width. The art's are short and stubby.
- **Feet** (:229-243): three toes + a pad merged, about 0.32 long, 0.25 wide, on pivots at (+-0.17, -0.08, -0.62),
  pointing back (-Z) like a swimmer's. Small; the art's are big ovals under the body.
- **No tuft, no satchel** on the model today.

## 5. Gear, hat, satchel, trail: where they attach and what they assume

All gear is modelled in body space around today's head ellipsoid and torso profile. Change the head or the profile
and each of these must be refitted (several refit themselves, noted below).

**Snorkel group** (:299-308; visible when outfit is `snorkel`), pink 0xff5fa2:
- Mask: `buildMask(group, frame, lens, a = 0.285, b = 0.125, cy = 0.155)`: a superellipse frame (half-width 0.285,
  half-height 0.125, centred at y = 0.155) laid on `headFront()` + 0.04, with a notch over the beak; a domed lens
  (transparent 0x7fe3ff, opacity 0.4, double-sided, `depthWrite: false`); a glint. **Self-fitting** to `HEAD` (it
  follows `headFront`), but its a/b/cy are tuned to today's eyes.
- Strap: `buildStrap` ray-casts from (0, 0.15, 0.8) against the `HEAD` ellipsoid, over the back of the crown.
  **Self-fitting** to `HEAD`.
- Tube: six hand-placed points from the beak (0.07, -0.05, 1.03) round the right cheek up to (0.42, 0.88, 0.5),
  radius 0.042; cap at (0.42, 0.93, 0.49); clip at (0.395, 0.2, 0.74). **Hand-placed.** It stands 0.5 m above the back
  when prone (the tallest thing in the usual view from behind).

**Scuba group** (:311-347), yellow 0xffd23f, teal 0x17c3b2, grey 0x9aa7b5:
- Tank: lathe, radius 0.172, about 0.78 long, lying on the back at y = 0.47 (hand-placed above ry 0.40), two teal
  bands, valve and knob at z ~ 0.36.
- Harness: two ribbons at z = 0.12 and -0.3 that read `profile(z)`: **self-fitting** to the torso section.
- Mask (a 0.295, b 0.132, cy 0.158) and strap as above, yellow frame.
- Hose: five hand-placed points from the valve round the right side to the mouth; regulator (0.2 x 0.17 x 0.13) at
  (0, -0.055, 1.21), **in front of the beak tip, hiding the beak**.
- Headlamp housing at (0, 0.43, 0.78) with a glow disc (shown whenever outfit is scuba).
- Long fins: `blob(12, 20)`, about 0.8 long, 0.4 wide at the blade, **children of the two foot pivots** (they kick
  with the feet); visible only in scuba.
- `setOutfit('scuba')` also darkens the skin to 0x2a3350 (snorkel and none: 0x33407a).

**Headlamp light** (:445-459), on `root` (not `body`): `SpotLight(0xfff2c2, 0, 34, 0.55, 0.7, 0.35)` at
(0, 0.42, 0.9), target (0, 0.1, 12); intensity `lampK * 31 * lampPower`. A beam cone mesh exists but is forced
invisible every frame (:522). main.js also tells the world shader the lamp is at `P.pos + head * 0.9` (:1061).

**Hat** (:354-394; ch3): one merged vertex-coloured `MeshLambertMaterial` mesh (524 triangles): brim radius 0.43
(wider than the head's 0.37), crown radius 0.15-0.19, height 0.21, band and seven shells. Position
(0, **0.425** snorkel / **0.44** scuba, 0.6), rotation (0.12, 0, 0.06): on top of the head as it lies prone, i.e. on
the **back of the crown** relative to the face. Built before the neck morph, and bent **rigidly** with the head
(`bend(..., rigid = true)`). Assumes the head's top is at y ~ 0.45 over z = 0.6. Toggle: `saved.look.hat` (main.js
:1137-1155, satchel.js:25-26), shown once `relics.hat` is held.

**Satchel**: **not on the 3D model at all.** `js/satchel.js` is a HUD/journal page (`createSatchel(hud, ...)`,
main.js:1359) with SVG art; pups.js:1159 flies collected things "to the penguin" at `P.pos`. The approved art's brown
cross-body satchel would be a new part; nothing depends on its absence.

**Trail** (fx.js:78-155, :222-232): up to 10 caught fish, each in a bubble, following a chain. The chain's anchor is
`P.pos - head * 1.0, y - 0.35` (fx.update is given `P.pos` and `P.head`), links 0.5 m apart. It assumes the tail end
is about 1 m behind the origin; it is not parented to the model.

**Other points main.js derives from `P.pos` and `P.head`, not from the model** (they assume the nose is ~1 m ahead):
catch test at `P.pos + head * 0.95` ("beak", :320); bubble ring leaves from `+ 1.1` (:450); scuba bubbles `+ 0.9`
(:638); dash bubbles `- 0.7` (:526); a spark at `+ 0.6, y + 0.7` (:541). A shorter body should keep these looking as
if they come from the face and the tail, or main.js's constants move with it.

## 6. Materials and shader masks

- `skinMaterial(key, maskGLSL)` (:122-146): `MeshStandardMaterial` (colour 0x33407a, roughness 0.52, emissive
  0x1a2350 x 0.62) with `onBeforeCompile`: passes object-space position and normal to the fragment shader and calls
  `vec2 pgMask(vec3 p, vec3 n)`; `.x` mixes the diffuse to white (0.985, 0.975, 0.94), `.y` to blush pink
  (1.0, 0.5, 0.62); the emissive is swapped on white and a blue fresnel rim (power 3, x 0.55) is added.
  `customProgramCacheKey = 'pg-skin-' + key`. Two instances: `'body'` and `'flipper'`.
- **`BODY_MASK`** (:148-156), signed distances in object space, mirrored in x: belly ellipsoid centre
  (0, -0.3, 0.04) radii (0.37, 0.43, 0.6); chin and throat ellipsoid (0, -0.1, 0.7) radii (0.27, 0.27, 0.3), smooth
  union 0.07; face = one sphere per eye at (+-0.125, 0.15, 0.85) radius 0.205, smooth union 0.035 (two lobes, so a
  dip of body colour comes down between the eyes); edge 0.005 wide; blush disc at (+-0.25, -0.07, 0.82) radius
  0.035-0.09, strength 0.8. Because it is evaluated on the **rest position**, the mask rides the neck morph correctly.
  The white is three separate patches blended (belly, throat, face): in the pictures it reads as a white face, a grey
  throat fold and a white belly, **not one continuous white** as approved.
- **`FLIPPER_MASK`** (:157-160): white on the underside (`-n.y` 0.5..0.72) away from the root (|x| 0.1..0.2), x 0.92.
- Plain `MeshStandardMaterial`s (`mat()`, roughness 0.5, small emissive "lift"): white 0xfbfaf3, orange 0xffa02e
  (feet; beak has its own vertex-coloured one), black 0x10131f (pupils, hose, regulator tip), pink, yellow, teal,
  grey (metalness 0.25), two transparent lenses. `MeshBasicMaterial`: eye highlights, lamp glow, mask glint
  (transparent 0.7, `renderOrder` 3). Hat: `MeshLambertMaterial`, vertex colours.
- **How the ink style treats them** (inkstyle.js:141-153, knobs :30-62): every Lambert/Phong/Standard material is
  wrapped once (its own `onBeforeCompile` is called first, its cache key gets `|ink`), giving three flat hemisphere
  bands, two per direct light, and hatching in the darkest band (the dotted belly shadow in the pictures). Basic
  materials are untouched. **Ink lines come only from depth**: silhouettes (relative depth step 0.03-0.08) and creases
  (surface turning 0.24-0.52 rad); line half-width 1.5 CSS px near, 0.75 far; ink is navy-black. So a colour boundary
  painted in the shader (belly, face) gets **no line**, and separate meshes resting on the skin (eyes, beak, mask) get
  one only where the depth really steps. The art's bold outline round the white face would have to come from geometry
  or be drawn in the skin shader. Transparent `depthWrite: false` materials (the lenses, the glint) are drawn after
  the ink pass: no lines through or around them.
- No textures anywhere; the body colour is a material colour plus the mask. **No colour options exist** (section 8).

## 7. Triangles, draw calls, memory (measured, `before/manifest.json`)

| Shown | Meshes drawn | Triangles | Vertices | Draw calls |
|---|---|---|---|---|
| No gear (the ghost) | 14 | 9,448 | 5,438 | 14 |
| Snorkel | 23 | 13,040 | 7,598 | 24 (the double-sided lens is drawn twice) |
| Snorkel + hat | 24 | 13,564 | 9,170 | 25 |
| Scuba | 34 | 18,280 | 10,649 | 35 |
| Scuba + hat | 35 | 18,804 | 12,221 | 36 |
| Built in memory (both outfits + hat, always) | 45 | 22,416 | | |

Body alone = 9,448: skin 3,312; beak 616; eyes 2,752 (4 x 520 + 4 x 168: the eye whites and pupils are full
20 x 14 spheres squashed flat); flippers 2 x 616; feet 2 x 768. Snorkel gear adds 3,592, scuba gear 8,832, hat 524.

- Every mesh is its own draw call and its own material instance group (about 15 materials); nothing is merged except
  each foot and the hat. There is room to **cut draw calls from 24-36 to under 10** by merging static parts.
- **Neck morph** (:396-443): every mesh not under a flipper or foot pivot (39 of 45) gets its geometry **cloned** and
  one morph target (position + normal) computed at build time in world space; `update` writes the weight to all 39
  each time it changes, and reads `necked[0]` (the list must not be empty). Morph targets also give each of those
  materials a morph shader variant.
- For scale (vfy/perf-rime.js measures whole frames): the penguin is a small part of a frame, but it is 24-36 of the
  frame's draw calls and is always on screen. On the reef a second instance exists for the ghost (drawn only while
  the ghost shows, 14 calls).
- In the ink pipeline the scene is drawn once into the off-screen target, then one full-screen pass; the lens and
  glint go in the "after" pass. No per-object outline pass.

## 8. Collision, camera, on-screen size, outfits

- **Collision**: a sphere of radius `TUNE.BODY_R = 0.55` at `P.pos` (= the model's origin, mid-torso), pushed out of
  rock and ice up to four times a frame (main.js:47, :595). Today the body is 0.43 wide but reaches 1.04 behind and
  1.22 ahead of that point, so head and tail already poke into rock. A rounder body (say 0.6-0.7 radius) would exceed
  0.55 sideways; BODY_R lives in main.js. The ghost uses 0.7.
- **Camera** (main.js:827-921): `PerspectiveCamera(62, ..., 0.15, 260)`, 78 degrees in portrait. Normal play: 5.0 m
  behind along the view (6.2 portrait) and 1.9 m up (2.3 portrait), looking at a point 4.5 m ahead and 1.5 up; the
  measured camera-to-diver gap is about 6.2 m. **So in normal play the player sees the penguin from behind and about
  20 degrees above: back, crown, flipper tops, tail and feet soles; never the face.** Fallback spots come as close as
  0.16 of the way; `viewClear` uses a 0.42 radius. Dash adds 5 degrees of fov.
  At the surface: 4.6 m behind (5.8 portrait), 1.3 above the water; **after 2.5 s still it swings 2.5 rad round to a
  front three-quarter view** at about 3.3 m (`before/game-reef-surface-front.png`): the one in-play beauty shot of the
  face. A leap is watched from the side. Title: orbit at 4.6 m. Riding the stallion (planned) shows back and side.
- **On-screen size** (from `before/game-*.png`, 1280 x 720): about 97 px per metre at the diver, so the body is
  ~85 px wide, the flipper span ~195 px, the hat ~80 px. On a phone in landscape (844 x 390) it is about 52 px per
  metre: body ~45 px wide. Face details smaller than about 0.04 m are under 2 px on a phone in normal play.
- **Outfits and colours**: two outfits, `snorkel` and `scuba` (title cards `index.html:82-93`, HUD chip, main.js
  `setOutfit` :189-196 and `pickOutfit` :1187-1193; the HUD icons in hud.js:140-143 draw the gear only, in the gear's
  colours: pink 0xff5fa2 mask, yellow 0xffd23f tank, teal 0x17c3b2 bands; catch bursts on swap use the same pink and
  yellow, main.js:196). Outfit changes air (30 s / 300 s) and cruise speed (6.5 / 6). The hat is the only cosmetic
  toggle (`saved.look = { hat }`). **There is no body-colour choice, no skin list, nothing in the save about the
  penguin's look besides the hat.** The skin is navy 0x33407a (0x2a3350 in scuba).
- Approximate colours sampled from the approved art (`stillsart/pudgy2/p01.jpg`): periwinkle #7282c0, white
  #f4f8f9, belly shadow (lilac-grey) #cac7dc, beak #fbb152, feet #fea040, eye #151716, satchel leather #5b3729 (its
  darker tone). Today's navy is far darker and more saturated than the periwinkle.

## 9. What a redesign has to decide (facts, not recommendations)

1. **Which way the face points.** Today: along +Z (the swim direction), so prone swimming looks right from the front
   and upright needs the 74 degree neck bend. The art: on the belly side of an egg, so upright (surface, saddle,
   title, cutscene match) needs no bend, and prone swimming would show the face only from below/ahead; in normal play
   the camera is behind and above either way and never sees the face. A face on the belly side makes the morph (39
   cloned geometries, the hat's rigid bend, `necked`) unnecessary; a compromise (face on the front-lower quadrant, a
   small tilt instead of a bend) is possible. `update`'s `tread` input and main.js's upright pitch stay as they are.
2. **Proportions against fixed numbers**: BODY_R 0.55, camera 0.42, beak point +0.95, trail anchor -1.0, lamp +0.9,
   saddle offset 0.56, ghost halo (1.1, 0.95, 1.7), fins on the foot pivots. All are in section 5 and 8.
3. **Refit list** if `HEAD`/`profile` change: mask a/b/cy (self-fits to `headFront`), strap (self-fits), snorkel tube
   and clip (hand-placed), tank height, hose, regulator (hides the beak today), headlamp housing, harness
   (self-fits), hat position and brim (0.43 against the head's width), `HAT_Y`, `BODY_MASK` ellipsoids (all in object
   space), blush, eye positions.
4. **story.js:390** recognises pupils by the colour 0x10131f and repaints every other mesh gold: a merged
   single-mesh penguin breaks the ghost's eyes unless the pupils stay a separate mesh (or story.js changes).
5. **Outlines**: the ink pass draws depth edges only (section 6); the art's line round the white face and the black
   eye ovals need geometry steps or shader-drawn lines.
6. **New parts in the art that do not exist**: three-feather tuft (and how it sits under the hat and mask strap),
   satchel + strap (and how it sits with the scuba harness and tank), big feet.

## 10. The pictures (`shots.js`)

`node /tmp/claude-0/s/926375762468/scratchpad/penguin-lab/shots.js <game copy> <output folder> [--only=studio|game]`

Studio pictures (800 x 800, deviceScaleFactor 1) import the copy's own `penguin.js` and `inkstyle.js`, light it as the
reef does and draw through the game's ink pass; game pictures (1280 x 720) are the real game with a seeded save.
Optional features are detected (`setSatchel()` or a `.satchel` object; `ride`/`seat`/`sit` are passed to `update`
with `tread: 1` for the seated pose) and anything that cannot be drawn is listed in `manifest.json` under `skipped`.
`manifest.json` also holds the counts in section 7 for the copy it was run on.

Before pictures, all in `/tmp/claude-0/s/926375762468/scratchpad/penguin-lab/before/`:

- Prone swimming: `swim-back.png` (the game's usual angle), `swim-side.png`, `swim-front.png`,
  `swim-threequarter.png`, `swim-top.png`, `swim-under.png`, `swim-dash.png`, `swim-charge.png`
- Treading upright: `tread-front.png`, `tread-side.png` (the crook neck), `tread-threequarter.png`, `tread-back.png`
- No gear: `plain-front.png`, `plain-side-straight.png` (upright with the neck not bent: the raw torpedo)
- Snorkel: `gear-snorkel.png`, `gear-snorkel-upright.png`
- Scuba: `gear-scuba.png`, `gear-scuba-back.png`, `gear-scuba-upright.png`
- Hat: `hat-swim.png`, `hat-swim-back.png`, `hat-upright.png`, `hat-scuba.png`
- Seated (as the stallion's notes seat today's model; the module has no seated pose): `seated-side.png`,
  `seated-threequarter.png`
- Satchel: **none** (`satchel-swim`, `satchel-upright` skipped: the model has no satchel)
- In the game: `game-title.png`, `game-reef.png` (snorkel), `game-rime.png` (scuba), `game-waterville.png` (snorkel +
  hat), each with a 480 x 360 cut-out round the diver at true size (`game-reef-crop.png`, `game-rime-crop.png`,
  `game-waterville-crop.png`), and at the reef's surface `game-reef-surface.png` (from behind) and
  `game-reef-surface-front.png` (after the idle swing round to the front)
- `_sheet1.jpg`, `_sheet2.jpg`, `_crops.jpg`: contact sheets made by hand for a quick look (not written by shots.js)
