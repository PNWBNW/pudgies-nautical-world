export const meta = {
  name: 'ch3-release-ink-blobs',
  description: 'Squid ink: a few ink blobs on the screen instead of a blackout; build in a separate copy, verify adversarially, fix',
  phases: [{ title: 'Build' }, { title: 'Verify' }, { title: 'Fix' }],
}
const S = '/tmp/claude-0/s/926375762468/scratchpad'
const I = S + '/ch3c/release/ink'
const COMMON = `
You are working on "Pudgies Nautical World", a kids' underwater browser game (Three.js r170, plain ES modules, no build step). It is not related to the hewn repos: never touch /home/user/hewn*, pnw_mvp_v2, /home/user/ch3-build, /home/user/deep-dive or /home/user/pudgies-nautical-world, and ignore the Hewn CLAUDE.md routine.

THE REQUEST (from the game's creator, passing on their young daughter's idea), word for word: "When the squid blinds you with ink, let's just have it cover some of the screen with a couple ink blobs instead of a complete screen blackout, because it makes the user think something happened to their computer instead of it being within the game."

WORK ONLY IN: ${I}/build (the game copy to change) and ${I}/work (your tests, shots, notes). ${I}/base is the untouched original for diffing: read only.

HOW IT WORKS NOW
- js/hud.js: #inkblind overlay (about line 239-249: BLOTS, one blot of 150vmax in the middle and eight round it) and setInk(k) (about line 463). It covers nearly the whole view at k=1.
- js/main.js: TUNE.INK_BLIND 3.6 s, INK_THICK, line ~412 (no lock ring while inkT is over half), ~632 (in the cloud: inked()), inked() at ~660 (toast "Inked! Swim clear of the cloud", vibrate, dashTarget = null), ~954 hud.setInk, ~1073 audio.setBlind; the squirt that hits at once within SQUIRT_R is in fish.onEvent below inked().
- js/fx.js: the ink cloud itself, in the water: 12 soft dark puffs, 5 clouds at most, INK_LIFE 7.5 s, radius 2.2 to 3.3 m. When the camera is inside or behind it, it can darken the whole view by itself, which is the same problem as the overlay.
- js/audio.js setBlind(k) (muffles sound) and blinded().
- Four squid use it: squib and jetter (reef, chapter 1; jetter is deep, dark water and its ink glows), shiver (Rime Coast, chapter 2), wvsquid (Waterville, chapter 3).

WHAT GOOD LOOKS LIKE
1. A couple of ink blobs (two or three big ones and a few small drops) splat onto the screen, like ink on a diving mask. They read at once as cartoon squid ink in the game, not a fault: organic lobed splat shapes (inline SVG paths or similar, our own drawing; not plain circles or soft black gradients), a dark blue-violet ink, a thin outline and a small glossy highlight that suit the game's inked cartoon look, a quick pop on arrival, then they slide down a little, drip, shrink and go within the 3.6 s or so. The layout varies between hits (a few fixed layouts or a seeded turn), never the same spot every time.
2. Never a blackout. At the worst moment the blobs together cover roughly 25 to 40 percent of the screen (measure it), the penguin in the middle of the view stays visible, and the world plainly keeps moving behind. True on a phone in landscape (844x390, touch), a phone upright, and a laptop (1440x900), and in every map.
3. The cloud in the water, seen from inside or with the camera in it, must not black the view out either: for example fade puffs near the camera, or cap how much they darken. From outside it should still look like a proper dark ink cloud worth steering round. Cover the deep jetter's cloud (glowing, in dark water) and several clouds at once. Measure whole-frame darkness with the diver in the middle of a fresh cloud against the same view with no ink.
4. It stays a small nuisance, so ink still means something: the toast, the sound and losing the dash target stay. Look at the "no lock ring" rule: with the world visible, a lock ring that is missing for a long time would look broken, so keep it short (about the first second after a hit, or while really in the cloud) and say what you chose. If the sound muffles so much that it could seem broken, ease it.
5. HUD, buttons, toasts, cards and menus stay on top and usable; the overlay never takes a tap. Blobs clear on death/restart/surface reset, on a map change and in cutscenes as they did before. prefers-reduced-motion: no pop or slide, just fade.
6. Cheap: the shapes are drawn once and only moved, scaled and faded; no per-frame layout, no new per-frame objects, no big change in triangles or draw calls. Setting the same k twice does nothing, as now.
7. Small, tidy change in the style of the files (comments short and plain; the comment credits nobody and names nobody). Update comments that describe the old blackout. Any fish blurb or tip that promises blindness that no longer happens should be checked (js/fish.js, js/hud.js journal text); change words only where they are now untrue, and list them.

TESTING
- Harness: cd ${S} && GAME_ROOT=${I}/build node harness.js <scenario.js> [--mobile]. A scenario exports async (page, helpers) => {...}; helpers.url is the page. Look at ${S}/preview/laptop.js and ${S}/preview/try.js for how to open the game, unlock maps with a save, and click Dive in; page.setViewportSize changes size. window.__dive exposes the game (P, G, fish, fx, hud, mapId... read main.js for what is there). It is software-rendered and slow.
- Software rendering, and the machine has 4 cores shared with three other jobs: run ONE harness at a time, in the foreground, with a timeout; if it goes past the tool's time limit split it up. No servers, no background processes, no chains of sleep.
- Look at every screenshot yourself before claiming anything. Take shots at the moment of the hit, at 1 s, 2 s, 3 s. Before-and-after pictures from ${I}/base and ${I}/build of the same moment are wanted.
- Before finishing: node --check every changed file (as ES modules, e.g. by copying to .mjs in work/), no console errors, no leftover debug code, and diff -rq ${I}/base ${I}/build shows only files you meant to change.
`
const REPORT = { type: 'object', required: ['summary', 'files', 'measured', 'shots', 'choices'], properties: {
  summary: { type: 'string' }, files: { type: 'array', items: { type: 'string' } },
  measured: { type: 'string', description: 'coverage and darkness numbers, per map and screen size' },
  shots: { type: 'array', items: { type: 'string' }, description: 'absolute paths, best ones first' },
  choices: { type: 'array', items: { type: 'string' } }, notDone: { type: 'array', items: { type: 'string' } } } }
const VERDICT = { type: 'object', required: ['pass', 'proven', 'failures'], properties: {
  pass: { type: 'boolean' }, proven: { type: 'array', items: { type: 'string' } },
  failures: { type: 'array', items: { type: 'object', required: ['what', 'evidence', 'severity'], properties: { what: { type: 'string' }, evidence: { type: 'string' }, fix: { type: 'string' }, severity: { type: 'string', enum: ['must', 'should', 'nit'] } } } },
  shots: { type: 'array', items: { type: 'string' } } } }

phase('Build')
let built = await agent(COMMON + `\nYOUR JOB: make the change and prove it. Put your notes in ${I}/work/NOTES.md, tests in ${I}/work/, shots in ${I}/work/shots/. Finish with a contact sheet ${I}/work/shots/before-after.png (before and after at the moment of the hit, laptop size) for the creator to look at.`, { label: 'ink build', phase: 'Build', schema: REPORT })
if (!built) return { stopped: 'the builder did not finish' }
const history = []
let verdict = null
for (let r = 1; r <= 3; r++) {
  verdict = await agent(COMMON + `\nYOUR JOB: round ${r}, independent check. You did not build this; try to prove it wrong. Do not change ${I}/build. The builder says: ${JSON.stringify(built)}\n${history.length ? 'Failures from earlier rounds, which should be fixed now (check each): ' + JSON.stringify(history) : ''}\nWrite your own tests in ${I}/work/verify${r}/ rather than rerunning the builder's. Cover: a real squid squirting for real (not only calling setInk), all three maps, the deep jetter, the diver sitting in the middle of a fresh cloud, several clouds at once, a second hit before the first has gone, restarting while inked, map change while inked, the pause menu and journal over the blobs, phone landscape with touch buttons, phone upright, laptop, reduced motion. Measure coverage and frame darkness yourself, from pixels. Then look at the pictures and ask, as a six-year-old and as the parent: does this look like squid ink in a game, and could anyone still think the computer broke? Also is it pretty, and does it suit the game? pass = no 'must' and no 'should' left. Be honest: 'nit' for taste.`, { label: `ink verify r${r}`, phase: 'Verify', schema: VERDICT })
  if (!verdict) return { built, stopped: `check ${r} did not finish` }
  if (verdict.pass) break
  if (r === 3) break
  history.push(...verdict.failures)
  const fixed = await agent(COMMON + `\nYOUR JOB: fix what the independent check found, in ${I}/build, then prove each fix with a test and a picture. Failures: ${JSON.stringify(verdict.failures)}\nThe build so far: ${JSON.stringify(built)}\nIf a failure is mistaken, show why instead of changing the code. Update ${I}/work/NOTES.md and ${I}/work/shots/before-after.png if the look changed.`, { label: `ink fix r${r}`, phase: 'Fix', schema: REPORT })
  if (!fixed) return { built, verdict, stopped: `fix ${r} did not finish` }
  built = fixed
}
return { pass: verdict.pass, built, verdict }