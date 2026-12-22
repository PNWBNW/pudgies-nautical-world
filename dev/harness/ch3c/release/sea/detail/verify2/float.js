// Nothing floats: every separate piece of the dressing (joined triangles) touches the map's own faces within 5 cm, or a
// piece that does. Worked out offline from the triangles themselves, not from the lane's list of feet.
const g = require('./geo.js'), { T, C } = g, link = C.map(() => new Set()), ok = new Set(), EPS = 0.05;
for (const c of C) for (const i of c.tri) {
  const t = T[i], P = [t.slice(0, 3), t.slice(3, 6), t.slice(6, 9)], M = [[0, 1], [1, 2], [2, 0]].map(([a, b]) => P[a].map((v, k) => (v + P[b][k]) / 2)), Q = [...P, ...M, P[0].map((v, k) => (v + P[1][k] + P[2][k]) / 3)], lo = [0, 1, 2].map((k) => Math.min(t[k], t[k + 3], t[k + 6]) - EPS), hi = [0, 1, 2].map((k) => Math.max(t[k], t[k + 3], t[k + 6]) + EPS);
  g.around(lo, hi, (u) => {
    const o = u[9]; if (o === c.id || (o < 0 ? ok.has(c.id) : link[c.id].has(o))) return;
    for (let k = 0; k < 3; k++) if (Math.min(u[k], u[k + 3], u[k + 6]) > hi[k] || Math.max(u[k], u[k + 3], u[k + 6]) < lo[k]) return;
    const U = [u.slice(0, 3), u.slice(3, 6), u.slice(6, 9)];
    if (Q.some((p) => g.ptTri(p, u) < EPS) || U.some((p) => g.ptTri(p, t) < EPS) || [[0, 1], [1, 2], [2, 0]].some(([a, b]) => g.segTri(P[a], P[b], u) !== null || g.segTri(U[a], U[b], t) !== null)) { if (o < 0) ok.add(c.id); else { link[c.id].add(o); link[o].add(c.id); } }
  });
}
const direct = ok.size, q = [...ok]; while (q.length) for (const o of link[q.pop()]) if (!ok.has(o)) { ok.add(o); q.push(o); }
const bad = C.filter((c) => !ok.has(c.id)); console.log('separate pieces', C.length, 'touch the map', direct, 'through another', ok.size - direct, 'touch nothing', bad.length);
for (const b of bad.slice(0, 60)) { const a = g.nearAnchor(b.lo.map((v, k) => (v + b.hi[k]) / 2)); console.log(b.at, a?.kind, b.tri.length + ' tris', b.lo.map((v) => v.toFixed(2)).join(), b.hi.map((v) => v.toFixed(2)).join()); }
console.log(bad.length ? 'FAIL' : 'PASS', 'nothing in the dressing floats');
