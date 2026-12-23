p='build/js/waterville.js'; s=open(p).read()
def rep(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a); s=s.replace(a,b)
i=s.index("      const [ax, az] = WV.course[0], pts ="); j=s.index("\n",i)
s=s[:i]+"""      // ch3 part 8: (just outside the ropes, was 7, on them: a rider by the rope bumped a post; and turned halfway to square
      // with the course as it crosses the line, it stood 20 degrees off)
      const OUT = 8.7, [ax, az] = WV.course[0], [bx, bz] = WV.course[1], pts = course().pts, a = pts[pts.length - 1], b = pts[1];
      const d1 = Math.hypot(bx - ax, bz - az), d2 = Math.hypot(b.x - a.x, b.z - a.z), ux = (bx - ax) / d1 + (b.x - a.x) / d2, uz = (bz - az) / d1 + (b.z - a.z) / d2, dl = Math.hypot(ux, uz), px = uz / dl, pz = -ux / dl;"""+s[j:]
i=s.index("      const OUT = 8.7, posts ="); j=s.index("\n",i)
s=s[:i]+"      const posts = [[ax + px * OUT, az + pz * OUT], [ax - px * OUT, az - pz * OUT]];"+s[j:]
open(p,'w').write(s)
