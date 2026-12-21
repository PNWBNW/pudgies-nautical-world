export const meta = {
  name: 'stallion-penguin-pass',
  description: 'Second polish pass on the tide stallion (faces, coats, new seat) and the pudgy penguin (closer to the reference, gear clipping), each verified',
  phases: [{ title: 'Polish' }, { title: 'Check' }],
}
const S = '/tmp/claude-0/s/926375762468/scratchpad'
const SL = `${S}/stallion-lab/FINAL`
const PL = `${S}/penguin-lab`
const COMMON = `Project: "Pudgies Nautical World", an unofficial fan-concept underwater browser game for kids, Three.js r170 vendored, plain ES modules, no build step. The creator's young daughter is the audience. The build copy /home/user/ch3-build is being edited by another team right now: you may READ it but never write to it. Never touch /home/user/deep-dive, /home/user/pudgies-nautical-world, /home/user/hewn, /home/user/hewn-security or /home/user/pnw_mvp_v2. No servers, no background processes, no sleep loops. Playwright and Chromium are pre-installed (launch args ['--use-angle=swiftshader','--enable-unsafe-swiftshader']). Look at every picture you take with the Read tool and iterate on what you see.`
const VS = { type: 'object', properties: { pass: { type: 'boolean' }, findings: { type: 'array', items: { type: 'object', properties: { what: { type: 'string' }, evidence: { type: 'string' }, severity: { type: 'string' } }, required: ['what', 'evidence', 'severity'] } }, summary: { type: 'string' } }, required: ['pass', 'findings', 'summary'] }

const STALLION = `THE TIDE STALLION in ${SL}/ (stallion.js, viewer.html, shots.js, check.js, NOTES.md, INTEGRATION.md, verify/, verify-polish2/). Keep its public API, one mesh, one draw call, at most 2,000 triangles saddled, a valid bounding sphere.`
const PENGUIN = `THE PUDGY PLAYER PENGUIN: the merged version is /home/user/ch3-build/js/penguin.js (identical to ${PL}/FINAL/game/js/penguin.js). Its notes: ${PL}/FINAL/NOTES.md and MERGE.md; its verifier's findings: ${PL}/FINAL/verify1/ (pics, report.json). The creator's 3D reference screenshots of the look to match: ${PL}/ref3d/front.png, side.png, back.png (the penguin labelled 'Pudgy').`

async function track(label, work, checkPrompt, fixPrompt) {
  await agent(work, { label: `polish ${label}`, phase: 'Polish' })
  let v = null
  for (let r = 1; r <= 2; r++) {
    v = await agent(checkPrompt(r), { label: `check ${label} r${r}`, phase: 'Check', schema: VS })
    if (!v || v.pass || r === 2) break
    await agent(fixPrompt(r, v.findings), { label: `fix ${label} r${r}`, phase: 'Polish' })
  }
  return v
}

const [st, pg] = await parallel([
  () => track('stallion', `${COMMON}
${STALLION}
YOUR JOB: the second polish pass. First copy stallion.js to stallion.before-pass2.js. Fix, in priority order (the previous checker's findings are in ${SL}/verify-polish2/ and its adv/ folder):
1. Seen head-on, TIRED and EATING read cross or sad (eyes become dark wedges slanting down toward the nose, an angry V). Make tired sleepy and sweet from every angle (soft level lids, gentle droop, keep a small smile), and eating happy (eyes stay round and open or happily closed arcs).
2. HAPPY head-on has dark streaks from the inner eye corners down the muzzle (running mascara) and slivers at the throat; remove them. Happy head-on squints into raccoon wedges: make it closed happy arcs or round bright eyes.
3. From 20 to 30 degrees below and when the head tips up (alert), the eyes slide to the head's outline (ear-muffs / panda mask). Keep them on the face.
4. NEW RIDER. The player penguin is now a fat pudgy egg with a seated pose: read /home/user/ch3-build/js/penguin.js and ${PL}/FINAL/MERGE.md ("The seated pose": update(dt, {ride: 1, speed, lean}), RIDE_SEAT). Refit seatAnchor and the saddle for this body: penguin sits upright and proud, feet out on the flaps, flippers forward to the reins (route the reins to meet them), nothing clipping in any mood or gait (re-run an inside test like verify/inside.js against the new penguin), and the satchel must not pass through the foot (if the fix belongs in penguin.js, write it as a suggested patch in INTEGRATION.md). Update viewer.html and shots.js to use the new penguin read-only.
5. MANY COLOURS IN THE WILD (decided by the creator): the herd wears many bright coats at once and the player picks a favourite. Make every coat usable for a wild stallion (wild ones simply have no tack), add at least three more bright, friendly coats so there are ten or more (e.g. mint, rose, sky, sunset, midnight with stars), each readable and pretty from the chase camera and from above, and export COATS (all), with WILD_COATS and TAME_COATS kept for compatibility (both may now be all coats). Show them in a herd picture.
6. Rider accents that vanish on a coat (yellow on the gold coat, orange on coral, white on pearl): pick accents that contrast with every coat, or let the accent choose a contrasting shade per coat.
Regenerate all pictures, look, iterate at least three rounds. Run check.js and verify/verify.js. Update NOTES.md and INTEGRATION.md. Return what changed, numbers and picture paths, including a contact sheet ${SL}/pass2-sheet.jpg (face front and three-quarter in every mood, the herd of all coats, the new rider from side, front and three-quarter, six riders from above).`,
    r => `${COMMON}
${STALLION}
YOUR JOB: adversarially check the second polish pass. Don't trust the notes; take your own pictures into ${SL}/verify-pass2-${r}/ and look. Judge as a parent choosing a toy for a seven-year-old who loves horses: every mood from the front, three-quarter and side, including from 25 degrees below and with the head tipped up: is any face cross, sad, scary, streaked or panda-masked? Is tired sleepy? Is eating happy? The real new pudgy penguin (/home/user/ch3-build/js/penguin.js, ride pose per INTEGRATION.md) on the saddle from four angles at idle and gallop: upright and proud, feet out, flippers to the reins, nothing clipping (measure vertices inside the stallion, and foot through satchel), not hidden behind the head from the front at a gallop. The herd: ten or more distinct bright coats, all pretty. Six riders from 12 m above on mixed and same coats: all told apart. Re-measure triangles (max 2,000 saddled), draw calls (1 each), NaN over every mood and state for 10 s, console errors, dispose leaks. Don't edit the model. pass=true only with no blocker or major finding.`,
    (r, f) => `${COMMON}
${STALLION}
YOUR JOB: fix these verified findings (reproduce each from ${SL}/verify-pass2-${r}/ first; regenerate and look after). Findings:
${JSON.stringify(f, null, 1)}
Return one line per finding.`),
  () => track('penguin', `${COMMON}
${PENGUIN}
YOUR JOB: the second penguin pass, in a lab copy. Copy /home/user/ch3-build to ${PL}/FINAL2/game (if it exists from an interrupted run, continue from it) and edit ONLY js/penguin.js there. Keep its whole API and behaviour (see MERGE.md), triangles within 15% of now, same draw calls or fewer. Fix:
1. Closer to the creator's reference (ref3d front/side/back): the top of the white patch a soft M with a gentle dip to a point above the beak, not a sharp V; a thinner dark line round the white (or none, as in the reference) while keeping the game's ink outline on the silhouette; crown very slightly flattened; a little taller (height to width nearer 1.5 than 1.37) without losing pudginess; from the chase camera the feet smaller and less like two big soles facing the camera; the back a plain egg without a wavy two-tone band.
2. While swimming prone the mask strap and the scuba regulator hose sink into the body (strap rod dead-ending mid-body; hose plunging into the flank): keep both on the surface in every pose, hose reaching the tank valve.
3. The hat brim is cut by the body seen from above: clear it.
4. On a dash and leap the flippers vanish into the body: keep a visible sliver.
5. In the seated ride pose the right foot passes through the satchel bag: fix.
Take pictures with ${PL}/shots.js (and your own) into ${PL}/FINAL2/shots/, side by side with the ref3d images at the same angles, look, iterate at least three rounds. Then run against ${PL}/FINAL2/game, from ${S}: GAME_ROOT=${PL}/FINAL2/game node harness.js <scenario> for t4.js --mobile, vfy/title.js, vfy/snorkel.js, ch2/full.js --mobile (STRICT=1), ch2/resume.js, vfy/perf-reef.js, vfy/perf-rime.js. Write ${PL}/FINAL2/NOTES.md and a before/after sheet ${PL}/FINAL2/pass2.jpg (front, side, back next to the reference; chase camera; scuba side; hat from above; dash; seated).`,
    r => `${COMMON}
${PENGUIN}
YOUR JOB: adversarially verify the second penguin pass in ${PL}/FINAL2/game (only js/penguin.js should differ from /home/user/ch3-build; check with diff -q on js/, ignoring files the other team changed meanwhile, and confirm penguin.js is the only file this pass touched by comparing against ${PL}/FINAL/game/js too). Take your own pictures into ${PL}/FINAL2/verify-${r}/ and look: front, side, back next to ref3d at the same angles; chase camera on reef, Rime Coast and Waterville; the swim cycle at 8 phases from the side; scuba and snorkel from side and above, with and without the hat; dash and leap; seated. Measure clipping of strap, hose, hat, flippers and feet into the body (as ${PL}/FINAL/verify1/report.json did). Run t4.js --mobile, vfy/title.js, vfy/snorkel.js, ch2/full.js --mobile STRICT=1 and OUTFIT=scuba, ch2/resume.js, vfy/perf-reef.js, vfy/perf-rime.js, rime/base.js (compare with rime/base.json) with GAME_ROOT=${PL}/FINAL2/game (t4 is flaky under load at the lantern catch; rerun alone once). Don't edit. pass=true only with no blocker or major finding.`,
    (r, f) => `${COMMON}
${PENGUIN}
YOUR JOB: fix these verified findings in ${PL}/FINAL2/game/js/penguin.js (reproduce each from ${PL}/FINAL2/verify-${r}/ first; retake pictures and look; rerun the failed tests). Update NOTES.md and pass2.jpg. Findings:
${JSON.stringify(f, null, 1)}
Return one line per finding.`),
])
return { stallion: st, penguin: pg }