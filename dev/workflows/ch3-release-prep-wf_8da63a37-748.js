export const meta = {
  name: 'ch3-release-prep',
  description: 'Trial-merge the finished lanes into a copy of the build, audit all three chapters there, fix and verify, ready for the final merge',
  phases: [{ title: 'Merge' }, { title: 'Audit' }, { title: 'Fix' }, { title: 'Verify' }],
}
const S = '/tmp/claude-0/s/926375762468/scratchpad', R = `${S}/ch3c/release`, M = `${R}/merged`, W = `${R}/prep`, G = '/home/user/pudgies-nautical-world'
const COMMON = `
"Pudgies Nautical World" is an unofficial fan-concept underwater browser game for kids (plain ES modules, Three.js r170 vendored, no build step; saves in localStorage). Its creator, Joshua, makes it to impress his daughter, and asked for "a full once through ... make sure everything is 100% ... clean up everything ... lots of details, lots of fish ... ready for release". Story docs: ${G}/docs/ (STORY_ARC.md, CHAPTER2.md, CHAPTER3.md with its "Decided" list, INK.md). Every spoken line in chapter 3 must be verbatim from docs/CHAPTER3.md. Read ${S}/STATUS.md and ${S}/ch3c/BRIEF.md (with addenda) for rules and known leftovers.
COPIES. Yours to change: ${M}/build (the trial merge) and ${W}/ (tests, notes, shots). Read-only: ${R}/base (the common ancestor), ${R}/now (the main build frozen at 22:20 UTC Dec 22), ${R}/sea/build (new fish and details), ${R}/slim/build (slimmer penguins "C"), /home/user/deep-dive (the LIVE game: chapters 1 and 2), and /home/user/ch3-build, where another team is still building the derby (js/derby.js), then the sea snails, then the ending and replay: those three are not finished, so don't report them as missing and don't edit derby.js. Never touch /home/user/hewn, /home/user/hewn-security, /home/user/pnw_mvp_v2, or push anything.
HARNESS: cd ${S} && GAME_ROOT=<copy> node harness.js <scenario.js> [--mobile]. Only 4 cores, shared with other teams' timing-sensitive tests: ONE harness at a time, never in the background, keep each batch under the 10-minute tool limit, no servers, no sleep loops. Rerun a timing failure once, alone, before believing it, and always compare with the live game or ${R}/base. Look at the pictures you take (Read the png). Report honestly.`
const F = { type: 'object', properties: { findings: { type: 'array', items: { type: 'object', properties: { what: { type: 'string' }, where: { type: 'string' }, evidence: { type: 'string' }, severity: { type: 'string', enum: ['blocker', 'should', 'nit'] }, fix: { type: 'string' } }, required: ['what', 'evidence', 'severity', 'fix'] } }, checked: { type: 'array', items: { type: 'string' } }, notChecked: { type: 'array', items: { type: 'string' } } }, required: ['findings', 'checked', 'notChecked'] }
const V = { type: 'object', properties: { pass: { type: 'boolean' }, failures: { type: 'array', items: { type: 'object', properties: { what: { type: 'string' }, evidence: { type: 'string' }, fix: { type: 'string' } }, required: ['what', 'evidence'] } }, nits: { type: 'array', items: { type: 'string' } }, tests: { type: 'array', items: { type: 'string' } }, pictures: { type: 'array', items: { type: 'string' } } }, required: ['pass', 'failures', 'nits', 'tests', 'pictures'] }

phase('Merge')
const merged = await agent(`${COMMON}

YOUR JOB (merge): make ${M}/build = ${R}/now + the changes of ${R}/sea/build + the changes of ${R}/slim/build, each against ${R}/base (git merge-file or a scratch git repo under ${M}/, never pushed). Write ${M}/merge.sh so the same merge can be repeated in one command later, when the main build has moved on: it takes the main build's folder and an output folder, stops loudly on any conflict it has no recorded answer for, and never writes to its inputs. Merge notes: ${R}/slim/lean/NOTES.md (penguin.js goes over whole; the Barnaby and Jinx rows: keep derby: true, Jinx wide 0.92; a trial merge is in ${R}/slim/lean/merged/js), ${R}/sea/fish/NOTES.md, ${R}/sea/detail/NOTES.md (PART_FILES keeps everyone's rows, life last). The slim lane is still being verified: read its files once it isn't mid-edit, and note their checksums.
Then prove it on the merged build, one at a time: t4 --mobile, vfy/title, ch3c/part4 talk, ch3c/part5 careful, ch3c/part8 e2e (or its nearest whole-race scenario), the slim lane's fit.js and rider/stallion checks, the detail lane's clear, rest, budget, leak and tops (including against the derby course and lanes that are now really in the build), the fish lane's others/spots/solid, perf7 and perf8. No console errors on any of the three maps. Busiest view at most 600k triangles / 260 calls, aim for 480k / 210. Fix merge faults only. Notes in ${W}/MERGE.md. Return a 10-line summary with every number and anything that fails.`, { label: 'trial merge', phase: 'Merge' })

phase('Audit')
const ctx = `The trial merge's report:\n${merged}\n`
const readers = parallel([
  () => agent(`${COMMON}
${ctx}
YOUR JOB (audit by reading, NO harness runs): story and words. Read every string a player can see in ${M}/build (all three chapters: cards, toasts, buttons, journal, fish pages, help, aria labels, title) against the docs. Find: lines that aren't verbatim where they must be, story contradictions between chapters, wrong or missing steps, typos, words too hard for a young child, labels that name the wrong button on desktop or mobile, anything that calls the daughter by name, wrong pronouns, trademark wording that doesn't make clear this is an unofficial fan concept, and any text likely to overflow (say which screen size). Write ${W}/words.md. Return findings with file:line.`, { label: 'audit words', phase: 'Audit', schema: F }),
  () => agent(`${COMMON}
${ctx}
YOUR JOB (audit by reading, NO harness runs; tiny node scripts are fine): code, saves and release hygiene in ${M}/build. Find real defects, each traced through the code: dead code and unused assets, debug leftovers, console output, test hooks that a player could trip, duplicated helpers worth merging at low risk, per-frame allocations, listeners or GPU objects that leak on map changes, saves (old live saves from chapters 1 and 2 loading into this build, partial or corrupt saves, every step resumed after a reload, private mode or full storage), missing files or wrong-case paths (it ships on GitHub Pages under a sub-folder, and as one artifact), total download size per map, external requests (there should be none), and personal data or session links anywhere in the files. Don't propose big rewrites: this is a release. Write ${W}/code.md. Return findings with file:line.`, { label: 'audit code', phase: 'Audit', schema: F }),
])
const play = await agent(`${COMMON}
${ctx}
YOUR JOB (audit by playing; you hold the only harness slot): chapters 1 and 2 and the Waterville leftovers, on ${M}/build.
1. STRICT ch2/full --mobile fails "opening card lacks crowned" every run on ${R}/now but passes on /home/user/deep-dive (it reads 2 of Brinewick's 3 pages there). Find the true cause by comparing the two copies: is it a real chapter 2 regression a player would meet, or the test? Show the proof.
2. After a reload during chapter 3, Sunny, Rosa and Abe sit below the surface (y -1.1, -1.66, -0.85) on their stand-in mounts in js/cowboys.js. The rule (Decided 10): anyone you can talk to treads water or rides AT the surface; background riders may swim under water, but nobody stands on the sea floor. Work out which it breaks and the smallest fix.
3. Play chapters 1 and 2 from a fresh save to their ends with the existing bots (ch2/full, vfy/*, t-series), desktop and --mobile, and look at pictures of the key moments: do the slimmer penguins, the new fish code and chapter 3's shared changes look and behave right there? Compare with the live game.
4. ch3c/part6/care-test --mobile on the merged build: flaky under load or broken? 
5. Pictures at 1280x720, 844x390 and a small upright phone (390x844) of: title, HUD, journal (every tab, and the "Replay chapter three" button), a fish page for both new fish, a talk card, the satchel, the derby HUD. List anything overlapping, clipped or unreadable.
6. Fish nits: do some shoals pass within 5 to 8 m of the swimmer? How soon and how often are Kite Skippers met and how often do they leap for fun?
Write ${W}/play.md, scenarios in ${W}/play/. Return findings.`, { label: 'audit play', phase: 'Audit', schema: F })
const [words, code] = await readers
const all = [words, code, play].filter(Boolean).flatMap((x) => x.findings)
const missed = [words, code, play].filter(Boolean).flatMap((x) => x.notChecked)
log(`${all.length} findings; not checked: ${missed.length}`)

phase('Fix')
const order = { blocker: 0, should: 1, nit: 2 }
all.sort((a, b) => order[a.severity] - order[b.severity])
let todo = JSON.stringify(all, null, 1), v = null
for (let r = 1; r <= 2; r++) {
  const did = await agent(`${COMMON}
${ctx}
YOUR JOB (fix, round ${r}) in ${M}/build only. Check each item yourself first (reproduce it or trace it; reject false ones with the reason), then fix the root cause with small, local edits marked in a comment only where the reason isn't plain. These edits will be carried over to the main build by a 3-way merge while others still add snails, the ending and the replay, so keep hunks tight, don't reformat, and don't touch js/derby.js (list derby items for that team in ${W}/FOR_DERBY.md).
Also do these known polish items unless already done: Kite Skipper should be met a little later and leap for fun less often, so it feels Rare; a few shoal loops should pass 5 to 8 m from where players swim; Sweetheart Flutter's portrait has a stray yellow sliver and a frayed streamer tip; the "Replay chapter three" button text spills out of its box on a landscape phone; the signpost's windmill picture reads as a red X; Rosa's loop skims a seabed decoration by 0.11 m; the stallion looks stern when only slightly tired (0.25 to 0.4); Tom's speech bubble covers his lower body on phones in cutscene panels 11 and 14, and the lamp finial is clipped at 844x390.
Keep the budget (480k triangles / 210 calls at the busiest view). Rerun every test an edit could affect, take before/after pictures of anything visible into ${W}/shots/, and write ${W}/FIXES.md (item, cause, fix, proof; what you rejected and why; what's left).
Items: ${todo}
Return a line per item.`, { label: `fix r${r}`, phase: 'Fix' })
  v = await agent(`${COMMON}
YOUR JOB (verify, round ${r}): a skeptical QA lead who wrote none of this. On ${M}/build, prove or disprove that the items below are fixed (or rightly rejected) and that nothing else broke, with your own scenarios in ${W}/verify${r}/ and pictures you looked at. Don't edit game files. Then run the regression, one at a time: t4 --mobile, vfy/title, vfy/unlock, ch2/full (desktop and STRICT --mobile), ch2/resume, ch2merge/replay, chapter 3 parts 4 to 8's main scenarios, perf on all three maps. Compare any failure with the live game or ${R}/base. pass=true only if no blocker or "should" item is open and the regression has no new failure. In pictures, list up to 8 that would show the creator what changed.
Items: ${todo}
The fixer's report: ${did}`, { label: `verify r${r}`, phase: 'Verify', schema: V })
  if (!v || v.pass) break
  todo = JSON.stringify({ failures: v.failures, nits: v.nits }, null, 1)
}
return { pass: v ? v.pass : null, verdict: v, findings: all.length, missed, merged }