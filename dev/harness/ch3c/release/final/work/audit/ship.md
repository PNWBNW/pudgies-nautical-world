# Speed, loading and shipping (release candidate `final/build`)

No blocker in the game itself. One thing should be fixed before it goes live: a player who had the old game open in the last
10 minutes can get a dead title screen. Nothing in the build was changed (checksums compared before and after).
Scripts, logs and pictures: `ship/t`, `ship/logs`, `ship/shots`. "Live" is `/home/user/deep-dive`.

## To fix

1. **should. Old cached files next to the new `index.html` give a title where "Dive in" does nothing.**
   - The live site really does send `cache-control: max-age=600` for the page, `js/main.js` and `style.css` (looked up today).
     The live game has no cache-busting to follow.
   - New page with every old file: dead (`Cannot read properties of undefined (reading 'started')`), picture
     `ship/shots/mixed-0.png`. One old file is enough when it is `main.js`, `world.js`, `fish.js` or `penguin.js`.
     Old `index.html` with new files plays. The rest of the 20 changed files, old one at a time, play.
   - It lasts up to 10 minutes and harms no save, but it hits whoever plays just before the release and reloads to look.
   - Fix, tried in a copy, and all five mixed sets then play: an import map in `index.html`, before any module, sending each
     `./js/x.js` to `./js/x.js?v=3`, plus `js/main.js?v=3` and `style.css?v=3`. The exact change is `ship/index-versions.diff`.
     It also passes the framed, strict-policy and sub-folder checks below. Raise the number at each release.
   - Check once after publishing the artifact that its host serves files with `?v=3`; I could not test that.
2. **should (a step when shipping). `js/prof.js` is on the live artifact and not in this build.** An update of only the
   changed files leaves it there, served and unused. Remove it in the same publish, and on the main branch.
3. **nit. The page's `claude:search` text is 713 characters;** the host asks for under 600 (live: 757).
4. **nit, as live. The Reef can pass the 600k / 260 limit** when you hunt for the worst spot with a lot of big fish in view:
   654k / 266 here and 624k / 285 in the live game. Over ten goes at the same spots both sit at about 510k to 540k, and
   this build uses about 10 fewer calls. Leave it for this release.

## 1. Speed

Worst triangles / draw calls, 844x390. "Anywhere" is 200 or 240 random spots, two ways round each.

| View | Build | Live |
|---|---|---|
| Reef, set route (`vfy/perf-reef`) | 530k / 220 | 541k / 237 |
| Reef, anywhere | 569k / 243 | 560k / 256 |
| Rime Coast, set route | 437k / 170 | 434k / 184 |
| Rime Coast, anywhere | 366k / 171 | 371k / 180 |
| Waterville, anywhere: arrive, grapes | 292k / 135 | |
| Mending day, anywhere; round the corral | 332k / 156; 386k / 154 | |
| Coral Derby, grid, race, forced pack | 401k / 138 | |
| Reef Cup and Tidal Crown (night) | 419k / 135 | |
| After the ending, anywhere | 373k / 146 | |
| Waterville, hunted worst near the busiest spots | 444k / 153 | |

- Waterville is inside the 480k / 210 aim everywhere I looked.
- **Shader programs:** Reef 134 (live 142), Rime Coast 120 (124), Waterville 140, then 143. The three extra are built when a
  derby is set up (under the card), none during a race.
- **Frame spikes:** in real frames the game's own work is 2 to 4 ms, worst 15 ms at the start of a dive in Waterville and
  7.5 ms in the harder races; the live game is the same on its maps. One frame of about 0.5 s comes behind the title on every
  map, live too. Tapping "Dive in" within about 7 s of loading Waterville gave one stall of 0.6 s on this machine's software
  graphics; after 20 s on the title there was none. Rime Coast, live and build: 0.2 s.

## 2. Leaks: none

- Ten map changes and three chapter 3 replays (each is a page load): back to the same numbers every time. Memory: Reef 14.2
  to 14.6 MB, Rime Coast 13.5 to 14.2, Waterville 25.5 to 26.4. One document, the same listeners (74, 156, 99), no lost
  WebGL context.
- Inside one dive, rounds of roaming, the journal and (Waterville) one of each derby: GPU objects, listeners and page
  elements flat from round 2. In 14 Waterville rounds (42 race starts of 30 s) memory went from 30.8 to 31.7 MB and was levelling.

## 3. Loading

| | Files | Size | Compressed |
|---|---|---|---|
| Reef | 29 | 1.81 MB (live 25, 1.58) | 0.55 MB (live 0.45) |
| Rime Coast | 32 | 2.00 MB | 0.61 MB |
| Waterville | 49 | 2.54 MB | 0.81 MB |
| The opening's pictures, once, behind the title | 43 | 1.34 MB | 1.29 MB |

- Served from `/pnw/` with exact-case names: no missing file, no request to another site, nothing fetched twice, no error.
  The opening played through from there.
- The only files never asked for are the two licences, and the README points to both. No hidden, test or preview file. All scripts parse.

## 4. In a frame, strict policy

The game in a sandboxed frame from another origin, under a policy written from the host's own published rules:
- storage allowed, storage blocked, and blocked with the font missing: all start, dive, open the journal with its
  pictures, and come back from Main menu. No policy error.
- With storage blocked the yellow "This browser is not saving" note shows. Chapters two and three can't be reached then, as
  in the live game: changing map is a page load.
- Without the font the title still fits; "Rime Coast" touches the edge of its card (`ship/shots/frame-build-blocked-0.png`).
- The build has no inline script. The live version asks Google for its font; this one asks nobody.

## 5. Saves

- 13 saves written by the private preview (its three starts, the opening half seen, every step to "done"): all play on, and
  nothing in `ch3`, `ranch` or `relics` was lost. Only a save the preview had not played yet gains the usual empty fields.
  A finished one gets the ending card. "tame" goes back to "catch" with trust kept, as designed.
- 21 broken or partial saves (33 runs): not JSON, cut in half, wrong types in every block, unknown steps and coats, steps with no
  stallion: no page error, always playable. An unreadable save starts a new game, as live.
- Old saves from chapters 1 and 2: not repeated here; `regress.md` has real ones made by playing the live game.

## Not checked

- A real phone or graphics card: frame rate, shader build time and battery. The times above are from software graphics.
- Safari and Firefox (only Chromium here). Import maps need Safari 16.4 or later; older ones ignore them and behave as today.
- The real artifact host: its policy was copied from its guide, not tested by publishing.
- A slow or broken connection part way through loading.
- The old game and the new one open in two tabs at once, both saving.
