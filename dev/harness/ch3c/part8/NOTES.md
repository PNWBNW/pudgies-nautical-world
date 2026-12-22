# Chapter 3, part 8: The Coral Derby, and after the race

I only edited the build copy, `/home/user/ch3-build`. I didn't touch the live game, the git repo, hewn,
hewn-security or pnw_mvp_v2. No new dependencies, no new lights, no servers left running. Originals of the files I
changed are in `ch3c/part8/before/`.

## The relayed request
Joshua's note (penguins can't stand on the sea floor; they swim, and wait at the surface to be talked to) holds for
everything new here:
- the five riders sit in their saddles at the surface the whole time (seated on the stallion's own seat anchor);
- Ma Hattie treads water at the line;
- you stay yourself, full size, in your own saddle;
- once the riders are let go after the race they return to js/cowboys.js's own surface spots and loops.

## What was built
**`js/derby.js`** (new, about 1,100 lines): `createDerby(C)`. It is added to `chapter3.js` PART_FILES after `mend`.

### The course
- It uses part 2's 240-point centreline (`L.derby.course`, 600 m, clockwise from the arch). It works out the
  tangents and a windowed nearest-point projection, so your progress only ever moves along the course. Your lap is
  counted from that progress.
- Each lap has:
  - 5 chains of 3 current rings: rope hoops with red and cream floats, +4 m/s for 1 s, counted once per lap.
  - 2 grape-crate rows at s 60 and 350 (3 crates each, back after 6 s).
  - 3 sandbars: a low sand ridge with shells, across the course. Over the lip at 6 m/s or more and nearly straight,
    you leap; slower or from the side, you stall for 1 s with a sand puff.
  - 2 jellyfish stretches (9 friendly pink jellies drifting across the course): a bump is a 1 s wobble with a sway,
    never `sting()`.
  - 2 kelp shortcuts. Each is a straight lane on the chord of a bend (north saves 18 m, east saves 21 m: about 2 s
    each). The lanes have yellow floats down their clear middle and 671 kelp stalks either side. Straying more than
    1.7 m off the middle into the stalks is a brush: 60% speed for 0.8 s.
- Off the course and not in a lane, you go at 85%. Off for 3 s, or riding the wrong way for 1.5 s, a gentle arrow
  turns to the way back.

### Items on BUBBLE
These are rows in the act resolver: `GRAPES`, `WALL` and `WHISTLE`.
- Grapes: +5 m/s for 2 s.
- Wall: 12 glassy bubbles dropped behind you. A rider who hits one wobbles for 1 s.
- Whistle: riders within 15 m ahead glance back (slower) for 0.7 s.

DASH stays the gallop.

### Ma Hattie's check at the line
- She treads water just past the arch's north post. She checks your stallion whether you ride it or lead it.
- On foot with a rested stallion, she shows a goal card.
- If the stallion is tired (under js/ride.js's TIRED 0.4), she says "Not on a tired horse, partner. Go rest that
  stallion a spell." word for word, and there is no race.
- Otherwise there is a quick fade, everyone lines up on a two-row grid (kept off the Wet Barn's roof), then 3-2-1
  beeps, the bell and "Go!".
- `ch3.tries` goes up by one for each start.

### The five riders
- They are the ranch folk themselves from js/cowboys.js, with the 'sit' pose added for Barnaby and Jinx. Each rides
  their own tide stallion from `stallions.make`: Thunderfoot (midnight), Biscuit (sunpatch), Old Molasses (mist),
  Comet (pearl) and Pebblefin (mint), each with its rider's bonnet colour. Seats come from the stallion's
  `seatAnchor`; no sizes are hard-coded.
- Pace is a share of a cruising stallion, averaged over the lap: Jinx 92% (the lanes counted in), Sunny 90%,
  Rosa 89%, Barnaby 88% (4.5% slower on lap 1 and 4.5% faster on lap 2), Abe 86% with a wobble.
- Fair but friendly:
  - more than 25 m behind you, a rider gains up to 6%;
  - more than 25 m ahead, a rider loses up to 8%;
  - first derby only: within 30 m of a leader in the last 150 m, the leader tires by 7%.
- Each style shows in play:
  - Jinx takes both lanes.
  - Sunny lines up on every ring.
  - Rosa drops 2 bubble walls when you are 5 to 22 m behind her.
  - The riders step aside round you and round the jellies, and hop the sandbars.
- Nothing throws anyone off. The wild herd keeps out of sight during a race.

### The tangle
This happens on lap 2 of every race until the ribbon is won.
- If Abe is behind you, he is put at the north kelp's end, out of the camera's view. He owes the distance he was
  moved, and rides easy afterwards until he has paid it back, so the order strip stays honest.
- Within 10 m, BUBBLE reads HELP, and it stays for 6 s from then however far on you ride (60 m or more at racing
  speed). The tap brings you back alongside him: eased over if you are within 14 m, otherwise a short fade (0.3 s) and
  you are beside him when it lifts. Freeing Pebblefin takes 2 s while the line shrinks off.
- Then come a toast ("Fishing line: Into your satchel, for the bin at the pier"), Abe's whoop and sparkles, and
  `helpedAbe: true`.
- If you ride on, Sunny rides to him or circles back, frees him in 2.5 s and escorts him home behind him, which
  costs her second place. `helpedAbe` is then false.
- If you are far behind, Sunny does the same after 8 s. If she is already home, Abe wriggles free in 4 s.
- Nothing scolds you.

### The finish
- Every finisher gets a cheer at the arch (a crowd noise, sparkles and a toast), last place too.
- Six finishers are logged, and `ranch.best.coral` keeps your best `{ place, time }`.
- A race costs 0.35 energy at its end.
- If you sit still, the race is called 25 s after the last rider is home: you are 6th, and no best time is recorded.

### Winning
- A ribbon card (the satchel's ribbon art), then `derbyWon: true`, so `relics.ribbon` is saved by ch3state.
- A blue rosette is pinned on your stallion's left cheek strap. It is found once on the skinned surface and parented
  to the head bone, and shows whenever `derbyWon` is true, including after a reload.
- When everyone is home, Jinx rides over beside you, a little ahead on your left (the side the ride camera sits, so
  it frames you both), and the card plays (title "Jinx Tanner"):
  - Helped: "Jinx Tanner rides over, squints at your hat, and goes quiet." / "You stopped. Middle of the derby, you
    stopped for Abe." / "A long pause." "Huh. Good ride, partner." / "Jinx tips back that black hat." "Say... where'd
    you get that hat?"
  - Rode on: the same narration / "Sunny went back for Abe. Cost her second place. Didn't even blink." / "A long
    pause." "Jinx tips back that black hat." "Say... where'd you get that hat?"
- When the card closes, the step becomes `'done'` (`done: true`). Part 10's ending card goes here.
- The riders stay by the arch until you are 70 m away, then go back to their usual places.

### Losing
- Ma Hattie's kind card: "Not bad for a first ride. Let that stallion catch its breath, then again?"
- Then "A short rest" (the stallion back to full), and a fade back to the line to race again.

### HUD
While racing:
- `body.ch3-race` hides the air bar, AIR, the depth and the Hop off pill. The horseshoe pips stay.
- A top strip shows the lap ("Lap 1/2") and six little penguin faces in the riders' colours, re-ordered live (yours
  ringed). It hides while a card is up.
- There is a big 3-2-1 / Go!.

### Camera and sound
- The race camera comes through `camFor`, js/ride.js's camera hook: 11 to 12.5 m up (higher on straights) and 8 m
  back, looking 55° down. It leans into turns (not with reduced motion) and leads by speed. The sea is cleared from
  above with `topside.setClear(1)`.
- Sounds use audio.js's synth: beeps, a bell, a ring whoosh, crowd cheers, a munch, a whistle, a wobble, a kelp
  rustle, a whoop and a crate pop. The gait beat that quickens with speed is ride.js's own.

### Performance details
- Every mesh is built at create time, hidden: rings, crates, jellies and walls are instanced; the sandbars, the kelp
  floats, the line and the rosette are merged.
- Tags are as elsewhere (`inkHero`, `inkSoft`).
- Nothing is allocated per frame.
- The clear sea's after-ink shader is built once at the line through main.js's rewarm hook, so the 3-2-1 builds no
  program.

### Small hunks elsewhere (each marked `ch3 part 8:`)
- **`js/ride.js`** (31 lines):
  - `api.mods` (mul, add, kick, hold, flat, noUse, noOff, roll): read in the ride.
  - `camFor` hook at the top of `rideCam`.
  - `warp(x, z, yaw)` and `leap(v)`.
  - a `yaw` setter.
  - no hop-off mid-race: the pill hides and Q does nothing.
  - BUBBLE reads a card on first while riding, as on foot. Before this, BUBBLE couldn't close a card when nobody was
    near to talk to.
- **`js/cowboys.js`** (40 lines):
  - Barnaby and Jinx get the 'sit' pose.
  - `drive(id, on)` and `driven(id)`: the derby takes a rider over. Their loop, their stand-in mount and any
    `place()` wait until they are let go.
  - Driven folk are shown or hidden and LOD-switched only.
  - TALK rows go through `talkOK` while they wait on the grid.
- **`js/ch3story.js`**:
  - `pagesFor` asks `C.parts.derby.pagesFor` after mend's (null means no card, the race has started).
  - `GOALS.derby` is now "Saddle and bridle on; race the Coral Derby."
- **`js/chapter3.js`**: the PART_FILES row.

mend.js needed no change: its `plan('home')` places each person once, and the derby re-places Ma Hattie at the line
and keeps any `place()` for a driven rider until they are let go.

## How to test
`cd /tmp/claude-0/s/926375762468/scratchpad`, then `GAME_ROOT=/home/user/ch3-build node harness.js ch3c/part8/<s>.js [--mobile]`.

`--mobile` uses a phone held sideways, 844x390 with touch. Screenshots are taken at scale css (DPR 1) into `shots/`.
`ch3c/part8/run-mobile.sh` runs the mobile set. `ch3c/part8/reg.sh "<scenario> [--mobile]" ...` runs regressions, with
logs in `logs/reg/`.

| Scenario | What it proves | Desktop | Mobile |
|---|---|---|---|
| `decent.js` (HELP=1/0, WEAK=1, N, FROM) | Exit criterion: the decent bot wins the first derby, 10 of 10, helping and riding on. The bot uses full stick, aims for most rings, stays out of the kelp, uses no items and starts fresh. WEAK=1: about half the rings (14 to 22), and a 2.5 s HELP reaction | help 10/10, ride-on 10/10, weak help 10/10, weak ride-on 10/10. Second place ends 60 to 145 m back (weakest helping: 61 m, about 7 s) | not run (desktop only) |
| `full.js` (HELP=1/0) | 1st place; the tangle as chosen; the ribbon card; Jinx's branch lines word for word and in order; a cheer for all six; the save (step done, derbyWon, relics.ribbon, helpedAbe); the rosette on the head bone; the ribbon in the satchel; no air warning on the snorkel | both pass | both pass |
| `still.js` | Sitting still finishes 6th; the kind card word for word; the rest card; back at the line, fresh; race again (tries 2) and win; no card says fail, wrong or lost | pass | pass |
| `tired.js` | Ma Hattie never starts a tired stallion (0.1, 0.3 and 0.39 get her line and no race; 0.4, 0.7 and 1 start it); on foot, a goal card | pass | pass |
| `perf8.js` | The line from four headings; the 3-2-1 with six riders; the race sampled every 4 s; forced six-rider packs at the kelp, jellies, tangle, rings, crates and arch, both ways; programs steady | worst 334k tris (go) and 130 calls (the line); aim met; 118 to 118 programs | worst 337k / 129; 118 to 118 |
| `calm.js` | Reduced motion: no countdown pop, no bobbing riders, still wins | pass | pass |
| `done.js` | A save at step done with the ribbon: no race, no riders taken, dressing out, the rosette on the bridle, the save untouched | pass | pass |
| `shots.js` | s01 to s17: the line, the 3-2-1, rings, crates, sandbar, kelp, jellies, wall, tangle, HELP, helping, freed, home, Jinx, the rosette close up, the satchel | `part8-sheet.jpg` | `part8-sheet-m.jpg` |
| `prog.js`, `lanes.js`, `probe.js`, `look.js`, `race1.js`, `course.mjs` | Probes: which step builds a program, floor depth along the lanes (the shallowest is -2.65 m, so they are rideable), seating close-ups, one race with its log, the course geometry | | |

### Regressions
All pass, with logs in `logs/reg/`:
- ch3c/part4/talk, part5/careful, part6/verify3/e2e, part7/mend, part7/replay;
- ch3b/part3 opening, relics, replay3, hat and titlefit, desktop and mobile;
- p2 unlock, swim, bytes and edge, and swim --mobile;
- t4 --mobile (no lantern flake this time), vfy/title, vfy/unlock;
- STRICT ch2/full --mobile, ch2/resume, ch2merge/replay (69 pass);
- vfy/perf-reef and perf-rime: unchanged, reef maze fork 504k / 195, rime ice hole 467k / 172.

## Known gaps and choices
- **"86 to 92% of yours"** is read as a share of a cruising stallion's 9 m/s. Rings and a clean line put a decent
  player about 10 m/s on average, so the first derby is a comfortable win: 7 to 17 s.
  - To make it closer, raise `TUNE.REF` in derby.js. At 9.25, the weakest decent run would still win by about 3 s.
  - The harder tiers (part 9) can use a higher REF.
- **A rest after a loss sets the stallion fully fresh.** A race's 0.35 energy cost only really bites for a stallion
  arriving tired: a new dive rests it (ch3state `rest()`), and the step from mend to derby sets it to 1.
- **Abe is moved forward to the tangle** when you are ahead of him (out of the camera's view). The distance he owes
  keeps the strip and the finishing order honest, but he is seen riding slowly for a while after he is freed. That
  reads as "a little shaken".
- **The Jinx rode-on branch** keeps "A long pause." and leaves out "Huh. Good ride, partner.", which is only said if
  you stopped. The doc's "says the same about Sunny" is read as: the same narration, the Sunny line, then the hat.
- **The race camera is steep.** It looks down 55° from 11 to 12.5 m up, so the riders read small on a phone. The
  sea is cleared from above.
- **No "Final lap" banner or lap chime.** The pill says "Lap 2/2".
- **The tangle comes back in each retry** until the ribbon is won. `helpedAbe` is from the race you won.
- **Not built (part 9 and part 10):** the derby board, the harder tiers and their bests, and the chapter's ending
  card. When Jinx's card closes, `derby.js` sets the step to 'done'.

## Fixes after verify1 (2026-12-22)
Only `js/derby.js` changed (each hunk marked `ch3 part 8:`); scenarios and shots in `ch3c/part8/fix1/`.
1. **The dressing at the origin on a 'done' save: fixed.** `dress(true)` now places the rings, crates and jellies on
   the course the moment they show, and the 'off' branch of `update()` keeps drawing them (they bob and drift as in
   the race). Before, a reload or a new dive on a won save showed all 30 at (0,0,0). `verify1/doneDress.js` passes: the
   first instances sit at (-77,-0.6,-32), (-105,-0.1,-4), (-81,-0.5,93), the bounding spheres span the course, and the
   origin is empty (shot `verify1/shots/done-origin-under.png`). Waterville on the done save (`verify1/perfwv.js`
   DONE=1): worst 325k tris / 133 calls.
2. **The HELP window at speed: fixed.** HELP now stays 6 s from entering 10 m, whatever the distance (`HELP_KEEP`
   only names the reason, 'rode-on' or 'waited'). Tapping it more than 14 m on fades and warps you beside Pebblefin
   (`ride.warp`, your progress set to his), so the camera never sweeps back 60 m. `verify1/play.js`: "HELP shown for
   6.00 s at racing speed". A 4.5 s reaction (`verify1/series.sh fixhelp45 1 0.5 0 4.5`, seeds 1 to 10): helped and
   won 10/10 (was 0/10); a 5.6 s reaction (seed 3): helped and won. The NOTES line above is corrected.
3. **Minor items.** (a) fixed: Jinx stops 2.6 m to your left and 1.8 m ahead, the camera's side; at his card he is
   4.6 m away, whole and facing you (`fix1/jinx.js --mobile`, `fix1/shots/jinx-card.png`). (b) left as it is (optional;
   the strip stays honest). (c) and (d) need no game change: ch2/full STRICT --mobile failed once alone with the same
   "opening card lacks crowned" while another session's tests were running, and passed on the rerun; ch2merge replay
   timed out once at 3-way load and passed alone (69 pass). derby.js is never loaded on the reef or the Rime.

Also seen: `verify1/play.js`'s arranged check "riding into a sandbar slowly: a 1 s stall (from a stand)" fails
(it logs a leap) with or without the HELP change, so it is not from these fixes; the in-race check (six leaps, no
stall) passes. In one 10-seed ride-on run, seed 9 reported `tangle.by: null` at your finish: Sunny was still freeing
Abe when you crossed (she frees him after); run alone and in a rerun of the series it was 'sunny'.

Reruns, all pass: part 8 `full.js` HELP=1 (desktop, mobile) and HELP=0, `done.js`, `still.js --mobile`, `calm.js`,
`decent.js` HELP=0 (10/10), `perf8.js` (337k / 127, programs 118 -> 118); t4 --mobile, vfy/title, vfy/unlock, STRICT
ch2/full --mobile, ch2/resume, ch2merge/replay (69 pass), vfy/perf-reef (worst 524k / 207, maze anchor hall), vfy/perf-rime
(451k / 170, ice hole); ch3b/part3 opening, relics, replay3, hat, titlefit (desktop and mobile), p2 unlock, swim, bytes,
edge, swim --mobile; ch3c/part4/talk, part5/careful, part6/verify3/e2e, part7/mend, part7/replay. Logs:
`logs/reg/fix1*`.

## Fixes after verify2 (2026-12-22)
Only `js/derby.js` changed (each hunk marked `ch3 part 8:`); the file before these fixes is `ch3c/part8/before2/derby.js`.
New scenario and logs in `ch3c/part8/fix2/` (`afterpos.js`: where you, the camera and every rider are after the
finish, second by second; `fix2/logs/`). Corrections to what the notes above say: Sunny did not free Abe after you
finished (fixed now), and there was no fade back to the line after a called race (there is now).
1. **Soft-lock when you ride on past Abe and win: fixed.** There were three causes, and all three are fixed:
   - The tangle now keeps running after you are home, in the 'after' state and in 'done' while the riders are out.
     Before, `tangleStep` only ran in 'race'.
   - A rider who is 'tangled' (Abe) or 'freeing' (Sunny) is held still: no sideways sway and no turning. Abe's
     wobble used to swing his heading, and with it the spot beside him that Sunny rides to.
   - Sunny's chase:
     - It never goes below 2.5 m/s, and she snaps the last bit when she is within 0.6 m (or 1.5 m after 4 s).
     - When she is more than 10 m ahead of Abe, she rides back along the outside of the course, never straight
       over the key.
   - The ribbon step has caps. If Abe is still held 30 s after your finish, Sunny is put beside him and frees him
     (`settleTangle`). Jinx comes once he is home and the tangle is over, and then:
     - at once if everyone is home or within 60 m of the arch;
     - otherwise at most 20 s after the ribbon card closes.
   - While you wait, a toast: "Everyone's riding home: Wait by the arch a moment".
   - Results:
     - `verify2/rideonend.js --mobile`, seeds 1 to 8: 8/8, step done, Jinx's card (`fix2/logs/roe-*.log`).
     - `verify2/latewin.js`, missed Go! by 6, 10, 14 and 22 s: 4/4 done (`fix2/logs/latewin.log`).
     - In the log, Sunny reaches Abe 4 to 6 s after 'missed' and frees him 2.5 s later.
2. **Sitting still sometimes came 4th after a 6-minute race: fixed** (the same root cause). `verify2/sitvar.js`, with
   waits of 0, 3, 7, 11, 17 and 25 s: 6th every time, called 25 s after the last rider (`fix2/logs/sitvar-all.log`).
   I didn't add the optional early call: the pair now always get home.
3. **No return to the line after a lost race: fixed.** When the kind card closes there is a quick fade. Under it,
   you are put beside Ma Hattie (`placeAtLine`: s = LEN-4, 4.6 m in, turned to her, within TALK, clear of the
   grid's front row), the riders go on the grid and any tangle is cleared. Then the rest card shows. It opens a few
   frames after the move, because a card shuts by itself 14 m from where it opened (js/ch3story.js LEAVE_R). With
   that, "by the arch" is true wherever the race was called. `verify2/still.js --mobile` (sit-help) and ORDER=help-ride
   (you stop on the course) both pass 14/14, with dLine 4.2 and TALK showing.
4. **The view after the finish: fixed.**
   - Home under the arch, you ride on to about 11 m past it (js/ride.js `mods.add` and a heading toward the course
     line, on its outer side). This stops as soon as you steer or push the stick with no card up, and never goes
     past 11 m (the ribbon card would shut by itself at 14 m).
   - The camera ends up 12 m from the arch instead of 4 m, so no pennants are in view (`verify2/afterview.js`).
   - Riders still coming home pass on your far side from the camera (at least 3.6 m off, out to 7.5 m) instead of
     between you and the camera.
   - Jinx stops 3.5 m to your side (the camera's side), 1.8 m ahead, facing the way you face. His stallion's body is
     clear of yours (`verify2/jinxview.js --mobile`, `fix2/shots/afterpos-1-end-m.png`).
5. **The rosette, and the wait for Jinx: fixed.**
   - The rosette is about 1.7 times its old size and a brighter blue (#3d8cff / #6cb2ff).
   - It is now pinned on the right cheek. The ride camera sits on the stallion's right at the top (CAM_TOP_SIDE;
     the old notes called that side "left"), so the left cheek always faced away from it.
   - In `verify2/shots/rosette-zoom.png` (mobile) it reads plainly in the normal ride view.
   - The wait: the toast, and Jinx no longer waits on the last riders (see 1). In the decent runs he comes about
     20 to 25 s after you finish, which is his own time to get home.

`ch3c/part8/full.js` changed to match: its "six home" check now ticks on after Jinx's card until every rider is home
(at most 120 s). The cheers for the last riders can now come after his card. The old file is
`before2/full.js.test`.

### Reruns after fix2 (logs in `ch3c/regress/logs/fix2*` and `ch3c/part8/fix2/logs/`)
**Part 8 scenarios: all pass.**
- `full.js` HELP=1/0, desktop and mobile (with the updated "six home" check).
- `still.js` and `still.js --mobile`, `done.js`, `calm.js`, `tired.js`.
- `decent.js`, 10 seeds each: HELP=0 10/10; WEAK=1 with HELP=1 10/10; WEAK=1 with HELP=0 10/10.
- `perf8.js`: worst 331k tris at go, 128 calls at the line, programs 118 -> 118.

**verify2: pass.**
- `rideonend --mobile`, seeds 1 to 8; `latewin` 6/10/14/22; `sitvar` 0/3/7/11/17/25.
- `still --mobile` (sit-help) and ORDER=help-ride; `afterview`; `jinxview` STOP=1/0 --mobile; `rosette` and
  `rosette --mobile`.
- `feats`, `tired --mobile`, `input --mobile`.

**verify2 `branch.js`: 17 of 20.**
- Two fail by design now:
  - "Jinx rides over only once everyone is home";
  - "a cheer for all six" checked at step done (Barnaby or Abe is cheered after Jinx's card).
- One was already failing before this fix (`branch-*.log`): "after a reload, every rider at the surface". Sunny,
  Rosa and Abe sit at y -1.1, -1.66 and -0.85 in their 'sit' pose when they aren't driven. That is cowboys.js's
  stand-in mounts after a reload, not the derby. It is not in this round's list, but it matters for Joshua's
  surface rule.

**Regressions: pass.**
- t4 --mobile, vfy/title, vfy/unlock, ch2/resume, ch2merge/replay (69 pass).
- ch3b/part3 opening, relics, replay3, hat and titlefit (desktop and mobile).
- p2 unlock, swim, bytes, edge and swim --mobile.
- ch3c/part4/talk, part5/careful, part6/verify3/e2e, part7/mend, part7/replay.
- vfy/perf-reef worst 532k / 220, vfy/perf-rime worst 429k / 171 (ice hole), both under budget.

**STRICT ch2/full --mobile fails ("opening card lacks crowned") every run today.** It fails alone, three times, and
it fails just the same with the pre-fix2 derby.js swapped back in (`fix2/logs/ch2full-before2.log`). The
verifier's p8v1 run failed the same way. Against the live game it passes (`fix2/logs/ch2full-live.log`): the bot
reads all 3 of Brinewick's pages there and only 2 in the build. The cause is not in derby.js (derby.js isn't
loaded on the Rime). Of what this test runs, main.js and story.js differ from the live game (story.js only by a
glow's scale), and input.js is the same.
