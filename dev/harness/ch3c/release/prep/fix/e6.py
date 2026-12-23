from ed import R
CL="const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);\n"; DA="const damp = (r, dt) => 1 - Math.exp(-r * dt);\n"
R('js/hud.js',"import { MAP_ID } from './world.js';\n","import { MAP_ID } from './world.js';\n\nconst onMapName = (map) => (map === 'waterville' ? 'in ' : 'on ') + MAP_NAME[map];   // 'on the Rime Coast', 'in Waterville'\n")
R('js/main.js',"(the opening: G.mode; the dev entry plays over the title: its overlay is in the page)","(the opening: G.mode, or its overlay is in the page)")
R('js/care.js',CL+DA,""); R('js/care.js',"import { mergeColored } from './util.js';","import { mergeColored, clamp, damp } from './util.js';")
R('js/ch3cam.js',DA,""); R('js/ch3cam.js',"import { floorY } from './world.js';","import { floorY } from './world.js';\nimport { damp } from './util.js';")
R('js/ride.js',CL,""); R('js/ride.js',DA,""); R('js/ride.js',"import { floorY } from './world.js';","import { floorY } from './world.js';\nimport { clamp, damp } from './util.js';")
R('js/sneak.js',CL,""); R('js/sneak.js',"import { floorY } from './world.js';","import { floorY } from './world.js';\nimport { clamp } from './util.js';")
R('js/stallions.js',CL,""); R('js/stallions.js',"import { mulberry32 } from","import { clamp, mulberry32 } from")
R('js/tame.js',CL,""); R('js/tame.js',"import { floorY } from './world.js';","import { floorY } from './world.js';\nimport { clamp } from './util.js';")
W='js/waterville.js'
R(W,".lerp(new THREE.Color(1, 0.97, 0.88), 0.25)",".lerp(WARM, 0.25)")
R(W,"      const m4 = new THREE.Matrix4();\n      for (let i = 0; i < buoys.length; i++) { const b = buoys[i]; m4.makeTranslation(","      for (let i = 0; i < buoys.length; i++) { const b = buoys[i]; buoyM.makeTranslation(")
R(W,"* 0.07, b.z); buoyMesh.setMatrixAt(i, m4); }","* 0.07, b.z); buoyMesh.setMatrixAt(i, buoyM); }")
