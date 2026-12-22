// distances from every corner of the dressing and every place a creature goes, to the derby course's line, grapes, pieces,
// folk, shells, snails; and does the dressing stand between a swimmer and what they look for
const g = require('./geo.js'), { S, C, pos, idx } = g;
const seg = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], u = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - a[0] - dx * u, z - a[1] - dz * u); };
const course = (x, z) => { let b = 99; for (let i = 0; i < S.course.length; i++) b = Math.min(b, seg(x, z, S.course[i], S.course[(i + 1) % S.course.length])); return b; };
let len = 0; const cum = [0]; for (let i = 0; i < S.course.length; i++) cum.push(len += Math.hypot(S.course[(i + 1) % S.course.length][0] - S.course[i][0], S.course[(i + 1) % S.course.length][1] - S.course[i][1]));
const at = (s) => { let i = 0; while (cum[i + 1] < s) i++; const u = (s - cum[i]) / (cum[i + 1] - cum[i]), a = S.course[i], b = S.course[(i + 1) % S.course.length]; return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]; };
const cuts = [[75, 225], [330, 465]].map(([a, b]) => [at(a), at(b)]), pts = [];
for (const c of S.chunks) for (let i = c.v0; i < c.v1; i++) pts.push([pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2], c.name]);
for (const [k, l] of Object.entries(S.life)) for (const o of l) if (o.state !== 'far') { pts.push([o.x, o.y + 0.3, o.z, k]); for (const w of o.way || []) pts.push([w[0], o.y + 0.3, w[1], k]); }
const near = (n, L, d3 = true) => { let b = [99]; for (const p of pts) for (const q of L) { const d = d3 ? Math.hypot(p[0] - q.x, p[1] - q.y, p[2] - q.z) : Math.hypot(p[0] - q.x, p[2] - q.z); if (d < b[0]) b = [d, p[3], p.slice(0, 3).map((v) => +v.toFixed(1)).join()]; } console.log(n, b[0].toFixed(2), b[1], b[2]); return b[0]; };
const W = S.barn, inBarn = (p) => p[0] > W.x0 - 0.4 && p[0] < W.x1 + 0.4 && p[2] > W.z0 - 0.4 && p[2] < W.z1 + 0.4;
let bc = [99], bb = [99], bk = [[99], [99]]; for (const p of pts) { const d = course(p[0], p[2]); if (inBarn(p)) { if (d < bb[0]) bb = [d, ...p]; } else if (d < bc[0]) bc = [d, ...p]; cuts.forEach(([a, b], i) => { const e = seg(p[0], p[2], a, b); if (e < bk[i][0]) bk[i] = [e, ...p]; }); }
console.log('course length', len.toFixed(0), 'nearest thing to its middle line', bc, 'on the barn itself', bb, 'to the two kelp shortcuts', bk);
console.log(bc[0] >= 7 && bk.every((b) => b[0] >= 3.2) ? 'PASS' : 'FAIL', 'nothing in the derby lanes');
const r = [near('grapes', S.grapes), near('coral pieces', S.pieces), near('gaps', S.gaps), near('shells', S.shells), near('snails', S.snails)];
console.log(r.every((v) => v > 0.5) ? 'PASS' : 'FAIL', 'nothing on what is looked for');
// sight: from 8 ways round, 3 and 6 m off, 0.6 and 1.6 m above: how often does the dressing stand between, and what
const mine = (t) => t[9] >= 0, sight = (n, L, up, ds = [3, 6]) => { let cut = 0, all = 0; const by = {}, per = []; for (const q of L) { let own = 0, k = 0; for (let a = 0; a < 8; a++) for (const d of ds) for (const h of up) { const e = [q.x + Math.cos(a * Math.PI / 4) * d, Math.min(q.y + h, q.y > -0.5 ? 1.2 : -0.4), q.z + Math.sin(a * Math.PI / 4) * d]; all++; k++; const r = g.look(e, [q.x, q.y + 0.15, q.z], mine); if (r) { cut++; own++; const m = C[r[1][9]], kind = g.nearAnchor(m.lo.map((v, i) => (v + m.hi[i]) / 2))?.kind; by[kind] = (by[kind] || 0) + 1; } } per.push([own / k, q.id || '', +q.x.toFixed(1), +q.z.toFixed(1)]); } per.sort((a, b) => b[0] - a[0]); console.log(n, `${cut} of ${all} lines cut`, JSON.stringify(by), 'worst', JSON.stringify(per.slice(0, 3))); return per[0][0]; };
const s = [sight('grapes', S.grapes, [0.6, 1.6]), sight('pieces', S.pieces, [0.6, 1.6]), sight('gaps', S.gaps, [0.6, 1.6]), sight('shells', S.shells, [0.6, 1.6]), sight('folk', S.folk.filter((f) => f.spot).map((f) => ({ ...f, ...f.spot })).map((f) => ({ ...f, y: f.y + 0.2 })), [0.3, 0.9]), sight('speech marks', S.folk.filter((f) => f.spot).map((f) => ({ ...f, ...f.spot })).map((f) => ({ ...f, y: f.y + f.h * 0.5 + 0.7 })), [0, 0.5])];
console.log(s.every((v) => v < 0.34) ? 'PASS' : 'FAIL', 'nothing hidden from more than a third of the ways round');
