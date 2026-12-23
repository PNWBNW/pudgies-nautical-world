from ed import R,B
def cut(f,start,end):
    p=B+f; s=open(p,encoding='utf8').read(); assert s.count(start)==1,(f,start,s.count(start)); a=s.index(start); b=s.index(end,a)+len(end)
    open(p,'w',encoding='utf8').write(s[:a]+s[b:]); print('cut',f,start[:40],s[a:b].count('\n'),'lines; next:',s[b:b+60].replace('\n','|'))
cut('js/stallion.js',"  // the outer half of an ellipsoid (eyes and their highlights)","\n  };\n")
R('js/stallions.js',"api.fav = best; favT = time;","api.fav = best;")
R('js/reef.js',"group.add(mesh); nearMeshes++;","group.add(mesh);")
R('js/chapter2.js',", say: (...a) => say(...a), hud, player",", hud, player")
C='js/chapter3.js'
cut(C,"//\n// Also here: the top-down camera spike for the derby","it saves nothing.\n")
R(C,"import { mergeColored, clamp, damp, lerp, mulberry32 } from './util.js';","import { mulberry32 } from './util.js';")
R(C,"""for (const id of Object.keys(PART_FILES)) {   // (this module is only ever imported on Waterville, so main.js waits here on that map alone)
  const [file, fn] = PART_FILES[id];
  try { const m = await import(file); creators[id] = typeof m[fn] === 'function' ? m[fn] : null; } catch (e) { console.warn('chapter three: ' + file + ' did not load', e); creators[id] = null; }
}
""","""// (this module is only ever imported on Waterville, so main.js waits here on that map alone; every file is asked for at once, as js/chapter2.js does)
await Promise.all(Object.entries(PART_FILES).map(async ([id, [file, fn]]) => {
  try { const m = await import(file); creators[id] = typeof m[fn] === 'function' ? m[fn] : null; } catch (e) { console.warn('chapter three: ' + file + ' did not load', e); creators[id] = null; }
}));
""")
R(C,"""// The Waterville card's subtitle on the title screen (main.js refreshMaps); its lock is main.js's business.
export function ch3Subtitle(saved) {
  return saved && saved.completed && typeof saved.completed === 'object' && saved.completed.ch3 ? 'Chapter three complete' : 'Chapter three';
}

""","")
cut(C,"  // ---------- the top-down spike ----------\n","    camera.updateMatrixWorld();\n  }\n\n")
R(C,"end() { active = false; spike(false); each('end'); }","end() { active = false; each('end'); }")
R(C,"    spike, get spiking() { return spikeState.on; }, get rider() { return spikeState.rider; },\n","")
R(C,"      if (active || spikeState.on) spikeUpdate(clamp(dt, 0, 0.05), camera);\n","")
R('js/main.js',"// ch3: the derby spike clears the sea (topside.setClear)","// ch3: the derby clears the sea, seen from above (topside.setClear)")
p=B+'js/main.js'; s=open(p,encoding='utf8').read()
a=s.index("\n// ch3: a dev entry for the still-picture cutscenes"); assert s[a:].count('\n')<=9, s[a:]
open(p,'w',encoding='utf8').write(s[:a])
p=B+'js/stills.js'; s=open(p,encoding='utf8').read()
a=s.index("\n// ---------- the dev entry (?stills=blubber"); print(s[a-60:a]); open(p,'w',encoding='utf8').write(s[:a])
