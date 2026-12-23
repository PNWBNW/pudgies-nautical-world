import sys; sys.path.insert(0,'/tmp/claude-0/s/926375762468/scratchpad/ch3c/release/final/work')
from ed import ed
ed('js/snails.js',[
("""  const slugSpots = [];
  {
    const T = world.reef?.T || {};
    for (const cr of L.corrals || []) {
      const found = [];
""","""  const slugSpots = [];
  {
    const T = world.reef?.T || {};
    // the first coral face straight in from outside the ring at a height (its own triangles, only as the map is made):
    // how far out from the post's middle it is, or null
    const ta = new THREE.Vector3(), tb = new THREE.Vector3(), tc = new THREE.Vector3(), ro = new THREE.Vector3(), rd = new THREE.Vector3(), hit = new THREE.Vector3(), ray = new THREE.Ray(), tm = new THREE.Matrix4();
    function faceOut(near, c, out, y, side) {
      ro.set(c.x + out.x * 3 - out.z * side, y, c.z + out.z * 3 + out.x * side); ray.set(ro, rd.copy(out).negate());
      let best = null;
      for (const n of near) {
        const G = n.t.mesh?.geometry || n.t.near, P = G?.attributes.position, I = G?.index, M = n.t.matA || n.t.mats; if (!P || !M) continue;
        tm.fromArray(M, n.k * 16);
        for (let i = 0, m = I ? I.count : P.count; i < m; i += 3) {
          ta.fromBufferAttribute(P, I ? I.getX(i) : i).applyMatrix4(tm); tb.fromBufferAttribute(P, I ? I.getX(i + 1) : i + 1).applyMatrix4(tm); tc.fromBufferAttribute(P, I ? I.getX(i + 2) : i + 2).applyMatrix4(tm);
          if (ray.intersectTriangle(ta, tb, tc, false, hit)) { const d = 3 - hit.distanceTo(ro); if (best === null || d > best) best = d; }
        }
      }
      return best;
    }
    for (const cr of L.corrals || []) {
      const found = [];
"""),
("""found.push({ x, y, z, b, a: Math.atan2(z - cr.z, x - cr.x) });
        }""","""found.push({ x, y, z, b, t, k, a: Math.atan2(z - cr.z, x - cr.x) });
        }"""),
("""        const c = found[k * step + Math.floor(step / 2)] || found[k * step];
        const out = new THREE.Vector3(c.x - cr.x, 0, c.z - cr.z).normalize();
        // (low on the post, on its outer side: where its trunk meets the sand, the side you swim past)
        slugSpots.push({ x: c.x + out.x * TUNE.SLUG_OUT, y: fy(c.x, c.z) + TUNE.SLUG_UP, z: c.z + out.z * TUNE.SLUG_OUT, out,""","""        // (low on a post, on its outer side, the side you swim past, its whole foot lying on the coral: of this part of the
        // ring's posts, the one with the flattest face; never one a swell knocks loose on mending day)
        let c = null, out = null, at = 0, bs = Infinity;
        for (let j = k * step; j < Math.min(found.length, (k + 1) * step); j++) {
          const f = found[j], o = new THREE.Vector3(f.x - cr.x, 0, f.z - cr.z).normalize(), y = fy(f.x, f.z) + TUNE.SLUG_UP;
          if ((cr.gaps || []).some((g) => Math.hypot(g.x - f.x, g.z - f.z) < 1.9)) continue;
          const near = found.filter((n) => (n.x - f.x) ** 2 + (n.z - f.z) ** 2 < 9), D = [0, 0.13, -0.13].map((dy) => faceOut(near, f, o, y + dy, 0)), S = [0.06, -0.06].map((s) => faceOut(near, f, o, y, s));
          if ([...D, ...S].includes(null)) continue;
          const all = [...D, ...S], hi = Math.max(...all), spread = hi - Math.min(...all);
          if (spread < bs) { bs = spread; c = f; out = o; at = hi; }
        }
        if (!c) continue;
        slugSpots.push({ x: c.x + out.x * at, y: fy(c.x, c.z) + TUNE.SLUG_UP, z: c.z + out.z * at, out, spread: +bs.toFixed(3),"""),
("""    SLUG: 0.42, SLUG_OUT: 0.62, SLUG_UP: 0.55,   // a sea slug's length, and where on its post (out from the trunk, up off the sand)""","""    SLUG: 0.42, SLUG_UP: 0.55,   // a sea slug's length, and how high on its post (up off the sand)"""),
("""  const charmed = () => ch3.paid.snails.length >= SNAILS.length - 1 && ch3.paid.wanderer;""","""  const charmed = () => allFound();   // (all eight found this time through: a Replay starts without it)"""),
("""    TANK_BIG: 1.45, TANK_BABY: 0.8,   // the kept ones in the tank (and the baby) are drawn bigger, to read from the water
    TANK_BRIGHT: 0.18,   // ... and a little brighter (their colours lerped this far to white) behind the glass
""","""    TANK_S: 1.6,         // the tank itself, against its plan below: big enough to see who is in it from the water
    TANK_BIG: 1.6, TANK_BABY: 0.95,   // the kept ones in the tank (and the baby) are drawn bigger still
    TANK_BRIGHT: 1.75,   // ... and their colours this much brighter behind the glass (its front is the side away from the sun)
"""),
("""  const lit = (c) => col.set(c).lerp(WHITE, TUNE.TANK_BRIGHT);   // a kept one's colour, a touch brighter behind the glass
""","""  const lit = (c) => col.set(c).multiplyScalar(TUNE.TANK_BRIGHT);   // a kept one's colour, brighter behind the glass
"""),
("""  const WHITE = new THREE.Color('#ffffff');
""",""),
("""  tankGroup.position.set(TANK.x, TANK.y, TANK.z);
""","""  tankGroup.position.set(TANK.x, TANK.y, TANK.z); tankGroup.scale.setScalar(TUNE.TANK_S);
"""),
("""o.size = TUNE.SIZE * (i === I_BABY ?""","""o.size = TUNE.SIZE * TUNE.TANK_S * (i === I_BABY ?"""),
("""new THREE.Vector3(TANK.x, TANK.y, TANK.z), tankQ, new THREE.Vector3(1, 1, 1));""","""new THREE.Vector3(TANK.x, TANK.y, TANK.z), tankQ, new THREE.Vector3(TUNE.TANK_S, TUNE.TANK_S, TUNE.TANK_S));"""),
("""transparent: true, opacity: 0.15, depthWrite""","""transparent: true, opacity: 0.1, depthWrite"""),
])
