# Chapter 3 played start to finish (release candidate `final/build`)

Result: the whole chapter can be finished on the snorkel, on desktop (real key events) and on a phone (real touches), from a
chapter-2-done save to the ending card. No teleport, no game call by the driver, no air warning on the normal path, and no
console error or warning in any run. No blocker. Three things should be fixed; four are small.

The driver, scenarios, logs and pictures are in `ch3/` (`lib.js`, `run.sh`, `shots/`, `logs/`). No game file was changed.
The game clock was stepped by the driver, so nothing here says anything about frame rate on a phone.

## Should fix

1. **A worn-out stallion wipes out the result of the race.** If energy goes under 0.15 when the race's 0.35 is taken at the
   arch, `ride.js` (about line 363) hops you off and opens "Plumb tuckered" over the card the derby has just opened.
   - Story derby, won: no blue ribbon card, you stand beside the stallion, Jinx's cards then play with Jinx out of the
     picture, and on "Say... where'd you get that hat?" Rosa and Comet fill the screen
     (`shots/od-03`, `od-05`, `od-07`; log `odd-d.log`). Energy was set to 0.44 with a test hook for this one.
   - Tidal Crown: happened by itself after a long gallop (0.49 at the line, 0.14 after): 4th, 2:12.3, and no result card was
     ever shown (`logs-tiers-ti.json` from that run was overwritten by a later one; the best was saved).
   - Ma Hattie starts any stallion at 0.4 or more, so 0.40 to 0.50 at the line always ends this way.
   - Fix: hold the worn-out check while a race or its "after" is on (`derby` state race/after), and show the card once Jinx or
     the result has been read; or never let the race's cost take energy under 0.15.
2. **Ma Hattie, Sunny and Rosa vanish from right in front of you when the supper card opens.** Seen in every run: Ma Hattie
   from 5 to 8 m, Sunny from 6 m, Rosa from 9 m, each moved 110 to 117 m in one frame. `part7/verify1/real.js` still fails
   its last check on this build (12 of 13), so the item in `STATUS.md` and `FROM_WAVE3.md` is not closed, and it is two more
   people than was noted. The same call moves Ma Hattie 31 m from 8 m away when a derby is picked from her card.
   - Fix: do `hattieToLine`, `takeRiders` and `toGrid` (derby.js `enterDerbyDay`, about line 1330) behind a short fade when
     the supper card closes, or only for those out of view.
3. **Win the derby, close the page before Jinx has spoken, and you have to win it again.** The save then says step `derby`,
   `derbyWon: true`. On the way back the goal is still "Saddle and bridle on; race the Coral Derby.", nothing happens for 60 s,
   and only a second win (about 2 minutes) gives Jinx and the ending. The window is the ribbon card, the wait for the riders and
   Jinx's three pages (`logs/reloads-d.log`, "ribbon-card" and "jinx-card").
   - Fix: when the derby day begins with `derbyWon` already true, go to Jinx's part (at the line, or on the next TALK to Ma
     Hattie) and not to a new race.

## Small

4. **The stallion's head goes through the pier.** Riding under the pier at the top, its head and neck come up through the deck
   planks (deck at 0.7 to 0.88 m), beside Ma Hattie and the derby board, where a player often is (`evidence-pier.jpg`,
   `shots/pi-03`, `pi-04`).
5. **"Close" does not fit on Hollis's last page** when all seven snails are given at once: 19 page dots squeeze the button to
   a circle and the word runs over its edge (desktop, `shots/sn-29`). Fix: `flex: none` on the button, or fewer dots.
6. **Ma Hattie appears in view, 56 m away,** as mending day starts (moved 85 m), in every run.
7. **In the barn, tips lie across the stallion and the player** during the three jobs, up to three at once
   (`shots/d-24`, `d-25`, `ti-27`), and "The Coral Derby" / "Reef Cup" tip covers the grid during the 3-2-1.

## Looked wrong, but is not the game

- A solid blue rectangle under Hollis's tank cards on desktop. It is there in the test browser (headless shell) and not in
  the full Chrome build with the same page, so it is a fault of the test browser. Pictures taken by tests may show it.
- Riders "jumping" 2 to 4 m near the end of the derby: the page runs on while a picture is taken.
- +5 pearl shells after giving the snails again in a replay: it was one pearl shell picked up on the way (id 51).

## What was played

| Run | Result |
|---|---|
| Whole chapter, desktop, keys | 18 checks pass. Opening 16 panels; tamed in 25 s; 1st in 2:05.9; least air 23.5 s; 466 s of game time |
| Whole chapter, phone, touch | 18 pass. 1st in 2:07.5; least air 18.9 s; 491 s |
| Snails | All 8 by hand, Hollis, a baby named, shells 9 to 49; a reload with snails carried keeps them |
| Harder derbies | Reef Cup 1st 2:00.2, Tidal Crown (night) 1st 2:07.6, each with its result card; a third race refused with the tired line; rested in the barn to 0.96 |
| Free riding after the end | Gallop, Q off and on, swim off, far away it goes home to corral #1 |
| Replay chapter three | One tap changes nothing. Two taps: only `ch3` and `ranch` go; hat, saddle, bridle, ribbon, ch3paid, look, shells, bait, score, completed and other maps' fish are the same. Full cutscene, trade, whole chapter again to the ending without helping Abe; snails not paid twice |
| Reload at every step | 17 places. All carried on, except finding 3. Bucking or the names card: back to the catch, and trust is kept (the next taming took 4 s) |
| Swim off, no air, losing | Hello card closes and comes back; air ran out by the barn, inside it, with grapes and with a coral piece: floated up, nothing lost; jobs left half way; derby lost twice (kind line, then the shorter one, a short rest, energy back); rode off the course and came back to win; a bad taming goes back to the catch |
| Other maps and back | Reef at the grapes step, Rime Coast at mending day, Reef at the derby: chapter three's save unchanged, carried on to the end (phone) |
| Words | 18 different quoted lines came up; 17 are in CHAPTER3.md word for word. "A broken piece set back in place will grow again." is the document's reported speech for Hollis put in quote marks (same words, line 221) |

## Not checked

- A real phone, real frame rate, sound, portrait.
- The scuba suit; the full chapter with a mouse.
- Whole-chapter Waterville triangle and call counts.
- Skip in the replayed cutscene.
- The small talk of the ranch folk that did not come up in these runs.
- Giving the snails before the chapter is done, or one at a time.
- Harder derbies and snails on the phone profile.
- Fish caught in Waterville before a replay: my save had none, so "cleared" was only checked on an empty list.
