# Chapter 3 build brief, round two (parts 3b, 4, 5, 6, 7)

For **3b (the seams)**, **4 (cowboys and talking)**, **5 (grapes, stallions, sneak and catch)**, **6 (taming, riding,
care)**, **7 (mending day)**. Design: `/home/user/pudgies-nautical-world/docs/CHAPTER3.md` (sections 1 to 7, HUD, Build
notes). Round one's brief still holds for saves, stills, satchel and map: `scratchpad/ch3b/BRIEF.md`, notes in
`ch3b/part{1,2,3}/NOTES.md`. Edit only `/home/user/ch3-build`. Tests and shots: `scratchpad/ch3c/part<3b|4|5|6|7>/`.
If your own task text defines your part differently, it wins; if reality differs from this brief, adapt and say so.

## 0. Where the build stands (read from the code, 2026-12-20)
Parts 1 to 3 are in: `stills.js` + `blubberbay.js` (the opening), `waterville.js` (the map, landmarks, `weedDensity`),
`chapter3.js` (glue: one welcome card, the derby camera spike), `ch3state.js` (`ch3`, `ranch`, `ch3paid`, relics),
`satchel.js`, the hat (`penguin.setHat`), unlock, replay 3, journal reset. Not there yet: any person, grape, stallion,
snail, the '?' goal (`style.css:171` hides `#quest` on Waterville), any `ch3.step` past `'arrive'`. The flats are bare
rock, the corrals empty rings; the barn has stalls, a hay rack, a bench; the pier a blank board (`L.pier.board`).

## 1. Maps, loading, unlocks (how it works now; nothing here changes this round)
- `world.js` decides `MAP_ID` once at load from `localStorage['deep-breath-map']` and the save (`chapterOneOpen`,
  `chapterTwoOpen`): `MAPS = ['reef','rime','waterville']`. Every map export is a `RIME ? … : WV ? … : reef` ternary.
- Changing map is a page reload: `switchMap(id)` / `leave(map)` (main.js:1224) write `MAP_KEY`, call `story.end?.()`,
  `location.replace`. Main menu = `goHome()` = save + `leave(MAP_ID)`. Replay = `replayChapter(n)` = `snapshot()`,
  deletes, write, `G.replayed = true` (after which `save()` is a no-op), `leave(CHAPTERS[n].map)`.
- Title cards `.map-card[data-map]`; `refreshMaps`, `refreshReplays`, `chapterStates`, `CHAPTERS`, `markCompleted` know three.
- Waterville's story: `main.js:15` `CH3 = MAP_ID === 'waterville' ? await import('./chapter3.js') : null`, then
  `story = CH3.createChapter3(scene, world, fish, fx, audio, hud, hooks)` (main.js:1334). **Everything this round plugs in
  behind `createChapter3`.** The reef and the Rime Coast must never fetch a chapter 3 file. First Dive in: `diveIn()`
  plays the opening if `!ch3.s.seenOpening`, then `startDive()` -> `story.begin()`.

## 2. Module layout (one owner per file; other files get small hunks marked `// ch3:`)
| Part | Owns (new) | Small hunks in |
|---|---|---|
| 3b | `chapter3.js` (loader, the context `C`, the hooks below), `ch3c/lib.js` (test helpers) | `main.js` (the seams, sec. 4), `style.css` |
| 4 | `ch3story.js` (card, '?', goals, tips, the step machine, rules board), `talk.js` (speech marks, the BUBBLE word), `cowboys.js` (the people's meshes, where they stand, riders out training) | `style.css`, `index.html` only if a node can't be made in JS |
| 5 | `grapes.js` (flats, carry, pip, bait piles), `stallion.js` (the one model, coats, moods, the corral herd), `sneak.js` (wild stallion, hidden/seen/heard, alarm, the jump) | `penguin.js` (creep pose) |
| 6 | `tame.js` (bucks, calm arc, trust, naming), `ride.js` (riding, gallop pips, energy, hop on/off), `care.js` (the Wet Barn's three jobs, corral #1, the saddle card) | `penguin.js` (riding pose), `stallion.js` (tack: say so in your notes) |
| 7 | `mend.js` (coral pieces, snap spots, kelp rope, the workers, supper card) | `cowboys.js` (work idles, via an API cowboys.js exposes) |
Later rounds: `derby.js` (8), `snails.js` (9), tiers and the hand-over (10). Don't build them; don't block them.
**Loader** (3b, copy `chapter2.js`'s): `PART_FILES = { story: ['./ch3story.js','createCh3Story'], talk: […'createTalk'],
cowboys, grapes, stallion, sneak, tame, ride, care, mend, derby, snails }`, each `await import()`ed in a try/catch at the
top of `chapter3.js` (it is only ever imported on Waterville, so the top-level await is free). A missing file or export =
that part is off and the rest plays (every cross-part call is `C.parts.x?.method()`). Create order = the table's order.
**Every part is `createX(C)` and returns** `{ begin?(), end?(), update?(dt, P, time, camera), resync?(), …its API }`.
`C = { scene, world, L: world.landmarks, fish, fx, audio, hud, hooks, P: hooks.player, ch3, parts, rand, calm, say, card,
paged, tip, goal, act, pips, TUNE }`: `rand` = one seeded `mulberry32`; `calm()` = prefers-reduced-motion now; `say/card/
paged/tip/goal` are ch3story's (3b ships plain stand-ins: today's `say`, toasts); `act` is talk's resolver (3b ships a
stand-in with `add()` and no button); `pips` = `hud.airSlot('ch3-pips')` helpers. `window.__ch3 = { C, ch3, parts }`.
3b keeps the spike (`story.spike`) working: part 8 needs it.
**Contracts between parts** (keep these names; add, never rename):
- `act.add({ id, word, near(P) -> number|null (metres to the thing, null = not valid; cheap, no allocation), run(P),
  hold?: seconds, prio?: n })`; `act.word` (the word showing or null). The nearest valid row wins; ties by `prio`.
- `grapes.count`, `grapes.take(n = 1) -> bool`, `grapes.add(n)`; saved as `ch3.s.grapes`.
- `stallion.make(kind) -> h` with `h.pos, h.yaw, h.pitch, h.coat, h.tack, h.visible, h.mood = { fear, crest, tail, lean,
  chew, tired }`, `stallion.free(h)`; `stallion.herd` (the corral ones, one InstancedMesh).
- `sneak` -> on a landed jump: `ch3.setStep('tame')`, `parts.tame?.start(h, { offBalance })`; `sneak.rehome(h)` (it
  swims to another patch after a slide-off). `tame` -> tamed: naming card, `ch3.patchRanch({ stallion: { name, coat,
  energy: 1 } })`, `setStep('rideback')`, `parts.ride?.mount(h)`. `ride.mounted`, `ride.mount(h)`, `ride.dismount()`,
  `ride.energy`. `care` -> `setStep('mend')`. `mend` -> `setStep('derby')` (the derby itself is round three: at
  `'derby'` the goal reads "The Coral Derby is tomorrow." and Ma Hattie has a line; nothing breaks, nothing is `done`).
  A part whose successor isn't loaded still ends kindly (no `tame`: the stallion shakes you off and swims on).

## 3. Save shape, load and migration (unchanged from the doc; do not add keys)
```
ch3:     { step, seenOpening, traded, talked:[], grapes:0..6, trust:0..1, snailsCarried:[], mended:0..5,
           helpedAbe:null, derbyWon:false, tries:0, done:false }                  // Replay 3: deleted
ranch:   { stallion:null|{name,coat,energy}, snailsGiven:[], wandererFound:false, best:{}, tiers:[] }  // Replay 3: deleted
ch3paid: { snails:[], wanderer:false }    look: { hat }    relics: { …, hat, saddle, bridle, ribbon }
```
- Only through `ch3state.js`'s API: `setStep`, `patch`, `patchRanch`, `pay`, `rest`. Each emits `'change'` and
  `chapter3.js` then calls `hooks.save()`, which serialises the **whole** save: call them on events, never per frame
  (energy: the live number lives in `ride.js`; written on hop off, a stall job, and at most every 15 s). `patch()` and
  `patchRanch()` **replace** the objects: always read `ch3.s` / `ch3.ranch` fresh, never hold a reference.
- Small one-time facts go in `ch3.s.talked` (ids match `/^[a-z][a-z0-9_-]{0,23}$/`), so no new keys: people `hattie,
  dusty, hollis, pip, tumble, sunny, rosa, abe, barnaby, jinx`; `hello` (Ma Hattie's first hello shown), `board`,
  `tip-creep`, `tip-spook`, `tip-tame`, `fed`, `brushed`, `bedded` (the first evening routine), `saddled`, `rope`,
  `supper`. Part 7's five pieces are `mended` 0..5.
- Steps and who moves them: `arrive` -(4: Ma Hattie's hello, then Dusty's card)-> `grapes` -(5: 2+ bunches carried)->
  `catch` -(5: the jump lands)-> `tame` -(6: trust full, named)-> `rideback` -(6: ridden to the barn door)-> `care`
  -(6: three jobs, corral #1, saddle card)-> `mend` -(7: 5 pieces, the rope, supper)-> `derby`.
- **Resume rules** (a reload is always safe, nothing transient is saved): `tame` with nobody under you = `catch` with
  the saved `trust` (half is kept after a slide-off); `rideback`/`care`/later with `ranch.stallion`: it waits by you at
  the spawn (`rideback`) or in corral #1; `mend` re-shows the unplaced pieces from `mended`. `ch3.rest()` at `begin()`
  already sets energy to 1. A hand-edited step with no stallion falls back to `catch`.
- Replay 3 and "Start the journal over" reload the page: parts need no reset; `end()` only hides DOM, never saves.
- Bytes: a Waterville dive still leaves `ch2`, `relics`, `story`, `shellIds`, `rimeShellIds`, `completed` identical.

## 4. How the story plugs into the main loop (3b lays these; all optional-chained, so reef and Rime are untouched)
Already there: `story.begin()` (end of `startDive`), `story.end()` (`leave`), `story.update(dt, P, camera)` (in `step`,
**after** `updatePlayer`, `placePenguin`, `updateCamera`, `updateHud`: a part may re-place `penguin.root`, the camera
and `hud.setLock` for this frame, as the spike does), `story.onDash(P)` (a dash has started), `story.onRing(pt)` (a
bubble ring passing a point), `story.hold()` (hover: velocity damped while the stick is idle), `loadSave/writeSave`,
hooks `{ addScore, save, player, shells, sting, pause, slowMo, topside }`.
New seams in `main.js` (each one line, `// ch3:`), forwarded by `chapter3.js` to the parts:
1. hooks gain `input: input.state`, `penguin`, `renderer`, `rewarm: () => warmShaders(renderer, scene, camera, inkStyle,
   penguin.root)`, `shellPop: (n) => { G.shells += n; hud.shellPop(G.shells, n); }` (round three's snails), `time: () => G.time`.
2. `story.control?.(dt, P, inp)` at the top of `updatePlayer` (after `P.surf`/`P.kelp`): returns null (swim as ever)
   or `{ move: true }` = the story has set `P.yaw`, `P.pitch`, `P.vel` itself (taming, riding, the jump): main skips
   look/turn, lock, dash, bubble and the swim block but **still** runs air, the surface test, `P.pos += vel*dt`, floor,
   colliders, `SOL.push`, the edge current, ink, lamp. So a mount collides and breathes exactly as a swimmer does.
3. `story.act?.(P, inp)` before the bubble ring: true = BUBBLE was used as its context word; no ring, no air cost.
   `hud.setButtons` gets `bubbleReady: P.bubbleCd <= 0 || !!story.word?.()`.
4. `story.takeDash?.(P, charge)` where a dash is released, before `tryLeap`: true = consumed (the jump onto a stallion
   within 3.5 m; later the gallop). A dash from further is an ordinary dash (and `onDash` tells sneak: a miss).
5. `story.swimSpeed?.(P, inp, speed)` in the swim block: a number replaces `cruise * thr` (the creep zone), else null.
6. `story.noAir?.()` in the air branch: true = air doesn't tick (a talk card is open; never true on the Rime).
7. `story.pose?.()` -> `{ creep, ride, lean }|null`, passed on into `penguin.update` (undefined = 0 = today's pose).
Keys the stick doesn't know (C creep, Q hop on/off): the part's own `keydown`, gated on `hooks.input.enabled`. Taming
leans: touch = `inp.lookX/lookY`; keys = `inp.moveX/moveY` (A/D/W/S, left/right arrows) and the sign of `inp.lookDY`
(up/down arrows arrive as look). `inp.b.heldFor` gives BRUSH's 2 s hold.

## 5. Talking and the BUBBLE word (part 4; the doc's "Talking" and "Care, chores and choices")
- People are in the scene (not `topside.group`, which is hidden while the camera is under water; the pier is world
  geometry and shows from below, so should Ma Hattie). Dusty stands in the barn **within 6 m of the air pocket**
  (`L.wetBarn.pocket`), so a snorkeller reads their card breathing; `noAir()` covers the rest.
- Speech mark = a DOM `<button>` (pool of 3, in a `#ch3-marks` layer under `#story`/`#journal`/`#rotate`), 44 px+,
  placed over the hat by projecting each frame with `transform` only; `pointerdown` does `preventDefault()` +
  `stopPropagation()` (every canvas touch starts a stick, `input.js:30`); hidden when not `G.mode === 'play'`, when
  paused, and while a card is open. E / Shift are already BUBBLE keys, so TALK on E is free.
- The word: `talk.js` writes `#btnB span` text and `aria-label` (back to "BUBBLE"/"Bubble ring" when no row is valid
  and on `end()`); the longest, "LEAVE HER", must fit the 64 px button at 844x390 (two lines or smaller type).
- The card: ch3story owns `#story` (paged like `ch2story.js:186-226`: copy the pattern, don't import ch2 files; its
  own CSS injected once, `#ch3-css`). `#story-x` closes. No card opens untapped except Ma Hattie's first hello (once,
  near the pier, `talked: 'hello'`). While a card is open: `hold()` and `noAir()` are true; camera and penguin are
  never moved by it. The rules board: its own mark at `L.pier.board`, five rules, read only if tapped.
- '?' (`#quest`, add class `ch3`, replace `style.css:171`): the goal per step, the doc's wording ("Find sea grapes on
  the flats.", "Drop grapes by tall seaweed and hide.", "Ride your stallion back to the Wet Barn.").
- Riders out training: 2 or 3 (Sunny, Rosa, Little Abe) on fixed loops; a tapped rider reins in while the card is
  open. Until `parts.stallion` exists they ride a plain stand-in from `cowboys.js`.

## 6. Naming, ink, copy
- Files, ids and save keys as above; CSS ids/classes `ch3-…`; coats `sand, coral, teal, plum` (proposed, at random).
- Ink (`js/inkstyle.js` patches lit materials itself): rock, coral posts, wood `material.userData.inkFlat = true`;
  sand `inkSoft`; glows, ripples, sparkles, the alarm/shimmer sprites, the creep ring `userData.inkKind = 0` or
  `transparent` + `depthWrite: false` (drawn after the ink); stallions, cowboys, riders, grapes in the flipper, carried
  coral pieces: `mesh.userData.inkHero = true` (the tag fish, pups and the penguin carry).
- Original art only: our own seahorse (curled tail, long snout, crest fin, bony bands), grey-green wild, brighter
  tamed; card pictures flat SVG in `satchel.js`'s style.
- Copy: the doc's lines verbatim where it gives them. Ma Hattie and Sunny are "she" (the doc: "Ma's daughter", "Cost
  her second place"); PNW.X is "he"; everyone else (Dusty, Hollis, Jinx, Rosa, Abe…) they/them. No card states a moral; no
  card says "fail", "wrong" or "lost". Stallion fear, alarm and energy show **only on the stallion**.
- Mobile first: 844x390 landscape is the reference; targets 44 px+; every verb on two thumbs (sticks, DASH, BUBBLE)
  and on keys. `prefers-reduced-motion`: no camera shake, slow-mo, bounces or pulses (tells stay: they are the game).

## 7. Performance rules (budget 600k triangles / 260 draw calls; measure as `ch3b/part2/perf-waterville.js` does)
Today's worst: 216k / 126 (free swim 185k / 121). After part 7 free swim must stay **<= 350k / 190**; each part
reports its own worst view (grape flat with a wild stallion; taming; riding past corral #1; mending day with everyone).
- **No new lights.** Hemisphere + Directional + the penguin's SpotLight is the whole count; a fourth recompiles every
  lit program at once (the stall `warm.js` exists to prevent). Lanterns and glows are emissive or unlit sprites.
- **Build everything at create time**, hidden (`visible = false`, `count = 0`), so the title's `warmShaders` and
  `startDive`'s compile it. A mesh added mid-dive draws unpatched until the ink's next 30-frame patch, then compiles
  twice: if you truly must add one, call `hooks.rewarm()` straight after. Custom shaders (`onBeforeCompile`) get a
  stable `customProgramCacheKey` set at creation, before the ink patches them (see `reef.js:620-671`).
- **Instanced or merged, never loose**: grape clusters (one InstancedMesh, ripe/pale by instance colour and scale),
  bait bunches, coral pieces and snap spots (one each), the herd (one InstancedMesh, coat by instance colour, sway in
  the vertex shader by an instanced phase), cowboys (one merged vertex-coloured Lambert mesh each, <= 900 tris, moved
  as a whole). Hero stallions (wild, yours, riders': at most ~6 near you) are one mesh each of the shared ~2k model;
  mood = uniforms or morph influences on that mesh, never a second model. Draw-call allowance this round: +30.
- The ink pass `scene.traverse`s every frame: keep the node count down (no Group per grape, no per-post meshes), and
  hide whole parts beyond ~70 m. No per-frame allocation in `update` (reuse vectors; `near(P)` rows run every frame).
- Hidden/seen uses `world.weedDensity(x, z)` (baked) and distances, no ray casts. DOM moves by `transform`/`opacity`.

## 8. Tests that must keep passing (GAME_ROOT=/home/user/ch3-build; zero page errors)
The round-one final set (`ch3b/regress-final/run.sh`, results in `ch3b/regress-final/build/_status.txt`): `t4.js
--mobile`, `t9.js --mobile`, `t16.js --mobile`, `clue/t.js`, `vfy/title.js`, `vfy/unlock.js`, `vfy/snorkel.js`,
`e5/vmenu.js`, `maze/bot.js`, `vfy/roam.js`, `vfy/rescue.js`, `ch2final/t/chirp.js`, `ch2/resume.js`, `adv/keys.js`,
`adv/tray.js`, `adv/trayvcard.js`, `ch2merge/replay/replay.js`, `STRICT=1 ch2/full.js --mobile` (and `OUTFIT=scuba`),
`rime/base.js` (world fingerprint), `vfy/perf-reef.js`, `vfy/perf-rime.js` (no worse than `ch3b/baseline`). Plus round
one's own: `ch3b/part1/stills-*.js`, `ch3b/part3/{opening,relics,replay3,hat,titlefit}.js` (+ `--mobile`),
`ch3b/part3/p2/{unlock,swim,bytes,edge,spike}.js`, `ch3b/part2/perf-waterville.js`. Known flakes (rerun once):
`vfy/unlock.js` ("lantern not caught"), `t4.js`, perf-reef's fish-spawn noise. Never edit these. If one now meets new behaviour (Ma Hattie's hello over `swim.js`, say), copy it to your folder with
the new expectation and say so. Every part ends by running its own suite, all earlier `ch3c` suites, `ch3b/part3`'s,
`ch2/full`, `vfy/perf-reef`, `vfy/perf-rime`, `perf-waterville`.

## 9. Test plan per part (exit criteria are the doc's Build plan)
Helpers `ch3c/lib.js` (3b writes it from `ch3b/part3/lib.js`; later parts only add): `seedStep(step, extra)` = a
chapter-2-done save with `ch3: { seenOpening: true, traded: true, step, … }`, relics incl. hat/saddle/bridle, map
`waterville`; `dive()` = `__dive.startDive()`; `put(x, y, z, yaw)`; `run(seconds)` = `__dive.step(1/30)` in a loop
(fast, deterministic); `thumb(moveY, lookX, lookY)` writing `__dive.input.state` between steps; `tap('#btnB')`. Parts
expose forcing hooks on `__ch3.parts.<name>` (`sneak.arriveNow()`, `tame.start()`, `ride.mount()`) and keep their
numbers in one `TUNE` object, so tests can shorten waits. Run each scenario `--mobile` too.
**3b, seams** (`part3b/`). Exit: nothing visible changes; every seam proven by a stub.
- `seams.js`: with a stub part injected through `__ch3`, each of the seven seams fires and does what sec. 4 says
  (control skips swimming but still collides with the barn wall and the floor and is turned by the edge current;
  act suppresses the ring and its air; takeDash consumes; swimSpeed caps; noAir holds the bar).
- `loader.js`: each part file 404ed in turn (`page.route`): the dive still starts, zero page errors. `noch3.js`: on
  the reef and the Rime the network log holds no chapter 3 file (`chapter3|ch3story|talk|cowboys|grapes|stallion|…`).
- The whole sec. 8 set; `rime/base.js` and both perf runs equal the baseline.
**4, cowboys and talking** (`part4/`). Exit: one thumb can talk; no card opens untapped except Ma Hattie's first
hello; talking never moves the camera or the penguin.
- `talk.js`: within 6 m a mark shows and BUBBLE reads TALK; beyond, neither. Tapping the mark, tapping BUBBLE and
  pressing E each open the card; `P.pos`, `P.yaw`, `P.pitch` and `camera.matrixWorld` are equal before and after a
  real touch on the mark (and no stick appeared). The hello fires once near the pier and never again after a reload.
- `quiet.js`: 120 s past every cowboy and the board with no taps: no card but the hello. `air.js` (snorkel): read
  Dusty's whole card in the barn: no low-air warning, never `floatUp`.
- `steps.js`: hello then Dusty -> `step === 'grapes'`, `talked` holds `hello`, `hattie`, `dusty`; '?' shows the goal;
  reload resumes. `bytes.js` (sec. 3). `fit.js`: mark, card, word at 844x390, 667x375, 568x320, 1280x720; shots.
  Perf at the pier, the porch, the barn and beside a rider.
**5, grapes and sneak-and-catch** (`part5/`). Exit: a careful player catches one in under 3 minutes; full speed
always spooks it; a hidden creeper can always reach it; unripe can't be picked, flats never run dry; no air warning.
- `grapes.js`: ~24 clusters on 3 flats, ~18 ripe; ripe picks at 1.2 m (+1, pip), pale never; carry caps at 6; a picked
  one is pale for 90 s then ripe; after stripping every ripe cluster, some are ripe again within 90 s; count saved.
- `drop.js`: DROP only in or within 2 m of a patch with grapes held; one bunch is no pile, two is; the pile sits on a
  grazing lip (density >= 0.5 within 2.5 m); the stallion comes in 6 to 12 s, grazes 10 s a bunch, tail to open water.
- `careful.js` (a bot, snorkel, from the spawn, 10 seeds): pick 3, drop, hide, creep (stick inside 60%), DASH inside
  3.5 m: on its back in < 180 s game time every run, `P.air` never under the warning mark.
- `rush.js` (10 seeds x 3 headings): full stick from open water: it bolts every time; the pile stays 20 s; a bubble
  ring or a missed dash within 8 m bolts it. `creep.js`: hidden + under 1.2 m/s from the far side of each patch:
  alarm stays 0 to touching, in all three patches; hidden but fast: noticed within 7 m; unhidden: 10 m / 14 m head up.
- `stick.js`: creep zone 0 to 60% -> 0 to 1.2 m/s, no flicker at the boundary; past 85% normal; C on keys. Tips
  fire once each. Shots: calm, alarmed, bolting (the alarm must read on the body with the HUD hidden).
**6, taming, riding, care** (`part6/`). Exit: first-time testers tame within three tries; riding feels faster than
swimming; two-finger controls only (and the keys); the three stall jobs work one-handed; a tired stallion is visibly
slower and a cared-for one is back to full speed.
- `tame-bot.js`: a bot that leans right 80% of the time and 0.25 s after each tell tames within 3 tries in 20 of 20
  seeds; a bot that does nothing slides off, keeps half its trust, and the stallion is waiting at another patch.
  Tells are on the model (>= 0.6 s first, never the same buck twice running, mostly twists); FEED in a breather adds
  10%; three bursts = tamed in 25 to 35 s; dive bucks <= 2 s and air never warns; the camera is fixed (yaw unchanged).
- `ride.js`: cruise 9 m/s against 6.5 swimming (measured over 50 m), gallop 14 m/s for 1.2 s, three pips, one back per
  4 s; right thumb steers, tilt down dives and air ticks; hop off/on; the mount stops at walls, floor and the edge.
- `energy.js`: under 0.4 -> 90% speed and 6 s pips, visibly droopy (shot); under 0.15 -> a walk, no gallop, the kind
  card; three jobs +0.25 each once per rest; the corral gives 0.1 a minute; a new dive starts at 1; saves are rare.
- `care.js`: feed (grapes or the free hay), BRUSH held 2 s, bedding tap: each with one thumb at 844x390, the three
  ticks show, then corral #1, the saddle card, `step === 'mend'`, tack on the model; resume mid-way from `talked`.
  Naming: three suggestions, no text input anywhere in the DOM, `ranch.stallion` = `{ name, coat, energy }`.
**7, mending day** (`part7/`). Exit: done in under 3 minutes with no way to fail; it runs again on Replay.
- `mend.js`: a bot sets 5 pieces (pick up at 1.2 m, PLANT at a glowing spot), fetches the kelp strand by Saddle Key,
  hands it to Sunny: < 180 s on the snorkel, no air warning, `mended` counts up and survives a reload mid-way, the
  supper card shows, `step === 'derby'`. `idle.js`: 10 minutes doing nothing: no fail card, no timer, still open.
- `replay.js`: Replay 3 -> the opening, then (seeded forward) mending plays again from 0; the corral shows mended
  between replays. Perf with all ten people and their stallions at corral #3: under budget, no new programs compiled
  after the dive starts (`renderer.info.programs.length` steady from 2 s in to the supper card).
  `arc.js`: one bot from the opening to `step === 'derby'`, all on the snorkel.

## 10. Pitfalls seen in the code
- `chapter3.js` has its own `#story-x` listener, `say` and welcome card: ch3story takes them over (as `chapter2.js`
  does with `story2`); never two listeners on the card. `step()` calls `story.update` with `dt` 0 in a hit-stop,
  x0.25 in slow-mo, and with real time on the title: parts do nothing before `begin()`.
- `G.paused` (journal, the rotate prompt) stops `step`: DOM overlays hide themselves then, or they float over it.
- `penguin.root.visible` flips when the camera squeezes in (main.js:916) and that changes the light count (warmed
  both ways already): a part that hides the penguin hides `root` the same way, never removes the lamp or the root.
- Main's `updateCamera` and `updateHud` run before `story.update`: override after, don't fight inside. Main's lock
  ring is fish-only (`fish.findLock`); the stallion's ring is `hud.setLock({ x, y, r, state, name, pips: -1 })` from
  `sneak.update`, projected as main.js:945 does.
- `P.surfaced` needs `P.dived` and pitch above `DIVE_PITCH`: test "hidden" with `P.pos.y`, the surface band counts.
- Whisper Weed already drags (`P.kelp` -> cruise x0.78) and rustles (`audio.kelp`): the creep cap is on top of it.
  `hud.setButtons` toggles `off`/`cool` on `#btnB` every frame; a word must not look disabled (seam 3).
- The outfit button lives in the journal's tools (main.js:1209), not on the play HUD, so the doc's "stallion icon on
  the outfit button" has nowhere to go: use a 44 px stallion pill by '?' (`#ch3-mount`, Q on keys) and flag it.
- `world.surfaceAt` is -2.5 inside the barn and `wayOut` lifts a breathless diver into the pocket: hop off at the door.
- Course length is 590 m (the doc says 700); corral ids and `snailSpots` order are saved-facing: never reorder.
  Stallions, snails and cowboys are not fish: never in `fish`, never scored.

## Addendum (from the lead): the tide stallion model comes from a separate lab
A separate team is designing the tide stallion's model and procedural animation in
`/tmp/claude-0/s/926375762468/scratchpad/stallion-lab/`. When `stallion-lab/FINAL/INTEGRATION.md` exists, parts 5 and 6
copy that module into the build copy and drive it through its API (createStallion, update(dt, state), setSaddled,
setMood, setColor, seatAnchor) instead of modelling their own. If it does not exist yet when you start, build your
stallion behaviour against that same API with a simple stand-in model, so the final one drops in later.

## Addendum 2 (from the lead): the player penguin is being restyled in a separate lab
Do NOT edit `js/penguin.js` in the build copy. A separate team is reshaping the player penguin to the pudgy look
(fat egg body, big round head, no bent neck) with the same `createPenguin()` API plus a seated riding pose; it will be
dropped in over `js/penguin.js`. Build the ranch folk by calling `createPenguin()` and dressing the result (hats,
bandanas, colours) rather than copying its geometry, so they inherit the new shape. If you need a pose or hook that
penguin.js lacks (sitting in a saddle, holding reins), write the need in your NOTES.md under "For the penguin lab"
and use a stand-in until it lands.

## Addendum 3 (from the creator, Joshua): wild tide stallions come in different colours
"Let's also make different color tide stallions that the user can try and attract, not just one color."
The wild herd is NOT all grey-green. Each wild stallion has its own bright coat (use every coat the stallion module
offers: lilac pearl, coral, tide blue, sunpatch gold, seagrass, mist, kelp, and any added later), at least five
different coats out in the water at once, spread over the flats so the player can pick the one they like and go after
that one. The stallion you catch keeps its coat: save the coat in `ranch` with the stallion, show it in the stall,
when riding and in the derby. After a replay the herd is re-rolled so a different favourite can be chosen. No coat is
harder or rarer to catch than another (no child should be shut out of their favourite colour). The journal or the
catch card names the coat.

## Addendum 4 (from the lead): the pudgy penguin has landed in the build copy
`js/penguin.js` is now the restyled pudgy penguin (verified on all three maps). Still do not reshape it. New API,
documented in `/tmp/claude-0/s/926375762468/scratchpad/penguin-lab/FINAL/MERGE.md` (read it): `createPenguin(opts)`
with `LOOKS` for other-coloured penguins (use it for the ranch folk and Tom), `setSatchel`, `head`, and the seated
riding pose `update(dt, { ride: 1, speed, lean })` with `RIDE_SEAT`. Creator's 3D references for how every penguin
should look: `/tmp/claude-0/s/926375762468/scratchpad/penguin-lab/ref3d/` (front.png, side.png, back.png).

## Addendum 5 (from the lead): the ranch folk must match the new pudgy penguin
Part 4 built the folk in `js/cowboys.js` with their own model, before the pudgy penguin landed. They must look like
the same species as the player: build them from `createPenguin(opts)` with `LOOKS` (penguin.js; see penguin-lab
FINAL/MERGE.md) and dress them with hats and bandanas, or match that shape exactly if per-folk cost forces a merged
cheaper mesh. Verifiers of part 4: compare a close-up of each folk with
`/tmp/claude-0/s/926375762468/scratchpad/penguin-lab/ref3d/front.png` and the player; a different body shape is a
failure. Tom Finley: navy, tan cowboy hat, eye patch, red bandana, gold tooth.

## Addendum 6 (2026-12-21): "Tom sent you" now has a reply in the doc
docs/CHAPTER3.md section 2 now opens Ma Hattie's first hello with: "Tom Finley sent you? Then any friend of Tom's gets a seat at my table." It goes into HELLO verbatim as the hello's first page. The stallion model (stallion-lab/FINAL/stallion.js, 05:10) has passed its final check and is ready for parts 5 and 6 per INTEGRATION.md; the riders in part 4 should move onto it there (setMount against the real model).

## Addendum 7 (2026-12-21 08:30 UTC): Tom line is in; a part 4 check now fails after part 5
- ch3story.js HELLO now has the Tom line as its first page (4 pages). Part 4's talk.js, verify3/real.js and verify3/copy3.js were updated to expect 4 pages and pass (talk 34/0 desktop and mobile, copy3 4/0).
- After part 5's changes, `ch3c/part4/verify3/real.js` (desktop) fails one check it passed at part 4's verify r3: "talking to a rider moved neither you nor the camera's aim" (cam moved 0.028 to 0.047). It fails the same with or without the Tom line, so it comes from part 5's work (the riders on the real stallion?). Part 5's verifier and fixer: run it on desktop and --mobile, and fix it; talking must never move the camera.

## Addendum 8 (orchestrator, 22:40 UTC)
The `tide` coat's label is now 'Ocean blue' (js/stallions.js COAT_LABEL), so cards no longer read "your tide blue tide stallion". Keep labels free of the word "tide".

## Addendum 9 (orchestrator, 00:40 UTC Dec 22)
Part 7 passed. Leftover for wave 3 (part 10 polish or earlier): on mending day nothing guides a player from the Wet Barn to corral #3 (glows hidden beyond TUNE.SEE 95 m; the door is 112.8 m away; glow columns stop under the surface). Give the snorkel player a visible pointer (e.g. a surface marker/ripple or the usual waypoint) without new spoken lines.

## Addendum 10 (orchestrator, Dec 22; Joshua's call, doc "Decided" 10)
Penguins in the water SWIM. No ranch penguin ever stands on the sea floor, a pier, a porch or an island in play. Anyone you can talk to waits AT THE SURFACE, treading water (penguin.js `tread`, root pitched -PI/2) with a gentle bob and turning to face you; underwater helpers (Wet Barn, mending day, the snail kids) hover and swim with flipper strokes and rise to the surface to talk. Riders stay seated on their stallions. cowboys.js today bakes static 'stand'/'wave'/'sit' poses; part 7c replaces standing with swimming/treading. Parts 8, 9 and 10 must follow this too (Ma Hattie at the derby line treads water at the surface; Hollis, Pip and Tumble are in the water by the porch).

## Addendum 11 (orchestrator, Dec 22; Joshua's calls, doc "Decided" 11 and 12)
Two labs run beside the build in ch3c/release/ (copies of the build; they never edit /home/user/ch3-build): `slim` makes every in-play penguin 10% lighter (body volume, same height), `sea` adds two new Waterville fish, fuller schools and small details. They are merged after part 10. So parts 8 to 10: take the player's and folk's body sizes from penguin.js / the baked probe, never hard-code a girth; and leave room under the budget at the busiest view (aim for 480k triangles / 210 draw calls or less).

## Addendum 12 (orchestrator, Dec 22 16:40 UTC): treading folk must LOOK like they are in the water, from below too
Part 7c passed its measurements, but in pictures from snorkel depth Hollis, Pip and Tumble (Saddle Key) and Ma Hattie (Wet Barn roof behind her) still look like they stand on the sand or the roof: the slope meets their dangling feet (ch3c/part7c/verify2/shots/look-hollis-from-sea.png, arrive-kids-below.png). That is exactly the picture Joshua complained about, so it is REQUIRED, not a nit. Part 9 owns it, because it works at Hollis's porch anyway: move Hollis's and the kids' surface spots out to water at least 3 m deep (about 15 m off the porch), so 1.5 m or more of water shows under their feet; check Hattie's backdrop and move her if needed; make the feet paddle visibly; and give each treading penguin the player's small ripple ring at the waterline. Keep the snail tank, giving and talk within reach of the new spots. Prove it with pictures from 1 to 2 m deep on every side a player comes from: water must be visible under the feet in each. Part 9's verifier: check this too.
Also for the release pass (not part 9): Rosa's underwater loop passes 0.11 to 0.22 m over a seabed decoration.

## Addendum 13 (orchestrator, Dec 22): the penguins' final weight
Joshua picked the slimmer body: about 0.81 of the first egg's volume, 0.89 of its width, same height (the slim lab, merged after part 10). Never hard-code a penguin's girth: read it from penguin.js or the baked probe.
