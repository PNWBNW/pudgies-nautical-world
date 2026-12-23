import sys; sys.path.insert(0,'/tmp/claude-0/s/926375762468/scratchpad/ch3c/release/final/work')
from ed import ed
ed('js/chapter3.js',[("""    say, C, parts: C.parts,
    update(dt""","""    peek: () => (active ? C.parts.snails?.peek?.() || null : null),   // a snail you hold still beside: the camera leans to one side of you
    say, C, parts: C.parts,
    update(dt""")])
ed('js/main.js',[
("""function updateCamera(dt) {
  const portrait""","""// ch3: held still beside a snail (story.peek: where it is), the camera eases round to whichever side shows it best past
// your own penguin, and back again after; only under the water, only where there is room, and never while a card is open
const peekAt = new THREE.Vector3(), vPeek = new THREE.Vector3(), PEEK_TURN = 0.8;
let peekK = 0, peekSide = 0;
function peekSpot(turn, k, dist, portrait, out) {
  const yaw = P.yaw + turn, cp = Math.cos(P.pitch), d = dist * (1 - 0.22 * k);
  out.set(P.pos.x - Math.sin(yaw) * cp * d, Math.min(P.pos.y - Math.sin(P.pitch) * d + (portrait ? 2.3 : 1.9), -0.3), P.pos.z - Math.cos(yaw) * cp * d);
  out.y = Math.max(out.y, groundY(out.x, out.z, 0.7) + 0.7);
  return out;
}
function peekCamera(dt, dist, portrait) {
  const at = G.topK === 0 ? story.peek?.() : null;
  if (at) peekAt.copy(at);
  if (at && !peekSide) {
    let best = 0.12;   // (radians between you and the snail, seen from there: any less is no better than behind you)
    for (const s of [1, -1]) {
      if (viewClear(P.pos, peekSpot(s * PEEK_TURN, 1, dist, portrait, vPeek), 0.42) < 1 || viewClear(P.pos, peekSpot(s * PEEK_TURN * 0.5, 0.5, dist, portrait, vCam), 0.42) < 1) continue;
      const a = vHead.subVectors(P.pos, vPeek).angleTo(vCam.subVectors(peekAt, vPeek));
      if (a > best) { best = a; peekSide = s; }
    }
  }
  peekK += ((at && peekSide ? 1 : 0) - peekK) * damp(3, dt);
  if (peekK < 0.004) { peekK = 0; if (!at) peekSide = 0; return; }
  if (viewClear(P.pos, peekSpot(peekSide * PEEK_TURN * peekK, peekK, dist, portrait, vPeek), 0.42) < 1) return;
  v1.lerp(vPeek, Math.min(1, peekK * 4)); v2.lerp(peekAt, 0.55 * peekK);
}
function updateCamera(dt) {
  const portrait"""),
("""  if (G.topK > 0) { topCamera(dt, portrait, vTop, vLook);""","""  if (G.camPick === 0 && t >= 1) peekCamera(dt, dist, portrait); else { peekK = 0; peekSide = 0; }   // ch3
  if (G.topK > 0) { topCamera(dt, portrait, vTop, vLook);"""),
])
