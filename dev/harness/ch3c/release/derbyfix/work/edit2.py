p='build/js/waterville.js'; s=open(p).read()
def rep(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a); s=s.replace(a,b)
rep("onCourse(x, z, 12) ? 1 : 0;","onCourse(x, z, 12) ? 1.35 : 0;")
rep("      const [ax, az] = WV.course[0], [bx, bz] = WV.course[1], dl = Math.hypot(bx - ax, bz - az), px = (bz - az) / dl, pz = -(bx - ax) / dl;\n",
"      const [ax, az] = WV.course[0], pts = course().pts, a = pts[pts.length - 1], b = pts[1], dl = Math.hypot(b.x - a.x, b.z - a.z), px = (b.z - a.z) / dl, pz = -(b.x - a.x) / dl;   // ch3 part 8: (square to the course where it crosses the line; it was 20 degrees off)\n")
open(p,'w').write(s)
p='build/js/ride.js'; s=open(p).read()
rep("""    const fy = floorY(h.pos.x, h.pos.z);
    if (fy + TUNE.FLOOR > TUNE.SURF + 0.05 || inBarn(h.pos, 1.2)) {""","""    const fy = floorY(h.pos.x, h.pos.z);
    if (mods.flat && tooShallow(h.pos.x, h.pos.z)) alongShore(h, ox, oz, dt);   // ch3 part 8: (racing: a shore turns you along it, never stops you)
    else if (fy + TUNE.FLOOR > TUNE.SURF + 0.05 || inBarn(h.pos, 1.2)) {""")
rep("""    if (SOL?.push) {
      v1.copy(h.pos);
      SOL.push(h.pos, TUNE.BODY_R, v2);""","""    if (SOL?.push && !(mods.flat && overBarn(h.pos))) {   // ch3 part 8: (racing, you ride over the Wet Barn's roof, a metre and more under the course's edge)
      v1.copy(h.pos);
      SOL.push(h.pos, TUNE.BODY_R, v2);""")
rep("""  // ---------- after main.js has placed everything ----------
  function update(""","""  // ch3 part 8: racing (mods.flat), at the top all the time. Too shallow: slide along the shore, the uphill part of the
  // move taken out, slowed to SHORE_V at the least and turned the way it slides; never up the beach
  const tooShallow = (x, z) => floorY(x, z) + TUNE.FLOOR > TUNE.SURF + 0.05;
  const overBarn = (p) => !!barn && p.x > barn.x0 - 2.6 && p.x < barn.x1 + 2.6 && p.z > barn.z && p.z < barn.z1 + 2.6;
  function alongShore(h, ox, oz, dt) {
    let gx = floorY(ox + 1, oz) - floorY(ox - 1, oz), gz = floorY(ox, oz + 1) - floorY(ox, oz - 1);   // uphill
    const gl = Math.hypot(gx, gz) || 1; gx /= gl; gz /= gl;
    let mx = h.pos.x - ox, mz = h.pos.z - oz;
    const into = Math.max(0, mx * gx + mz * gz); mx -= gx * into; mz -= gz * into;
    // straight along it (and, should the shore bend in ahead, that and a little off it), or wait there while it turns
    h.pos.x = ox; h.pos.z = oz;
    for (let off = 0; off < 3; off++) { const x = ox + mx - gx * off * 1.5 * dt, z = oz + mz - gz * off * 1.5 * dt; if (!tooShallow(x, z)) { h.pos.x = x; h.pos.z = z; break; } }
    if (speed > TUNE.SHORE_V) speed = Math.max(TUNE.SHORE_V, speed - TUNE.SHORE_DRAG * dt);
    let tx = -gz, tz = gx;
    const along = tx * Math.sin(yaw) + tz * Math.cos(yaw);
    if (along < -0.02 || (Math.abs(along) <= 0.02 && steerK > 0)) { tx = -tx; tz = -tz; }
    yaw += angDiff(Math.atan2(tx - gx * 0.15, tz - gz * 0.15), yaw) * damp(4, dt);
  }

  // ---------- after main.js has placed everything ----------
  function update(""")
rep("    LEAP_V: 5.2, G: 13,","    LEAP_V: 5.2, G: 13,\n    SHORE_V: 5.5, SHORE_DRAG: 9,   // ch3 part 8: (racing along a shore: slowed to this, at this many m/s a second)")
open(p,'w').write(s)
