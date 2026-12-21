# Chapter 3, part 4: cowboys and talking

Build copy: `/home/user/ch3-build`. A copy of the build as it was before this part:
`/tmp/claude-0/s/926375762468/scratchpad/ch3c/part4-pre` (for diffing; safe to delete).

## What is built

- **Talking.** Folk you can talk to carry a speech mark (a 52 px DOM button, pool of three,
  `#ch3-marks` inside `#hud`). Within reach (6 m) the BUBBLE button turns gold and reads the
  word for the nearest thing (TALK); pressing it, or tapping the mark, opens that person's card.
  Pressing again turns the page, then closes. One thumb is enough; keyboard uses the bubble key.
  No card opens untapped except Ma Hattie's first hello. A card never moves the camera or the
  penguin, holds the breath while it is open (it closes by itself 14 m away) and stops the
  surface idle orbit.
- **The act resolver** (`C.act` in `talk.js`): `add({ id, word, near(P), run(P), prio?, hold?,
  mark?(v3), label?, glyph? })`, `remove(id)`, `word`, `press(P)`. Parts 5 to 9 register their
  own words (FEED, RIDE, MEND...) here; the nearest row with the highest `prio` wins.
- **Folk** (`cowboys.js`): Ma Hattie on the pier (waving), Dusty in the Wet Barn, Old Hollis in
  his rocking chair with Pip and Tumble on the Saddle Key porch, Sunny, Rosa and Abe out training
  on loops (they slow near you and rein in beside you while you talk). Barnaby and Jinx are built
  and hidden for the derby. Each is one merged vertex-coloured mesh (850 to 990 triangles), one
  shared material, tagged `userData.inkHero`, no lights. Riders sit a 366-triangle stand-in
  stallion until the real one lands (`setMount(id, mesh)`).
  API for later parts: `folk, list, riders, where(id), place(id, spot|null), setIdle(id, kind),
  setMount(id, h)`.
- **Story** (`ch3story.js`): all copy from `docs/CHAPTER3.md` (PEOPLE, HELLO, GRAPES, LINES,
  RULES, GOALS), the cards (`C.card`, `C.paged`, `C.say`, `C.tip`), the goal line and the '?'
  card, the rules board, the arrival beats: the toast on arrival, Ma Hattie's hello the first
  time you come up near the pier, then Dusty; `arrive` becomes `grapes` once both are in
  `ch3.s.talked`. State goes only through `ch3state.js`; no new save keys.
- **Loader** (`chapter3.js`): `PART_FILES` lists the parts that exist; each is `createX(C)` with
  the shared context `C` (scene, world, fish, fx, audio, hud, hooks, P, ch3, parts, rand, act,
  say, card, paged, tip, goal, TUNE). `window.__ch3 = { C, ch3, parts }` for tests.

## Files touched

New: `js/ch3story.js` (249 lines), `js/talk.js` (162), `js/cowboys.js` (359).
Edited: `js/chapter3.js` (loader, context, begin/update/act/word/busy/noAir);
`js/main.js`, five one-line seams marked `// ch3:` (`story.act`, `story.word`, `story.noAir`,
`story.busy`, three more hooks: `input`, `time`, `playing`); `style.css` line 171 (the chapter 3
goal line shows on the Waterville map).
Not touched: `js/penguin.js`, `index.html`. (Another agent changed `penguin.js` and one line of
`story.js` in the build at 23:33 while my regression run was going; part 4's own scenarios were
run again after that and pass.)

## How to test

    cd /tmp/claude-0/s/926375762468/scratchpad
    ch3c/part4/runall.sh                      # everything below, a log each in ch3c/part4/logs
    ch3c/part4/runall.sh ch3c/part4/talk.js   # one scenario
    GAME_ROOT=/home/user/ch3-build node harness.js ch3c/part4/talk.js --mobile

| Scenario | Proves | Result |
|---|---|---|
| `talk.js` | marks, the word, cards by tap and by key, pages, riders rein in, nothing moves | 34/0 desktop and mobile |
| `quiet.js` | no card opens untapped except the first hello | 6/0 both |
| `air.js` | breath held with a card open, no warning | 9/0 both |
| `steps.js` | arrival beats, hello, Dusty, the step moves on, old saves | 23/0 both |
| `bytes.js` | chapter 1 and 2 save bytes unchanged, `ch3` save shape | 13/0 both |
| `copy.js` | every line shown is in the doc (325 cards, 46 lines) | 4/0 |
| `fit.js` | marks, word and cards fit at 844x390, 667x375, 568x320, 1280x720 and the phone | 45/0, 12/0 mobile |
| `perf.js` | all ten folk and three mounts in view | worst 214,957 tris, 124 calls; folk cost +12,586 tris, +13 calls |

Regression, all pass (`logs/_status-first.txt`): `t4.js --mobile`, `vfy/title.js`,
`vfy/unlock.js`, `ch2/full.js --mobile` STRICT=1, `ch2/resume.js`, `ch2merge/replay/replay.js`
(69/0), `vfy/perf-reef.js` (worst 454k tris, 195 calls), `vfy/perf-rime.js` (442k, 181),
`ch3b/part3/{opening,relics,replay3,hat,titlefit}.js` desktop and mobile,
`ch3b/part3/p2/{unlock,swim,bytes,edge,spike}.js`, `ch3b/part1/art3/stills-perf.js --mobile`,
`ch3c/part3b/{perf-waterville,titlefit,cutscene}.js`. No earlier scenario needed a new
expectation.

Shots (deviceScaleFactor 1) in `shots/`: `look-sheet.png` (the cast, front, side, back),
`fit-sheet.png`, `fit-844x390-{mark,card,dusty,porch,rules,leaveher}.png`, `perf-all.png`,
`smoke-*.png`.

## Deviations from the brief

- The brief said part 3b had laid the loader and the seams; it had not. The loader, the context
  and the seams this part needs (`act`, `word`, `noAir`, `busy`) are built here. The seams
  `control`, `takeDash`, `swimSpeed`, `pose` and a shared `ch3c/lib.js` are not: parts 5 and 6.
- ~~Folk are their own model, not `createPenguin()`~~ Superseded by fix 2: the folk are the
  player's own penguin now, baked from `createPenguin()` (see "Fix 2" below).
- The old welcome card on arrival is a toast now ('Waterville, Warm, bright, shallow').

## Known gaps

- The doc has no reply line for "Tom sent you". What shows: Tom's own line on the '?' card until
  the hello, and Ma Hattie's hello as written. A line for the folk wants writing in the doc
  (Joshua's call; still open after fix 1, see below).
- The rules board has a mark but no BUBBLE word (the doc names none); since fix 1 the keyboard
  reaches it with Tab and Enter.
- Old Hollis mentions snails before part 9 exists.
- Riders sit a stand-in stallion; the seat is approximate and `setMount` is untried against the
  real model.
- Breath is unlimited while a card is open.
- ~~Porch folk are drawn from under water too~~ Fixed in fix 2: hidden (marks too) while the camera is under.
- Reduced motion turns off bobs and hops; checked by reading, not by a scenario.
- No wild stallions, grapes or riding yet: parts 5 and 6.

## Fix 1 (verify1's findings, 2026-12-21)

Logs: `fix1/logs/_status.txt`; runner `fix1/run.sh "<scenario> [--mobile]" ...` (parallel, a log each).

1. **The hello opened in the Wet Barn and under the pier; TALK for Dusty cut it short. Fixed.**
   `ch3story.js` `inOpenAir(P)`: the hello fires only with your head in the sea's own open air
   (`P.surf === 0`, no cave, above 1 m, not over the barn's footprint plus 1 m, not under the
   pier's planks), still within 16 m of Ma Hattie. And a card that is up is never swapped for
   another: `talkTo(anyone)` while a talk or hello card is up turns its page (then shuts it), and
   `story.press()` (BUBBLE/E, first in `chapter3.js` `act`) does the same for talk, hello and the
   rules. So the hello is always read to its end or shut by the person; saving `'hello'` when it
   opens stays as it was (a reload mid-hello is the only way to miss pages, and her TALK repeats it).
   - `verify1/hellowhere.js`: barn pocket, its west side, under the pier at 2.8 m: no hello now;
     the open surface 10 m off: hello.
   - `verify1/untapped.js` still reports 4 FAIL, and that is the test, not the game: its tour's
     last spot, 'board' (-25, -0.3, -47.5), is at the open surface 8 m from Ma Hattie, where the
     hello is meant to open, so it opens there before the test's own pier stop. `fix1/untapped2.js`
     is the same test with that spot left out before the hello (kept after it) and three spots
     added (the barn's west side, the open surface under the planks, 2.8 m under the pier's
     edge): 10/0 desktop and mobile. `untapped-nobarn.js` 10/0 both.
   - `fix1/fixes.js` (23/0 desktop and mobile): the six spots; the hello is not replaced by
     `talkTo('dusty')`/`talkTo('sunny')` but reads pages 2 and 3, then BUBBLE shuts it; Dusty's
     card is not replaced either.
2. **Nobody reacts to "Tom sent you". Not fixed here: the doc has no line.** The design
   (`docs/CHAPTER3.md`) has only Tom's own line (cutscene 14); every spoken line in the build is
   the doc's word for word (`copy.js`), and the doc repo is read-only to the builders. Needs Joshua
   to add a reply (e.g. a first line in Ma Hattie's hello); it then goes into `HELLO` verbatim.
3. **The rules board from the keyboard; TALK while stunned or floating. Fixed.**
   `talk.js`: a mark whose row has no BUBBLE word (the board) is `tabIndex 0` (the others stay -1:
   they are on BUBBLE and E), shows a focus ring, and Enter/Space on it reads it (a `click` with
   `detail 0`); E/BUBBLE then pages and shuts the rules (`story.press`). `main.js:447` now checks
   `canAct()` before `story.act` (one line, `// ch3:`), and `act.press` and a tap on a mark check
   the same thing (`able(P)`: not floating up, not stunned, air left). `fixes.js` checks: stunned
   BUBBLE and a stunned tap on Dusty's mark open nothing and blow no ring, floating up opens
   nothing, steady again opens Dusty; by the board BUBBLE stays BUBBLE, Tab reaches its mark (and
   only it), Enter reads the five rules, E shuts them with no ring. Shots `fix1/shots/board-*.png`.

Regression after the fix, all pass: part 4's talk, quiet, air, steps, bytes, fit (desktop and
mobile), copy, perf (worst 227k tris, 124 calls); `t4.js --mobile`, `vfy/title.js`,
`vfy/unlock.js`, `ch2/full.js --mobile` STRICT=1, `ch2/resume.js`, `ch2merge/replay/replay.js`
(69/0), `vfy/perf-reef.js` (worst 531k, 207 calls), `vfy/perf-rime.js` (432k, 171),
`ch3b/part3/{opening,relics,replay3,hat,titlefit}.js` desktop and mobile,
`ch3b/part3/p2/{unlock,swim,bytes,edge,spike}.js` + swim mobile (the copies of part 2's tests:
part 2's own now meet the cutscene, see `ch3b/part3/NOTES.md`),
`ch3b/part1/art3/stills-perf.js --mobile`.

## Fix 2 (verify2's findings, 2026-12-21)

Logs: `fix2/logs/_status.txt` (runner `fix2/run.sh`, as fix1's). New scenarios: `fix2/riders.js`,
`fix2/under2.js` (both asserting; each also run against `fix2/oldbuild/`, the build with the old `cowboys.js`
(`fix2/cowboys.before.js`), to show the failure: `logs/riders-old.log`, `logs/under2-old.log`), `fix2/look2.js`
(verify2/look.js with env DIST, ONLY, SAMEH = the reference penguins at the folk's exact height, FARLOD = draw the
far skin). Shots in `fix2/shots/`. Note: re-running verify2's look/under/shots scenarios rewrote their shots in
`verify2/shots/`; a copy taken after the first look.js re-run (so all but the look-* ones are the verifier's
originals) is in `fix2/verify2-shots-before/`.

1. **The folk were not the player's species. Fixed.** `cowboys.js` no longer has its own body. At load it builds
   two `createPenguin()`s (standing, and sat with `update({ ride: 1 })`), poses them upright
   (`root.rotation.x = -PI/2 + 0.05`), and bakes them, once:
   - the skin: the penguin's own skin mesh, untouched in its own space (the face-and-belly white is painted by
     penguin.js's skin shader from that space, so it is exactly the hero's widow's-peak face flowing into the belly,
     self-lit, and does not grey when backlit), with the flippers merged in. Each person gets a clone of the
     penguin's skin material in their colour (`onBeforeCompile` and cache key carried over: one shader program, the
     player's). Past 12 m from the camera the same vertex buffer is drawn with every other ring (1,440 of 5,760
     triangles; `fix2/shots/lod-far-hattie-at-4m.png` shows it close up: still smooth).
   - everything else (beak, eyes and their shine, feet, the hat with its colours swapped in, bandana, glasses,
     straw, gloves, moustache, reed, spurs, Hollis's rocking chair): one vertex-coloured mesh per person, one material
     shared by all (`ch3-folk-1`, Lambert with a per-vertex `pgLift`, as the penguin's beak, feet and hat glow).
     What they wear is placed from the baked penguin (its eyes, beak, flipper tips, the skin's radius at a height).
   Poses: standing (Ma Hattie with her flipper up, waving), sat on a saddle (Sunny, Rosa, Abe on their mounts) and in
   the rocking chair (Hollis; the chair raises him onto the porch, `SPOTS.hollis.y` 1.2 -> 1.0, the porch floor).
   Two draw calls per person (was one); no lights (the penguins' spotlights never reach the scene), nothing added
   after load. Interface unchanged (`folk`, `f.mesh` still a Mesh with a geometry, `f.h`, `place`, `setMount`...);
   new fields `f.near`, `f.far`, `f.top`, `f.wide`, `f.shown`, `f.room`.
   - verify2/look.js: every folk now matches `createPenguin(LOOKS.ranchHand)` and the player (shots in
     `verify2/shots/look-*.png`; `fix2/shots/look-hattie-front.png` is SAMEH at 3 m: the three are one species).
   - Perf: verify2/perf.js worst 297,641 tris / 131 calls (was 236k / 123), all checks pass, no program compiled
     after the dive started, one shared folk material; mobile 248,702 / 107. part 4's own `perf.js`: worst 262,053 /
     133. Its budget line "the folk cost at most 30 draw calls and 30k triangles" was written for the old low-poly
     folk; it now reads 100k triangles (ten people at full detail, about 9k each; `fix2/perf.before.js` is the old
     file): +60,086 tris, +23 calls. Free swim (`ch3c/part3b/perf-waterville.js`): 186,414 / 113.
2. **Nobody answers "Tom sent you". Still blocked, not built.** `docs/CHAPTER3.md` (checked again: last change
   2026-12-20 16:42, "wild tide stallions come in many colours") still has only Tom's own line (cutscene 14;
   `CHAPTER3_LANDSIDE.md:16`, "line proposed"). Every spoken line in the build is the doc's word for word; a reply
   needs Joshua to write one into the doc (e.g. a first line in Ma Hattie's hello). Then it goes into `HELLO`
   verbatim and `copy.js` learns it.
3. **Porch folk floating in the sky from under the water. Fixed.** `cowboys.js` update: folk on an `air: true` spot
   (Hollis, Pip, Tumble) are not drawn while the camera is under the surface (the same test as `topside`:
   `cam.y <= topside.waveY(x, z) + 0.02`), and their marks are hidden with them; TALK still reaches them by BUBBLE/E
   from the water off the porch (the row's validity is now `f.shown`, in sight range, not `mesh.visible`).
   `fix2/under2.js`: under at 8 and 14 m off the porch, nobody drawn, no marks; E from under the water there opens
   Hollis's card; at the surface all three drawn and marked; Ma Hattie on the pier still drawn from under it.
   Shot `fix2/shots/under-porch-8m.png`.
4. **Dusty through the Wet Barn's wall. Fixed, and for everyone.** Each talk row has a same-room test (`f.room`): you
   and they must both be in the barn or both out of it (in = inside its footprint and below its eaves, y < -1.95).
   `fix2/under2.js`: outside the north, south and east walls and over the roof (which also gave TALK before): no
   TALK, no mark; in the air pocket and on the barn floor: TALK and his mark.
5. **A rider slid away the moment their card shut. Fixed.** `ride()`: when the card shuts the rider stays reined in
   where they are for 2.5 s (`TUNE.LINGER`), their loop position jumps to the loop's nearest point to there, and the
   rein then eases off slowly, so they ride on from beside you. `fix2/riders.js` (desktop and mobile): for Sunny, Rosa
   and Abe, 0.2, 0.6 and 1.2 s after the X still TALK within 5 m, a second BUBBLE tap reopens the card with no ring,
   then they ride on (6.7 to 8.8 m in 10 s) with no frame step over 0.25 m (largest 0.08). The old build fails it
   (Sunny 5.34 m at 1.2 s).

Regression after fix 2, all pass (`fix2/logs/_status.txt`): verify2's talk (desktop 120/0, mobile 112/0), steps,
quiet, misc, copy, under, look, shots (desktop, mobile), perf (desktop, mobile); part 4's talk (one run under load
failed "the card's next button is 44 px or more" at 43.99999 px, the card mid-animation; 34/0 alone), talk --mobile,
quiet, air, steps (both), bytes, copy, fit (both), perf, `fix1/fixes.js` (both), `fix1/untapped2.js`; `t4.js --mobile`,
`vfy/title.js`, `vfy/unlock.js`, `ch2/full.js --mobile` STRICT=1, `ch2/resume.js`, `ch2merge/replay/replay.js` (69/0),
`vfy/perf-reef.js` (worst 540k tris, 219 calls; the reef loads no chapter 3 file), `vfy/perf-rime.js` (452k, 171),
`ch3b/part3/{opening,relics,replay3,hat,titlefit}.js` desktop and mobile, `ch3b/part3/p2/{unlock,swim,bytes,edge,
spike}.js` + swim mobile, `ch3b/part1/art3/stills-perf.js --mobile`, `ch3c/part3b/{perf-waterville,titlefit,
cutscene}.js`. (`ch3b/part2/perf-waterville.js` itself now meets the cutscene and measures nothing; part 3b's copy is
the one that counts.)

Files: `js/cowboys.js` only (the body builder, the cast's extras, the room test, under-water hiding, the rider
release, the far skin). `penguin.js`, `talk.js`, `ch3story.js`, `main.js` untouched.
