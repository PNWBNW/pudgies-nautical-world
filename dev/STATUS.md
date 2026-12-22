# Chapter 3 build: where things stand

Updated 2026-12-21 13:40 UTC. This branch (`chapter3-build`) is a snapshot of the work in progress, pushed as
it goes so nothing is lost if the build session's memory is. `main` (the live game on GitHub Pages) only
changes once the whole chapter passes.

## What is here
- **The repo root** is the chapter 3 build: the game as it stands, playable from `index.html`.
- **`docs/`** is the design. `CHAPTER3.md` is the spec, with its "Decided" list and its "Build plan" of parts
  and exit criteria.
- **`dev/harness/`** holds the test harness and every test scenario.
  - Run a scenario with `GAME_ROOT=<game folder> node harness.js <scenario> [--mobile]`.
  - It needs Playwright Chromium, launched with `--use-angle=swiftshader --enable-unsafe-swiftshader`.
- **`dev/harness/ch3c/BRIEF.md`** is the builders' brief, including its addenda. Each `partN/NOTES.md` covers
  what was built, how it was checked and the fixes made.
- **`dev/labs/`** holds the stallion model's notes and how it plugs in (`INTEGRATION.md`), and the pudgy
  penguin study.
- **`dev/workflows/`** holds the build workflow scripts and the main build's arguments.

## Done and checked
1. Parts 1 to 3: the Blubber Bay cutscene stills, Waterville, saves and the trade.
2. The painted cutscene art swap.
3. Part 3b: the clean-up.
4. The pudgy penguin: one smooth egg, no neck, a tall white face patch, small wide-set eyes. The player and all
   the ranch folk use it.
5. The tide stallion model:
   - 12 coats.
   - One draw call and 2,000 triangles.
   - Blink, tired and eating faces.
   - A rider seat that fits the pudgy penguin.
6. Part 4, cowboys and talking:
   - Ma Hattie, Dusty, Hollis, Pip and Tumble.
   - The riders Sunny, Rosa and Abe, plus Barnaby and Jinx.
   - Speech marks and TALK.
   - Ma Hattie answers "Tom sent you".
7. Part 5, sea grapes and the herd:
   - Grapes, the many-coloured herd, sneaking and catching.
   - The catch keeps its coat.

## Building now
- **Part 6:** taming, riding and care. PASSED verify r3 (22:35 UTC): first-timer bots tame 20/20 on the first try; ride home, feed, brush, bedding, saddle card. Coat label "Tide blue" renamed "Ocean blue" (no "tide blue tide stallion").
- **Part 7:** mending day. PASSED verify r2 (00:35 UTC). Leftover to fix in wave 3: nothing points the player from the barn to corral #3 (glows hidden beyond 95 m, barn door is 113 m away).
- **Full regression** of chapters 1-3: PASSED (02:40 UTC Dec 22), no build regressions; the failures it saw are out-of-date or flaky tests (list in ch3c/regress/).
- **Wave 3 running** (run wf_82b2a8b4-19c, started 02:45 UTC Dec 22): 7b leftovers (grazing stallion notices you, brighter ripe grapes, coat-tinted ghost, a pointer to corral #3), 7c penguins swim (Joshua: nobody stands on the sea floor; talkers tread water at the surface; doc Decided 10, main 2827455), then 8 derby + after the race, 9 snails, 10 replay, tiers and the ending card, then full regression and a whole-chapter snorkel bot. Progress 08:35 UTC: 7b fix 1 done (the barn corner snag was a notch between corner posts and the roof block; fixed), check 2 running.
- **Then wave 3:**
  - Part 8: the Coral Derby.
  - Part 9: the sea snails.
  - Part 10: replay, the harder derbies, and the hand-over to chapter 4.

## Small things to come back to
- A grazing herd stallion should notice you looking at it within a second, not only once it starts wandering.
- The stallion looks a little stern from the front when it is only slightly tired (tiredness 0.25 to 0.4).
- From a low camera, the mane can cover the rider's beak in the picture. It never touches.
- Cutscene leftovers:
  - Tom's speech bubble covers his lower body on phones (panels 11 and 14).
  - The lamp finial is clipped at 844x390.
- The HUD should be restyled toward the Pudgy look.

## Shipping, once the whole chapter passes
1. Copy the build into the live copy and `main`.
2. Run the full regression.
3. Push `main`.
4. Update the artifact.
