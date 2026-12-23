import sys,re; sys.path.insert(0,'/tmp/claude-0/s/926375762468/scratchpad/ch3c/release/final/work')
from ed import ed,B
p=B+'js/snails.js'; s=open(p,encoding='utf-8').read()
a=s.index("    // (side on to the water, or on the back glass"); b=s.index("  const BABY_SLOT ="); e=s.index("\n",b)
s=s[:a]+"""    // (side on to the water, on the sand, the rock and a plank step at the back: from out there you know each by its shell)
    { p: [-0.2, TB, 0.12], up: [0, 1, 0], dir: [1, 0, 0.12] },
    { p: [0.55, TB + 0.08, 0.1], up: [0, 1, 0], dir: [-1, 0, 0.15] },     // on the rock
    { p: [0.02, TB + 0.36, -0.28], up: [0, 1, 0], dir: [1, 0, 0.1] },     // on the step ...
    { p: [-0.6, TB, 0.16], up: [0, 1, 0], dir: [1, 0, -0.1] },
    { p: [0.58, TB + 0.36, -0.28], up: [0, 1, 0], dir: [-1, 0, 0.1] },
    { p: [0.17, TB, 0.06], up: [0, 1, 0], dir: [1, 0, 0.1] },
    { p: [0.3, TB + 0.36, -0.28], up: [0, 1, 0], dir: [1, 0, -0.1] },
  ];
  const BABY_SLOT = { p: [-0.02, TB, 0.37], up: [0, 1, 0], dir: [0.6, 0, 1] };   // over its name tag, looking out at you"""+s[e:]
open(p,'w',encoding='utf-8').write(s)
ed('js/snails.js',[
("tag.position.set(0.3, 0.06,","tag.position.set(-0.02, 0.06,"),
("pos: [0.38, P0 + 0.13, 0.08], scale: [1, 1, 0.75], color: '#9aa1ab' });","pos: [0.55, P0 + 0.13, 0.1], scale: [1, 1, 0.75], color: '#9aa1ab' });\n    bx(0.24, P0 + 0.42, -0.29, 1.02, 0.05, 0.3, wood); for (const s of [-1, 1]) bx(0.24 + s * 0.46, P0 + 0.25, -0.3, 0.06, 0.32, 0.22, woodD);   // a plank step at the back"),
("a flat rock, a sprig of sea lettuce","a flat rock, a plank step, a sprig of sea lettuce"),
])
