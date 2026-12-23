# Regression of the release build, all chapters

Build tested: `final/build` (unchanged while this ran). One harness at a time. About 366 runs, plus the extra ones named below.
Logs: `work/audit/regress/logs/`, one line per run in `work/audit/regress/status.txt`. Nothing in the game was edited.
Compared with: main3 (the same as ch3-build), the steps s1, s2, s4, and the live game. release/merged/build was not run by itself.

## Result

No blocker. One fault made by this release's last edit (the title on a short phone), one older one worth fixing, three small ones.
Everything else that fails is a known one or an out-of-date test, each explained below.
A real save from the live game plays on through chapters 1 and 2 into chapter 3 with nothing lost.

## Real faults

| # | Weight | What | Older? | Would a player meet it? |
|---|---|---|---|---|
| 1 | should | Title, phone on its side, 340 px high or less, chapter 1 done and chapter 2 begun, no hat: the two Replay buttons stack, "Dive in" is cut and "Replay chapter two" is off the bottom at 844x300 | New: s4, main3 and live all fit | Yes, on a small phone with the browser's bars showing |
| 2 | should | Ma Hattie jumps about 109 m when the supper card opens (from 5 m beside you at the last corral to the derby line) | main3 the same | Yes, if looking their way |
| 3 | nit | A slid-off stallion can stop for good against the rock near (36, 22) on its way from the west band to the east one: 21 of 150 trips started round the west patch, 3 of 40 in another roll. The sand trail ends there | main3 the same (3 of 40) | Rarely. It puts itself right: the next grapes call it anyway |
| 4 | nit | "On its back! ... tide stallion" is wiped at once on the first catch ever, by the new lean card | New since s2 (the card was asked for) | Yes, once |
| 5 | nit | Jinx's spurs go 1.2 cm into the body at one moment of the paddle. Slim's spur places were made for main3's older, smaller kick (0.34); the build has the bigger one (0.62) | New since s1 | Hardly visible |

**1.** Bottom of the panel over the screen: 38 px at 844x300, 18 at 844x320, 3 at 844x335, 8 at 932x330, 48 at 812x290, 38 at 1024x300. Fine at 844x342 and taller, and at 667x331. At 844x300 "Dive in" runs from 255 to 303 of 300 (s4: 224 to 272). Picture: `regress/shots/t300.png`.
Cause: in `style.css`, `@media (max-height: 340px) and (orientation: landscape)` hides `.how`, but its new wrapper `.hows` still has `grid-area: w`, which that layout doesn't have, so it makes an extra column.
Fix, tried in a copy (all sizes back to s4's numbers): inside that block add
`#title .panel:has(#replays:not(.hidden)):not(:has(#nosave:not([hidden]))) .hows { display: none; }`

**2.** `js/derby.js` `hattieToLine`, called from `enterDerbyDay`. Test: `ch3c/part7/verify1/real.js` (12 of 13). Move them only while out of view or far off, or after the card closes. In my own pictures they stood just outside the frame, so I saw the numbers, not the vanishing itself.

**3.** `js/stallions.js`, state `travel`: it goes straight at its target. Test: `regress/fix/stuck3.js`. If it hasn't moved for a second or two, steer round, or lift over the rock.

## What ran and passed

- **Suite**: 65 of 65 scenarios run, and the syntax check of all 50 files. Two fail, both known and the same on s4: `tame-bot` (one seed 35.97 s against 35) and `perf7` (143 shader programs against 140).
- **Old set**: t4, t9, t16 on mobile, clue/t, vfy/title, vfy/unlock, e5/vmenu, vfy/snorkel, maze/bot, vfy/rescue, vfy/roam, ch2/full strict on mobile and with scuba (mobile and desktop), ch2/resume, ch2merge/replay (69), chirp, adv/tray, adv/keys, adv/trayvcard, keyfix, vfyT, bfix, hprof/crown.
  - rime/base is byte for byte the same as `rime/base.json`, live and main3.
  - hprof/crown needs `js/prof.js`, which was removed on purpose; run on a copy that has it.
  - vfyT ends with "scenario is not a function" after its checks pass; it always did.
- **Real old saves**, made by playing the live game: part way through chapter 1, part way through chapter 2, both done. Loaded here: the save is unchanged on the title, score, shells, catches, outfit and hints are kept, chapter 1 and then 2 finish, Rime and Waterville open, and going back to both works. Desktop all three; mobile the first and last. No page errors. Pictures: `regress/shots/sheet1.png`.
- **Chapter 3 scripts** (part 3, 3b, 4 to 10): 92 top-level runs, 158 of the 234 in the verify and fix folders, and 5 more.
- **Work folders**: sea (react, calm, leak, level, and tops, rest, clear, budget in the suite), fish (all seven), slim (rideclip, faces, fit, spur), derbyfix, ink. I looked at the ink on all four squid kinds at 844x390: thick at the edges, the middle and the buttons clear.

## Fails that are not faults

| Test | Why | Proof |
|---|---|---|
| part10/full8, part8/done | The ribbon now goes to corral 1's gate, as asked | Mended copies in the suite pass |
| part3b/cutscene | The `?stills` way in was removed on purpose | Mended copy passes |
| part3b/titlefit, verify2/jr3 | Wording is now "your treasures stay", as asked (the 844x300 ones are fault 1) | Only the words differ |
| part5/herd, creep; part6/input-real; p5/careful-v, p5/edge; verify2/keys; verify3/rm | The lean card pauses the first tame | All pass with the card already read or switched off |
| part6/verify2/slide-trail | The test stops itself: its bot stops the clock when it is exactly at its spot behind the stallion | Diver and stallion both frozen; passes on other rolls; main3 the same |
| part7b/verify1/inpatch2 | A memory sample; 2 more runs pass 5 of 5 | Rerun |
| part3/p2/spike | `story.spike`, a test way in, is gone | Clean-up |
| part3/p2/swim | Expects 9 kinds in Waterville; there are 11 with the two gliders | Asked for |
| fish-saves | Lists a font file now kept in `vendor/`; the saves are the same bytes | File list only |
| slim-fit | Set against an older base; against ch3-build 137 of 139 (fault 5, and Jinx's known seated height) | Rerun |
| ink verify1/live, real | Need `--mobile`, or a size given | Pass with them |
| derby-roof | One spot on a roof, outside the ropes | derbyfix the same, main3 worse |
| derby-idle | Expects the start line in the same frame | main3 the same |
| derby-again | Its second half starts under the ending card | Alone, 2 of 2 |

## Not checked

- A real phone, and the sound by ear.
- 76 of the 234 verify runs: mostly the mobile twin of one that ran on desktop, picture-only scripts, and the long guide3, scan2, perf2, margin, rush, v-tame and ringtap ones.
- 85 older runs that never passed on main3 (out of date, see wave 3's notes).
- release/merged/build by itself.
- Old Brinewick's chapter 1 card: not a failure, left alone.
