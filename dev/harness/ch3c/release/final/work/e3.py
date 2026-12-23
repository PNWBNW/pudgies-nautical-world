import sys; sys.path.insert(0,'/tmp/claude-0/s/926375762468/scratchpad/ch3c/release/final/work')
from ed import ed
ed('js/derby.js',[
("""    const it = me.item; me.item = null; me.items++;
    const h = myH(), rd = R();
""","""    const it = me.item; me.item = null; me.items++;
    const h = myH();
"""),
("""  const ribbonMesh = (() => {
    const parts = [];
    for (let k""","""  const ribbonParts = () => {
    const parts = [];
    for (let k"""),
("""    const m = new THREE.Mesh(mergeColored(parts), lit({ emissive: 0x1d3f8c }));
    m.userData.inkHero = true; m.visible = false; scene.add(m); meshes.push(m);
    return m;
  })();
""","""    return parts;
  };
  const ribbonMat = lit({ emissive: 0x1d3f8c });
  const ribbonMesh = new THREE.Mesh(mergeColored(ribbonParts()), ribbonMat);
  ribbonMesh.userData.inkHero = true; ribbonMesh.visible = false; scene.add(ribbonMesh); meshes.push(ribbonMesh);
  // after the chapter's ending it hangs on the gate of corral #1, as the ending says: a kelp rope between two posts across
  // the gap in the ring (its gate side: js/waterville.js), the same ribbon on it, big enough to see from the top. Not solid
  const ribbonGate = (() => {
    const c = (L.corrals || []).find((k) => k.id === 1); if (!c) return null;
    const g = new THREE.Group(), z = c.z + c.r, W = 1.8, fy = (x) => -world.floorDepth(c.x + x, z), top = Math.max(fy(-W), fy(W)) + 1.95, wood = [];
    for (const s of [-1, 1]) { const y0 = fy(s * W) - 0.25, h = top + 0.2 - y0; wood.push({ geo: new THREE.CylinderGeometry(0.09, 0.12, h, 7), pos: [s * W, y0 + h / 2, 0], color: '#a07a54' }, { geo: new THREE.SphereGeometry(0.14, 7, 5), pos: [s * W, top + 0.24, 0], scale: [1, 0.7, 1], color: '#8a6a4c' }); }
    wood.push({ geo: new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(-W, top, 0), new THREE.Vector3(0, top - 0.5, 0), new THREE.Vector3(W, top, 0)), 14, 0.06, 5, false), color: '#8fb04a' });
    const gate = new THREE.Mesh(mergeColored(wood), lit()), rb = new THREE.Mesh(ribbonMesh.geometry, ribbonMat);
    rb.scale.setScalar(2.6); rb.position.set(0, top - 0.32, 0.12); rb.userData.inkHero = true;
    g.add(gate, rb); g.position.set(c.x, 0, z); g.name = 'ch3-gate-ribbon'; g.visible = false; scene.add(g); meshes.push(g);
    return g;
  })();
"""),
("""  // ---------- the blue ribbon on the bridle ----------
  function showRibbon(on) {
    const h = myH();
""","""  // ---------- the blue ribbon: on the bridle from the win, on corral #1's gate once the chapter has ended ----------
  function showRibbon(won) {
    const h = myH(), told = step() === 'done', on = won && !told;
    if (ribbonGate) ribbonGate.visible = won && told;
"""),
("""The blue ribbon is pinned on your stallion's bridle, then kept in your satchel.</span>""","""The blue ribbon is pinned on your stallion's bridle.</span>"""),
("""    meshes, ribbonMesh,""","""    meshes, ribbonMesh, ribbonGate,"""),
])
ed('js/snails.js',[])
