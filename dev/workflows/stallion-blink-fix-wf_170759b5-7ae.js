export const meta = {
  name: 'stallion-blink-fix',
  description: 'Fix the tide stallion blink regression and the small face and rider findings, then verify',
  phases: [{ title: 'Fix' }, { title: 'Check' }],
}
const F = '/tmp/claude-0/s/926375762468/scratchpad/stallion-lab/FINAL'
const COMMON = `Project: "Pudgies Nautical World", a kids' underwater browser game (Three.js r170, plain ES modules). The tide stallion is ${F}/stallion.js (notes NOTES.md, INTEGRATION.md; viewer.html, shots.js, check.js). The build copy /home/user/ch3-build is READ-ONLY for you (another team edits it). Never touch /home/user/deep-dive, /home/user/pudgies-nautical-world, /home/user/hewn, /home/user/hewn-security, /home/user/pnw_mvp_v2. No servers, background processes or sleep loops. Keep the API, 1 mesh, 1 draw call, at most 2,000 triangles saddled, valid bounding sphere. Look at every picture you take with the Read tool.`
const VS = { type: 'object', properties: { pass: { type: 'boolean' }, findings: { type: 'array', items: { type: 'object', properties: { what: { type: 'string' }, evidence: { type: 'string' }, severity: { type: 'string' } }, required: ['what', 'evidence', 'severity'] } }, summary: { type: 'string' } }, required: ['pass', 'findings', 'summary'] }
const F1 = `Findings from the last check (its pictures and scripts are in ${F}/verify-pass2-2/: z-natblink.jpg, z-lu.jpg, z-yawn.jpg, z-oldblink.jpg, pics/big/, clip*.js, metrics.js):
1 MAJOR regression: when the upper lid closes fully (every blink, every yawn when tired) the top of the eye with its highlight shows above the closed lid, like rolling eyes up. The pre-pass-3 file (stallion.before-pass3.js if present, else compare) blinked cleanly; the change that laid the lids' root row on the skin to remove worry lines caused it. Fix it so a closed eye is a clean closed curve at every closure 0..1, every mood, coat and angle, WITHOUT bringing the worry lines back.
2 minor: setRidden(null) counts a hidden rider as ridden (seatAnchor.children.length ignores visibility): reins stand up in the air and the head stays carried low. Count only visible riders, and make viewer.html's 'none' work.
3 minor: tired within 2 m: thin crease lines rise from each eye up the forehead (furrowed brow) and the three-quarter slit reads '-_-'; half tired head-on looks faintly sad. Make it soft and sleepy up close too.
4 minor: eating head-on is wide-eyed (smile hidden, teardrop eyes): add a happy lower-lid lift or content half-closed eyes while eating.
5 minor: at idle and happy, the white mane tuft stands in front of the rider's beak and goggle at eye level: lower or sweep it back while ridden.`
await agent(`${COMMON}
YOUR JOB: fix these. Back up stallion.js to stallion.before-pass4.js first.
${F1}
Reproduce each with the checker's scripts first, fix, regenerate pictures (blink sweep, yawn sequence, faces in every mood front/three-quarter/side, rider head-on), look, iterate. Run check.js and the metrics. Update NOTES.md and INTEGRATION.md, and rebuild ${F}/pass2-sheet.jpg. Return one line per finding and picture paths.`, { label: 'fix blink', phase: 'Fix' })
let v = null
for (let r = 1; r <= 2; r++) {
  v = await agent(`${COMMON}
YOUR JOB: adversarially verify the fixes in ${F}/stallion.js for these earlier findings:
${F1}
Write your own scripts in ${F}/verify-pass4-${r}/. Blink: sweep lid closure 0..1 in 0.05 steps in every mood, 3 coats, front/three-quarter/side; watch natural blinks and two full yawns frame by frame. Faces in every mood from front, three-quarter, side, 25 degrees below and head tipped up, at 2 m and 6 m: anything cross, sad, scary, streaked, eye-rolling? Rider (the real penguin /home/user/ch3-build/js/penguin.js in its ride pose per INTEGRATION.md) head-on and four angles at idle and gallop: tuft not over the face, nothing clipping; hidden rider behaves unridden. Re-measure triangles, draw calls, NaN over every mood and state for 10 s, console errors, dispose leaks. Don't edit. pass=true only with no blocker or major finding.`, { label: `check r${r}`, phase: 'Check', schema: VS })
  if (!v || v.pass || r === 2) break
  await agent(`${COMMON}
YOUR JOB: fix these verified findings (reproduce from ${F}/verify-pass4-${r}/ first, look after):
${JSON.stringify(v.findings, null, 1)}`, { label: `fix r${r}`, phase: 'Fix' })
}
return v