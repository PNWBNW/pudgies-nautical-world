export const meta = {
  name: 'ch3-release-lean',
  description: 'Refit every in-play penguin to the slimmer body the creator picked (C), verify adversarially, fix',
  phases: [{ title: 'Refit' }, { title: 'Verify' }],
}
const R = '/tmp/claude-0/s/926375762468/scratchpad/ch3c/release', H = '/tmp/claude-0/s/926375762468/scratchpad'
const L = `${R}/slim`, D = `${L}/lean`
const COMMON = `
"Pudgies Nautical World" is an unofficial fan-concept underwater browser game for kids (plain ES modules, Three.js r170 vendored, no build step), being finished for release. Its creator, Joshua, looked at three weights of the player penguin side by side (${L}/option/compare.png: A the first egg, B 10% lighter, C about 20% lighter) and said "C is best". C applies to the player AND the ranch folk, so they stay one family.
WORK ONLY IN ${L}/build (which now holds B, built and passed) and ${D}/ (tests, notes, shots). Read-only: ${R}/base (A, the first egg), ${L}/b10 (a copy of B), and everything else, above all /home/user/ch3-build, where another team is working. Never touch /home/user/hewn, /home/user/hewn-security or /home/user/pnw_mvp_v2. Expect to change only js/penguin.js and js/cowboys.js.
Read first: ${L}/slim/NOTES.md (how B was done and what rides on the skin), ${L}/slim/studio.js (a studio that shows builds side by side), ${L}/slim/fit.js, rideclip.js, faces.js, game.js and ${L}/slim/verify1/ (measure.js, pics.js), and ${L}/option/opt.js (C's numbers: RH 0.437, RX 0.4985, RF 0.5105, RB 0.451).
Harness: cd ${H} && GAME_ROOT=${L}/build node harness.js <scenario.js> [--mobile]. The machine has 4 cores shared with timing-sensitive tests of other teams: ONE harness at a time, never in the background, no servers, no sleep loops; rerun a timing failure alone once before believing it. Judge an older test's failure by whether ${R}/base fails the same way.
Look at your own pictures (Read the png). Report honestly.`
const JOB = `Bring every in-play penguin (the player in both outfits, all 10 ranch folk in js/cowboys.js) from B to C: about 0.81 of the first egg's body volume and 0.89 of its width, at the same height. Folk with their own width keep their own character: Barnaby wide and Jinx lean, but Jinx must not become skinny (ease Jinx's own "wide" factor if needed). The body must still read as a pudgy one-piece egg: no neck, round belly, big face. An earlier penguin was rejected as "too skinny and the crook neck". Refit everything worn or carried so nothing floats, sinks or looks oversized: mask and straps, snorkel, scuba tank, hose, regulator, headlamp, suit straps, satchel and strap, hats, bandanas, glasses, moustache, spurs, held things, the flipper roots, the feet's spacing, and the seated poses on the stallion's saddle. The face and belly paint must land right in every pose. Also clear two known flaws: the dark notch in the bandana ring's shading (give the ring a plain radial normal), and the swimmers' bandana standing about 4 cm off the body. No extra triangles or draw calls. Collisions stay as they are.`
const EXIT = `the closed skin's signed volume is 0.81 (+/- 0.015) of ${R}/base's for the player and each of the folk (Jinx may be up to 0.86, if eased and explained), width about 0.89, height within 0.5%; worn things are no more than 2 cm further off the skin than on the base and cut in no more than 5 mm deeper, in every pose, outfit and hat state; no new overlap between rider and stallion; before/after pictures against A (front, three-quarter, side, back; tread, swim, dash, turn, ride, wave; all folk; and in the real game on desktop and --mobile) show a pudgy penguin with no neck and no floating or oversized gear; the bandana flaws are gone; triangle and draw-call counts are no higher; talk, careful, flow, e2e, mend, hat and t4 --mobile behave as on the base.`
const V = { type: 'object', properties: { pass: { type: 'boolean' }, failures: { type: 'array', items: { type: 'object', properties: { what: { type: 'string' }, evidence: { type: 'string' }, fix: { type: 'string' } }, required: ['what', 'evidence'] } }, nits: { type: 'array', items: { type: 'string' } }, tests: { type: 'array', items: { type: 'string' } }, pictures: { type: 'array', items: { type: 'string' } } }, required: ['pass', 'failures', 'nits', 'tests', 'pictures'] }

phase('Refit')
const built = await agent(`${COMMON}

YOUR JOB (build): ${JOB}
EXIT CRITERIA: ${EXIT}
Write or adapt scenarios in ${D}/, run them on desktop and --mobile, fix until they pass, put pictures in ${D}/shots/, and write ${D}/NOTES.md with what changed and MERGE notes (${R}/base is older than /home/user/ch3-build: diff the two cowboys.js files and say how each hunk goes over; also check whether js/derby.js or other new files there hard-code a girth). Return a 12-line summary.`, { label: 'refit to C', phase: 'Refit' })
let v = null
for (let r = 1; r <= 3; r++) {
  v = await agent(`${COMMON}

YOUR JOB (verify, round ${r}): you are a skeptical QA lead and art director. Prove or disprove the job with your own tests in ${D}/verify${r}/ and pictures you looked at. Don't edit game files. Read ${D}/NOTES.md first.
The job: ${JOB}
Exit criteria: ${EXIT}
Also: no console errors on any of the three maps. pass=true only if every criterion is proven. Matters of taste and tiny flaws go under nits. In pictures, list the best ones to show the creator (absolute paths).`, { label: `verify C r${r}`, phase: 'Verify', schema: V })
  if (!v || v.pass || r === 3) break
  await agent(`${COMMON}

YOUR JOB (fix, round ${r}): fix these verified failures in ${L}/build: reproduce each with the test in ${D}/verify${r}/, fix the root cause, rerun it and the tests in ${D}/, update ${D}/NOTES.md. Fix cheap nits too. If one isn't real, show why.
The job: ${JOB}
Exit criteria: ${EXIT}
Failures: ${JSON.stringify(v.failures, null, 1)}
Nits: ${JSON.stringify(v.nits)}
Return one line per failure.`, { label: `fix C r${r}`, phase: 'Verify' })
}
return { pass: v ? v.pass : null, verdict: v, summary: built }