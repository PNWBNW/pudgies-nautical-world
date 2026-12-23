# Ink style (coloring book): how to replay it onto another copy of the game

Everything lives in one new file, `js/inkstyle.js`. The rest is 21 one-line hooks in 8 files, each marked
`// ink:` so `grep -n "// ink:" js/*.js` lists them. With the ink off (`?ink=0`, for that page load only; it isn't saved, and an old saved setting is cleared)
every hook is a no-op and the game draws exactly as before. Line numbers below are from
`/home/user/pudgies-nautical-world`; match the anchor text, not the number.

## 1. Copy the new file

`js/inkstyle.js` (from this copy), unchanged. It needs three r170 at `../vendor/three.module.min.js`.

## 2. Hooks

### js/main.js (4)
- After `import { createTopside } from './surface.js';` (line 15) add:
  `import { createInk, INK_ON } from './inkstyle.js';   // ink: the hand-inked style (js/inkstyle.js; ?ink=0 turns it off for one page load)`
- Line 61: in `new THREE.WebGLRenderer({ canvas, antialias: true, ... })` change `antialias: true` to
  `antialias: !INK_ON` and end the line with `// ink: its own target does the antialiasing`.
- After `scene.add(penguin.root);` (line 80) add two lines:
  `penguin.root.userData.inkHero = true;   // ink: bold outline`
  `const inkStyle = createInk(renderer, scene, camera);   // ink: null when switched off`
- In the frame loop, replace `  renderer.render(scene, camera);` (line 965) with
  `  if (inkStyle) inkStyle.render(); else renderer.render(scene, camera);   // ink:`

### js/fish.js (1)
- After `const mesh = new THREE.InstancedMesh(geo, mat, cap);` (line 692) add
  `    mesh.userData.inkHero = true;   // ink: bold outline`

### js/portrait.js (4): the journal's portraits
Without these the portraits come out as pale ghosts (the ink ids land in their alpha) and squid portraits go
missing.
- After `import { ALL_SPECIES, SPECIES } from './fish.js';` add
  `import { inkPortrait, inkOutline, INK_ON } from './inkstyle.js';   // ink: flat light, and a line round the picture`
- After `mat.transparent = !!sp.clear; mat.depthWrite = true; mat.fog = false; ...` (line 64) add
  `    inkPortrait(src.material, mat);   // ink: (no ids in this canvas's alpha)`
- In `still()`, replace `      const data = canvas.toDataURL('image/png');` with
  ```
        let out = canvas;
        if (INK_ON) { out = document.createElement('canvas'); out.width = W; out.height = H; inkOutline(out.getContext('2d'), canvas, W, H, 3.5); }   // ink:
        const data = out.toDataURL('image/png');
  ```
- In `spin()`'s `frame`, replace `          ctx.drawImage(canvas, 0, 0);` with
  `          inkOutline(ctx, canvas, w, h, Math.max(2, w / 130));   // ink: (just drawImage with the ink off)`

### js/world.js (6)
After each of these lines add the hook shown (same indent):
- `const iceMat = addCaustics(... time, 0.4, 0.58);` (544) → `iceMat.userData.inkFlat = true;   // ink: faceted`
- `const rockMat = addCaustics(... time, 0.5, 0.07);` (674) → `rockMat.userData.inkFlat = true;   // ink: faceted`
- `const caveMat = addCaustics(... time, 0.5, 0.11);` (705) → `caveMat.userData.inkFlat = true;   // ink: faceted`
- `const caveWallMat = new THREE.MeshLambertMaterial({ color: 0xffffff, vertexColors: true });` (750) →
  `caveWallMat.userData.inkFlat = true;   // ink: faceted`
- `const stoneMat = new THREE.MeshLambertMaterial({ vertexColors: true });` (1003) →
  `stoneMat.userData.inkFlat = true;   // ink: faceted`
- `const moteMat = new THREE.MeshBasicMaterial({ color: 0xfff0b8 });` (1114) →
  `moteMat.userData.inkKind = 0;   // ink: a glow, never outlined`

### js/rime.js (3)
- `const iceMat = addCaustics(... time, 0.4, 0.34);` (806) → `iceMat.userData.inkFlat = true;   // ink: faceted`
- `const rockMat = addCaustics(... time, 0.5, 0.08);` (808) → `rockMat.userData.inkFlat = true;   // ink: faceted`
- the ice teeth, `const mat = addCaustics(... time, 0.3, 0.62);` (1000) → `mat.userData.inkFlat = true;   // ink: faceted`

### js/surface.js (2)
- After `import { clamp, lerp, damp, smoothstep, mulberry32 } from './util.js';` (line 7) add
  `import { inkFlatDepth } from './inkstyle.js';   // ink:`
- After the sea's ShaderMaterial is closed (`  });` at line 140, just before `const sea = new THREE.Mesh(seaGeo, seaMat);`) add
  `  inkFlatDepth(seaMat, 'vW');   // ink: the waves draw no ink lines of their own`

### js/airstops.js (1)
- After the `stops.forEach((s, i) => { ... lips.setMatrixAt(i, o.matrix); });` line (67) add
  `  lips.material.userData.inkKind = 0;   // ink: a glow, never outlined`

## 3. The tags, for anything new

- `userData.inkHero = true` on an Object3D: it and everything under it gets the bold contour (diver, fish).
- `material.userData.inkFlat = true`: faceted (hard planes), and the only kind that may show crease lines.
- `material.userData.inkKind = 0`: never inked (glows, motes). Transparent materials are never inked anyway.
- Two-sided vertex-coloured materials are treated as foliage (thin lines in a darker tone of their own colour).
- New meshes are patched as they turn up (every 30 frames); nothing else to call.

## 4. Check after replaying

1. `?ink=0`: pixels as the original game. `?ink=1`: outlines.
2. `node harness.js t4.js --mobile` → errors 0; `vfy/title.js` → no FAIL.
3. `rime/base.js` (with OUT set): its fingerprint equals the original game's (the ink adds no geometry).
4. `vfy/perf-reef.js`, `vfy/perf-rime.js`: within 600k triangles / 260 calls (ink adds 1 call, 1 triangle).
5. Open the journal: the portraits are solid, flat-lit, with a dark line round them; the squids are there.

## 5. Knobs

All in `INK` at the top of `inkstyle.js`; try them without editing via localStorage `inkKnobs` (JSON) or live via
`window.__ink.K`. `INK.half = false` if a phone struggles with the half-float target; `farK` / `fogLines` soften
far lines (the long ice-ceiling edge in the Rime); `leafK` turns the grass lines down.

## 6. Chapter two (this copy: the live game with js/pups.js, ch2story.js, clam.js, ch2state.js)

Style D's ink (`js/inkstyle.js`) was replayed here with the hooks above, plus D's one extra hook in `js/surface.js`:
`const flatMat = (far) => inkShaded(new THREE.ShaderMaterial({ ... }));` (the skyline bergs and hills get an id of the
faceted kind; `inkShaded` is imported beside `inkFlatDepth`). Chapter two's things are tagged as follows:

- `js/pups.js`, after `const group = new THREE.Group(); group.name = 'pups';`: `group.userData.inkHero = true;` (the pups
  and the treasures they carry: bold contour, folds, colour lines for the spots and belly; their glow sprites and Fizz's
  bubble clouds are see-through, so never inked).
- `js/clam.js`: `shellMat.userData.inkKind = 1;` (plain: the shell is two-sided and vertex-coloured, which would
  otherwise read as foliage), `markMat.userData.inkKind = 1;` (the carved mark on the lid), each socket ring
  `ring.material.userData.inkKind = 0;` (they glow when lit), the clam's treasures and the key `userData.inkHero = true`
  (as when a pup carries them; the key's halo is a see-through sprite).
- `js/ch2story.js`: the carvings' groups (cut words and the wall lantern, which fade in see-through) get
  `inkKind = 0` on every material; the crowned berg's jewels and their glow `inkKind = 0`.
- The crowned berg itself is part of the Rime's ice (`iceMat`, faceted) and its peaks above the water are `flatMat`
  scenery, so both are already inked.

One change to `js/inkstyle.js` itself: three gives every texture, material and object a uuid from `Math.random`, so
building the ink's target and pass used to take 20 numbers from the game's random stream and a seeded run played out
differently with the ink on (other fish, other pup play). `createInk` now builds its own objects inside `ownRandom()`,
which lends Math.random a private sequence for the duration; with the ink on, the game's random numbers are the same
as with it off.

Review fixes (2026-12-16): the contour round the diver and the fish now thins as the square of distance past
about 3 m (it was 1/z, with a floor of 1.2 part widths; now 1.0), so a seal pup a few metres off keeps the ringed
spots on its back instead of losing them under its outline, and small far fish are less all-ink. The penguin, at
the camera's distance, is unchanged. The journal's still portraits get a 6 px outline (was 3.5: about 1 CSS px on
a phone page, now about 2).

## 7. E2 replaces D (2026-12-17)

`js/inkstyle.js` is now style E2 (/home/user/style-e2: A's screen-space depth ink, made cheap), which replaces D's
object-id outlines. What changes for the hooks above:

- Kept and used: the main.js four, `inkFlat` (faceted), `inkKind = 0` (now: drawn after the ink, over it, so glows,
  motes, the air stops' lips, the clam's socket rings, the carvings and the jewels never get lines through them),
  `inkFlatDepth` on the sea. Anything see-through that does not write depth (glows, bubbles, shafts, beams,
  sprites) is drawn after the ink without a tag.
- New, two lines: `floorMat.userData.inkSoft` in world.js (both reef floors) and rime.js (the Rime floor, which is
  chapter two's floor too): the sand draws no crease dashes of its own, only where something meets it.
- Still in the files, ignored by E2 (harmless; D used them): `inkHero` (no bold hero contour: lines are A's thin
  width), `inkKind = 1` on the clam shell and mark.
- Kept as stubs in inkstyle.js so the imports still link: `inkPortrait` (no-op: the portrait's material already
  carries the toon patch), `inkOutline` (D's thin 2D outline round the journal pictures, unchanged), `inkShaded`
  (identity: the skyline is inked by the depth pass).
- One graft from E1: the pass skips its 13 depth taps where a line would be under 4% visible (was 1%).

Knobs: `INK` at the top of inkstyle.js; localStorage `inkKnobs` (JSON) overrides, e.g. `{"msaa":4}` for smoother
edges on a device that can afford it. `?ink=0` is the plain game.
