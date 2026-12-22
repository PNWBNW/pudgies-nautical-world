export const meta = {
  name: 'ch3-release-derbyfix',
  description: 'Fix the last derby failures (the shallow bend that stops a stallion dead, and four small ones) in a copy, verify adversarially',
  phases: [{ title: 'Fix' }, { title: 'Verify' }],
}
const S = '/tmp/claude-0/s/926375762468/scratchpad', D = `${S}/ch3c/release/derbyfix`, P = `${S}/ch3c/part8`
const COMMON = `
"Pudgies Nautical World" is an unofficial fan-concept underwater browser game for kids (plain ES modules, Three.js r170 vendored, no build step), being finished for release. The Coral Derby (chapter 3, part 8: js/derby.js) failed its last check on one real fault and four small ones.
WORK ONLY IN ${D}/build (a copy of the main build with the finished derby) and ${D}/work/ (tests, notes, shots). Read-only: ${S}/ch3c/release/now (the same copy, unchanged: the base your edits will be 3-way merged from), ${P}/ (NOTES.md, the tests, verify3/ with the repro), /home/user/ch3-build (another team is building the sea snails there now), /home/user/pudgies-nautical-world/docs/CHAPTER3.md (the design: section 8, Build notes, the "Decided" list; every spoken line must be verbatim from it). Rules: ${S}/ch3c/BRIEF.md with its addenda. Never touch /home/user/hewn, /home/user/hewn-security or /home/user/pnw_mvp_v2; push nothing.
Your edits merge into a build that others are changing: tight hunks, marked "ch3 part 8:", no reformatting.
HARNESS: cd ${S} && GAME_ROOT=${D}/build node harness.js <scenario.js> [--mobile]. 4 cores, shared with other teams' timing-sensitive tests: ONE harness at a time, never in the background, batches under the 10-minute tool limit, no servers, no sleep loops. Rerun a timing failure alone once before believing it. Look at the pictures you take (Read the png). Report honestly.`
const JOB = `
1. MUST: a decent player can lose the first derby. Inside the roped course on the outer side of the bend at s about 515 to 565 (near Marlow, around x 5..20, z -36) the floor is only -1.3 to -1.5 m; js/ride.js's "too shallow is a shore: it stops" undoes the move and halves the speed every frame, so a stallion at full stick stops dead in open water, with no slide and no way-back arrow. Repro: ${P}/verify3/shallow3.js. Make the whole course rideable at full speed everywhere between the ropes (the doc says 2 to 4 m of water: carve or move, whichever disturbs less, and check nothing resting on that floor is left floating or buried: props, seagrass, corals, coral #3's ring and its mending spots, Marlow's beach, folk, shells, air stops, snail spots in the docs), sample the WHOLE loop and both kelp lanes for any other spot like it, and while racing let a too-shallow edge slide you along and slow you, never stop you. The way-back arrow must show when you really are off course. Free riding elsewhere must still stop at real shores and never ride up a beach.
2. Jinx's ride-on line "Sunny went back for Abe. Cost her second place." must be true in play: Sunny is running second when she turns back, on most seeds, without making the race harder to win.
3. A player who sits still, or whose race is called, gets a cheer too ("Every rider gets a cheer at the arch, last place too").
4. The spot where you are put back at the line, and grid row 1's slot, clip your stallion into the arch's post, a buoy and the lane rope: move them clear.
5. Optional, only if simple and safe: during the race hide far coral and fish beyond about 70 m, as the doc's Performance rule asks, with no visible pop and everything back afterwards.`
const EXIT = `A stallion at full stick keeps at least 80% of its cruise at every 2 m of the loop and at every sideways offset from rope to rope, on both laps and in both lanes; the "decent" bots win 10 of 10 both helping and riding on (desktop and --mobile), including a new sloppy bot that hugs the outer rope and one that hugs the inner rope; a stuck or idle player still finishes last and the chapter always goes on; every part 8 scenario and verify1 to verify3's tests pass (or are shown to be out of date, with the reason); parts 4 to 7's main scenarios, water.js, mend and grapes pass; nothing rests in mid-air or underground near any changed floor; busiest view at most 480k triangles / 210 calls.`
const V = { type: 'object', properties: { pass: { type: 'boolean' }, failures: { type: 'array', items: { type: 'object', properties: { what: { type: 'string' }, evidence: { type: 'string' }, fix: { type: 'string' } }, required: ['what', 'evidence'] } }, nits: { type: 'array', items: { type: 'string' } }, tests: { type: 'array', items: { type: 'string' } }, pictures: { type: 'array', items: { type: 'string' } } }, required: ['pass', 'failures', 'nits', 'tests', 'pictures'] }
let todo = '', v = null
for (let r = 1; r <= 3; r++) {
  const did = await agent(`${COMMON}

YOUR JOB (${r === 1 ? 'fix' : 'fix, round ' + r}): ${JOB}
EXIT CRITERIA: ${EXIT}
${todo ? 'The verifier found these still open; reproduce each and fix the root cause:\n' + todo : 'Read the repro first and confirm the cause before you change anything.'}
Write ${D}/work/NOTES.md (what changed and why, proof, merge notes). Return a 10-line summary.`, { label: `derby fix r${r}`, phase: 'Fix' })
  v = await agent(`${COMMON}

YOUR JOB (verify, round ${r}): a skeptical QA lead who wrote none of this. Prove or disprove the job with your own scenarios in ${D}/work/verify${r}/ and pictures you looked at. Don't edit game files.
The job: ${JOB}
Exit criteria: ${EXIT}
The fixer's report: ${did}
pass=true only if every criterion is proven; tiny flaws and taste go under nits. In pictures, list up to 6 of the race that would look good to the creator (absolute paths).`, { label: `derby verify r${r}`, phase: 'Verify', schema: V })
  if (!v || v.pass) break
  todo = JSON.stringify({ failures: v.failures, nits: v.nits }, null, 1)
}
return { pass: v ? v.pass : null, verdict: v }