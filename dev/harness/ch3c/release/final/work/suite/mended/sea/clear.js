// Nothing new is solid, and nothing stands in the derby's lanes, on the grapes, the coral pieces, the folk, their speech
// marks, the shells, the snails' places or the riders' loops: every corner of every thing is measured. ON=before first.
const L = require('/tmp/claude-0/s/926375762468/scratchpad/ch3c/release/sea/detail/lib.js'); const fs = require('fs'); const OUT = '/tmp/claude-0/s/926375762468/scratchpad/ch3c/release/final/work/suite/mended/sea/solids-after-derbyfix.json';
module.exports = async (page, h) => {
  await L.gotoWV(page, h, L.seed7({}, 'grapes')); await L.dive(page); await L.setup(page);
  const w = await page.evaluate(() => { const W = window.__dive.world, S = W.solids, o = {}; for (const k in S) if (Array.isArray(S[k])) o[k] = S[k].length; o.colliders = (W.colliders || []).length; let sum = 0; for (let x = -150; x < 150; x += 7) for (let z = -140; z < 140; z += 7) sum += Math.min(20, S.withRocks.dist({ x, y: -2, z }.x, -2, z)); o.dist = +sum.toFixed(3); o.shells = W.shells.length; return o; });
  if (!L.LIFE) { fs.writeFileSync(OUT, JSON.stringify(w)); console.log(JSON.stringify(w)); return L.summary(h); }
  const b = fs.readFileSync(OUT, 'utf8'); L.check('nothing solid was added: the same masses, piles, colliders and distances as before', b === JSON.stringify(w), b + ' / ' + JSON.stringify(w));
  const r = await page.evaluate(async () => {
    const THREE = await import('/vendor/three.module.min.js');
    const l = window.__ch3.parts.life, C = window.__ch3.C, T = C.parts, W = C.world, G = l.dress.geometry.attributes.position, K = W.landmarks, min = (o, k, v, at) => { if (v < o[k][0]) o[k] = [+v.toFixed(2), at]; };
    const o = { course: [99], inBarn: [99], grapes: [99], lips: [99], pieces: [99], folk: [99], marks: [99], shells: [99], snails: [99], air: [99], riders: [99] };
    const near = (P, x, y, z, flat) => { let b = 99; for (const p of P) { const d = flat ? Math.hypot(p.x - x, p.z - z) : Math.hypot(p.x - x, (p.y ?? y) - y, p.z - z); if (d < b) b = d; } return b; };
    const folk = T.cowboys.list.filter((f) => f.spot), ride = Object.values(T.cowboys.LOOPS).flatMap((q) => new THREE.CatmullRomCurve3(q.pts.map(([x, z]) => new THREE.Vector3(x, 0, z)), true, 'catmullrom', 0.5).getSpacedPoints(400));
    const lips = T.grapes.lips.flat(), at = (x, y, z, who) => {
      const B = K.wetBarn, wall = x > B.x0 - 0.35 && x < B.x1 + 0.35 && z > B.z0 - 0.35 && z < B.z1 + 0.35 && y < 0; min(o, wall ? 'inBarn' : 'course', l.courseD(x, z), who);   /* (the barn itself stands 5 m from the course: what hangs flat on it or is in it can't be ridden into) */ if (y < 0.4) { min(o, 'grapes', near(T.grapes.clusters, x, y, z), who); min(o, 'pieces', near(T.mend.pieces, x, y, z), who); min(o, 'shells', near(W.shells.map((s) => s.home), x, y, z), who); min(o, 'snails', near(K.snailSpots, x, y, z), who); min(o, 'lips', near(lips, x, y, z, true), who); min(o, 'riders', near(ride, x, y, z, true), who); min(o, 'air', near(K.airStops || [], x, y, z, true), who); }
      for (const f of folk) { const p = f.pos, d = Math.hypot(p.x - x, p.y - y, p.z - z); min(o, 'folk', d, who + ' ~ ' + f.id); min(o, 'marks', Math.hypot(p.x - x, p.y + f.h * 0.5 + 0.8 - y, p.z - z), who + ' ~ ' + f.id); }
    };
    for (const c of l.chunks) for (let i = c.v0; i < c.v1; i++) at(G.getX(i), G.getY(i), G.getZ(i), c.name);
    for (const kd of Object.values(l.kinds)) for (const q of kd.list) { if (q.state === 'far') continue; at(q.x, q.y + 0.3, q.z, kd.name); for (const p of q.way || []) at(p[0], q.y + 0.3, p[1], kd.name); }
    return o;
  });
  console.log(JSON.stringify(r));
  L.check("nothing within the derby's lanes (7 m either side; riders pass)", r.course[0] >= 7.2, r.course.join(' '));
  // the kelp shortcuts (doc section 8): two straight lines across, course metre 75 to 225 and 330 to 465
  const cuts = await page.evaluate(() => {
    const l = window.__ch3.parts.life, T = window.__ch3.parts, CP = window.__dive.world.landmarks.derby.course, N = CP.length, G = l.dress.geometry.attributes.position, o = []; let len = 0; for (let i = 0; i < N; i++) len += Math.hypot(CP[(i + 1) % N].x - CP[i].x, CP[(i + 1) % N].z - CP[i].z);
    const at = (s) => { const f = s / len * N, i = Math.floor(f), a = CP[i % N], b = CP[(i + 1) % N]; return [a.x + (b.x - a.x) * (f - i), a.z + (b.z - a.z) * (f - i)]; };
    for (const [id, s0, s1] of T.derby?.LANES?.map((q) => [q.id, q.s0, q.s1]) || [['north', 75, 225], ['east', 330, 465]]) {
      const a = at(s0), b = at(s1), dx = b[0] - a[0], dz = b[1] - a[1], ch = Math.hypot(dx, dz), best = [99], w = (x, z, who) => { const u = ((x - a[0]) * dx + (z - a[1]) * dz) / ch / ch; if (u < 0 || u > 1) return; const d = Math.abs((x - a[0]) * dz - (z - a[1]) * dx) / ch; if (d < best[0]) { best[0] = +d.toFixed(2); best[1] = who; } };
      for (const c of l.chunks) for (let i = c.v0; i < c.v1; i++) w(G.getX(i), G.getZ(i), c.name); for (const k of Object.values(l.kinds)) for (const q of k.list) if (q.state !== 'far') { w(q.x, q.z, k.name); for (const p of q.way || []) w(p[0], p[1], k.name); }
      o.push([id, ...best]);
    } return o;
  });
  L.check("nothing in the derby's kelp shortcuts (3.2 m either side of the middle)", cuts.every((c) => c[1] >= 3.2), JSON.stringify(cuts));
  L.check('nothing on a grape cluster or a coral piece', r.grapes[0] > 0.5 && r.pieces[0] > 0.7, `${r.grapes} / ${r.pieces}`);
  L.check('nothing in the weed lips (where grapes are cut and folk lie in wait)', r.lips[0] > 1.2, r.lips.join(' '));
  L.check('nothing on the folk or their speech marks', r.folk[0] > 0.55 && r.marks[0] > 0.6, `${r.folk} / ${r.marks}`);
  L.check('nothing on the shells, or where the snails will be', r.shells[0] > 0.6 && r.snails[0] > 1, `${r.shells} / ${r.snails}`);
  L.check("nothing on the riders' training loops", r.riders[0] > 0.7, r.riders.join(' '));
  // swim straight through a crate, a barrel and a lamp post
  const s = await page.evaluate(() => { const d = window.__dive, P = d.P, l = window.__ch3.parts.life; let most = 0, n = 0; for (const a of l.anchors.filter((q) => /^(crate|barrel|lamp post|wagon wheel|corral board)$/.test(q.kind) && q.on === 'sand' && !/barn|pier/.test(q.at)).slice(0, 40)) { if (W0(a) < 1.7) continue; n++; P.pos.set(a.x, a.y + 0.75, a.z); for (let i = 0; i < 6; i++) { P.vel.set(0, 0, 0); P.air = 30; d.step(1 / 60); } most = Math.max(most, Math.hypot(P.pos.x - a.x, P.pos.z - a.z)); } function W0(a) { return d.world.solids.withRocks.dist(a.x, a.y + 0.75, a.z); } return { most, n }; });
  L.check('the diver goes through them all: nothing pushes back', s.most < 0.12, `${s.n} tried, moved ${s.most.toFixed(3)} m at most`);
  L.summary(h);
};
