# Chapter 3 build brief (parts 1 to 3)

Architect's brief for the implementers of **part 1 (Stills)**, **part 2 (Waterville, swimmable, no story)** and
**part 3 (Saves, relics and the trade)**. Design: `/home/user/pudgies-nautical-world/docs/CHAPTER3.md` (read "Build
notes", "What gets saved", "Replay chapter three", "The cutscenes", "The Waterville map"). Arc: `STORY_ARC.md`.
Edit only `/home/user/ch3-build` (identical to `/home/user/deep-dive` as of this brief). Tests and shots go in
`/tmp/claude-0/s/926375762468/scratchpad/ch3b/<part1|part2|part3>/`. If reality differs from this brief, adapt and say so
in your report.

## 0. Order and ownership
Build **in order 1, 2, 3**; each starts once the previous part's tests pass (the doc's rule). Every hunk you add to a
file you don't own is small and marked `// ch3:` (the code's habit: `// ch2:`, `// replay:`, `// hfix:`, `// ink:`).
Before the first edit, part 1 runs the regression set (section 8) against the untouched copy into `ch3b/baseline/`.

| Part | Owns (new files) | Touches (small `// ch3:` hunks) |
|---|---|---|
| 1 | `js/stills.js` (player), `js/blubberbay.js` (the 16 panels: SVG layer strings + words) | nothing else; tested by dynamic `import('/js/stills.js')` from a scenario on any map |
| 2 | `js/waterville.js` (map), `js/chapter3.js` (glue skeleton) | `world.js`, `fish.js`, `hud.js`, `surface.js`, `airstops.js`, `main.js` (map plumbing), `index.html`, `style.css` |
| 3 | `js/ch3state.js`, `js/satchel.js` | `chapter3.js`, `ch2state.js`, `ch2story.js` (kept row), `penguin.js` (hat), `main.js` (saves, replay, opening), `index.html` (hat toggle, replay 3), `style.css` |

Later parts (4 to 10) will add `js/ch3story.js` (talk cards, '?', rules board), `js/talk.js` (speech marks, BUBBLE
context word), `js/stallion.js`, `js/derby.js`, `js/snails.js`. `chapter3.js` loads them like `chapter2.js` loads its
parts (`PART_FILES` + top-level `await` only when `MAP_ID === 'waterville'`; a missing file or export = that part off,
the rest playable). Never import chapter 3 code on the reef or the Rime Coast (no top-level cost there).

## 1. How maps are chosen and loaded today, and where Waterville plugs in
- `world.js`: `MAP_KEY='deep-breath-map'`, `SAVE_KEY='deep-breath-v1'`, `MAPS=['reef','rime']`, `MAP_ID` decided once at
  load (`m==='rime' ? (savedChapterOne() ? 'rime' : 'reef') : 'reef'`). Every map-specific export is a `RIME ? … : reef`
  ternary (`WORLD`, `ZONES`, `floorDepth`, `FLOOR_SHEET`, `waterColor`, `createWorld`). `zoneAt` is hard-coded 15/45/75.
- Changing map = `switchMap(id)` / `leave(map)` in main.js: write `MAP_KEY`, `location.replace` (full reload onto that
  map's title). The title's map cards are `.map-card[data-map]` in index.html; `refreshMaps()` sets locked/sel/done and
  subtitles; `setupMaps()` handles clicks, the title `.lede`, the stale-locked-map fix and the `storage` listener.
- **Part 2 changes** (keep every reef/rime expression evaluating exactly as now):
  - world.js: `MAPS=['reef','rime','waterville']`; `chapterTwoOpen(s) = chapterOneOpen(s) && (s.ch2?.done===true ||
    !!s.completed?.ch2)`; `savedChapterTwo()`; `MAP_ID` adds `m==='waterville' ? (savedChapterTwo() ? 'waterville' :
    'reef')`. Add `const WV = MAP_ID==='waterville'` and extend each ternary (`RIME ? … : WV ? … : reef`).
    `zoneAt`: keep the reef formula; on Waterville use its own `WV_ZONES` (Sunny shallows 0, Ranch reef 6, Blue edge 15),
    so `zoneAt` returns 0..2 there. `createWorld`: `if (WV) return createWatervilleWorld(scene)`.
  - js/waterville.js mirrors rime.js's exports: `WV_WORLD {radius, shallowDepth, maxDepth: 24, west, east, north, south}`,
    `WV_ZONES`, `WV_SHEET`, `wvFloorDepth`, `wvWaterColor`, `createWatervilleWorld(scene)` returning **the same object
    shape as rime.js** (mapId, landmarks, spawn, underside {surface, dome}, update, time, kelpSpots, colliders, vents,
    group, caves:[], solids, reef, systems:[], shells, shellSystem, forests, habitats, seeps, kelpAround, inCave()=>null,
    surfaceAt (0, or the Wet Barn air pocket's y), caveDark 0, deepInCave false, isSolid, solidDist, shade, edge,
    edgeToast, wayOut (null except under the Wet Barn roof), triangles, groundTop). main.js reads all of these.
  - `landmarks` for later parts (positions only, built now): `spawn` (SW reef edge ~120 m from the islands, at the
    surface, yaw toward the windmill), `marlow {x,z,r}`, `pier {x,z, board}`, `wetBarn {x,y,z, pocket:{x,y,z,r}, stall}`,
    `saddleKey {x,z,r, porch, tank}`, `corrals:[{id:1..3,x,z,r}]`, `weeds:[{id:'A'..'C', x,z,w,h,yaw}]` with
    `world.weedDensity(x,z)` (baked grid, 0..1, no ray casts), `flats:[{id,x,z,r}]`, `snailSpots:[8]`, `blueDip`,
    `derby: {arch, course:[points], buoys}`, `airStops`. Story spots all ≤ 6 m; the Blue Dip 24 m.
  - main.js: `SHELL_FIELDS = { reef:'shellIds', rime:'rimeShellIds', waterville:'watervilleShellIds' }`,
    `SHELL_FIELD = SHELL_FIELDS[MAP_ID]`; the journal-reset loop uses it. Chapter lookup at line ~1246:
    `const CHAPTER_OF = { reef: createStory, rime: createChapter2, waterville: createChapter3 }`. `G.chapterTwo` next to
    `G.chapterOne` (load, save, storage listener). `refreshMaps`: a lock table `{ rime: G.chapterOne, waterville:
    G.chapterTwo }`; Waterville subtitle "Finish chapter two to unlock" / "Chapter three" / "Chapter three complete";
    done check `completed.ch3`. Locked-card click = the `nope` shake, as Rime. Stale-locked fix: on the reef, any stored
    map that is locked is rewritten to 'reef'. Title lede on Waterville (proposed): "**Waterville.** Warm water, rolling
    shores, and cowboys who look after their seahorses."
  - index.html: a third `.map-card data-map="waterville"` (icon: original SVG, windmill over a wave); `.maps` grid to 3
    columns (check 844x390, 844x300 and iPhone 13 landscape; subtitles may wrap, nothing may clip).
  - fish.js `MAP_NAME.waterville='Waterville'`; hud.js `JMAPS` row, `MAP_ICON.waterville`, `SECS.waterville` (sections
    by `sp.sec`, like the Rime: generalise the `sp.map==='rime'` tests to "not reef"), CSS colours for the new section
    ids. surface.js `LOOK.waterville` (golden horizon, high blue zenith, low warm sun) and its islands (low-poly, one
    merged vertex-coloured mesh, hidden underwater with the rest of topside). airstops.js `AIR_STOPS.waterville` (Weed
    spring, Dip spring). `createTopside`/`createAirStops` already take `MAP_ID`.
  - `js/chapter3.js` skeleton (createChapter3 with chapter2.js's face): `load(s)/saveState()` pass the reef story
    through untouched; `restart()`; `loadSave/writeSave` no-ops until part 3; `begin/update/onCatch/onRing/end/hold/
    onDash/say`; `chapter: 3`; `done:false`, `target` far away, `ghost {on:false}`; `ch3Subtitle(saved)`.

## 2. Unlock, replay and reset (part 3, main.js)
- Unlock: `completed.ch2` (or `ch2.done`). Stays open during a chapter 2 replay (ch2 deleted, completed.ch2 kept).
- `markCompleted`: `if (s.ch3 && typeof s.ch3==='object' && s.ch3.done) c.ch3 = true;` guard `if (c.ch1||c.ch2||c.ch3)`.
- `CHAPTERS[3] = { map:'waterville', key:'ch3', label:'Replay chapter three', confirm:'Tap again to replay chapter
  three: its story, your stallion and Waterville\'s fish start over (the hat, saddle and ribbon stay)' }`.
  `chapterStates()[3]`: done `!!c.ch3`; started `chapterTwoOpen(s) && (!!c.ch3 || !!s.ranch || (c3 && (c3.seenOpening ||
  c3.traded || c3.step!=='arrive' || c3.done)))`. `refreshReplays`: `here = { reef:'1', rime:'2', waterville:'3' }[MAP_ID]`;
  `#replays` shows if any of 1..3 started; add a `data-ch="3"` button to `#replays` in index.html.
- `replayChapter(3)`: after `snapshot()`, clear Waterville species' counts/records/firstDepth/seen (the existing loop
  does it by `sp.map`), `delete s.ch3; delete s.ranch;` keep `look`, `relics`, `ch3paid`, `watervilleShellIds`, shells,
  bait, points, `completed`. The compass comes back because `traded` lived in `ch3`. Then `leave('waterville')`.
- "Start the journal over": delete every `SHELL_FIELDS` field, `ch3`, `ranch`, `look` and also `ch3paid` (adaptation:
  the reset zeroes `G.shells` and brings every sea-floor shell back, so snail pay should come back too; flag it in the
  report). Off the reef (`MAP_ID !== 'reef'`) it `leave('reef')`. Armed text: "Tap again to clear every fish, all points
  and every chapter".
- `leave()` already calls `story.end?.()`; chapter3.js's `end()` hides its DOM (stills overlay, pips, cards).

## 3. Save shape and load/migration rules (part 3)
Inside `deep-breath-v1`, exactly as the doc's "What gets saved":
```
ch3:     { step:'arrive', seenOpening:false, traded:false, talked:[], grapes:0, trust:0, snailsCarried:[],
           mended:0, helpedAbe:null, derbyWon:false, tries:0, done:false }      // Replay: delete
ranch:   { stallion:null|{name,coat,energy}, snailsGiven:[], wandererFound:false, best:{}, tiers:[] }  // Replay: delete
ch3paid: { snails:[], wanderer:false }   // never reset by Replay
look:    { hat:true }                    // only written once the Hat toggle is used (absent = hat on)
relics:  { ...ch2's, hat, saddle, bridle, ribbon }
completed: { ch1, ch2, ch3 }   watervilleShellIds: [...]
```
- `js/ch3state.js` copies `ch2state.js`'s pattern: `fresh()`, `load(saved)` sanitising every field (unknown step ->
  'arrive', arrays uniq + filtered to known ids, numbers clamped: grapes 0..6, trust 0..1, mended 0..5), `write(saved)`,
  `on/emit('change')` -> `hooks.save()` only while active, plus `grantTrade()` (sets `traded`, relics hat/saddle/bridle,
  emits change) and `seeOpening()`. `STEPS = ['arrive','grapes','catch','tame','rideback','care','mend','derby','done']`.
- **Write only what you own, never reorder.** `write()` sets `saved.ch3` (always, on Waterville), `saved.ranch` only
  if present or changed, `saved.ch3paid` only once something was paid, `saved.look` only after a toggle. Relics: only
  when something new is granted, as a **new object** `{ ...saved.relics, hat:true, … }` adding only missing keys (the
  snapshot's `s.relics` is the same object as `saved.relics`: never mutate it in place). A replay's re-grant of things
  already held leaves `relics` byte-identical.
- **ch2state.js must pass unknown relics through** (doc, Code notes): in `load` keep `extra = {}` of every key in
  `saved.relics` that is not `[...OBJECTS,'key']`, verbatim; `write` = `{ ...relics, ...extra }`. An old save (no extra)
  writes exactly what it wrote before. `relics.compass` stays forced true when the key was taken; "traded" is only
  `ch3.traded`.
- Old saves: no `ch3`/`ranch`/`look`/`ch3paid` -> fresh defaults, nothing written to reef/rime saves except what the
  game already writes. New species add `counts/records/firstDepth/seen` keys with 0 on the next save (as when the Rime
  came); every existing key keeps its value and format. Stallion energy is saved but reset to 1 each dive.

## 4. The opening cutscene and the trade (parts 1 and 3)
- `stills.js` API (part 1): `createStills({ root = document.body })` -> `play(panels, { skippable, reducedMotion,
  onGrant(i), onDone() }) -> Promise`, `stop()`, `playing`. `blubberbay.js` exports `BLUBBER_BAY` (16 panels; panel 13
  has `grant: true`). The player never touches localStorage or the game; it only calls back. It builds its own
  overlay (`#stills`, above everything, `role="dialog"`, `aria-live` captions) and its own CSS (injected, as ch2story does).
- Rendering (doc "Stills"): each SVG layer becomes one `<img>` (data: URL) once; motion only by CSS transform/opacity
  with `will-change`; no SVG filters, no blur; 2 to 4 layers per panel; decode the next panel ahead. Wipes: brush, iris,
  page turn (clip-path or masked transform). Bubbles pop one at a time; a tap while they are still popping finishes the
  panel, the next tap advances (ignore taps < 250 ms apart). Keys: Space/Enter/Right advance, Esc = Skip when allowed.
  Skip top-right, 44 px+ target, only when `skippable`; Skip jumps to panel 13 (grant) then ends. Reduced motion:
  cross-fades only, no pan/zoom/parallax/bounce/idle sway. Sized for a phone held sideways; under 400 KB total art.
- Words: the doc's shot list, verbatim. PNW.X is "he" (the doc); Ma Hattie and Sunny "she"; anyone else unnamed in the
  doc (Dusty, Hollis, Jinx, Tom only "Tom") is they/them in narration. Original art in the ink look (thin dark outlines,
  flat fills, hard-banded shading; `treasures.js` is the house style for flat art); Tom: gold tooth, eye patch, boots,
  big hat. The compass drawn as in treasures.js.
- Wiring (part 3, main.js `#start` handler): on Waterville, if `!ch3.seenOpening`: `audio.start(); goLandscape();
  G.mode='cutscene'`, hide `#title`, `input.state.enabled=false`; import stills lazily; `play(BLUBBER_BAY, {
  skippable: !!relics.hat, onGrant: () => { ch3.grantTrade(); save(); }, onDone: () => { ch3.seeOpening(); save();
  G.mode='title'; startDive(); } })`. `frame()` returns early while `G.mode==='cutscene'` (the WebGL loop doesn't render
  or step). Closing the page before panel 13 changes nothing; the grant and `seenOpening` are the only stores.

## 5. Satchel and hat (part 3)
- `js/satchel.js`: `createSatchel(hud, getSave)` registers a journal tab `{ id:'satchel', map: MAP_ID, … }` on the reef
  and Waterville (shown only if any relic is held); the Rime keeps ch2story's tab, whose kept row (`keptRow`) calls
  satchel.js helpers to grey the compass ("Traded to Tom Finley") and add hat, saddle, bridle, ribbon. Helpers:
  `compassTraded(save)`, `keptExtras(save)`, art (original SVG, flat ink style). main.js keeps satchel.js's save view
  current after `load()` and each `save()`. The trade wins: a chapter 2 replay that wins the compass again keeps it greyed.
- Hat: `penguin.js` builds the hat once at create (one merged vertex-coloured Lambert mesh, ~500 tris, parented to the
  head so it bobs and tilts; snorkel strap vs scuba hood offset), `visible=false`, plus `setHat(on)`. Built at create, so
  `warmShaders` compiles it and showing it never builds a program. main.js: `penguin.setHat(!!saved.relics?.hat &&
  saved.look?.hat !== false)` after load and after the grant. Title: a **Hat** toggle under the outfit cards
  (`#hat-toggle`, `aria-pressed`, hidden until `relics.hat`), writes `saved.look = { hat }` and saves. Every map.

## 6. Naming, tags and code style
- Ids: map `'waterville'`; save keys as section 3; species ids unique across `ALL_SPECIES` (they key the save: never
  reuse 'puff', 'ray', 'comet' etc.; add a test asserting uniqueness), `sp.map='waterville'`, `sp.sec` per Waterville
  section. `SHAPES[sp.id]` needs an entry per species. Each species `place` gets a branch in fish.js spawn
  (`if (sp.map==='waterville') return wvSpawn(...)`), like `rimeSpawn`.
- Tag-only (the turtle): `sp.tagOnly`; in main.js `tagIt`, on the last tag a tagOnly fish fills `counts`, `firstDepth`,
  `seen` (not score, not records, no `catchIt`) and swims on; its journal record block reads "Tagged" (hud.js).
- Ink: lit materials patch automatically; rock, coral heads, island cliffs `userData.inkFlat = true`; sand floors
  `inkSoft`; glows/motes/see-through `inkKind = 0` or `transparent && !depthWrite`; anything the player follows (later:
  stallions, riders) `userData.inkHero = true`, as fish, pups and the penguin. Stills art inks itself in SVG.
- Kid-friendly copy from the doc; `(proposed)` text may be used as written. The life lesson shows in play, never as a
  moral on a card. No new dependencies; plain ES modules; comments in the code's voice.

## 7. Performance rules
- Budget at the busiest view: **600k triangles, 260 draw calls** (count as `vfy/perf-rime.js` does). Today: Rime worst
  288k / 172. Aim for Waterville free swim ≤ 350k / 190 so the derby's six riders fit later.
- **No new lights, ever.** The light count is in every lit program's key: a new light (a lantern PointLight in the Wet
  Barn, a sun for topside) recompiles every lit material at once (the stall `warm.js` exists to prevent). Waterville
  uses exactly one Hemisphere + one Directional like reef/rime; the penguin's SpotLight headlamp (penguin.js:399) is the
  third and is toggled by hiding the diver. Glow = emissive or unlit additive sprites.
- Everything that can appear in a dive is in the scene from the start (`visible=false` until needed) so `warmShaders`
  (title, and `startDive`) compiles it; if a module must add meshes later, call `warmShaders` again right after.
  `ShaderMaterial`s get a stable `customProgramCacheKey`.
- Instanced or merged: no loose per-object meshes (posts, buoys, coral pieces, fronds). The ink pass `scene.traverse`s
  every frame and re-patches every 30. Weed fronds instanced and swayed in the shader like kelp; weed density baked.
- Floor: one chunked sheet like reef/rime (chunks culled by fog distance), `WV_SHEET` sized so its triangles stay ≤ 100k.
- Islands: low-poly, flat-shaded, merged, part of topside (hidden underwater); their underwater footings are world rock.
- **Top-down spike (part 2)**: from the derby camera (12 m up, 8 m back, 55° down) a test stallion stand-in (~2k-tri
  capsule, inkHero) at 1 m depth must read clearly. Pitfall: the sea (`surface.js` seaMat) is transparent **and writes
  depth** (line ~104, `inkFlatDepth`), so the ink pass sees the flat sea, not the stallion: no outlines, and the tint
  hides it. The spike needs a "clear shallows" mode (`topside.setClear(k)`): alpha by depth below, and the sea drawn
  after the ink (`inkKind = 0` / no depth write) while clear. Reef and Rime keep today's sea exactly. Deliver: a
  scenario with screenshots (ink on, ink off), a contrast measure of the stand-in against water, and perf at that view.

## 8. Tests that must keep passing (run with `GAME_ROOT=/home/user/ch3-build`, compare with `ch3b/baseline/`)
From `ch2merge/regress.sh`: `t4.js --mobile`, `t9.js --mobile`, `t16.js --mobile`, `clue/t.js --mobile`,
`vfy/title.js`, `vfy/unlock.js --mobile`, `e5/vmenu.js --mobile`, `vfy/snorkel.js --mobile`, `maze/bot.js --mobile`,
`rime/base.js` (OUT=... then `cmp` with `rime/base.json`: the reef world fingerprint must be identical; run it with
`Q='?map=rime'` too against a fresh baseline: the Rime world must be identical), `vfy/perf-reef.js`,
`vfy/perf-rime.js` (no worse than baseline), plus `ch2/full.js` (chapter two, start to finish), `ch2/resume.js`,
`vfy/unlock-replay.js`, `ch2merge/replay/replay.js`. Never edit these; if one fails only because it asserts the old
two-card title, copy it to `ch3b/<part>/` with the new expectation and say so. Zero page errors everywhere.

## 9. Test plan per part (exit criteria from the doc's Build plan)
**Part 1, Stills** (`ch3b/part1/`). Exit: 60 fps on a phone held sideways; tap advances; Skip only after the first
view; reduced motion gives fades; the grant at panel 13 and `seenOpening` at the end are the only things stored.
- `stills-play.js --mobile`: import the module in-page on the reef, play `BLUBBER_BAY` unskippable; tap through all 16;
  assert `onGrant` fires once at panel 13, `onDone` once at the end, no Skip button, `localStorage` byte-identical
  before/after; screenshot every panel (844x390 and iPhone 13 landscape).
- `stills-skip.js`: skippable -> Skip visible; Skip jumps to the grant, then ends; Esc works; keyboard advance.
- `stills-reduced.js`: `page.emulateMedia({ reducedMotion: 'reduce' })`: no transform animation (computed styles), fades only.
- `stills-perf.js --mobile`: rAF frame times over a full play (record p50/p95, dropped frames); layer count ≤ 4 per
  panel; total art bytes < 400 KB; no `filter`/blur in the CSS or SVG.
**Part 2, Waterville** (`ch3b/part2/`). Exit: opens only after chapter 2; under budget at the busiest view; a Waterville
dive keeps `ch2` and `relics` byte-identical; the spike passes.
- `unlock.js`: fresh save, ch1-only save, ch2-done save, ch2-replaying save (`completed.ch2`, no `ch2`): card locked/open,
  locked click does nothing, stored map 'waterville' on a locked save opens the reef and rewrites the key.
- `swim.js --mobile` on the snorkel: spawn, every landmark reachable at ≤ 6 m without an air warning, shells pick up
  into `watervilleShellIds` (reef/rime shell lists untouched), catch one of each species, journal section and portraits
  show, the turtle tags without scoring or a record, squid gives bait. `edge.js`: the current turns you back on all sides.
- `bytes.js`: seed a ch2-done save with relics and `rimeShellIds`; Waterville dive, catch, shells, save, reload: `ch2`,
  `relics`, `story`, `shellIds`, `rimeShellIds`, `completed` byte-identical (JSON.stringify per key).
- `perf-waterville.js` (copy of perf-rime.js): spawn, pier and town, Wet Barn, each weed patch and flat, corrals,
  Saddle Key, Blue Dip, edges, at the surface (pitch 0) and underwater, four headings x two pitches; plus `spike.js`.
**Part 3, Saves, relics and the trade** (`ch3b/part3/`). Exit: a save with `relics.hat` keeps it after a Rime dive and a
save; a chapter 2 replay after the trade keeps the compass traded; a chapter 3 replay gives it back and the full
cutscene plays; the hat survives every map and back; an old save without `ch3` loads.
- `relics.js`: hat survives a Rime dive + save, a reef dive + save, Waterville and back; a ch2 replay after the trade
  keeps `ch3.traded` and the greyed compass; an old (pre-ch3) save loads on all three maps with no errors.
- `opening.js --mobile`: first Dive in on Waterville plays the cutscene; reload mid-cutscene before panel 13 -> save
  unchanged; finishing -> `ch3.traded`, relics hat/saddle/bridle, `seenOpening`, penguin wears the hat; second Dive in
  goes straight to the water.
- `replay3.js`: Replay chapter three from title and journal (two taps, 4 s): `ch3`, `ranch` gone, Waterville species
  cleared, everything in section 2's keep-list unchanged, compass back in the satchel, the full cutscene plays with
  Skip, the trade happens again, relics unchanged by the re-grant. Journal reset on Waterville goes to the reef.
- `hat.js`: the toggle on the title shows only with the hat, hides/shows it on every map, persists via `look`.

## 10. Pitfalls seen in the code
- `ch2state.load` keeps only known relics, `write` overwrites `saved.relics`: the Rime would wipe the hat (fix, sec. 3).
- `snapshot()` is `{ ...saved, … }`: a module that mutates `s.relics`/`s.counts` in place mutates `saved` too.
- `save()` is a no-op after `G.replayed`; `replayChapter` deletes after `snapshot()` (which calls `writeSave`), so
  chapter 3 needs no reset call before it, but its `end()` must not save.
- `refreshReplays`/`CHAPTERS`/`chapterStates`/`markCompleted`/`refreshMaps` all assume two chapters (`here`, `done`
  key `id==='reef' ? 'ch1' : 'ch2'`, `#replays` visibility): extend each.
- hud.js `TABS(map)` does `...SECS[map]`: a map without `SECS` crashes the journal. `secOf`/`inTab`/`where` test
  `sp.map==='rime'`: Waterville species would be treated as reef depth zones unless generalised.
- fish.js builds a mesh for **every** species on every map (portraits): Waterville models cost memory and portrait time
  on the reef too; keep each model small. `fish.reset/populate/spawnOpening` need Waterville habitats.
- `world.surfaceAt` must return 0 at the open surface (breathing, leaps, floating) and the pocket's y in the Wet Barn.
- Shell ids are their index in placement order: seed the placement (`mulberry32`) and never reorder once shipped.
- Taps on the canvas always start a stick (input.js:30-75): anything tappable in the world (later: speech marks) must be
  a DOM button; overlays set `input.state.enabled=false` and `input.reset()` (see `hooks.pause`).
- `rotateUp()` pauses play in portrait; the stills overlay must cover the rotate prompt or wait for landscape.
- Audio needs the click's user gesture: call `audio.start()` before the cutscene.
