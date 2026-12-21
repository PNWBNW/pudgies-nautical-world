export const meta = {
  name: 'stallion-lab',
  description: 'Three independent designs of the tide stallion model, judged from screenshots, then the best one refined',
  phases: [
    { title: 'Design', detail: 'three designers each build a standalone stallion module and viewer' },
    { title: 'Judge', detail: 'three judges score from screenshots' },
    { title: 'Refine', detail: 'refine the winner, graft the best ideas, verify' },
  ],
}
const LAB = '/tmp/claude-0/s/926375762468/scratchpad/stallion-lab'
const COMMON = `Project: "Pudgies Nautical World", an unofficial fan-concept underwater browser game for kids (penguins), Three.js r170 vendored, plain ES modules, no build step. The game code is in /home/user/ch3-build and is READ-ONLY for you (another team of agents is editing it right now): never write there. Never touch /home/user/hewn, /home/user/hewn-security, /home/user/pnw_mvp_v2, /home/user/deep-dive or /home/user/pudgies-nautical-world (the last is readable: its docs/CHAPTER3.md is the design; read the sections 'Sneak and catch', 'Taming', 'Riding back, and looking after your stallion', 'Characters' and 'Performance').
The creature: the TIDE STALLION, a wild seahorse-like sea creature that the player (a full-size pudgy penguin, see /home/user/ch3-build/js/penguin.js for its size and how models are built, and js/inkstyle.js for the ink outline look and how meshes are tagged, js/fish.js for how creatures animate) sneaks up on, feeds sea grapes, tames, saddles (red leather saddle and bridle with teal shell trim) and rides in a derby. The creator's young daughter is the audience; this is the thing she will love most. It must be original (not any existing franchise's character), graceful, friendly and appealing to a child, readable at 6 to 20 m in murky-bright shallow water and from a top-down derby camera, big enough for a full-size penguin to sit in a saddle on its back without clipping, at most about 2,000 triangles, few materials (flat cel colours, the game's ink outline), no textures loaded from files, no new dependencies. Style kinship with the approved cutscene art: bold clean outlines, flat colours, big friendly solid dark oval eyes with one small highlight, soft rounded shapes.
Don't start servers or background processes; no sleep loops. Playwright and Chromium are pre-installed (require('playwright'), chromium.launch({ args: ['--use-angle=swiftshader','--enable-unsafe-swiftshader'] })); serve files to the page with context.route from disk as /tmp/claude-0/s/926375762468/scratchpad/stillsart/video.js does (it shows the pattern), mapping the vendored three from /home/user/ch3-build.`
const SPEC = `Deliver a module exporting createStallion(opts) -> { group, update(dt, state), setSaddled(bool), setMood(name), setColor(name), seatAnchor (an Object3D where the rider sits), triangles } where state has { speed (0..1), turn (-1..1), alert (0..1), tired (0..1), eating (bool), spooked (bool) }, and moods at least 'calm','curious','happy','tired','spooked'. Animations are procedural (no skeleton files): idle bob with fin flutter, a swimming gait whose energy follows speed, a head turn toward a point (lookAt(vec3)), ear/fin perk when alert, a startled dart pose, eating a grape, a happy wiggle, a droop when tired. At least 4 colour coats (the wild herd differs; one is 'yours'). Plus a viewer page (viewer.html) that shows it in water-coloured light with a stand-in penguin-sized rider capsule on the seat, and a shots.js Playwright script writing PNGs (deviceScaleFactor 1, about 900x600): side, three-quarter, front, top-down from 12 m, with saddle and rider, each mood, a 6-frame gait strip, and all coats side by side. LOOK at your own PNGs with the Read tool and iterate at least three rounds on appeal, silhouette and motion before finishing. Write NOTES.md (design idea, triangle count, API, what you would still improve).`
phase('Design')
const ANGLES = [
  { k: 'a', lean: 'elegant and horse-like: a proud arched neck, a flowing mane of soft fin-rays, a long curled tail, the bearing of a wild mustang' },
  { k: 'b', lean: 'round and cuddly: chubby cheeks and belly, big eyes, short snout, stubby fluttering fins, a springy curled tail; the plush-toy version a child wants to hug' },
  { k: 'c', lean: 'tide and coral themed: fins like sea-fan coral or kelp ribbons, a crest that ripples like a wave, soft glowing spots along the back that brighten when happy; magical but gentle' },
]
const designs = await parallel(ANGLES.map(a => () => agent(`${COMMON}

YOUR JOB: design and build the tide stallion in ${LAB}/${a.k}/ (create it). Your design leaning: ${a.lean}. Keep within the shared constraints even so.
${SPEC}
Return 10 lines: the idea, triangle count, the list of PNG paths, known weaknesses.`, { label: `design ${a.k}`, phase: 'Design' }).then(r => ({ k: a.k, r }))))
const ok = designs.filter(Boolean).filter(d => d.r)
phase('Judge')
const JS = { type: 'object', properties: { scores: { type: 'array', items: { type: 'object', properties: { k: { type: 'string' }, score: { type: 'number' }, best: { type: 'string' }, worst: { type: 'string' } }, required: ['k', 'score', 'best', 'worst'] } }, winner: { type: 'string' }, graft: { type: 'array', items: { type: 'string' } } }, required: ['scores', 'winner', 'graft'] }
const LENS = ['a seven-year-old girl who loves horses and sea animals: which one would she want as her own, and why', 'an art director matching the approved cutscene style (bold outlines, flat colour, pudgy friendly shapes) and checking originality, silhouette and readability at distance and from the top-down derby camera', 'a gameplay and technical lead: does a full-size penguin sit on it without clipping, do the moods read at a glance, is the motion smooth, is it under 2,000 triangles and cheap to draw six at once']
const votes = (await parallel(LENS.map((l, i) => () => agent(`${COMMON}

YOUR JOB: judge the candidate tide stallion designs in ${LAB}/ (folders ${ok.map(d => d.k).join(', ')}). Judge as ${l}. Read each NOTES.md and LOOK at every PNG in each folder's shots (Read the files); run a folder's shots.js yourself if pictures are missing. Don't edit anything. Score each 0 to 10, name its best and worst feature, pick a winner, and list concrete things from the losers worth grafting onto the winner.`, { label: `judge ${i + 1}`, phase: 'Judge', schema: JS })))).filter(Boolean)
const tally = {}
for (const v of votes) for (const s of v.scores) tally[s.k] = (tally[s.k] || 0) + s.score
const winner = Object.keys(tally).sort((x, y) => tally[y] - tally[x])[0] || (ok[0] && ok[0].k)
log(`scores ${JSON.stringify(tally)}; winner ${winner}`)
phase('Refine')
const refined = await agent(`${COMMON}

YOUR JOB: produce the final tide stallion in ${LAB}/FINAL/ (create it), starting from the winning design ${LAB}/${winner}/ (copy it; leave the candidates as they are). The judges' notes, including ideas to graft from the others and each design's worst features to fix:
${JSON.stringify(votes, null, 1)}
Keep the same API: ${SPEC}
Fix every 'worst' the judges named for the winner, graft what they asked for where it fits, check the rider seat against the real penguin model size in /home/user/ch3-build/js/penguin.js (import it read-only into the viewer if that is practical, so the pictures show the real penguin in the saddle with the red saddle and teal-trimmed bridle), and stay at or under 2,000 triangles. Regenerate all pictures, look at them, iterate. Also write ${LAB}/FINAL/INTEGRATION.md: how the game's stallion code should import and drive it (file to copy, API, seat anchor, scale, performance notes). Return a summary and the PNG paths.`, { label: 'refine winner', phase: 'Refine' })
const check = await agent(`${COMMON}

YOUR JOB: adversarially check the final tide stallion in ${LAB}/FINAL/. Don't trust its notes: write your own Playwright script in ${LAB}/FINAL/verify/ that loads the module, counts triangles and draw calls for one and for six on screen, steps every mood and state for 10 seconds checking for NaN transforms and console errors, measures frame time with six on screen at 844x390, and takes pictures (side, top-down from 12 m, with the rider, each mood). LOOK at the pictures: is it appealing, original, readable, does the rider clip, is anything broken or ugly from some angle? You may fix small defects in ${LAB}/FINAL/ yourself and re-run. Report what you found, what you fixed, what remains, with picture paths.`, { label: 'verify final', phase: 'Refine' })
return { tally, winner, refined, check }