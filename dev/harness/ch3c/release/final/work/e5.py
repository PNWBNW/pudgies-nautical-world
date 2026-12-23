import sys; sys.path.insert(0,'/tmp/claude-0/s/926375762468/scratchpad/ch3c/release/final/work')
from ed import ed
ed('js/derby.js',[
("""C.world?.setNight?.(nightK); hooks.topside?.setNight?.(nightK); }""","""C.world?.setNight?.(nightK); hooks.topside?.setNight?.(nightK); lampLit(nightK); }"""),
("""  function drawLanterns(k) {
""","""  // (at night the rings and the grape crates carry a little light of their own, so you can still ride for them)
  const ringDay = ringMesh.material.emissive.clone(), ringLit = new THREE.Color('#a8794a'), crateDay = crateMesh.material.emissive.clone(), crateLit = new THREE.Color('#4a5a24');
  const lampLit = (k) => { ringMesh.material.emissive.copy(ringDay).lerp(ringLit, k); crateMesh.material.emissive.copy(crateDay).lerp(crateLit, k); };
  function drawLanterns(k) {
"""),
("""gn.getY(i)), 2.4);""","""gn.getY(i)), 4.2);"""),
("""new THREE.SphereGeometry(1.1, 16, 10), gn""","""new THREE.SphereGeometry(1.3, 20, 12), gn"""),
("""new THREE.Color(0.42, 0.36, 0.3)""","""new THREE.Color(0.5, 0.42, 0.32)"""),
])
