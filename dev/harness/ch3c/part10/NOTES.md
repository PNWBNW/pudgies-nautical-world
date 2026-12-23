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

  - **The rider pace numbers.** Each rider's pace is mapped from its story base (0.86..0.92) into the tier's range. In the harder derbies, "100%" is 10 m/s (`ref`, what a rider who takes the rings averages), not the bare cruise.
  - **The Reef Cup's second course** is `NORTH2`: s 84–210, 7–9 m outside the north lane. Opening it hides the stalks on its middle (`kelpGateMesh`) and shows its floats (`float2Mesh`). Both share the existing geometry and material.
  - **The night.** The derby passes `setNight(k)` to `js/waterville.js`:
    - The fog and the dome go toward navy, and the hemisphere light is dimmed (×0.4) and cooled. Its colour goes back exactly at 0.
    - The sun is dimmed (×0.16).
    - The sand's caustic glow fades through a shared `uNightK` uniform, and the surface's underside darkens.
  - **The night above the water.** It also passes `setNight(k)` to `js/surface.js`: the sky, haze, sun and sea colours go toward a starlit blue and the clouds thin. Day 0 is put back from copies.
  - **No new lights.** The lanterns are a basic core plus an additive glow on every other buoy pair. They bob, and they don't flicker under reduced motion.
  - **The extra jellies** come from their own seeded random, so the story's rolls are unchanged.
  - **Bests and stamina.** Each tier keeps `ranch.best[tier]` (better place, then time). A harder tier is added to `ranch.tiers` the first time it is ridden.
  - Each race checks the stallion is rested (0.4) and costs 0.35, so two in a row are allowed and the third is refused. After the chapter there is no long rest card: a result card shows the tier, "First across the arch!" or "2nd across the arch.", the time, "A new best!" and the best.
  - The riders' shaders are built under the board's card the first time a tier is picked (`hooks.rewarm`), not during the race.
- **Jinx turns back first.** In the harder derbies the tangle is on, and Jinx, not Sunny, turns back for Little Abe the moment he is caught (toast "Jinx Tanner turns back").
  - You can still get there first and HELP. If Jinx frees him, he rides home with Abe.
  - Tries, `helpedAbe`, the ribbon and the chapter's cards belong to the story's race only.
- **Replay**: `replayChapter(3)` from part 3, unchanged. Ranch and ch3 go (stallion, snails given, bests, tiers). What is kept: relics including the ribbon, look, ch3paid, shells, bait, points, other maps' fish, completed. The board hides until the chapter is done again.
- **A '?' line** at `done` points to the board (`js/ch3story.js`, one line).

No new save keys (only `talked` ids, and `ranch.best`/`ranch.tiers`, which part 3 already validated). No new lights, dependencies or CSS files. `js/penguin.js` is untouched. Ma Hattie at the line is placed as in the story, and every rider sits on a stallion.

## Files touched

- `js/derby.js`: most of the work, the new code commented `ch3 part 10`.
- `js/ch3end.js` (new).
- Small hunks marked `// ch3 part 10:`:
  - `js/chapter3.js` (1 row)
  - `js/ch3story.js` (1 line)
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
| `ch3c/part10/tiers.js` | Bots over seeds on reef and crown: places and times, and Jinx turns back first every time. It was run with `KINDS=decent,strong SEEDS=2`: strong comes 1st in about 2:03–2:13, decent 1st and once 4th on the Crown. The `sit` kind (sitting still comes 6th) was not run. | 4/0 | |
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

- At night the floor still reads as dusk more than dark. Without new lights or a full-screen tint (which reads as the screen going wrong, as the squid's blackout did), the shallow sand stays fairly bright. The lanterns, the darker water and sky, and the cooler light carry it.
- The board's card shows keyboard hints (1, 2, 3) on fine pointers only. Its buttons are 52 px tall (46 px on short screens).
- The first harder derby picked in a dive builds the riders' shaders under the board's card, which can be a short stall on a phone. Picking through Ma Hattie does the same.
- `ch3c/part8/full.js` itself is now out of date (see above). The other old tests listed in `ch3c/regress/` were not chased.
- "Chapter 4 opening" is not built, as asked. The card ends "That's chapter four."
