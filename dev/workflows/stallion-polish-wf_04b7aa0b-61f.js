export const meta = {
  name: 'stallion-polish',
  description: 'Fix the tide stallion face from the front, the tired eye and the rider seat, then check it independently',
  phases: [{ title: 'Polish' }, { title: 'Check' }],
}
const F = '/tmp/claude-0/s/926375762468/scratchpad/stallion-lab/FINAL'
const COMMON = `Project: "Pudgies Nautical World", an unofficial fan-concept underwater browser game for kids. The tide stallion (a rideable seahorse-like creature, the thing the creator's young daughter will love most) lives in ${F}/ (stallion.js, viewer.html, shots.js, check.js, NOTES.md, INTEGRATION.md, verify/ with an independent checker's scripts and pictures). The game code /home/user/ch3-build is READ-ONLY (another team is editing it); never touch /home/user/hewn, /home/user/hewn-security, /home/user/pnw_mvp_v2, /home/user/deep-dive or /home/user/pudgies-nautical-world. No servers, no background processes, no sleep loops. Keep the public API, one mesh, one draw call, at most 2,000 triangles saddled, and the bounding sphere valid.`
phase('Polish')
const done = await agent(`${COMMON}

YOUR JOB: polish the model in place (first copy stallion.js to ${F}/stallion.before-polish.js). Problems seen in the pictures by the lead, in priority order:
1. HEAD-ON FACE. From the front (${F}/shots/front.png, verify/pics/p-front.png, p-face.png) the eyes are two black lumps sticking out past the sides of the head like ear-muffs, with no highlight visible. The taming and feeding moments face the stallion head-on, so this is the most important view. Make the face lovable from the front, three-quarter AND side: bring the eyes forward and inward onto the face so they sit within the head's outline, flatter and inset rather than bulging, large friendly dark ovals each with one clear white highlight visible from the front, a visible blush and smile, a soft rounded muzzle. Don't lose the side view's charm.
2. TIRED EYE reads cross or sad (shots/mood-tired.png). It should read sleepy and sweet: a soft half-closed lid with a level or gently drooping curve, not a slanted wedge.
3. SPOOKED should read startled, never scary or angry.
4. RIDER. In shots/saddle-rider.png the penguin leans far forward like a banana with its hat on the back of its head. Using the real penguin from /home/user/ch3-build/js/penguin.js (read-only import, as the viewer already does), work out and document in INTEGRATION.md the seat pose that looks like proudly sitting upright in the saddle (which penguin fields or rotations to set), feet resting on the saddle flaps rather than inside the body if the penguin's rig allows, and adjust seatAnchor so nothing of the head enters the mane in any mood (re-run verify/inside.js). If penguin.js cannot do a seated pose, write exactly what small addition to penguin.js would be needed, as a suggested patch in INTEGRATION.md (don't apply it).
5. From the top-down derby camera (shots/top-12m-herd.png) riders are told apart by coat only; add a saddle-blanket corner or tail ribbon in a per-rider accent colour (an option on createStallion, e.g. accent) that shows from above past the rider.
Regenerate every picture with shots.js, LOOK at them with the Read tool (front, face-close, three-quarter, side, each mood, rider views, top-down), and iterate at least three rounds. Run check.js and verify/verify.js after. Update NOTES.md and INTEGRATION.md. Return what changed, the numbers, what remains, and picture paths.`, { label: 'polish face and seat', phase: 'Polish' })
phase('Check')
const S = { type: 'object', properties: { pass: { type: 'boolean' }, findings: { type: 'array', items: { type: 'object', properties: { what: { type: 'string' }, evidence: { type: 'string' }, severity: { type: 'string' } }, required: ['what', 'evidence', 'severity'] } }, summary: { type: 'string' } }, required: ['pass', 'findings', 'summary'] }
let verdict = null
for (let r = 1; r <= 2; r++) {
  verdict = await agent(`${COMMON}

YOUR JOB: adversarially check the polished tide stallion. Don't trust the notes. Take your own pictures into ${F}/verify-polish${r}/ (you may reuse verify/verify.js as a base): front, low front, face close, three-quarter both sides, side, every mood from front and side, eating, with the real penguin rider from four angles in idle and gallop, six from top-down at 12 m. LOOK at each. Judge as a parent choosing a toy for a seven-year-old who loves horses: is the face lovable from the front (eyes within the head outline, highlight visible, no ear-muff or bug look)? Is tired sleepy rather than cross? Is spooked startled rather than scary? Does the rider sit upright and proud, without the head in the mane? Can riders be told apart from above? Also re-measure triangles (at most 2,000), draw calls (1 each), NaN over every mood and state for 10 s, console errors. Don't edit the model. pass=true only if none of those questions fails; list findings with picture paths and severity (blocker, major, minor).`, { label: `check r${r}`, phase: 'Check', schema: S })
  if (!verdict || verdict.pass || r === 2) break
  await agent(`${COMMON}

YOUR JOB: fix these verified findings in ${F}/stallion.js (and INTEGRATION.md where it is about the rider pose), reproducing each from the checker's pictures in ${F}/verify-polish${r}/ first, regenerating pictures and looking at them after. Findings:
${JSON.stringify(verdict.findings, null, 1)}
Return one line per finding.`, { label: `fix r${r}`, phase: 'Polish' })
}
return { done, verdict }