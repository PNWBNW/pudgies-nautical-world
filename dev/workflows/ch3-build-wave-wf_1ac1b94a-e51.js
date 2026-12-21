export const meta = {
  name: 'ch3-build-wave',
  description: 'Build chapter 3 parts in sequence, each implemented, adversarially verified in the browser harness and fixed',
  phases: [
    { title: 'Plan', detail: 'one architect reads the code and the design and writes a shared build brief' },
    { title: 'Build', detail: 'per part: implement, verify, fix' },
    { title: 'Regress', detail: 'the existing regression set on the build copy' },
  ],
}

const A = args
const B = A.build, SP = A.scratch, DOC = A.doc
const COMMON = `
You are building chapter 3 of "Pudgies Nautical World", an unofficial fan-concept underwater browser game for kids (penguins), in the BUILD COPY ${B} (plain ES modules, Three.js r170 vendored, no build step). The design is ${DOC} (read the parts relevant to your task, especially "Build notes"). The story arc is ${A.arc}. The live game ${A.live} and the git repo /home/user/pudgies-nautical-world are READ-ONLY for you: never edit them. Never touch /home/user/hewn, /home/user/hewn-security or /home/user/pnw_mvp_v2.
Shared brief from the architect (follow it; if reality differs, adapt and say so): ${SP}/BRIEF.md
Test harness: cd ${A.harnessDir} && GAME_ROOT=${B} node harness.js <scenario.js> [--mobile]. A scenario exports async (page, helpers) => {}; look at existing scenarios (e.g. ${A.harnessDir}/ch2/full.js, ch2/lib.js, unlock-helper.js, vfy/perf-rime.js) to learn how saves are seeded, the game is driven, and perf is measured. Put new test scenarios and screenshots in ${SP}/<part-folder>/. Don't start servers or background processes; don't use sleep loops in bash.
Rules: original art only (ink style: thin outlines, js/inkstyle.js; tag new meshes as existing ones are); the whole story must be doable on the snorkel; keep the existing chapters 1 and 2 behaviour and saves byte-compatible; old saves must load; budget is about 600k triangles / 260 draw calls at the busiest view (see vfy/perf-rime.js); no new dependencies; mobile and touch first, keyboard too; respect prefers-reduced-motion; they/them for characters whose pronouns aren't in the doc. Kid-friendly, warm copy taken from the design doc. The doc's life lesson is shown through play, never lectured.`

const VSCHEMA = { type: 'object', properties: {
  pass: { type: 'boolean' },
  failures: { type: 'array', items: { type: 'object', properties: { what: { type: 'string' }, evidence: { type: 'string' }, fix: { type: 'string' } }, required: ['what', 'evidence'] } },
  tests: { type: 'array', items: { type: 'string' } },
}, required: ['pass', 'failures', 'tests'] }

if (!A.skipPlan) {
  phase('Plan')
  await agent(`${COMMON}

YOUR JOB (architect, no game code edits): read the current code in ${B}/js (main.js, world.js, hud.js, story.js, chapter2.js, ch2state.js, ch2story.js, rime.js, reef.js, fish.js, surface.js, airstops.js, input.js, penguin.js, solid.js, inkstyle.js, warm.js, treasures.js, index.html and css) and the whole design doc, then write ${SP}/BRIEF.md (create the folder if needed), a concise build brief that every implementer of parts ${JSON.stringify(A.parts.map(p => p.n))} will follow. Cover: how maps are chosen and loaded (MAP_ID, MAPS, leave(), the title cards, unlocks) and exactly where Waterville plugs in; module layout for chapter 3 (new files such as js/waterville.js, js/stills.js, js/ch3state.js, js/ch3story.js, js/stallion.js, js/derby.js, js/snails.js, js/talk.js, js/satchel.js, and which existing files change); the save shape (from the doc) and load/migration rules; how story modules plug into the main loop (look at how chapter2 does it); naming and ink tags; perf rules; which existing tests must keep passing; a test plan per part with the exit criteria from the doc's Build plan; pitfalls you see in the code (e.g. light-count changes recompiling shaders, warmShaders, SpotLight on the penguin, the shell field per map, replayChapter, refreshReplays, CHAPTERS). Keep it under 250 lines. Return a 10-line summary.`, { label: 'architect brief', phase: 'Plan' })
}

phase('Build')
const results = []
for (const p of A.parts) {
  const dir = `${SP}/part${p.n}`
  await agent(`${COMMON}

YOUR JOB: implement build-plan part ${p.n}: ${p.title}.
Scope: ${p.scope}
Exit criteria (from the doc): ${p.exit}
Work in ${B}. Write harness scenarios in ${dir}/ that prove each exit criterion, run them (desktop and --mobile where relevant), and fix until they pass. Also run these existing scenarios to make sure nothing broke: ${A.quickRegress}. Take a few screenshots at deviceScaleFactor 1 into ${dir}/shots/ of what you built. When done, write ${dir}/NOTES.md: what you built, files touched, how to test, known gaps. Return a 15-line summary.`, { label: `build ${p.n}: ${p.title}`, phase: 'Build' })

  let verdict = null
  for (let round = 1; round <= 3; round++) {
    verdict = await agent(`${COMMON}

YOUR JOB: adversarially verify build-plan part ${p.n} (${p.title}) in ${B}. You are a skeptical QA lead; assume it is broken until proven otherwise. Read ${dir}/NOTES.md and the code changes (diff ${B} against ${A.live}: e.g. diff -ru ${A.live}/js ${B}/js). Check every exit criterion: ${p.exit}
Also check: the scope (${p.scope}) is actually done, not stubbed; no console errors or page errors; chapters 1 and 2 still work (run ${A.quickRegress}); old saves load (seed a pre-chapter-3 save from a completed chapter 2); mobile (--mobile) works; snorkel works; perf budget at the busiest Waterville view if the map exists; the ink look matches; kid-friendly copy. Write your OWN new scenarios in ${dir}/verify${round}/ rather than trusting the builder's, run them, and look at screenshots (Read the png) to judge visuals. Do not edit game files. pass=true only if every criterion is proven by a test you ran. List each failure with evidence and a suggested fix, and list the tests you ran.`, { label: `verify ${p.n} r${round}`, phase: 'Build', schema: VSCHEMA })
    if (!verdict || verdict.pass) break
    if (round === 3) break
    await agent(`${COMMON}

YOUR JOB: fix the verified failures in part ${p.n} (${p.title}) in ${B}. For each failure, reproduce it with the verifier's test (in ${dir}/verify${round}/) first, fix the root cause, then rerun that test and ${A.quickRegress}. If a failure is wrong (not a real problem), say why. Update ${dir}/NOTES.md. Failures:
${JSON.stringify(verdict.failures, null, 1)}
Return one line per failure: fixed / not a problem, and why.`, { label: `fix ${p.n} r${round}`, phase: 'Build' })
  }
  results.push({ part: p.n, pass: verdict ? verdict.pass : null, open: verdict ? verdict.failures : 'verifier died' })
  log(`part ${p.n}: ${verdict && verdict.pass ? 'PASS' : 'OPEN ISSUES'}`)
}

phase('Regress')
const reg = await agent(`${COMMON}

YOUR JOB: run the full existing regression set against ${B} and compare with the live game ${A.live} (run the same scenario with GAME_ROOT=${A.live} when a result looks off, to tell new breakage from old behaviour). The set: ${A.fullRegress}
Do not edit game files. Report each scenario: pass/fail, and for failures, the evidence and whether the live game fails the same way.`, { label: 'full regression', phase: 'Regress', schema: VSCHEMA })
return { results, regress: reg }
