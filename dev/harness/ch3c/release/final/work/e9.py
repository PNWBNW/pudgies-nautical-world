import sys; sys.path.insert(0,'/tmp/claude-0/s/926375762468/scratchpad/ch3c/release/final/work')
from ed import ed
ed('js/snails.js',[
("tag.position.set(0.3, 0.06,","tag.position.set(-0.02, 0.06,"),
("pos: [0.38, P0 + 0.13, 0.08], scale: [1, 1, 0.75], color: '#9aa1ab' });","pos: [0.55, P0 + 0.13, 0.1], scale: [1, 1, 0.75], color: '#9aa1ab' });\n    bx(0.3, P0 + 0.42, -0.29, 0.92, 0.05, 0.3, wood); for (const s of [-1, 1]) bx(0.3 + s * 0.42, P0 + 0.25, -0.3, 0.06, 0.32, 0.22, woodD);   // a plank step at the back"),
("  const TS = TANK.d / 2 - 0.05, TB = 0.12 + 0.1;","  const TB = 0.12 + 0.1;"),
("    // inside: sand, a flat rock, a sprig of sea lettuce","    // inside: sand, a flat rock, a plank step, a sprig of sea lettuce"),
("""  // ---------- each frame ----------
  const cam =""","""  // ---------- each frame ----------
  // where the snail you are holding still beside is, for js/main.js's camera (it leans a little to one side, so your own
  // penguin isn't in front of it), or null: nobody is talked to then, and with reduced motion the view stays as it is
  const peekV = new THREE.Vector3();
  const peek = () => (active && target && dwell > 0.15 && !C.parts.story?.open && !C.calm() ? centreOf(target, peekV) : null);
  const cam ="""),
("    update, pagesFor, goalHtml,\n","    update, pagesFor, goalHtml, peek,\n"),
])
