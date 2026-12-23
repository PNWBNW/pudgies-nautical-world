import sys; sys.path.insert(0,'/tmp/claude-0/s/926375762468/scratchpad/ch3c/release/final/work')
from ed import ed
ed('js/main.js',[("(js/inkstyle.js; localStorage 'ink'='0' turns it off)","(js/inkstyle.js; ?ink=0 shows the game without it)")])
ed('js/hud.js',[
("""  let inkTurn = Math.floor(Math.random() * 4), inkSpot = null, inkWas = 0, inkStill = false;
""","""  let inkTurn = Math.floor(Math.random() * 4), inkSpot = null, inkWas = 0, inkStill = false;
  // where this hit's blobs sit, for the way the phone is held; laid out again if it is turned while they are up
  function layInk() {
    inkSpot = INK_SPOTS[window.innerHeight > window.innerWidth ? 1 : 0][inkTurn % 4];
    blobEls.forEach((e, i) => { const [x, y] = inkSpot[i]; e.style.left = x + '%'; e.style.top = y + '%'; });
  }
  window.addEventListener('resize', () => { if (inkWas) layInk(); });
"""),
])
ed('js/derby.js',[
("""  kind: 'Not bad for a first ride. Let that stallion catch its breath, then again?',
""","""  kind: 'Not bad for a first ride. Let that stallion catch its breath, then again?',
  again: 'Let that stallion catch its breath, then again?',   // (the same words without the first sentence: it isn't a first ride any more)
"""),
("""esc(LINES.kind)""","""esc((ch3.s.tries || 0) > 1 ? LINES.again : LINES.kind)"""),
("""    const lost = state === 'race' && !me.done && (me.offT""","""    const lost = state === 'race' && !me.done && cheerT < 0 && (me.offT"""),
("""    if (r.early && !ch3.s.derbyWon) k *=""","""    if (r.early && storyRace() && !ch3.s.derbyWon) k *="""),
("""  const hattieAt = () => lineSpot;
""",""),("""  const derbyDay = () => step() === 'derby';
""",""),
("""  function leaderProg() { let m = me.done ? Infinity : me.prog; for (const r of riders) if (!r.done) m = Math.max(m === Infinity ? -Infinity : m, r.prog); return m; }
""",""),
(""" if (state === 'after' && me.done && riders.every((r) => r.done) && after && (after.step === 'kind' || after.step === 'rest')) { /* waiting on the cards */ } }""",""" }"""),
])
