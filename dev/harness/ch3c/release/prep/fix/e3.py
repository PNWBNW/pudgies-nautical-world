from ed import R,B
import re,os,shutil
P='/tmp/claude-0/s/926375762468/scratchpad/ch3c/release/prep/code/font/'
for f in os.listdir(P): shutil.copy(P+f,B+'vendor/'+f)
S='style.css'
R(S,":root {\n  --ink: #06224a;",'@font-face { font-family: "Fredoka"; font-weight: 300 700; font-display: swap; src: url(vendor/fredoka-latin-wght-normal.woff2) format("woff2"); }\n:root {\n  --ink: #06224a;')
R(S," .t-squid i { background: #ff8a5c; }","")
os.remove(B+'js/prof.js')
R('js/inkstyle.js',"""    if (q === '0' || q === '1') localStorage.setItem('ink', q);
    const v = localStorage.getItem('ink');""","""    const v = q === '0' || q === '1' ? q : localStorage.getItem('ink');""")
# dead functions: cut from the line that starts with `start` to the matching close (same indent)
def cut(f,start,end,lead=''):
    p=B+f; s=open(p,encoding='utf8').read(); a=s.index(start); assert s.count(start)==1,(f,start); b=s.index(end,a)+len(end)
    open(p,'w',encoding='utf8').write(s[:a]+s[b:]); print('cut',f,start[:40],s[a:b].count('\n'),'lines; next:',s[b:b+60].replace('\n','|'))
cut('js/world.js',"  // Join coincident vertices and smooth the normals across them.\n  function weld","\n  }\n")
cut('js/world.js',"  // A round limb that follows `pts` with radius","\n  }\n")
R('js/pups.js',"  const say = opts.say || null;\n","")
cut('js/pups.js',"  // how much of Fizz's cloud lies between two points","\n  }\n")
R('js/fish.js',"const REGROUP = 4;\n","")
R('js/fish.js',"  function countOf(sp) { let n = 0; for (const f of fish) if (f.sp === sp) n++; return n; }\n\n","")
R('js/penguin.js',"const lerpRot = (r, x, y, z, t) => r.set(lerpN(r.x, x, t), lerpN(r.y, y, t), lerpN(r.z, z, t));\n","")
R('js/penguin.js',"const smax = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.max(a, b) + h * h * k * 0.25; };\n","")
R('js/penguin.js',"// (release: Joshua's pick of three weights, \"C\":","// (release: the pick of three weights, \"C\":")
R('js/stallion.js',"export const MOOD_NAMES = Object.keys(MOODS);\n","")
R('js/stallions.js',"let favT = 0, favToastAt","let favToastAt")
R('js/reef.js',"  let nearMeshes = 0;\n","")
R('js/ch2story.js',"export const SUNSET = new THREE.Vector3(-1, 0, 0);   // where the sun goes down on the Rime Coast: the west\n\n","")
R('js/wvlife.js',", span = (a, b) => a + (b - a) * r();",";")
C='js/chapter2.js'
R(C,"""// js/pups_stub.js stands in for the pups only when the story or the clam is here and the real pups are not (the stub was
// deleted at the merge, once the real pups came: a missing stub means no pups, never a failed page).
let stubCreate = null;
if (MAP_ID === 'rime') {
  await probe(Object.keys(PART_FILES));
  if (!parts.pups && (parts.story || parts.clam)) {
    try { const m = await import('./pups_stub.js'); stubCreate = typeof m.createPups === 'function' ? m.createPups : null; } catch (_) { stubCreate = null; }
  }
}
""","""if (MAP_ID === 'rime') await probe(Object.keys(PART_FILES));
""")
R(C,"  else if (stubCreate) pups = stubCreate(scene, world, fx, audio, ch2, pupsOpts);\n","")
