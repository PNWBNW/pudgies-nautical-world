# Part 9: Sea snails (chapter 3, build copy `/home/user/ch3-build`)

## What was built

**`js/snails.js`** (new, `createSnails(C)`): the whole side quest, optional, never needed to finish the chapter.
- **8 snails** where the design puts them, worked out on the rock itself at load (the ids and order are
  `waterville.js` `snailSpots`; the positions there are only hints). s1: Marlow Island's south footing, about
  0.9 m down. s2: Saddle Key's footing, south-east of the porch. s3, s4: under a ledge on grape flats B and C (the
  low face). s5: the inner face of a rim rock in snail pool 2. s6: on top of a ledge on flat A. s7: the Wet Barn,
  on the stalls' top rail (4.5 m down, a breath away from the air pocket). s8: Old Wanderer, on the floor of
  snail pool 1 beside the rim rock nearest the arrival spot, with 6 tiny babies on that rock.
- **Models** (original, ink look): a spiral shell (a tapering tube with pale stripes and a white lip), a soft foot
  and raised head with a smile and rosy cheeks, two eyestalks with big eyes. One instanced mesh each for shells,
  bodies and eyestalks (8 wild + 7 tank + the baby + 6 of Old Wanderer's babies), all `inkHero`. Each snail has its
  own colours. Old Wanderer is 2.7 times bigger and sun-faded. Wild snails beyond 70 m are not drawn.
- **Hold-still pickup**: the nearest untaken snail within 1.2 m (measured from you or your flippers out in front,
  whichever is nearer, because rock keeps your middle 0.55 m off it), you slower than 0.3 m/s, the card shut, not
  riding, taming, sneaking or racing. After 1.5 s it has curled up (the body draws in under the shell, the stalks
  pull in) and lets go into your flippers. Swimming off resets it; it uncurls. A "Gentle hands" tip the first time
  you come near one; a snail pip by the air bar (with a count) while you carry any; a sparkle and a chime.
- **Giving**: TALK to Hollis while carrying. His two first-meeting lines come first if you've never talked to
  him. Then one page per snail: its name (the kids name them in the order given: Gumdrop, Captain, Sir Slime, then
  the proposed Pebble, Doodle, Sprinkles, Marigold), a picture (the right home, the right food, gentle hands, then
  the tank filling up), its name tag and "+5 pearl shells" if not paid before. The kids' chatter follows the first
  give (Pip: "Is it a boy snail or a girl snail?" Tumble: "It's a SNAIL snail.") and the second (Tumble: "No sea
  grapes, those are for the stallions!"). No text lectures; the pictures carry the lesson.
- **Pay**: 5 pearl shells per snail into `G.shells` with `hud.shellPop` (a new `hooks.shellPop`), then
  `ch3.pay(id)`, whose save writes both. Paid once per snail ever (`ch3paid`), across replays.
- **Old Wanderer** can't be carried (`take` refuses her). Hold still by her: her babies curl round her, she stays
  as she is, she counts as found (`ranch.wandererFound`), and she pays 5 once (`ch3paid.wanderer`). BUBBLE then
  reads LEAVE HER. Pressing it opens a card from the nearer of Pip and Tumble: "That one's a mama, she lives
  here!" (saved as `talked: mama`). If you swim off without pressing it, the line comes first on your next card
  with Hollis, Pip or Tumble. She can't be found again until you've left her.
- **The tank** on Saddle Key (where `surface.js` had a glass-blue box, now removed): a plank stand and wooden frame,
  glass, sand, a flat rock and a sprig of sea lettuce. The kept snails sit on the sand, rock and glass and crawl
  slowly. It is drawn whenever the camera is above the water within 90 m, so it is visible from the top of the
  water.
- **The baby**: once all 8 are found (7 given and Old Wanderer found), the next card with Hollis, Pip or Tumble
  goes on to one of Gumdrop's babies. A page with three name buttons (Jellybean, Gumball, Sugarplum, all proposed;
  nothing typed) holds the card until you pick one, by tap, click or 1/2/3. The pick is saved as `talked:
  baby-<i>`. The baby then lives in the tank by a painted name tag (a canvas texture) and waves an eyestalk when
  you swim within 9 m (then rests 7 s). Then come Pip's snail-shell charm picture and the last word: Tumble "Is the
  mama lonely out there?", Hollis "Nope. She's home."
- **The charm**: a small carved shell on a cord, placed each frame beside your stallion's seat (world space, from
  `seatAnchor`; never parented to the seat, so the stallion doesn't think it is ridden). Shown once every snail is
  paid for, while your stallion is saddled and shown.
- **Sea slugs**: 12 frilly nudibranchs in 6 colours, 4 per corral, low on the outer side of the ring's coral posts
  (taken from the reef's own coral positions, `reef.T[name].posA`), swaying a little.
- **'?'**: once you've met Hollis or found one, a row of 8 snail icons with the found ones lit.
- **Reduced motion**: nothing crawls or sways (tank, slugs, ripples). The curl stays, because it shows the hold is
  working. The wave is a still raise.

**Addendum 12 (the user's note: the penguins stood on the floor)**, in `js/cowboys.js`:
- Hollis, Pip and Tumble's surface spots moved from about 2 m of water to 3.5 m, about 20 m south of the porch
  (`key.z - 22.5`). That puts them just south of Rosa's loop round the key, so her ride doesn't pass through them.
  The kids' swim homes moved with them. Measured from the lowest vertex of each body as drawn, there are 2.7 to
  3.1 m of open water under the feet from every side (`look.js`). Ma Hattie is already in 4.35 m of water (3.4 m
  under her feet) with nothing behind her that reads as a floor, so she stays where she is.
- The treading feet paddle visibly: the baked foot swing went from 0.34 to 0.62 rad, and the tread beat from
  3.2 to 3.9 rad/s.
- Each penguin treading at the top (Hollis, Ma Hattie, Dusty in the pocket, and the kids once they've risen) gets
  the player's ripple ring: the same foam collar and outgoing rings as the sea shader's `uDiver`, drawn on one
  instanced quad each (a small ShaderMaterial, one draw call for all, built at load). It is sized to the body and
  fades in as a swimmer reaches the top.
- The tank, giving and talk all still work from the new spots. Giving happens by talking to Hollis. The tank is
  17 m from him and shows from the water (`pay.js` checks it from the top of the water off the porch).

## Files touched

- New: `js/snails.js`.
- `js/chapter3.js`: one PART_FILES row (`snails`).
- `js/ch3story.js`, 3 hunks: `pagesFor` asks the snails first (before mending day), because a Hollis card while
  carrying is the giving; `goalHtml` appends the tally; `next()` holds on a page with `wait()` (the name pick).
- `js/main.js`, 1 hunk: `hooks.shellPop(n)` (shells, the pop and the sound; `ch3.pay` saves straight after).
- `js/surface.js`, 1 hunk: the placeholder tank box removed.
- `js/cowboys.js`, 5 hunks: the spots, the foot swing, the tread rate, the ripple rings (and their update and
  `end`).

All hunks are marked `// ch3 part 9:`. No save keys were added; the part uses only `ch3state.js`'s API (`patch`,
`patchRanch`, `pay`) and `talked` ids. `penguin.js` is untouched. There are no new lights and no new
dependencies. Backups of the touched files are in `part9/before/`.

## How to test

From `/tmp/claude-0/s/926375762468/scratchpad`, with `GAME_ROOT=/home/user/ch3-build node harness.js <s> [--mobile]`:

| scenario | proves | desktop | --mobile |
|---|---|---|---|
| `ch3c/part9/pickup.js` | Real input (W/S, or the left thumb by CDP touch): swim at a snail, let go, glide in, rest under 0.3 m/s, it curls and comes at 1.5 s, the pip shows, no air warning. Swim off part-way: nothing taken, it uncurls; come back, it comes. No pickup while riding. | 11/0 | 11/0 |
| `ch3c/part9/pay.js` | Two given: named Gumdrop and Captain, the design's lines, +10, saved in `ch3paid`. Talking again pays nothing. The tank shows them from the top of the water. Reload keeps them. Replay 3: `ch3` and `ranch` gone, `ch3paid` kept, every snail back, tank empty. s1 again pays 0; s3 (new) pays 5. | 17/0 | |
| `ch3c/part9/wanderer.js` | She can't be carried. Holding still: her babies curl, she doesn't. Found, +5 once, LEAVE HER on BUBBLE, the kid's line word for word, saved. Again pays nothing. Reload keeps it. Replay: found again pays 0. Without LEAVE HER, the line comes on the next kid's card. | 15/0 | |
| `ch3c/part9/baby.js` | The seventh given (Marigold), all 8 found: the name page holds BUBBLE; 44 px+ buttons; tap or click names it. Tag, charm and the last two lines word for word. In the tank: 7 kept, the baby and its tag. It waves as you swim past. The charm on your saddle. Reload keeps it all. | 11/0 | 11/0 |
| `ch3c/part9/bot.js` | A thumbs-only bot from the arrival spot finds all 8 on the snorkel, including the Wet Barn through its door (a breath in the pocket), in 206 s of game time, with the lowest air at 26.6 s (no warning), then gives all 7 and names the baby with the 1 key. | 5/0 | |
| `ch3c/part9/look.js` | Hollis, Pip, Tumble (6 sides plus the top) and Ma Hattie (4 sides), from 1.5 m deep, 7 m off: water under every pair of feet (at least 2.69 m), with screenshots. | 2/0 | |
| `ch3c/part9/perf9.js` | The busiest views (full tank, baby, folk and ripples, slugs, pool 1, the barn): worst 297k triangles / 120 draw calls (mobile 273k / 119); no shader program built after the dive starts. | 4/0 | 4/0 |
| `ch3c/part9/calm.js` | Reduced motion: the tank and slugs hold still; the baby still waves; the pickup works. | 6/0 | |
| `ch3c/part9/shots.js`, `shots-wild.js`, `model.js` | Stills at DPR 1 into `shots/`: the tank, the folk from above and below, Old Wanderer, slugs, each wild snail, one model from 4 sides. | | |

`ch3c/part9/reg.sh "<scenario> [--mobile]" ...` runs regressions three at a time, with logs in
`ch3c/part9/logs/reg/`. Results are in the "Regressions" section below.

## Decisions and known gaps

- **"Stay that way on Replay" vs the design's Replay row.** The design says both "Snails given (and Old Wanderer
  found) stay that way on Replay" and, under Replay, "All back in their spots and the tank is empty ... pearl
  shells already paid (`ch3paid`) aren't paid twice". The save shape (part 3) deletes `ranch` on Replay, and
  `ranch` holds `snailsGiven` and `wandererFound`. I kept the save as it is: after a Replay the snails are back and
  the tank is empty, and what stays is that they are paid (`ch3paid`), so nothing pays twice. If "stay that way"
  should mean the tank stays full across a Replay, that needs a save-shape change (a key outside `ranch`), which
  this part may not add. This is flagged for the design owner.
- The baby's three names and the kids' last four snail names are proposed (the design gives only Gumdrop,
  Captain and Sir Slime).
- The tank stands on its own plank stand where the old box was (`saddleKey.tank`), beside the porch rather than
  on a modelled porch rail. The porch in `surface.js` has no rail to sit it on.
- The kept snails are small (about 0.2 m) and read from the top of the water within about 10 m of the tank.
  From Hollis's new spot (17 m away) you can see the tank, but not the individual snails well.
- Sea slugs sit on the posts' trunks. The reef's coral meshes can't be raycast (they are placed in the shader),
  so the slugs sit at a fixed offset from each coral's centre. A few may sit partly inside a thick trunk.
- Pip's "changes the water every morning" idle isn't animated. The picture on the first giving page carries it.

## Regressions (all with this part in; logs in `logs/reg/`, status in `logs/reg/_status.txt`)

| scenario | result |
|---|---|
| `t4.js --mobile` | completes, errors 0 (first run, no rerun needed) |
| `vfy/title.js`, `vfy/unlock.js` | pass |
| `STRICT=1 ch2/full.js --mobile` | ALL PASS, errors 0 |
| `ch2/resume.js`, `ch2merge/replay/replay.js` | ALL PASS; 69/0 |
| `vfy/perf-reef.js`, `vfy/perf-rime.js` | run clean (reef worst 313k / 128 at the shard hall; rime 457k / 171 at the ice hole: other maps, untouched) |
| ch3b/part3: `opening`, `relics`, `replay3`, `hat`, `titlefit`, `p2/unlock`, `p2/swim`, `p2/bytes`, `p2/edge` | 27/0, 61/0, 41/0, 33/0, 19/0, all pass |
| `ch3c/part4/talk.js` | 34/0 (the moved spots) |
| `ch3c/part5/careful.js` | 31/0 |
| `ch3c/part6/verify3/e2e.js` | 9/0 |
| `ch3c/part7/mend.js`, `ch3c/part7/replay.js` | 16/0, 18/0 |
| `ch3c/part8/full.js --mobile`, `done.js`, `perf8.js` | 10/0, 4/0, 4/0 (derby worst 388k / 134; programs steady) |
| part 9's own: `pickup` (both), `pay`, `wanderer`, `baby` (both), `bot`, `look`, `perf9` (both), `calm` | all pass (see the table above) |

## Fixes after verify1 (2026-12-23)

| verify1 finding | what was done |
|---|---|
| The tag and the baby faced north (inland) | **Fixed.** The whole tank is turned round: `tankGroup.rotation.y = Math.PI`, and `tankQ`/`tankM` are taken from the group, so the tag, the baby's slot (`dir [0,0,1]`: out at you) and the "front glass" slot are now all on the south (water) side, with the lettuce and back-glass snail inland. `verify1/tagside.js` 2/0 (facing > 0 from the south), `tankface.js` 2/0 (normal z < -0.5). Stills: `verify1/shots/tag-south.png` ("Jellybean" from the water), `tank-south.png`. |
| "Stay that way on Replay" | **Not changed: a design decision, not a part 9 bug.** CHAPTER3.md line 306 says given and found stay; line 470 (the Replay table), the save shape (`ranch` deleted on Replay) and part 10's exit criterion say they reset. Part 9 follows the save shape (no new keys allowed); what stays is the payment (`ch3paid`), so nothing pays twice. Flagged for the design owner, as before. |
| Mending day's '?' dropped the tally | **Fixed.** `ch3story.js` `goalHtml`: the mend branch appends `C.parts.snails?.goalHtml?.(esc)`. `verify1/pick.js` now shows "... Sea snails for the ranch kids: 0 of 8." on step `mend`. |
| Hollis kept inviting you to bring one by | **Fixed.** New `snails.hollisPages(q)`: once any are given, Hollis's own card is his first line, then a picture-only page (the tank as it is, with the baby's tag if named) and the tally. Used by `ch3story.js`'s default `hollis` case and by `snails.pagesFor`'s fall-through. No new spoken words. `verify1/baby.js` 14/0. |
| The naming pages didn't show the kids naming | **Fixed.** Each naming page now has Pip's and Tumble's faces (their own colours from `cowboys.js`) and "Pip and Tumble" above the name tag. Page titles stay the snail's name (the tests read them). Still: `verify1/shots/give-marigold.png`. |
| Kept snails hard to read | **Fixed.** Tank snails 1.45x the wild size (was 1.05x), the baby 0.8x (was 0.62x), their colours lerped 18 % to white, glass opacity 0.26 -> 0.15 (`TUNE.TANK_BIG`, `TANK_BABY`, `TANK_BRIGHT`). |

Also: `verify1/pick.js` check "1: not taken at 1.25 s" fails in the verifier's own logs too (`verify1/logs/pick.log`):
the scenario samples every 0.25 s of game time, so the sample at exactly +1.25 s fails `> 1.25` and the next one is
+1.5 s, already taken. It is the test's boundary, not the game (held 1.5 s, the other 14 checks pass).

The user's note (penguins must swim, not stand on the floor): `verify2/feet.js` measures Hollis, Pip and Tumble at the
giving moment: each is at the top of the water (y about 0) with 2.4 to 2.9 m of open water under its lowest point. 4/0.

## Regressions after the verify1 fixes (code last changed 01:36; logs in `logs/reg2/`, prefix `r2_`)

| scenario | result |
|---|---|
| `verify1/tagside.js`, `tankface.js`, `give.js`, `wander.js`, `baby.js` | 2/0, 2/0, 19/0, 15/0, 14/0 (`verify1/logs/`) |
| `verify1/pick.js` | 14/1: only the test's own 1.25 s sampling boundary (see above) |
| `t4.js --mobile` | completes, errors 0 (first run) |
| `vfy/title.js`, `vfy/unlock.js` | pass |
| `STRICT=1 ch2/full.js --mobile` | ALL PASS, errors 0 |
| `ch2/resume.js`, `ch2merge/replay/replay.js` | ALL PASS; 69/0 |
| `vfy/perf-reef.js`, `vfy/perf-rime.js` | clean (reef shard hall 322k / 129; rime worst 447k / 171 at the ice hole), errors 0 |
| ch3b/part3: `opening`, `relics`, `replay3`, `hat`, `titlefit`, `p2/unlock`, `p2/swim`, `p2/bytes`, `p2/edge` | 27/0, 61/0, 41/0, 33/0, 19/0, all pass |
| `ch3c/part4/talk.js`, `part5/careful.js`, `part6/verify3/e2e.js`, `part7/mend.js`, `part7/replay.js` | 34/0, 31/0, 9/0, 16/0, 18/0 |
| part 9's own: `pickup` (both), `pay`, `wanderer`, `baby` (both), `bot`, `look`, `calm`, `verify2/feet` | 11/0, 11/0, 17/0, 15/0, 11/0, 11/0, 5/0, 2/0, 6/0, 4/0 |
| `ch3c/part9/perf9.js` (both) | 4/0 each: worst 270k / 120 (mobile 276k / 119), programs 124 -> 124 |
