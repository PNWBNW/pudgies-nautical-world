export const meta = {
  name: 'ch3-release-labs',
  description: 'Two side lanes beside the chapter 3 build: 10% lighter pudgy penguins, and new fish plus richer sea life, each adversarially verified',
  phases: [
    { title: 'Penguins', detail: 'slim the body 10%, refit everything worn, verify, fix' },
    { title: 'Fish', detail: 'two new species and fuller schools, verify, fix' },
    { title: 'Details', detail: 'small ambient life and set dressing, verify, fix' },
  ],
}

const R = '/tmp/claude-0/s/926375762468/scratchpad/ch3c/release'
const H = '/tmp/claude-0/s/926375762468/scratchpad'
const DOC = '/home/user/pudgies-nautical-world/docs/CHAPTER3.md'

const common = (lab) => `
You are helping finish chapter 3 of "Pudgies Nautical World", an unofficial fan-concept underwater browser game for kids, for release. Plain ES modules, Three.js r170 vendored, no build step, everything drawn in code. The creator, Joshua, is making it to impress his daughter: charm and polish matter.
WORK ONLY IN YOUR LAB COPY: ${R}/${lab}/build (game files) and ${R}/${lab}/ (tests, notes, shots). ${R}/base is the frozen copy you started from (read-only: diff against it, and use it as GAME_ROOT for before/after). Everything else is READ-ONLY, above all /home/user/ch3-build: another team is building the derby, snails and ending there right now, and your work will be merged onto theirs later. So keep changes small in area, put new things in new files where you can, and touch waterville.js, main.js, mend.js, ride.js and cowboys.js as little as possible. Never touch /home/user/hewn, /home/user/hewn-security or /home/user/pnw_mvp_v2.
Design: ${DOC} (the "Decided" list wins over everything; also "The Waterville map" and "Performance"). Builders' brief: ${H}/ch3c/BRIEF.md.
Test harness: cd ${H} && GAME_ROOT=${R}/${lab}/build node harness.js <scenario.js> [--mobile]. Learn from existing scenarios (ch3c/part4..7c, ch3c/lib if any, vfy/perf-reef.js, vfy/perf-rime.js, ch3c/part7/perf7.js). Some older tests are out of date: see ch3c/regress/ and each part's NOTES.md; judge a failure by whether ${R}/base fails the same way.
The machine has 4 cores shared with another team's timing-sensitive tests: run ONE harness at a time, never in parallel or in the background, and rerun a timing failure alone once before believing it. Don't start servers. No sleep loops.
Rules: original art and designs only (nothing copied or closely modelled on an existing game or film character); the game's ink look (js/inkstyle.js; tag new meshes the way existing ones are); mobile and touch first; whole story works on the snorkel; prefers-reduced-motion respected; no per-frame allocation in hot paths; no new dependencies; no new spoken character lines (journal text and toasts are fine, warm and simple, for kids); they/them for characters whose pronouns the doc doesn't give; old saves must load, and chapters 1 and 2 must behave as before.
Budget: 600k triangles / 260 draw calls at the busiest view is the hard limit, but the derby is still to come, so your lane may add at most what your job states.
Look at your own screenshots (Read the png) before you call anything good-looking. Report honestly: what failed or was skipped, say so.`

const V = { type: 'object', properties: {
  pass: { type: 'boolean' },
  failures: { type: 'array', items: { type: 'object', properties: { what: { type: 'string' }, evidence: { type: 'string' }, fix: { type: 'string' } }, required: ['what', 'evidence'] } },
  nits: { type: 'array', items: { type: 'string' } },
  tests: { type: 'array', items: { type: 'string' } },
  pictures: { type: 'array', items: { type: 'string' }, description: 'absolute paths of the best before/after screenshots to show the creator' },
}, required: ['pass', 'failures', 'nits', 'tests', 'pictures'] }

async function lane(lab, phaseName, key, scope, exit) {
  const dir = `${R}/${lab}/${key}`
  const built = await agent(`${common(lab)}

YOUR JOB (build): ${scope}
EXIT CRITERIA: ${exit}
Write scenarios in ${dir}/ that prove each criterion on desktop and --mobile, run them and fix until they pass. Put screenshots in ${dir}/shots/. Then write ${dir}/NOTES.md: what changed, by file, and MERGE notes (which hunks could clash with work on the same files, and how to resolve them). Return a 15-line summary.`, { label: `build ${key}`, phase: phaseName })
  if (!built) return { key, pass: null, open: 'builder died' }
  let v = null
  for (let r = 1; r <= 3; r++) {
    v = await agent(`${common(lab)}

YOUR JOB (verify, round ${r}): you are a skeptical QA lead and art director. Assume the job below is not done until you prove it with tests you wrote yourself in ${dir}/verify${r}/ and pictures you looked at. Do not edit game files. Read ${dir}/NOTES.md, then diff ${R}/base against the lab build.
The job: ${scope}
Exit criteria: ${exit}
Also check: no console or page errors on all three maps; an old save (chapter 2 complete, no ch3) loads; the main passing scenarios of parts 4 to 7c still pass or fail exactly as on the base. pass=true only if every exit criterion is proven. Put matters of taste and tiny flaws under nits, not failures.`, { label: `verify ${key} r${r}`, phase: phaseName, schema: V })
    if (!v || v.pass || r === 3) break
    await agent(`${common(lab)}

YOUR JOB (fix, round ${r}): fix these verified failures in ${R}/${lab}/build. Reproduce each with the verifier's test in ${dir}/verify${r}/ first, fix the root cause, rerun that test and the builder's tests in ${dir}/, and update ${dir}/NOTES.md. Fix cheap nits too. If one is not a real problem, show why.
The job for reference: ${scope}
Exit criteria: ${exit}
Failures: ${JSON.stringify(v.failures, null, 1)}
Nits: ${JSON.stringify(v.nits)}
Return one line per failure.`, { label: `fix ${key} r${r}`, phase: phaseName })
  }
  log(`${key}: ${v ? (v.pass ? 'PASS' : 'OPEN ISSUES') : 'verifier died'}`)
  return { key, pass: v ? v.pass : null, open: v ? v.failures : 'verifier died', nits: v ? v.nits : [], pictures: v ? v.pictures : [], summary: built }
}

const slim = () => lane('slim', 'Penguins', 'slim',
  `Joshua: "make the characters pudgy with 10% less mass". Every penguin in play (the player in snorkel and scuba outfits, and every ranch penguin in js/cowboys.js) loses 10% of its body volume at the SAME height, and still reads as a pudgy one-piece egg: no neck, round belly, big face, small wide-set eyes, short flippers and feet in proportion. An earlier version was rejected as "too skinny and the crook neck", so take the volume mostly from the girth of the belly and hips, keep the head big, and keep the curve smooth. The reference look is described in ${H}/penguin-lab/STUDY.md with pictures in ${H}/penguin-lab/ref3d (never copy those pictures anywhere). Refit everything that rides on the skin so nothing floats or sinks: mask and straps, snorkel, scuba tank, hose, regulator, headlamp, satchel and its strap, X's hat, the folk's hats, bandanas and other wear, carried things, the saddle seat (RIDE_SEAT and the rider poses on js/stallion.js), the lasso or lead if any, portraits in js/portrait.js and any place that hard-codes a girth. The face paint (skin shader) must still land right. If Little Abe, Pip, Tumble or a deliberately wide or lean character has its own width, scale it from its own current width by the same tenth. Stallions, pups, fish and the painted cutscene stills do NOT change. Lane budget: no extra triangles or draw calls.`,
  `the closed body skin's signed volume, measured in code in the neutral pose, is 0.90 of the base's to within 0.01 for the player and for each ranch penguin, and height is within 0.5%; in side-by-side before/after pictures (front, side, back, three-quarter; swimming, dashing, treading, seated, waving; both outfits; hat on and off; all 10 folk) the penguin still reads as pudgy with no neck and nothing worn floats more than 2 cm off the skin or cuts into it more than on the base; the rider sits in the saddle with no more overlap than on the base; triangles and draw calls are no higher; collisions, swimming, talk, taming, riding and mending behave as on the base.`)

const sea = async () => {
  const fish = await lane('sea', 'Fish', 'fish',
    `Joshua: "lots of fish, maybe add a couple new fish for this map". In Waterville (js/fish.js WV_SPECIES and the related model, behaviour and journal code): (a) add two new catchable species, proposed as a flying fish that schools just under the surface and, when startled or for fun, leaps out and glides over the waves on wide fins before splashing back, and a butterflyfish that goes about the coral heads in faithful pairs; give each an original look, a charming name in the style of the others, a quirk that makes catching it its own little game, a journal page with portrait, blurb, habitat and tip, sensible points and rarity, and records like the rest. (b) Make the lagoon feel full: raise school counts and sizes and spread them so a snorkeller anywhere in the story areas (arrival reef, pier, Wet Barn, corrals, Saddle Key, the weed, the grape flats, the derby lagoon) sees fish within a few seconds, including cheap ambient shoals that aren't catchable if that is the thrifty way. Watch out for: ALL_SPECIES indices must stay as they are for old species (append only) and saves keyed by species id; anything that counts species per map (journal totals, title cards, "all caught" rewards, bytes tests); the taming and sneaking game, which fish must not disturb; fish must not swim through islands, the barn, corrals or penguins. Lane budget: at most +45k triangles and +12 draw calls at the busiest Waterville view, and no change on the other two maps.`,
    `both new species can be found and caught by a bot on the snorkel, desktop and --mobile, and show correctly in the catch card and the journal, with the count updated; the flying fish is seen leaping and gliding above the surface in a picture and never lands on land or gets stuck; the butterflyfish keep in pairs; from 12 sampled story spots a slow turn on the snorkel shows at least 3 fish in view within 5 seconds at each (base numbers shown for comparison); old saves load with old species' counts intact and Reef and Rime byte-identical to the base in species order and saves; no fish inside solids over a 3-minute run; the lane budget holds, measured against the base at the same views; frame work time on the harness is within 10% of the base.`)
  const detail = await lane('sea', 'Details', 'detail',
    `Joshua: "make sure we have lots of details". On top of the fish work already in this lab copy, dress Waterville with small, delightful, cheap life and set dressing, in a NEW module (js/wvlife.js) hooked in with a line or two. First look at the map from the snorkel at every story place and write down where it is bare. Then choose what gives most charm per triangle, for example: garden eels that sway in a patch and sink into the sand as you near; hermit or decorator crabs that scuttle and stop; starfish, urchins, anemones and sea fans on bare rock; a clam that puffs a bubble; a gull or pelican far off and small crabs on the shore; crates, rope coils, horseshoe-like tack, lanterns, a weathervane, barrels, nets put to good use and hand-painted signs without spoken lines around the ranch, pier and barn; bubbles, drifting motes, sun dapples and ripples where missing. Things should react gently to the player. Nothing may look like a catchable fish, a sea snail (part 9 adds eight collectable snails) or a story marker, block swimming, hide grapes, coral pieces, folk or speech marks, or sit on the derby course around Saddle Key where riders pass (doc section 8). Instance and merge everything. Lane budget: at most +35k triangles and +10 draw calls at the busiest Waterville view, nothing on the other maps, and it must thin out on whatever low-quality setting the game already has.`,
    `before/after pictures at 12 story spots show clearly richer scenes, and nothing looks like a glitch, floats, or pokes through a wall; at least 3 kinds of thing react to the player in a test; everything rests on the real floor or surface height to within 5 cm at every instance; the grapes, sneak and catch, stall jobs, mending-day bots and talk still pass as on the base; nothing new is solid or lies in the derby lanes; memory and shader programs don't grow on repeated map changes; the lane budget holds at the same views against the base; reduced motion keeps ambient motion still or minimal.`)
  return [fish, detail]
}

const out = await parallel([slim, sea])
return { slim: out[0], sea: out[1] }