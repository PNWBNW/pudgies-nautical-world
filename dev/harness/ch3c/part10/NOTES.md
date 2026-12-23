# Chapter 3, part 10: Replay, the harder derbies, the hand-over to chapter 4

The build copy is `/home/user/ch3-build`. Originals from before this part are in `ch3c/part10/before/`.

## What was built

- **The ending card** (`js/ch3end.js`, new; a row in `js/chapter3.js` PART_FILES).
  - It follows Jinx's card. derby.js sets step `done`, so `ch3.done` and the save's `completed.ch3` follow.
  - It uses the clam card's pattern: an original SVG (a sunset, corral #1's gate with the blue ribbon, something leaping far out), kicker "The Coral Derby", "Chapter three complete", Jinx's question as the quote, the doc's paragraph word for word as the lede, a few stats (your stallion, the Coral Derby best, snails found), and "Keep exploring".
  - It pauses play and takes the focus. Escape or the button closes it.
  - Closing it is saved as `talked 'ending'`, then a one-time tip (`tip-board`) points to the derby board.
  - A `done` save with the card unread shows it 1.2 s into the next dive. This includes part 8/9 era saves, on purpose.
  - Under reduced motion the leap holds still. The card sits at z-index 40, over the hop-on pill.
- **The derby board** (`js/derby.js`): a post and a board with coral, teal and gold bands and a rosette, on the pier at (-44.5, -48.7).
  - It is shown only at step `done`. Its act row has `word: null`, like the rules board, so you open it by tapping its mark or with Tab and Enter.
  - The card has three big buttons (Coral Derby, Reef Cup, Tidal Crown), each with its laps and its best ("Best: 1st, 2:12.3" or "Not ridden yet"). Keys 1, 2 and 3 pick on desktop.
  - TALK to Ma Hattie at `done` gives the same picks. Picked through her, she checks you at once: tired, her "Not on a tired horse" line; on foot, "Saddle and bridle on; race the <name>."; otherwise the line-up.
  - Picked on the board, a toast says to talk to Ma Hattie at the line. The riders go to the grid and Ma Hattie to the line.
  - If you leave the line for more than 4 s at over 90 m away, they go home.
- **The tiers** (`TIERS` in derby.js, set by `setTier`):

  | Tier | Laps | Rider pace | Rubber-banding | Kelp lanes | Extras |
  |---|---|---|---|---|---|
  | Coral | 2 | 86–92% | strong (×1) | Jinx | last-stretch help in the story race only |
  | Reef Cup | 3 | 94–99% | gentle (×0.4) | Jinx, Sunny | the second course through the north kelp |
  | Tidal Crown | 3 | 98–103% | none | Jinx, Sunny, Rosa | night, lantern buoys, more jellies |

  - **The rider pace numbers.** Each rider's pace is mapped from its story base (0.86..0.92) into the tier's range. In the harder derbies, "100%" is `ref`: 12.5 m/s in the Reef Cup (a rider who gallops now and then) and 14 m/s in the Tidal Crown (a rider who gallops on every straight). It is not the bare cruise. (Fix round 1: it was 10 m/s, a rider on rings alone, so anyone who galloped won the Crown by about 55 s.)
  - **The Reef Cup's second course** is `NORTH2`: s 84–210, 7–9 m outside the north lane. Opening it hides the stalks on its middle (`kelpGateMesh`) and shows its floats (`float2Mesh`). Both share the existing geometry and material.
  - **The night.** The derby passes `setNight(k)` to `js/waterville.js`:
    - The fog and the dome go toward navy, and the hemisphere light is dimmed (×0.4) and cooled. Its colour goes back exactly at 0.
    - The sun is dimmed (×0.16).
    - The sand's caustic glow fades through a shared `uNightK` uniform, and the surface's underside darkens.
  - **The night above the water.** It also passes `setNight(k)` to `js/surface.js`: the sky, haze, sun and sea colours go toward a starlit blue and the clouds thin. Day 0 is put back from copies.
  - **No new lights.** The lanterns are a basic core plus an additive glow on every other buoy pair. The glow is a 1.1 m sphere whose vertex colours fade it to nothing at the rim, as seen from above. They bob, and they don't flicker under reduced motion.
  - At night the sand's albedo is also taken down and cooled (×(0.4, 0.5, 0.84) at full night, through the same `uNightK`; ×1 exactly by day).
  - **The extra jellies** come from their own seeded random, so the story's rolls are unchanged.
  - **Bests and stamina.** Each tier keeps `ranch.best[tier]` (better place, then time). A harder tier is added to `ranch.tiers` the first time it is ridden.
  - Each race checks the stallion is rested (0.4) and costs 0.35, so two in a row are allowed and the third is refused. After the chapter there is no long rest card: a result card shows the tier, "First across the arch!" or "2nd across the arch.", the time, "A new best!" and the best.
  - The riders' shaders are built under the board's card the first time a tier is picked (`hooks.rewarm`), not during the race.
- **Jinx turns back first.** In the harder derbies the tangle is on, and Jinx, not Sunny, turns back for Little Abe the moment he is caught (toast "Jinx Tanner turns back").
  - You can still get there first and HELP. If Jinx frees him, he rides home with Abe.
  - Tries, `helpedAbe`, the ribbon and the chapter's cards belong to the story's race only.
- **Replay**: `replayChapter(3)` from part 3, unchanged. Ranch and ch3 go (stallion, snails given, bests, tiers). What is kept: relics including the ribbon, look, ch3paid, shells, bait, points, other maps' fish, completed. The board hides until the chapter is done again.
- **A '?' line** at `done` points to the board (`js/ch3story.js`, one line).

No new save keys (only `talked` ids, and `ranch.best`/`ranch.tiers`, which part 3 already validated). No new lights, dependencies or CSS files. `js/penguin.js` is untouched. Ma Hattie at the line treads 12 m before the arch and 13.5 m out (3.1 m of water), and every rider sits on a stallion.

## Files touched

- `js/derby.js`: most of the work, the new code commented `ch3 part 10`.
- `js/ch3end.js` (new).
- Small hunks marked `// ch3 part 10:`:
  - `js/chapter3.js` (1 row)
  - `js/ch3story.js` (1 line; fix round 2: 3 more lines, the `stay` card)
  - `js/waterville.js` (`setNight`, the floor and surface uniform, the hemisphere tint)
  - `js/surface.js` (`setNight`)

## How to test

Run from `/tmp/claude-0/s/926375762468/scratchpad`, with `GAME_ROOT=/home/user/ch3-build node harness.js <s> [--mobile]`. Or run `ch3c/part10/reg.sh "<s> [--mobile]" ...`, which writes logs to `ch3c/part10/logs/reg/`.

| Scenario | What it proves | Desktop | --mobile |
|---|---|---|---|
| `ch3c/part10/chapter.js` | **The whole chapter on the snorkel**, from a fresh chapter-2-complete save to the ending card, one page, thumbs, BUBBLE, DASH, the pill and taps only: the opening, hello, Dusty, 3 grapes dived for, DROP, hide, it comes, creep, DASH, the tame, a tapped name, ride home, the 3 jobs, mending day, supper, a swim to corral #1, hop on, ride round the pier's west end to Ma Hattie, TALK, the Coral Derby with HELP, the ribbon, Jinx, the ending card. A watcher on every tick and real frame: the only jumps over 1.5 m are the game's own (the stall walk-off, 1.6 m, and the line-up fade, 11 m). No air warning (lowest 26.6), never floated up, one stallion. 422.7 s of game time. | | 17/0 |
| `ch3c/part10/replay.js` | A finished save with bests in 3 tiers, 2 tiers, snails, a stallion, ch3paid, shells, bait, points and fish on 2 maps, then a title replay: ch3 and ranch deleted, Waterville's counts, records, firstDepth and seen cleared, the 12 kept fields byte for byte, other fish kept. All 16 panels tapped through, the compass traded again (at panel 12), relics byte-identical, step arrive, no stallion of yours, the board not offered, one stallion after a new tame. | 31/0 | 31/0 |
| `ch3c/part10/board.js` | No board before done; at done, its mark is tapped and the card shows 3 tiers with laps and bests. Reef by a real tap (3 laps, pace, lane open, lanes); keys 1 and 3; Coral and Crown settings. The Crown raced: night, lanterns, Jinx turns back first, the result card, 0.35 energy, its own best, the day back. A second race at 0.65 is allowed and keeps a better best. The third, through Ma Hattie's picks, is refused with her tired line. No "fail", "wrong" or "lost". | 25/0 | 25/0 |
| `ch3c/part10/ending.js` | The story derby won, then the ending card. The lede is compared with `docs/CHAPTER3.md` (word for word). Paused and focused; the stats; step done, done and completed.ch3 saved; closed by a tap, remembered, the tip; not shown again after a reload; an unread done save shows it; reduced motion; Escape. | 13/0 | 13/0 |
| `ch3c/part10/tiers.js` | Bots over seeds on reef and crown: places and times, and Jinx turns back first every time. It was run with `KINDS=decent,strong SEEDS=2`. After fix round 1: reef strong 1st, 1st (2:08, 2:05); reef decent 6th, 6th (it never gallops); crown strong 4th, 2nd (it also goes back to help); crown decent 6th, 6th (called). The `sit` kind (sitting still comes 6th) was not run. | 4/0 | |
| `ch3c/part10/perf10.js` | The pier at the board; Reef and Crown (night) at the line, the 3-2-1, the race, and a forced pack at 6 stretches. Worst 386k triangles and 123 calls (budget 600k/260, aim 480k/210). No shader built after the pick. | 4/0 | 4/0 |
| `ch3c/part10/full8.js` | A copy of part 8's `full.js` that presses Keep exploring on the new ending card (it pauses play, so the last riders' cheers wait for it). | 10/0 | 10/0 |
| `shots.js`, `smoke.js`, `night.js` | Stills at DPR 1 into `shots/` (the board, the card, the night race, the Reef Cup lane, the ending card at 844x390 and 390x844, Ma Hattie's tired line). | | |

`tail.js`, `route.js`, `progprobe.js`, `probe.js`, `lane2.js` and `dbg.js` are probes and debug aids, not exit tests.

## Regressions (all on the build copy)

- **Passed:**
  - `t4.js --mobile` (completes, errors 0, first run)
  - `vfy/title.js`, `vfy/unlock.js`
  - `STRICT=1 ch2/full.js --mobile`, `ch2/resume.js`, `ch2merge/replay/replay.js` (69/0)
  - `vfy/perf-reef.js`, `vfy/perf-rime.js` (errors 0)
- **ch3b/part3, all passed:**
  - opening 27/0, relics 61/0, replay3 41/0, hat 33/0 and titlefit 19/0, each on desktop and --mobile
  - p2 unlock, swim (and swim --mobile), bytes and edge
- **Earlier ch3c parts, all passed:**
  - part4 talk 34/0
  - part5 careful 31/0
  - part6 verify3 e2e 9/0
  - part7 mend 16/0 and replay 18/0
  - part8 done 4/0, perf8 4/0, tired 14/0, dom, calm, lanes
  - part9 bot 5/0, pay 17/0, baby 11/0, look 2/0
- **One test needed a copy:** `ch3c/part8/full.js` fails 9/1 because of the new ending card ("six home": the card pauses play before the last riders are home). The copy `ch3c/part10/full8.js` closes the card first and passes 10/0 on both. Use it from now on.

## Known gaps

- At night the floor reads as a dark blue-grey now (fix round 1), not black. There are no new lights and no full-screen tint (that reads as the screen going wrong, as the squid's blackout did). The rocks and seagrass keep their own materials, so they stay a little bright.
- The board's card shows keyboard hints (1, 2, 3) on fine pointers only. Its buttons are 52 px tall (46 px on short screens).
- The first harder derby picked in a dive builds the riders' shaders under the board's card, which can be a short stall on a phone. Picking through Ma Hattie does the same.
- `ch3c/part8/full.js` itself is now out of date (see above). The other old tests listed in `ch3c/regress/` were not chased.
- "Chapter 4 opening" is not built, as asked. The card ends "That's chapter four."

## Fix round 1 (verify1's three findings, 2026-12-23)

Tests, probes and stills are in `ch3c/part10/fix1/`; the logs are in `fix1/logs/` (runner `fix1/reg.sh`). Before this round the notes were as in `fix1/NOTES.before-fix1.md`.

**1. The harder derbies weren't harder for a player who gallops. Fixed: `ref` is now set by a galloping rider.**
- **Reproduced.** `verify1/margin.js` and `fix1/margin2.js`, which adds two players: mash (DASH at every pip) and half (a burst every 8 s). At `ref` 10:

  | Player | Average speed | Result |
  |---|---|---|
  | plain | 10.1 m/s | wins the Reef Cup by 6 s |
  | half | 12.7 m/s | wins both by about 30 s |
  | gallop bot | 14.4 m/s | wins both by about 39 s |
  | mash | 15.6 m/s | wins both by about 42 s |

  The riders average about `ref`.
- **Root cause.** `TIERS.reef.ref` and `TIERS.crown.ref` were 10, which is a rider on rings alone. A race gallop costs no energy, and a pip comes back every 3 s.
- **Fix.** In `js/derby.js` `TIERS`, Reef Cup `ref` 12.5 (close for a rider who gallops now and then) and Tidal Crown `ref` 14 (close for a rider who gallops on every straight). The comment above `TIERS` records what each kind of player averages. The gallop itself is not limited in races: it is the skill the story teaches, and `ride.js` is untouched.
- **After** (`fix1/m-*.log`, `fix1/logs/v-margin-*.log`; rerun with verify1's own `margin.js`):
  - Crown, galloping bot: 1st in 2:06.2, Sunny 39 m behind (about 2.7 s), Rosa 3.4 s, Barnaby 4.1 s.
  - Crown, mash: 1st by about 13 s. Half: 4th. Plain: 6th (the race is called 25 s after the last rider is home).
  - Reef Cup, half: 1st by about 6 s. Galloping bot: 1st by about 20 s. Plain: 6th.
  - `verify1/tiers-real.js`: the galloping bot now wins the Reef Cup (2:05.0) and comes 2nd in the Crown.
- **For Joshua.** The Crown is tuned for a rider who gallops on every straight. A player who never gallops now comes last in both harder derbies, because the field rides in a tight bunch. To tune the Crown for a different player, set `ref` from the table above: about 15.5 for "only DASH at every pip wins", 12.7 for "a burst now and then". If the Reef Cup should be winnable without galloping, its `ref` goes back to about 10.3.

**2. Ma Hattie's feet lined up with the arch post seen from the north. Fixed: she was moved off the post's sightline.**
- **Reproduced.** `verify1/look2.js`, and `fix1/look8.js` from 8 sides at 4 and 7 m, 1.2 and 2 m deep (`fix1/shots/sheet-cur.jpg`).
- **Fix.** Her line spot is now 12 m before the arch and 13.5 m out: (-49.4, -26.8), 3.09 m of water, feet gap 2.24 m, and 8 m from the north post. `fix1/sight.js` checks 16 sides: the post is now behind her from none of them (`fix1/shots/sheet-new.jpg`, `pair-n.jpg`, `crops.png`).
  - `placeAtLine` (where you come back after a race lost) moves with her: 3 m nearer the arch and 3 m in, about 4 m from her and 4 m from the grid's front row. `me.prog` and `me.lat` match it.
  - Every test reads `D.lineSpot` or `cowboys.where('hattie')`, so none needed a change.
- **Still there, and why.** From the north and north-north-west only (the inside of the loop, not a side a player comes from), the Wet Barn's roof is 18–20 m behind her. Its ridge is 0.9 m down, the same depth as her feet, so a camera at that depth sees the roof line at her feet.
  - `fix1/sight.js` shows that every spot within reach of the line, 3 m deep or more, has the pier or the barn behind it from the north. They span x -58 to -21 straight south of the line.
  - From the sides a player comes from (the board to the south-east, round the pier's west end to the south and south-west, home past the arch to the west, the grid), there is open water under her.
- `verify1/shots/look2-*.png` were overwritten by the rerun at the new spot. The originals showed the old spot, as `fix1/shots/cur-*.png` still does.

**3. The Crown's night read as a murky day, and the lanterns were faint. Polished.**
- The sand's albedo is now ×(0.4, 0.5, 0.84) at full night (`js/waterville.js`, the floor's `color_fragment`, through `uNightK`; ×1 exactly by day). The race's floor reads dark blue-grey instead of olive.
- Lanterns (`js/derby.js`): core 0.24 m (was 0.16); glow 1.1 m (was 0.62), opacity 0.95 × k (was 0.3), with a soft rim from vertex colours.
- Still no new lights, and no new shader program in the race (`perf10.js`: none built after the pick). The day comes back exactly (`tiers-real.js` DAY AGAIN).
- Stills: `fix1/shots/before-*-m.png`, `after3-*.png`.

**Regressions, all on the build copy, all passed:**
- Verifier tests:
  - `verify1/tiers-real.js` 24/0, both desktop and --mobile
  - `verify1/chapter-strict.js --mobile` 29/0
  - `verify1/tiers-help.js` 17/0
  - `verify1/look.js` 4/0, `look2.js`, `look3.js`
  - `verify1/replay-dive.js` 28/0
  - `verify1/perf-v.js --mobile` 3/0
- Part 10:
  - `board.js` 25/0
  - `chapter.js --mobile` 17/0
  - `tiers.js` 4/0
  - `perf10.js` 4/0, both: worst 374k triangles / 128 calls desktop, 389k / 126 on mobile
  - `replay.js --mobile` 31/0
  - `ending.js` 13/0
  - `full8.js --mobile` 10/0
- Earlier chapters:
  - `t4.js --mobile` (completes, errors 0, run alone)
  - `vfy/title.js`, `vfy/unlock.js`
  - `STRICT=1 ch2/full.js --mobile`, `ch2/resume.js`, `ch2merge/replay/replay.js` 69/0
  - `vfy/perf-reef.js`, `vfy/perf-rime.js` (errors 0; rime's worst 441k triangles / 172 calls)
- `ch3b/part3`: opening 27/0, relics 61/0, replay3 41/0, hat 33/0 and titlefit 19/0, each both desktop and --mobile; p2 unlock, bytes, swim (and swim --mobile), edge.
- Earlier ch3c parts:
  - part4 talk 34/0
  - part5 careful 31/0
  - part6 verify3 e2e 9/0
  - part7 mend 16/0 and replay 18/0
  - part8 done, tired, perf8, calm, lanes, dom and decent 11/0
  - part9 look

## Fix round 2 (verify2's two findings, 2026-12-23)

The new test is `fix2/stay.js` (stills in `fix2/shots/`). Logs are in `verify2/logs/`, with the prefixes `pre-` (before), `fx-` (the fixes) and `rg-` (regressions), written by `verify2/run.sh` with `TAG=`.

**1. The derby board's tier names were sun-yellow on pastel (1.05 to 1.29:1). Fixed.**
- **Reproduced.** `verify2/boardread.js` failed 3 checks: rgb(255,210,63) at 14px.
- **Root cause.** `style.css` `#story b` (one id) beat TIER_CSS's `#ch3-tier-pick button` colour and size.
- **Fix.** In `js/derby.js` TIER_CSS: `#story #ch3-tier-pick button b { color: #10283c; font-size: 16px; letter-spacing: 0; }` (two ids). On short screens (max-height 420px) it is 15px, as the rest of the button is there.
- **After.** 4/0 on desktop and --mobile. Coral Derby 6.80:1, Reef Cup 8.10:1, Tidal Crown 8.36:1. Stills: `verify2/shots/boardread.png` and `boardread-m.png`.

**2. The result card after a harder derby could close by itself 1.3 to 1.8 s after the finish. Fixed: it closes only when tapped.**
- **Reproduced.** Timing-dependent. `verify2/resultcard.js` passed 4/0 in this round's first run, but the verifier's run (`rc-` logs) had closed after 1.8 s and 19.8 m. The cause is plain in the code: `js/ch3story.js` update() hides any card 14 m (LEAVE_R) from where it opened, and this card opens at the arch while the stallion is still moving.
- **Fix.** The card is exempt from LEAVE_R (the second of verify2's options; the stallion still eases on, and the card is up the moment you cross).
  - `js/ch3story.js` (3 lines): `mark()` takes `stay`, `paged(pages, kind, who, opts)` passes `opts.stay`, and the LEAVE_R check skips `up.stay`.
  - `js/derby.js`: the harder derbies' result card is opened with `{ stay: true }`.
  - Every other card is unchanged (the story race's cards, the board, talk), and the after-race still waits on this one.
- **After.**
  - `fix2/stay.js` 6/0, desktop and --mobile: the card is up, the stallion is warped 40 m on and the stick held 4 s, and the card stays. A tap on Close shuts it and the after-race goes on to `done`. The board card still shuts by itself 20 m away.
  - `verify2/resultcard.js` 4/0 on both.

**Regressions, all on the build copy, all passed:**
- `verify2`: `v2.js` 96/0 (desktop and --mobile), `tiredcard.js` 3/0, `look.js` 2/0 (every ranch penguin swims, treads at the top or rides, feet at least 1 m off the floor).
- Part 10: `board.js` 25/0 (desktop and --mobile), `ending.js` 13/0, `replay.js` 31/0, `chapter.js --mobile` 17/0, `full8.js` 10/0.
- Earlier chapters:
  - `t4.js --mobile` (completes, errors 0, first run)
  - `vfy/title.js`, `vfy/unlock.js`
  - `STRICT=1 ch2/full.js --mobile`, `ch2/resume.js`, `ch2merge/replay/replay.js` 69/0
  - `vfy/perf-reef.js` (worst 463k / 185 calls), `vfy/perf-rime.js` (worst 452k triangles / 172 calls, errors 0)
- `ch3b/part3`: opening 27/0, hat 33/0, relics 61/0, replay3 41/0, titlefit 19/0; p2 unlock, bytes, edge, swim and swim --mobile.
- Earlier ch3c parts: part4 talk 34/0, part5 careful 31/0, part6 verify3 e2e 9/0, part7 mend 16/0 and replay 18/0.
