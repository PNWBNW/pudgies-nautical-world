// one person in one pose: { geo (the rest, unit space; with the stroke's two morph targets if the pose moves), M, top }
function personGeo(o, B) {
  const hc = [new THREE.Color(o.hat).multiplyScalar(0.92), new THREE.Color(o.hat), new THREE.Color(o.band)];
  const R = B.rest, n = R.pos.length / 3, hs = o.hatScale ?? 1, Q = B.probe;
  const pos = R.pos.slice(), col = R.col.slice(), nor = R.nor, lift = R.lift.slice();
  for (let i = 0; i < n; i++) {
    const k = R.hat[i]; if (k < 0) continue;
    col[i * 3] = hc[k].r; col[i * 3 + 1] = hc[k].g; col[i * 3 + 2] = hc[k].b;
    if (hs !== 1) for (let c = 0; c < 3; c++) pos[i * 3 + c] = B.hatAt.getComponent(c) + (pos[i * 3 + c] - B.hatAt.getComponent(c)) * hs;
  }
  // the bandana round where a neck would be, its corner hanging in front, and whatever else they wear or carry
  const parts = [];
  const yN = Q.beak.lo - 0.065, y0 = yN - 0.026, y1 = yN + 0.026;
  const at = (a, y, k = 1.04) => { const r = Q.rAt(a, y) * k + 0.004; return [Math.sin(a) * r, y, Math.cos(a) * r]; };
  if (B === BAKED.swim) {   // (prone: the neck runs along z; the bandana is a ring round the body just behind the face)
    const zN = Q.beak.c.z - 0.11, ring = (u, t, out) => { const a = u * TAU, z = zN + (t - 0.5) * 0.052; const r = radiusAt(B, a, z) * 1.04 + 0.004; out.set(Math.sin(a) * r, Math.cos(a) * r + B.ringY, z); };
    parts.push({ geo: sheet(22, 1, ring, (p, u, v, nn) => nn.x * p.x + nn.y * (p.y - B.ringY) < 0), color: o.bandana });
    const c0 = [], c1 = [], c2 = []; ring(0.47, 0.5, _a); c0.push(_a.x, _a.y, _a.z); ring(0.53, 0.5, _a); c1.push(_a.x, _a.y, _a.z); ring(0.5, 0.5, _a); c2.push(_a.x, _a.y - 0.09, _a.z - 0.03);
    parts.push({ geo: tri(c0, c1, c2), color: o.bandana });
  } else {
    parts.push({ geo: sheet(22, 1, (u, t, out) => out.set(...at(u * TAU, lerp(y0, y1, t)))), color: o.bandana });
    parts.push({ geo: tri(at(-0.36, y0 + 0.01, 1.05), at(0.36, y0 + 0.01, 1.05), at(0, y0 - 0.095, 1.08)), color: o.bandana });
  }
  o.extras?.(parts, Q, B);
  // (merged a group per lift: a part may glow a little more, as Hollis's white moustache does; a part that rides a
  // flipper tip (`follow`) takes that tip's stroke)
  const groups = new Map();
  for (const q of parts) {
    const k = q.lift ?? 0.22; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(q);
    q.count = q.geo.index ? q.geo.index.count : q.geo.attributes.position.count;
    q.mA = null;
    if (q.follow && B.flipU) {
      let best = null, bd = Infinity;
      for (const f of B.flipU) { const d = (f.at.x + f.A[0] - q.pos[0]) ** 2 + (f.at.y + f.A[1] - q.pos[1]) ** 2 + (f.at.z + f.A[2] - q.pos[2]) ** 2; if (d < bd) { bd = d; best = f; } }
      if (best) { q.pos = [q.pos[0] - best.A[0], q.pos[1] - best.A[1], q.pos[2] - best.A[2]]; q.mA = best.A; q.mB = best.B; }
    }
  }
  const mine = [...groups].map(([k, ps]) => ({ k, ps: ps.map((q) => ({ count: q.count, mA: q.mA, mB: q.mB })), g: mergeColored(ps) }));
  const m = mine.reduce((a, q) => a + q.g.attributes.position.count, 0);
  const P = new Float32Array((n + m) * 3), Nn = new Float32Array((n + m) * 3), Cc = new Float32Array((n + m) * 3), Lf = new Float32Array(n + m);
  const MA = B.moving ? new Float32Array((n + m) * 3) : null, MB = B.moving ? new Float32Array((n + m) * 3) : null;
  P.set(pos); Nn.set(nor); Cc.set(col); Lf.set(lift);
  if (MA) { MA.set(R.A); MB.set(R.B); }
  let o0 = n;
  for (const { k, ps, g } of mine) {
    const c = g.attributes.position.count;
    P.set(g.attributes.position.array, o0 * 3); Nn.set(g.attributes.normal.array, o0 * 3); Cc.set(g.attributes.color.array, o0 * 3); Lf.fill(k, o0, o0 + c);
    if (MA) { let j = o0; for (const q of ps) { if (q.mA) for (let i = 0; i < q.count; i++) { MA.set(q.mA, (j + i) * 3); MB.set(q.mB, (j + i) * 3); } j += q.count; } }
    o0 += c; g.dispose();
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(Nn, 3));
  g.setAttribute('color', new THREE.BufferAttribute(Cc, 3)); g.setAttribute('pgLift', new THREE.BufferAttribute(Lf, 1));
  if (MA) { g.morphAttributes.position = [new THREE.BufferAttribute(MA, 3), new THREE.BufferAttribute(MB, 3)]; g.morphTargetsRelative = true; }
  g.computeBoundingSphere(); g.computeBoundingBox();
  g.userData.triangles = (n + m) / 3;
  return { geo: g, M: B.skinM.clone(), top: Math.max(g.boundingBox.max.y, Q.top), bottom: Math.min(g.boundingBox.min.y, Q.under) };
}
// the swimmer's body is long along z: its radius round that axis at angle a (0 = up, the back) and depth z, about the
// body's own line (ringY: the egg's middle height)
function radiusAt(B, a, z) {
  if (!B.ringS) {
    B.ringS = []; let lo = 1e9, hi = -1e9;
    const a0 = B.skinPos; for (let i = 0; i < B.nSkin; i++) { _v.fromBufferAttribute(a0, i).applyMatrix4(B.skinM); B.ringS.push(_v.clone()); lo = Math.min(lo, _v.y); hi = Math.max(hi, _v.y); }
    B.ringY = (lo + hi) / 2;
  }
  let r = 0;
  for (const q of B.ringS) {
    if (Math.abs(q.z - z) > 0.03) continue;
    let d = Math.atan2(q.x, q.y - B.ringY) - a; d -= Math.round(d / TAU) * TAU;
    if (Math.abs(d) < 0.16) r = Math.max(r, Math.hypot(q.x, q.y - B.ringY));
  }
  return r || 0.2;
}
// the skin geometries of a pose (shared by everyone in that pose): all the rings, and half of them; the stroke's two
// morph targets on both
function skinGeos(B) {
  if (B.geos) return B.geos;
  const morph = B.moving ? [new THREE.BufferAttribute(B.skinA, 3), new THREE.BufferAttribute(B.skinB, 3)] : null;
  const mk = (idx) => {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', B.skinPos); g.setAttribute('normal', B.skinNor); g.setIndex(idx);
    if (morph) { g.morphAttributes.position = morph; g.morphTargetsRelative = true; }
    g.computeBoundingSphere(); return g;
  };
  B.geos = { near: mk(B.full), far: mk(B.half) };
  return B.geos;
}

// ---------- who they are (looks: docs/CHAPTER3.md "Characters"; colours ours) ----------
// kind: 'tread' (waits at the surface, treading water), 'swim' (swims about below, comes up to talk), 'ride' (in a
// saddle). extras(parts, Q, B): Q is where things are on the baked penguin (bake()'s probe), so what they wear sits on
// the hero's own shape (B: the pose, for what sits differently on a swimmer). hatScale: Abe's hat is a size too big.
// wide: across, against the hero.
const out3 = (c, n, d) => [c.x + n.x * d, c.y + n.y * d, c.z + n.z * d];
const flat = (c) => new THREE.Vector3(c.x, 0, c.z).normalize();   // a horizontal way out from the body's axis
const CAST = {
  hattie: { h: 1.75, body: '#7388d8', hat: '#f3e3b6', band: '#c8473d', bandana: '#d9483e', kind: 'tread', wave: true,
    extras(parts, Q) {   // glasses on a cord
      for (const e of Q.eyes) {
        const n = flat(e.c), r = Math.max(e.rx, e.ry) * 1.02;
        parts.push({ geo: new THREE.TorusGeometry(r, 0.008, 4, 12), pos: out3(e.c, n, 0.025), rot: [0, Math.atan2(n.x, n.z), 0], color: '#e7b84a' });
        const s = Math.sign(e.c.x), side = Q.rAt(1.1 * s, e.c.y);
        parts.push({ geo: new THREE.BoxGeometry(0.01, 0.2, 0.01), pos: [Math.sin(1.1 * s) * side * 1.03, e.c.y - 0.1, Math.cos(1.1 * s) * side * 1.03], rot: [0.15, 0, 0.1 * s], color: '#7a5a3c' });
      }
      const [l, r] = Q.eyes, mid = l.c.clone().add(r.c).multiplyScalar(0.5);
      parts.push({ geo: new THREE.BoxGeometry(Math.abs(r.c.x - l.c.x) * 0.45, 0.012, 0.012), pos: [mid.x, mid.y + 0.01, mid.z + 0.03], color: '#e7b84a' });
    } },
  dusty: { h: 1.6, body: '#7fa0ea', hat: '#e6c873', band: '#8a6a4c', bandana: '#4fae6a', kind: 'swim',
    extras(parts, Q, B) {   // a straw in the beak, big work gloves (on the flipper tips: they stroke with them)
      const b = Q.beak, sw = B === BAKED.swim;
      parts.push({ geo: new THREE.CylinderGeometry(0.007, 0.007, 0.26, 3), pos: sw ? [b.c.x + b.w + 0.07, b.c.y - 0.02, b.c.z + 0.02] : [b.c.x + b.w + 0.07, b.c.y - 0.01, b.front - 0.01], rot: sw ? [0, 0.35, -1.57] : [0.4, 0, -1.25], color: '#f0d98a' });
      for (const t of Q.tips) parts.push({ geo: ball(6, 4), pos: [t.x, t.y, t.z], scale: [0.075, 0.085, 0.09], color: '#c9a26a', follow: true });
    } },
  hollis: { h: 1.6, body: '#7b84a2', hat: '#8a5a34', band: '#3b2a1c', bandana: '#2f4f86', kind: 'tread',
    extras(parts, Q) {   // long moustache feathers
      const b = Q.beak;
      for (const s of [-1, 1]) parts.push({ geo: ball(6, 4), pos: [b.c.x + s * (b.w + 0.025), b.lo - 0.015, b.front - 0.035], rot: [0.25, 0, 0.6 * s], scale: [0.022, 0.075, 0.016], color: '#ffffff', lift: 0.6 });
    } },
  pip: { h: 0.95, body: '#86aaf5', hat: '#ef7fa8', band: '#ffffff', bandana: '#ffd23f', kind: 'swim', play: true },
  tumble: { h: 1.0, body: '#58c0c8', hat: '#7fcf6a', band: '#ffffff', bandana: '#ff8a3a', kind: 'swim', play: true },
  sunny: { h: 1.6, body: '#6f8fe6', hat: '#ffd23f', band: '#ff8a3a', bandana: '#7fd0f0', kind: 'ride' },
  rosa: { h: 1.6, body: '#9478d6', hat: '#e0607e', band: '#f4e7c8', bandana: '#f4e7c8', kind: 'ride' },
  abe: { h: 1.25, body: '#6fb0ea', hat: '#8fd0f4', band: '#3a6ad0', bandana: '#d9483e', kind: 'ride', hatScale: 1.18 },   // the hat is a size too big
  barnaby: { h: 1.75, body: '#8794ac', hat: '#a9a294', band: '#5e4a3a', bandana: '#8a5a34', wide: 1.06, kind: 'swim' },
  jinx: { h: 1.75, body: '#5c6690', hat: '#1c1c26', band: '#c9d2e0', bandana: '#6a5aa8', wide: 0.88, kind: 'swim',   // lean
    extras(parts, Q, B) {   // a reed in the beak; silver spurs that only jingle (at the heels, behind the feet)
      const b = Q.beak, sw = B === BAKED.swim;
      parts.push({ geo: new THREE.CylinderGeometry(0.007, 0.007, 0.3, 3), pos: sw ? [b.c.x - b.w - 0.08, b.c.y - 0.02, b.c.z + 0.02] : [b.c.x - b.w - 0.08, b.c.y - 0.01, b.front - 0.01], rot: sw ? [0, -0.35, 1.57] : [0.4, 0, 1.3], color: '#8fbf6a' });
      if (sw) for (const s of [-1, 1]) parts.push({ geo: new THREE.ConeGeometry(0.03, 0.08, 5), pos: [0.15 * s, Q.under + 0.16, Q.back + 0.02], rot: [-1.4, 0, 0], color: '#dfe6f0' });
      else for (const s of [-1, 1]) parts.push({ geo: new THREE.ConeGeometry(0.03, 0.08, 5), pos: [0.15 * s, Q.under + 0.04, Q.back + 0.12], rot: [-1.4, 0, 0], color: '#dfe6f0' });
    } },
};
const ORDER = ['hattie', 'dusty', 'hollis', 'pip', 'tumble', 'sunny', 'rosa', 'abe', 'barnaby', 'jinx'];
const NAMES = { hattie: 'Ma Hattie Marlow', dusty: 'Dusty Reed', hollis: 'Hollis Quill', pip: 'Pip', tumble: 'Tumble', sunny: 'Sunny Marlow', rosa: 'Rosa Driftwood', abe: 'Little Abe Sprocket', barnaby: 'Barnaby Gale', jinx: 'Jinx Tanner' };

