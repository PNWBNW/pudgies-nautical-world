import sys,re
B='/tmp/claude-0/s/926375762468/scratchpad/ch3c/release/final/build/'
def ed(f,pairs):
    s=open(B+f).read()
    for a,b in pairs:
        n=s.count(a)
        if n!=1: print('!!',f,n,a[:90]); sys.exit(1)
        s=s.replace(a,b)
    open(B+f,'w').write(s)
ed('js/ride.js',[
("    const under = h.pos.y < TUNE.SURF - 0.4;\n    const tk = tiredK(), surfY = TUNE.SURF - TUNE.TIRED_SINK * tk;","    const duck = underPier(h.pos.x, h.pos.z), under = h.pos.y < TUNE.SURF - duck - 0.4;\n    const tk = tiredK(), surfY = TUNE.SURF - Math.max(duck, TUNE.TIRED_SINK * tk);"),
("      if (gallopT > 0 && pitch > 0.22 && speed > 10) { leapV","      if (gallopT > 0 && pitch > 0.22 && speed > 10 && duck < 0.01) { leapV"),
("    if (leapV === null && h.pos.y > TUNE.SURF) h.pos.y = TUNE.SURF;\n","""    const low = underPier(h.pos.x, h.pos.z);
    if (low > 0.3) leapV = null;
    if (leapV === null && h.pos.y > TUNE.SURF - low) h.pos.y = TUNE.SURF - low;
"""),
])
s=open(B+'js/ride.js').read()
i=s.index('  function tiredK') if '  function tiredK' in s else -1
if i<0:
    m=re.search(r'\n  (const|let) tiredK',s); i=m.start()+1
s=s[:i]+"""  // the pier's deck is 0.7 m over the water: passing under it, a ridden stallion ducks (how much lower, 0 to PIER_DUCK), so
  // its head never comes up through the planks. Not over the Wet Barn (its roof is right under you), nor in a race.
  function underPier(x, z) {
    const p = C.L.pier, b = C.L.wetBarn;
    if (!p || mods.flat || (b && x > b.x0 - 2 && x < b.x1 + 2)) return 0;
    const d = Math.hypot(Math.max(p.x1 - x, x - p.x0, 0), Math.max(Math.abs(z - p.z) - 1.3, 0)), k = clamp((7 - d) / 4.5, 0, 1);
    return TUNE.PIER_DUCK * k * k * (3 - 2 * k);
  }
"""+s[i:]
s=s.replace("    SURF: -0.4, ","    PIER_DUCK: 1.25,    // metres lower under the pier's deck\n    SURF: -0.4, ",1)
open(B+'js/ride.js','w').write(s)
ed('js/stallions.js',[("      const left = Math.hypot(h.pos.x - h.tgt.x, h.pos.z - h.tgt.z);\n","""      const left = Math.hypot(h.pos.x - h.tgt.x, h.pos.z - h.tgt.z);
      // held against a rock on its straight way there (under a metre in 2 s): off to one side for a bit, then on; still held: the other side
      const w = (h.way ||= { x: h.pos.x, z: h.pos.z, t: 0, go: 0, side: 1 });
      if (w.go > 0) w.go -= dt;
      else if (Math.hypot(h.pos.x - w.x, h.pos.z - w.z) > 1) { w.x = h.pos.x; w.z = h.pos.z; w.t = 0; }
      else if ((w.t += dt) > 2) { w.t = 0; w.go = 2.5; w.side = -w.side; }
"""),
("    steer(h, dt, want, eat ? 0.32 : 0);\n    h.eating","""    if (h.state === 'travel' && h.way?.go > 0) {   // (round the rock: across its way, a little back)
      const tx = h.tgt.x, tz = h.tgt.z, a = Math.atan2(tx - h.pos.x, tz - h.pos.z) + 1.8 * h.way.side;
      h.tgt.x = h.pos.x + Math.sin(a) * 8; h.tgt.z = h.pos.z + Math.cos(a) * 8;
      steer(h, dt, want, 0);
      h.tgt.x = tx; h.tgt.z = tz;
    } else steer(h, dt, want, eat ? 0.32 : 0);
    h.eating""")])
ed('js/cowboys.js',[("hx: x + 0.4, hy: barn.y + 1.75, hz: z - 0.6, wander: 0.9 };","hx: x - 1.6, hy: barn.y + 1.75, hz: z + 2, wander: 0.7 };   // (its loop is clear of the stall's front, where you do the jobs)")])
s=open(B+'js/snails.js').read()
s=s.replace(", babyWait = false, log = []",", log = []").replace(" leftNow = false; babyWait = false;"," leftNow = false;").replace("    babyWait = true;\n","").replace("    babyWait = false;\n","")
assert 'babyWait' not in s
a="""g.font = 'bold 24px system-ui, sans-serif';"""
assert s.count(a)==1
s=s.replace(a,"""g.font = '700 26px Fredoka, system-ui, sans-serif';""")
a="    g.fillText(name || '', 64, 26);\n    tagTex.needsUpdate = true;\n  }\n  paintTag('');\n"
assert s.count(a)==1
s=s.replace(a,"    g.fillText(tagName = name || '', 64, 26);\n    tagTex.needsUpdate = true;\n  }\n  let tagName = '';\n  paintTag('');\n  document.fonts?.load?.('700 26px Fredoka').then(() => paintTag(tagName), () => {});   // (painted again once the game's font is in)\n")
open(B+'js/snails.js','w').write(s)
s=open(B+'js/inkstyle.js').read()
a="""// knobs can be tried without editing: localStorage 'inkKnobs' = '{"msaa":0}'
try { const o = JSON.parse(localStorage.getItem('inkKnobs') || 'null'); if (o) Object.assign(INK, o); } catch (_) { /* ignore */ }

"""
assert s.count(a)==1
open(B+'js/inkstyle.js','w').write(s.replace(a,''))
ed('js/main.js',[("id === 'reef' ? 'Chapter one' :","id === 'reef' ? (saved.completed?.ch1 ? 'Chapter one complete' : 'Chapter one') :")])
ed('js/ch3story.js',[("  function mark(kind, who, stay = false) { up =","  function mark(kind, who, stay = false) { el.card.dataset.kind = kind; up =")])
ed('style.css',[("padding: 10px 8px 10px; text-align: center; touch-action: manipulation; }","padding: 10px 8px 10px; text-align: center; touch-action: manipulation; display: flex; flex-direction: column; justify-content: flex-start; align-items: stretch; }"),
("body:has(#journal:not(.hidden)) #story {","""/* a short phone on its side: Dusty's lean card stands at the left, so the stallion you are riding is in view */
@media (max-height: 520px) and (orientation: landscape) { #story[data-kind="tame"] { left: calc(10px + var(--sal, 0px)); transform: none; animation: none; width: min(270px, 32%); } }
@media (max-width: 480px) and (orientation: portrait) { #jmaps .jmap b { font-size: 9.5px; letter-spacing: -0.03em; } }   /* ("Waterville" inside its tile) */
body:has(#journal:not(.hidden)) #story {""")])
# care camera upright
ed('js/care.js',[("    camAt.set(sx0 + TUNE.CAM_X, TUNE.CAM_Y, sz + TUNE.CAM_Z);\n","    camAt.set(sx0 + TUNE.CAM_X - tall(), TUNE.CAM_Y, sz + TUNE.CAM_Z);\n"),
("  function stallCam(dt, P, r, h) {","  const tall = () => clamp((1 - (C.camera?.aspect || 1)) * 5, 0, 2.6);   // (a screen held upright is narrow: further back, so all of its head and flank fit)\n  function stallCam(dt, P, r, h) {")])
