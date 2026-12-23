import sys; sys.path.insert(0,'.')
from ed import ed
ed('js/snails.js',[("""  const peek = () => (active && target && dwell > 0.15 && !C.parts.story?.open && !C.calm() ? centreOf(target, peekV) : null);""",
"""  // (a card open: 'hold', the view stays as it is; talking never moves the camera)
  const peek = () => (!active || C.calm() ? null : C.parts.story?.open ? 'hold' : target && dwell > 0.15 ? centreOf(target, peekV) : null);""")])
ed('js/main.js',[("PEEK_TURN = 1.3;","PEEK_TURN = 1.2;"),
("""  const at = G.topK === 0 ? story.peek?.() : null;
  if (at) peekAt.copy(at);""","""  const see = G.topK === 0 ? story.peek?.() : null, held = see === 'hold', at = held ? null : see;
  if (held && !peekK) return;
  if (at) peekAt.copy(at);"""),
("  peekK += ((at && peekSide ? 1 : 0) - peekK) * damp(at ? 3 : 5, dt);","  if (!held) peekK += ((at && peekSide ? 1 : 0) - peekK) * damp(at ? 2 : 3.5, dt);"),
("peekK = 0; if (!at) peekSide = 0; return; }","peekK = 0; if (!at) peekSide = 0; return; }   // (back behind you)"),
])
