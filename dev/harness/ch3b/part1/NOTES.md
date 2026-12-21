# Chapter 3, part 1: Stills (the cutscene player and the Blubber Bay cutscene)

Build copy: `/home/user/ch3-build`. Baseline of the regression set (untouched copy): `ch3b/baseline/`.

## What was built
- **`js/stills.js`** (new): `createStills({ root })` -> `{ play(panels, { skippable, reducedMotion, onGrant(i), onDone(), onCue(name, i), label }) -> Promise<{done}|{stopped}>, stop(), playing, index, tap(), skip() }`, as the brief's API.
  - Own overlay `#stills` (z-index 60, above the rotate prompt; `role="dialog"`, `aria-modal`, an `aria-live` region reading each panel's label, words and the note) and own CSS (injected once, `#stills-css`).
  - Stage 1600 x 800, cover-fitted to a sideways screen (contain when the screen is upright); every layer overhangs 80/40 so pans and parallax never show an edge; the stage clips.
  - Each SVG layer becomes one `<img>` (data: URL, cached) once; the next panel is built and `decode()`d while the current one plays. Motion is only CSS transform and opacity (Web Animations, `will-change`): camera push/pan, per-layer parallax (`p`), per-layer action (`fx` keyframes), idle loops (breathe, sway, bob, shimmer, snow, motes, glint, pulse, tremble, tap). No SVG filters, no blur.
  - Wipes, all transform/opacity: **brush** (the new picture's window slides in while its content counter-slides, a ragged ink edge leading), **down** (same, vertical), **iris** (a dark ring image scales closed on the old panel, then open on the new), **page** (old page folds away, 2D scaleX/skew: the 3D turn dropped frames), **fade**. A first version used clip-path wipes; they cost a paint per frame and dropped frames, so they were replaced.
  - Speech bubbles pop one at a time (scale bounce), stacked per speaker in a column anchored on the speaker, inside the camera so they stay on their speaker; a column that would run off the top drops its oldest bubble, and is slid back in from the sides. Narration in a caption bar along the bottom. A small arrow shows once every word is out.
  - Tap anywhere (pointerdown), or Space / Enter / Right: a tap while words are still popping finishes the panel (all words out, actions finished); the next tap advances; taps < 250 ms apart count once. Keys are taken in the capture phase and never reach the game's listeners. Skip (top right, 76 x 46 px, safe-area aware) only when `skippable`; Esc too. Skip jumps to the grant panel (if not reached), shows it ~2.6 s, then ends; after the grant it ends at once.
  - `onGrant(i)` fires once, the moment the grant panel shows; `onDone()` once, at the end. `stop()` takes it down silently (no grant, no done). The player stores nothing.
  - Reduced motion (`prefers-reduced-motion`, or `reducedMotion: true`): cross-fades only; no camera, parallax, idle loops, bounce or ink edges; each layer shows where its action ends (the key turned, the note open, the trade together); words fade in.
  - `devPlay(name, { skippable })`: the dev entry's player; holds the WebGL loop still while it plays (sets `G.journal`, the journal's existing "stand still" flag, and restores it with a redraw), records to `window.__stills`.
- **`js/blubberbay.js`** (new): `BLUBBER_BAY`, the 16 panels of the doc's shot list, original placeholder SVG in the ink style (thin dark outlines, flat fills, hard-banded gradients, one highlight). A small drawing kit: penguins (player with satchel; Brinewick with brows, scarf, pipe; Tom Finley with gold tooth, eye patch, boots, bandana and a big feathered hat), the battered hat with its band of tiny shells, the Shardbearer's mark (same shape as clam.js), the key with the mark on its bow, the harbour lamp, houses, boats, the Lamp House with the carved mark, the general store, the seahorse saddle and bridle, snow/motes, sparkles. The compass is `TREASURE_SVG.compass` from treasures.js (its needle stripped where the needle moves on its own layer). Words are the shot list's, verbatim (long lines split at sentence ends into two bubbles); panel 8's note writes itself in, line by line ("Note to self: / trade Tom Finley the compass. / Don't forget this time. / — X"). Panel 13 has `grant: true`. 2 to 4 layers per panel; 125 KB of SVG in all (196 KB as data: URLs).
- **`js/main.js`**: one `// ch3:` hunk at the end, the dev entry: `?stills=blubber` (and `&skip=1`) plays the scene over the title. Without the parameter nothing loads (tested).

## Files touched
- new `js/stills.js`, new `js/blubberbay.js`; `js/main.js` +7 lines at the end (the dev entry). Nothing else.

## How to test
`cd /tmp/claude-0/s/926375762468/scratchpad && GAME_ROOT=/home/user/ch3-build node harness.js ch3b/part1/<scenario>`
- `stills-play.js --mobile` (sideways 844 x 390, real touch taps): no Skip on a first view, Esc ignored; each panel's caption / bubbles; a tap while words pop finishes without advancing; two taps 100 ms apart advance once; grant once as panel 13 shows; onDone once after the last tap; `stop()` before 13 gives neither; localStorage + sessionStorage byte-identical, no IndexedDB; a normal load never fetches stills.js / blubberbay.js. Log: `play.txt`.
- `stills-skip.js`: Skip shown when skippable, 44 px+ top right; Space, Enter, Right advance and never reach the game's key listeners; Skip -> panel 13 + grant, then ends by itself; Esc the same; Skip after the grant ends at once without a second grant; Enter on the focused Skip button skips; the dev entry `?stills=blubber&skip=1` (game held still, then running again, nothing stored). Log: `skip.txt`.
- `stills-reduced.js`: reduced motion -> only opacity animates, nothing loops, camera still, no ink edges or iris rings, grant and end once; control run with motion on sees transforms, idle loops, the transform brush wipe. Log: `reduced.txt`.
- `stills-perf.js --mobile`: sideways 844 x 390, after the title settles, the whole scene tapped through with a rAF recorder: **mean 59.2 fps, p50 16.7 ms, p95 16.8 ms, 0.6% of frames over 25 ms**; the only long tasks during the play are the two at its very start (module load + first decode, behind the black overlay, before panel 1 shows). Static: 16 panels, 2-4 layers each, each layer one `<img>`, only panel 13 grants, 125 KB art, no filter/blur anywhere. Log: `perf.txt`.
- `shots.js` (DPR 1; `SIZE=750x342 TAG=iphone13-land` for iPhone 13 landscape; `CALM=1`): `shots/844x390-pNN.png`, `shots/iphone13-land-pNN.png`, `shots/calm-p04|07|13.png`; contact sheets `contact.png`, `contact-iphone13.png`. `wipeshots.js`: mid-wipe frames `shots/wipe-*.png`, sheet `wipes.png`.
- Regression set (`regress/`, compare `ch3b/baseline/`): t4 --mobile, vfy/title (26/26), vfy/unlock, ch2/full --mobile STRICT=1, ch2/resume, ch2merge/replay/replay (69/0), vfy/perf-reef, vfy/perf-rime: all pass, zero page errors. Perf numbers move run to run by a few % (fish are random) in both directions: reef worst 551k tri / 232 calls (baseline 543k / 236), Rime worst 442k / 184 (baseline 438k / 183); no chapter-3 code loads on either map.

## Known gaps
- Headless Chrome measures with software compositing; the 60 fps figure is from that (it should be easier on a phone GPU), not from a real phone.
- Placeholder art: Tom's boot-on-barrel is a long navy "leg"; the hat's shells are simple; the note's handwriting font falls back to whatever cursive the device has (headless Linux shows a serif italic). Speech-bubble tails point down-left/right only.
- Words split into two bubbles where the doc's line has two sentences; nothing reworded. Narration has no pronouns but "He" for PNW.X, as the doc.
- No sound (the player has an `onCue(name, i)` hook; panels 4 and 10 carry `cue: 'click' | 'page'` for part 3 / audio to use).
- The real wiring (Dive in on Waterville, `audio.start()`, `goLandscape()`, `G.mode = 'cutscene'` with `frame()` returning early, the grant and `seenOpening` saves) is part 3; `devPlay` stands the game still with the journal's flag instead.
- Skip shows panel 13 for ~2.6 s and ignores taps meanwhile (so a tap can't double-end); a tap there doesn't shorten it.
- The two ~200 ms long tasks at the very start of a play (module evaluation + first SVG decodes) happen on the black overlay before panel 1; part 3 could import stills.js / blubberbay.js while the title is idle to hide them.

## Fixes after verify1 (fix1/)
- **Click-through on the ending tap (fixed).** A tap ends the scene on `pointerdown`; the overlay used to be hidden at
  once, so the browser's `click` from the same touch landed on the title's map card (stored `deep-breath-map`, reloaded).
  Now, when a pointer ended it, `teardown()` calls `release()`: `#stills` stays in place, see-through and empty
  (`.st-gone`), with a capture-phase `click` listener on window that eats that one click; it goes on the click, 450 ms
  after `pointerup`/`pointercancel`, or after 2.5 s at most (a long press). onDone/the promise still fire at once. Keys,
  `tap()` from code and Skip end without the catcher (no click follows them). Test: `fix1/tapend.js --mobile` (a real
  touch tap and a mouse click on the last panel right over the reef card: nothing clicked, no reload, storage
  byte-identical, overlay gone and the card reachable after, game released). `verify1/clickthrough.js` passes.
- **Stale overlays (fixed).** The overlay is now built by `play()` and removed from the page at the end (`drop()`), and
  the player has `destroy()`; `devPlay` destroys the previous player before making a new one, and only the newest play
  releases `G.journal`. `verify1/skip.js`: one `#stills` at most (14/14).
- **Bubbles off screen (fixed).** `keepInView` now measures in stage units against the camera's end pose and its start
  pose (the bubbles ride in the camera), with a 10 px margin, drops the oldest bubble if the column would rise above the
  top, and shifts the column sideways to fit both poses (the end pose wins if both can't fit). `fit()` re-runs it for
  every column on resize. `verify1/layout2.js` (568x320 included) and `verify1/layout.js` (resize mid-panel): all pass.
- **Placeholder art (superseded).** While this fix ran, the art was replaced by painted panels
  (`assets/stills/blubber/pNN.webp`, `L.src` layers, by another pass), so the SVG panels 5/9/10/14 the verifier
  flagged are gone; the bubble anchors on the painted panels belong to that pass.
- **warm.js behind the dev entry (no change, as the verifier says).** Part 3 must check `G.mode = 'cutscene'` stops
  warm.js's title-time draws.

## Fixes after verify2 (fix2/)
Files: `js/stills.js`, `js/blubberbay.js`, `assets/stills/blubber/*.webp` (39 files, made by `fix2/art/build.py`). Nothing else.

- **Words thrown away (fixed).** Root cause: `keepInView()` dropped the oldest bubble (which carried the name) whenever a
  column standing on its speaker rose above the top. Now (a) speech columns can hang *beside* the speaker (`dir: 'down'`,
  the top bubble has a side tail pointing at the speaker, the bubbles read downward), and the panels' anchors were moved
  to free space (2: right of Brinewick, above his pipe; 10: left of Tom; 11: over the shop front, above your head;
  12: over the shelves; 14: standing on Tom's hat, in the sky); (b) `keepInView` never drops a word unless a column
  would have to shrink below 60%: it slides the column (both camera poses), then shrinks it; a column standing on its
  speaker shrinks to the room above them before sliding down over them; (c) the name is always on the top bubble, and
  moves to the next one in the last-resort drop. Test: `fix2/words-sizes.js` (all 5 speech panels at 844x390, 926x428,
  667x375, 568x320, 1280x720, 1920x1080, 390x844 upright, and reduced motion: every doc word, the name on top, every
  bubble on screen after the camera's whole move): 40/40. `verify2/scene.js` words checks: all pass; `sizes-oldsave.js`:
  `2b/1name` on every panel at every size (`fix2/sizes.txt`).
- **No parallax / single layers / no shot-list motion (fixed).** Each painted panel is now 2 to 4 layers (14 of 16 with a
  `par` vector; 13 is the split slide, 15's push is too short to count at 2.5 s): back plate + cut-outs + SVG layers.
  Motion per the shot list: 1 lamp comes on and glows; 2 Brinewick breathes, lamp glow pulses; 3 the key (same mark)
  rises in beside the door's mark as the camera reaches it; 4 the key's bow turns (to edge-on), dust puffs at the click;
  5 the hat sways on its peg, the light shaft pulses; 6 the brim rocks; 7 the folded note lifts out of the band and
  unfolds onto the table; 8 the table drifts under the still note while it writes itself; 9 you breathe, the needle
  trembles; 10 Tom breathes, boots tap, gold tooth glints; 11 the needle swings and settles, both breathe; 12 the saddle
  and bridle swing, the bit sparkles; 13 the two halves slide together, sparkles; 14 waves roll, pier and Tom vs you at
  different depths; 15 pop-zoom bounce, a glint on the brim, breathing; 16 you dive in, bob, bubbles rise. Player
  additions: `box` (a picture placed in the layer box), `fxOrigin`, `fxIdle` (a loop on the whole layer, so an overlay can
  breathe with its character), `act` (a one-shot on the picture), idles `rock`, `rise`, `fall`; reduced motion shows each
  `act`/`fx` end state still and runs no loops (`calm-skip.js` 12/12). `scene.js`: layers 2-4 PASS, parallax 14/16 PASS,
  actions 11 PASS.
- **Art over budget (fixed).** 348 KB of WebP + 19 KB blubberbay.js = 367 KB fetched (<400). The cut-outs' places in the
  back plates are filled from their surroundings (push-pull fill, or the door's own grain for the key's bow) so parallax
  never shows a double. Back plates at 0.64 scale, q34; cut-outs q40, alpha q50.
- **Blank panels on a slow connection (fixed).** `play()` starts every picture downloading (`warm`), builds and decodes
  panels 0-2, and shows panel 1 only once its pictures are decoded; each panel prepares the next two; an advance (tap,
  key, Skip) onto a panel that isn't ready waits with a small loading mark (three dots, after 250 ms) and ignores taps
  meanwhile. New export `preload(panels, { decode = 2 })` for part 3 to call while the title is idle. `verify2/slownet.js`:
  `panel 1 shown, picture loaded? [true,true]`, `after quick taps index 2 picture loaded? [true,true,true]`.
- **Ink look / provenance (documented; needs Joshua).** The 16 painted pictures were **AI-generated**: each source JPEG
  (`scratchpad/stillsart/pNN.jpg`) carries IPTC `DigitalSourceType = trainedAlgorithmicMedia` and `photoshop:Credit = "Made
  with Google AI"`. They came in from outside this part (another pass, 23:50 on 2026-12-19; p14 and p16 were replaced
  again at 00:47 on 2026-12-20, after the note that the player is a full-size penguin). Who prompted them and on what
  terms isn't recorded here. They are painterly (soft gradients, glows), not the doc's flat ink (thin outlines, flat
  fills, hard bands), and the style sits close to a commercial penguin brand. Joshua needs to sign off the painted style
  (and the AI source under "original art only"), or ask for flat ink SVG again; the old SVG version is kept in
  `scratchpad/stillsart/blubberbay.svg-version.js`. Not changed by me: the decision is his.
- **Canon drift (fixed where it could be painted over).** The Shardbearer's mark (clam.js `SHARD_PTS` / `drawMark2D`: ring,
  jagged shard, three rays) is drawn by the art build over the carved diamond on the Lamp House (3) and on the key's bow
  (4, and the key in 3); Brinewick has a pipe in his pointing flipper, aimed at the lamp (2); the cut-off "GENE..." sign
  (12) is filled out. Brinewick still leans on a cane with the other flipper (as painted).
- **Start-up jank (mitigated, part 3 to finish).** Panel 1 now only shows after its pictures decode (the module load and
  decodes happen behind the black overlay), and `preload()` exists for the title's idle time. Headless: the title itself
  runs ~150 ms software-WebGL frames until the scene stops it (`idle-title long tasks` in `fix2/perf-settled` output), so
  the first ~1 s of panel 1 still shows long tasks there; steady state 58.8 fps, 0.32% frames > 25 ms. Real phone still
  untested.
- **Snow** was a 220x80 tile repeating every 80 px, which drew visible dotted columns; now a 300x440 tile falling one tile
  per 15 s.

How to rebuild the art: put new pictures in `scratchpad/stillsart/pNN.jpg` and run `python3 fix2/art/build.py` (it
rewrites `assets/stills/blubber/` and the `CUTS` table in blubberbay.js; polygons are in source pixels: if a picture is
replaced, its polygons must be redrawn, `fix2/art/check.py` draws them over the pictures to `polys.png`). The source
JPEGs live only in the scratchpad: copy them somewhere durable before this session ends.

Tests (fix2/): `scene.js --mobile` 62/63 (the one FAIL is the headless WebGL "GPU stall due to ReadPixels" driver warning,
present before any stills code runs, in verify2's own run too); `words-sizes.js` 40/40; `slownet.js` as above;
`calm-skip.js --mobile` 12/12; `perf-settled.js --mobile` 58.8 fps. Regression (`fix2/regress/`): t4 --mobile, vfy/title
26/26, vfy/unlock, ch2/full --mobile STRICT=1 ALL PASS, ch2/resume ALL PASS, ch2merge replay 69/0, perf-reef worst 523k
tri / 236 calls, perf-rime worst 431k / 181: all pass, zero page errors. Shots: `fix2/shots/`, contact sheet `fix2/sheet.png`.
