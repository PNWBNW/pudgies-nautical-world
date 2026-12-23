import sys
B='/tmp/claude-0/s/926375762468/scratchpad/ch3c/release/final/build/'
def ed(f,pairs):
    s=open(B+f).read()
    for a,b in pairs:
        n=s.count(a)
        if n!=1: print('!!',f,n,a[:90]); sys.exit(1)
        s=s.replace(a,b)
    open(B+f,'w').write(s)
GLSL_NEAR="""        // (your head up at the surface, and anyone's near by, shows through it; far off only from steeper below)
        float peek = smoothstep(-1.3, -0.35, cameraPosition.y) * max(smoothstep(-0.05, 0.12, dir.y), 1.0 - smoothstep(9.0, 22.0, length(vW - cameraPosition)));
"""
ed('js/waterville.js',[("""        float peek = smoothstep(-1.3, -0.35, cameraPosition.y) * smoothstep(-0.05, 0.12, dir.y);
""",GLSL_NEAR)])
ed('js/world.js',[("""    fog: true,
    side: THREE.DoubleSide,
    vertexShader: /* glsl */ `
      varying vec3 vW;""","""    fog: true,
    side: THREE.DoubleSide, transparent: true,
    vertexShader: /* glsl */ `
      varying vec3 vW;"""),
("""        gl_FragColor = vec4(col, 1.0);
        #include <fog_fragment>
      }`,
  });
  const surface =""","""        vec3 dir = normalize(vW - cameraPosition);
"""+GLSL_NEAR+"""        gl_FragColor = vec4(col, 1.0 - peek * 0.72);
        #include <fog_fragment>
      }`,
  });
  const surface =""")])
ed('js/surface.js',[("shallow: 0x5fe3e0, deep: 0x22a6d2, glint: 1.1 }","shallow: 0x5fe3e0, deep: 0x22a6d2, glint: 0.45 }"),
("        col += vec3(1.0, 0.97, 0.88) * (pow(g","        col += ${WV ? 'vec3(1.0, 0.84, 0.58)' : 'vec3(1.0, 0.97, 0.88)'} * (pow(g")])
# stills: the picture's own box
ed('js/stills.js',[("""k = stageK, m = 10;
""","""k = stageK, m = 10;
    // (the picture's own box on the screen: held upright it is a band across the middle, and a bubble past its edge is cut off)
    const X0 = Math.max(0, (vw - W * k) / 2) + m, X1 = Math.min(vw, (vw + W * k) / 2) - m, Y0 = Math.max(0, (vh - H * k) / 2) + m, Y1 = Math.min(vh, (vh + H * k) / 2) - m;
"""),
("Math.floor(Math.min(...poses.map((ps) => (vw - 2 * m) / (ps[2] * k))))","Math.floor(Math.min(...poses.map((ps) => (X1 - X0) / (ps[2] * k))))"),
("Math.min(...poses.map((ps) => (vh - 2 * m) / (ps[2] * k)))","Math.min(...poses.map((ps) => (Y1 - Y0) / (ps[2] * k)))"),
("(sy(T0 + h0, ps) - m) / (ps[2] * k)","(sy(T0 + h0, ps) - Y0) / (ps[2] * k)"),
("[(m - sy(q.t, ps)) / (ps[2] * k), (vh - m - sy(q.b, ps)) / (ps[2] * k)]","[(Y0 - sy(q.t, ps)) / (ps[2] * k), (Y1 - sy(q.b, ps)) / (ps[2] * k)]"),
("[(m - sx(q.l, ps)) / (ps[2] * k), (vw - m - sx(q.r, ps)) / (ps[2] * k)]","[(X0 - sx(q.l, ps)) / (ps[2] * k), (X1 - sx(q.r, ps)) / (ps[2] * k)]"),
("wherever the camera is in its move: measured","wherever the camera is in its move, and inside the picture: measured")])
# style
ed('style.css',[
("border: 4px solid #fff; color: #fff;\n  font-size: 24px; font-weight: 700; box-shadow: 0 6px 0 rgba(6, 34, 74, 0.45); text-shadow: 0 2px 0 rgba(120, 50, 0, 0.35);","border: 4px solid #fff; color: var(--ink);\n  font-size: 24px; font-weight: 700; box-shadow: 0 6px 0 rgba(6, 34, 74, 0.45);"),
("#btnA span { pointer-events: none; text-shadow: 0 2px 0 rgba(120, 50, 0, 0.35); }","#btnA span { pointer-events: none; color: var(--ink); }"),
(".brine-btns .go { margin: 0;",".brine-btns .go { color: #fff; text-shadow: 0 2px 0 rgba(120, 50, 0, 0.35); margin: 0;"),
("  #title .panel:has(#replays:not(.hidden)) .how:not(.nosave) { display: none; }\n","  #title .panel:has(#replays:not(.hidden)) .how:not(.nosave), #title .panel:has(#replays:not(.hidden)):not(:has(#nosave:not([hidden]))) .hows { display: none; }   /* (an empty .hows would still take a column) */\n"),
("body.ch3-race .toast:not(:last-child) { display: none; }   /* (racing: only the newest, so your stallion stays in view) */","""body.ch3-race .toast:not(:last-child), body.ch3-barn .toast:not(:last-child) { display: none; }   /* (racing, and at the stall: only the newest, so your stallion stays in view) */
body.ch3-race #toasts, body.ch3-barn #toasts, body:has(#ch3-fade:not(.hidden)) #toasts { top: calc(56px + var(--sat, 0px)); }   /* (and up under the panel, clear of the grid and of the stall) */
@media (max-width: 560px) and (orientation: portrait) { body.ch3-race #toasts, body:has(#ch3-fade:not(.hidden)) #toasts { top: calc(108px + var(--sat, 0px)); } body.ch3-barn #toasts { top: calc(66px + var(--sat, 0px)); } }
body:has(#journal:not(.hidden)) #story { visibility: hidden; }   /* (a card left open: under the journal, and back when it shuts) */
/* a narrow phone held upright: a long toast keeps off the screen's edges and breaks evenly */
@media (max-width: 480px) { .toast { max-width: calc(100% - 28px); border-radius: 22px; } .toast small { text-wrap: balance; } }"""),
])
ed('js/ch3story.js',[("border-color: #fff; }\n#ch3-nav .ch3-dots { display: flex; gap: 6px; }\n#ch3-nav .ch3-dots i { width: 8px; height: 8px; border-radius: 50%;","border-color: #fff; color: #06224a; }\n#ch3-nav button { flex: none; }\n#ch3-nav .ch3-dots { display: flex; flex-wrap: wrap; justify-content: center; gap: 6px; min-width: 0; }\n#ch3-nav .ch3-dots i { flex: none; width: 8px; height: 8px; border-radius: 50%;")])
ed('js/ch2story.js',[("#ch2-nav button.go2 { background: linear-gradient(180deg, #ffc163, var(--orange, #ff8a2b)); border-color: #fff; }","#ch2-nav button.go2 { background: linear-gradient(180deg, #ffc163, var(--orange, #ff8a2b)); border-color: #fff; color: #06224a; }")])
ed('js/care.js',[("    if (ticks.classList.contains('hidden') === near) ticks.classList.toggle('hidden', !near);\n","    if (ticks.classList.contains('hidden') === near) { ticks.classList.toggle('hidden', !near); document.body.classList.toggle('ch3-barn', near); }   // (the tips go up out of the stall's way: style.css)\n"),
("    end() { active = false; ticks.classList.add('hidden');","    end() { active = false; ticks.classList.add('hidden'); document.body.classList.remove('ch3-barn');")])
# snails
s=open(B+'js/snails.js').read()
import re
print([l.strip()[:200] for l in s.split('\n') if 'babyWait' in l])
print(s.split('\n')[442][:300])
ed('js/wvlife.js',[("net(k, [x, 0.76, ez], [x + 2.9, 0.76, ez], 1.05,","net(k, [x, 0.76, ez], [x + 2.9, 0.76, ez], 0.58,")])
ed('js/inkstyle.js',[])
