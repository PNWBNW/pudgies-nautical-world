import sys; sys.path.insert(0,'/tmp/claude-0/s/926375762468/scratchpad/ch3c/release/final/work')
from ed import ed
ed('js/waterville.js',[
("""  const hemiDay = hemi.color.clone();
""","""  const hemiDay = hemi.color.clone(), sunDay = sun.color.clone(), moonUp = new THREE.Color('#7d9cff'), moon = new THREE.Color('#a9bcff');   // (moonlight: blue, so nothing turns olive or grey)
"""),
("""hemi.color.copy(hemiDay).lerp(nightUp, night01 * 0.6); }""","""hemi.color.copy(hemiDay).lerp(moonUp, night01 * 0.85); sun.color.copy(sunDay).lerp(moon, night01 * 0.9); }"""),
("""    const dim = (1 - shade01) * (1 - night01 * 0.6);""","""    const dim = (1 - shade01) * (1 - night01 * 0.48);"""),
("""vec3(0.4, 0.5, 0.84), uNightK);   // ch3 part 10: (the night race: the sand darker and cooler; 1 by day)""","""vec3(0.36, 0.5, 1.05), uNightK);   // ch3 part 10: (the night race: the sand a moonlit blue; 1 by day)"""),
])
ed('js/derby.js',[
("""blending: THREE.AdditiveBlending }), Math.max(1, LANTERNS.length));
""","""blending: THREE.AdditiveBlending }), Math.max(1, LANTERNS.length * 2));
  // (two to a lantern: the glow round it, and a wide, soft pool of its light lying on the water)
  LANTERNS.forEach((_, i) => { lanternGlow.setColorAt(i, new THREE.Color(1, 1, 1)); lanternGlow.setColorAt(LANTERNS.length + i, new THREE.Color(0.42, 0.36, 0.3)); });
"""),
("""q1.identity(), sc.setScalar(k * fl)));
    });
    lanternCore""","""q1.identity(), sc.setScalar(k * fl)));
      lanternGlow.setMatrixAt(LANTERNS.length + i, m4.compose(v1.set(b.x, 0.12, b.z), q1.identity(), sc.set(3.6 * k * fl, 0.12, 3.6 * k * fl)));
    });
    lanternCore"""),
("""rb = new THREE.Mesh(ribbonMesh.geometry, ribbonMat);""","""rb = new THREE.Mesh(ribbonMesh.geometry, new THREE.MeshBasicMaterial({ vertexColors: true }));   // (unlit: its blue and gold read from either side)"""),
("""boxgeo""","""boxgeo""") if False else ("""color: '#8fb04a' });
    const gate""","""color: '#a8cc5a' });
    const gate"""),
])
