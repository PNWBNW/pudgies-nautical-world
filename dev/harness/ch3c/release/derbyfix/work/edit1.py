import re
p='build/js/waterville.js'; s=open(p).read()
def rep(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a); s=s.replace(a,b)
rep("export function wvFloorDepth(x, z) { return clamp(rawDepth(x, z), 0.8, WV_WORLD.maxDepth); }",
"""// ch3 part 8: the derby's course is ridden rope to rope, so it is 2 m deep or more all the way across and a little past the
// ropes (off Marlow's north shore it shelved to 1.2 m, too shallow for a stallion), rising again to the beach outside them.
// `plainDepth` is the lagoon without that: what grows is still placed by it (so nothing else moves), then set on the floor.
const RIDE_DEPTH = 2.15;
const plainDepth = (x, z) => clamp(rawDepth(x, z), 0.8, WV_WORLD.maxDepth);
function rideDepth(x, z, d) { if (d >= RIDE_DEPTH) return d; const cd = courseDist(x, z); return cd < 13 ? lerp(d, RIDE_DEPTH, smoothstep(13, 8.6, cd)) : d; }
export function wvFloorDepth(x, z) { return rideDepth(x, z, plainDepth(x, z)); }""")
rep("const floorDepth = wvFloorDepth, fyAt =","const floorDepth = plainDepth, fyAt =")
rep("  const time = { value: 0 };\n  const rand = mulberry32(20261220);","  const sunk = (x, z) => { const d = plainDepth(x, z); return d - rideDepth(x, z, d); };   // ch3 part 8: (how far the ride's channel lowers the floor here: 0 but off Marlow's north shore)\n  const time = { value: 0 };\n  const rand = mulberry32(20261220);")
rep("fp.setY(i, -floorDepth(fp.getX(i), fp.getZ(i)))","fp.setY(i, -wvFloorDepth(fp.getX(i), fp.getZ(i)))")
rep("createReef({ group, time, floorDepth, solids,","createReef({ group, time, floorDepth: wvFloorDepth, solids,")
rep("=> reef.put(name, x, y, z, ry, sx, sy, sz, color, upv);","=> reef.put(name, x, y + sunk(x, z), z, ry, sx, sy, sz, color, upv);   // ch3 part 8: (+ sunk: on the floor as it is)")
rep("reef.coral(pick(r, KINDS), x, -d, z,","reef.coral(pick(r, KINDS), x, -d + sunk(x, z), z,",2)
rep("shellSys.add(x, -d + 0.12, z, value)","shellSys.add(x, -d + sunk(x, z) + 0.12, z, value)")
rep("    weedDensity,\n    floorDepth,\n","    weedDensity,\n    floorDepth: wvFloorDepth,\n")
# the boulder by the ropes
rep("      const at = put(big ? 'rockL' : 'rockS', x, -d + s * 0.25, z,","      const deep = big && onCourse(x, z, 12) ? 1 : 0;   // ch3 part 8: (one by the ropes sits deeper in the sand, clear under a ridden stallion)\n      const at = put(big ? 'rockL' : 'rockS', x, -d + s * 0.25 - deep, z,")
rep("colliders.push({ kind: 'rock', x, y: -d + s * 0.25, z,","colliders.push({ kind: 'rock', x, y: -d + s * 0.25 - deep, z,")
# barn's north corner posts
rep("    for (const [x, z] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1]]) {\n      piles.push(","    // (ch3 part 8: the two south ones only: the north ones came up inside the derby's ropes, holding up nothing)\n    for (const [x, z] of [[x0, z0], [x1, z0]]) {\n      piles.push(")
# the arch
rep("const posts = [[ax + px * 7, az + pz * 7], [ax - px * 7, az - pz * 7]];","const OUT = 8.7, posts = [[ax + px * OUT, az + pz * OUT], [ax - px * OUT, az - pz * OUT]];   // ch3 part 8: (just outside the ropes, was 7, on them: a rider by the rope bumped a post)")
rep("const len = 14.6, mx","const len = OUT * 2 + 0.6, mx")
rep("for (let k = -6; k <= 6; k++) barnParts.push({ geo: new THREE.ConeGeometry","for (let k = -7; k <= 7; k++) barnParts.push({ geo: new THREE.ConeGeometry")
open(p,'w').write(s)
