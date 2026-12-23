import sys; sys.path.insert(0,'/tmp/claude-0/s/926375762468/scratchpad/ch3c/release/final/work')
from ed import ed
ed('js/snails.js',[
("""    { p: [-0.15, TB, 0.18], up: [0, 1, 0], dir: [1, 0, 0] },
    { p: [0.36, TB + 0.08, 0.06], up: [0, 1, 0], dir: [-0.6, 0, 1] },
    { p: [0.1, TB + 0.36, -TS], up: [0, 0, 1], dir: [1, 0.3, 0] },        // on the back glass, grazing the green
    { p: [-TW, TB + 0.3, 0.05], up: [1, 0, 0], dir: [0, 0.4, 1] },        // on the end glass
    { p: [0.6, TB, -0.25], up: [0, 1, 0], dir: [-1, 0, 0.3] },
    { p: [-0.42, TB + 0.06, 0.28], up: [0, 1, 0], dir: [0.3, 0, -1] },
    { p: [0.58, TB + 0.42, TS], up: [0, 0, -1], dir: [-1, 0.2, 0] },     // on the front glass (you see its foot)
  ];
  const BABY_SLOT = { p: [0.3, TB, 0.3], up: [0, 1, 0], dir: [0, 0, 1] };   // by its name tag, looking out at you""",
"""    // (side on to the water, or on the back glass with the shell to you: from out there you know each by its shell)
    { p: [-0.14, TB, 0.2], up: [0, 1, 0], dir: [1, 0, 0.12] },
    { p: [0.38, TB + 0.08, 0.02], up: [0, 1, 0], dir: [-1, 0, 0.2] },     // on the rock
    { p: [-0.02, TB + 0.42, -TS], up: [0, 0, 1], dir: [1, 0.25, 0] },     // on the back glass, over the green
    { p: [-0.56, TB, 0.24], up: [0, 1, 0], dir: [1, 0, -0.15] },
    { p: [0.36, TB + 0.5, -TS], up: [0, 0, 1], dir: [-1, 0.15, 0] },      // on the back glass
    { p: [0.6, TB + 0.28, -TS], up: [0, 0, 1], dir: [0.2, 1, 0] },        // ... climbing
    { p: [-0.42, TB + 0.5, -TS], up: [0, 0, 1], dir: [-1, 0.2, 0] },      // ... by the lettuce
  ];
  const BABY_SLOT = { p: [0.3, TB, 0.36], up: [0, 1, 0], dir: [0.35, 0, 1] };   // over its name tag, looking out at you"""),
("""TS = TANK.d / 2 - 0.05, TW = TANK.w / 2 - 0.05, TB""","""TS = TANK.d / 2 - 0.05, TB"""),
("""tag.position.set(0.42, 0.12 + 0.16, TANK.d / 2 + 0.012);""","""tag.position.set(0.3, 0.06, TANK.d / 2 + 0.112);   // (on the shelf's edge, under the baby)
  """),
("""bx(s * (w / 2 + 0.05), -0.25, 0, 0.12, 0.5, d * 0.6, woodD);""","""bx(s * (w / 2 + 0.05), -0.4, 0, 0.12, 0.8, d * 0.6, woodD);"""),
("""a little plank on the front glass,""","""a little plank on the front of its shelf,"""),
("""    SLUG: 0.42, SLUG_UP""","""    SLUG: 0.52, SLUG_UP"""),
("""slugMesh.setColorAt(k, col.set(s.tint))""","""slugMesh.setColorAt(k, col.set(s.tint).multiplyScalar(1.35))"""),
])
