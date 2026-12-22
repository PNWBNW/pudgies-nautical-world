// In-page measuring for fit.js and ride.js: put on window.F. How far things worn are from the skin (metres), part by part.
module.exports = () => {
  const { THREE } = window.S, F = (window.F = {});
  const shown = (o, top) => { for (let q = o; q && q !== top.parent; q = q.parent) if (!q.visible) return false; return true; };
  // the skin as a point set with its triangles round each vertex, in its own space
  F.skinOf = (geo, nTri, ratio) => {
    const P = geo.attributes.position, I = geo.index.array, n = Math.max(...I.slice(0, nTri * 3)) + 1, adj = Array.from({ length: n }, () => []);
    for (let t = 0; t < nTri * 3; t += 3) for (let e = 0; e < 3; e++) adj[I[t + e]].push(t);
    const cell = 0.06, map = new Map(); for (let i = 0; i < n; i++) { const k = `${Math.floor(P.getX(i) / cell)},${Math.floor(P.getY(i) / cell)},${Math.floor(P.getZ(i) / cell)}`; if (!map.has(k)) map.set(k, []); map.get(k).push(i); }
    return { P, I, n, adj, cell, map, ratio };
  };
  const T = new THREE.Triangle(), q = new THREE.Vector3();
  F.dist = (K, p) => {   // signed: > 0 off the skin, < 0 under it
    let bi = -1, bd = Infinity; const { P, map, cell } = K, cx = Math.floor(p.x / cell), cy = Math.floor(p.y / cell), cz = Math.floor(p.z / cell);
    const see = (i) => { const d = (P.getX(i) - p.x) ** 2 + (P.getY(i) - p.y) ** 2 + (P.getZ(i) - p.z) ** 2; if (d < bd) { bd = d; bi = i; } };
    for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) { const c = map.get(`${cx + x},${cy + y},${cz + z}`); if (c) for (const i of c) see(i); }
    if (bd > cell * cell) for (let i = 0; i < K.n; i++) see(i);
    let d2 = bd; for (const t of K.adj[bi]) { T.setFromAttributeAndIndices(P, K.I[t], K.I[t + 1], K.I[t + 2]); T.closestPointToPoint(p, q); d2 = Math.min(d2, q.distanceToSquared(p)); }
    const inside = p.z < 0.795 && p.z > -0.86 && (p.z > 0.355 ? K.dome(p) : K.ratio(p.x, p.y, p.z)) < 1; return (inside ? -1 : 1) * Math.sqrt(d2);
  };
  F.dome = (RH) => (p) => Math.hypot(p.x / RH, p.y / RH, (p.z - 0.355) / 0.44);
  // connected pieces of a geometry (welded by position): [first vertices...] per piece
  const cache = new WeakMap();
  F.pieces = (geo) => {
    if (cache.has(geo)) return cache.get(geo);
    const P = geo.attributes.position, n = P.count, up = Array.from({ length: n }, (_, i) => i), find = (i) => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }, at = new Map();
    for (let i = 0; i < n; i++) { const k = `${Math.round(P.getX(i) * 2e4)},${Math.round(P.getY(i) * 2e4)},${Math.round(P.getZ(i) * 2e4)}`; if (at.has(k)) up[find(i)] = find(at.get(k)); else at.set(k, i); }
    const I = geo.index ? geo.index.array : null, m = I ? I.length : n;
    for (let t = 0; t < m; t += 3) { const a = I ? I[t] : t, b = I ? I[t + 1] : t + 1, c = I ? I[t + 2] : t + 2; up[find(a)] = find(b); up[find(b)] = find(c); }
    const by = new Map(); for (let i = 0; i < n; i++) { const r = find(i); if (!by.has(r)) by.set(r, []); by.get(r).push(i); }
    const out = [...by.values()].sort((x, y) => x[0] - y[0]); cache.set(geo, out); return out;
  };
  const RH = { base: 0.47 };
  F.rh = (mod) => { if (RH[mod]) return RH[mod]; const p = window.S.M[mod].PG.createPenguin(), g = p.body.children.find((o) => o.userData.eggRatio).geometry.attributes.position; let r = 0; for (let i = 0; i < g.count; i++) if (g.getZ(i) > 0.355) r = Math.max(r, Math.hypot(g.getX(i), g.getY(i))); return (RH[mod] = r); };
  const skins = {};
  F.skin = (mod) => { if (skins[mod]) return skins[mod]; const p = window.S.M[mod].PG.createPenguin(), s = p.body.children.find((o) => o.userData.eggRatio), K = F.skinOf(s.geometry, s.geometry.index.count / 3, s.userData.eggRatio); K.dome = F.dome(F.rh(mod)); return (skins[mod] = K); };
  // the player as posed: { name: [gap (min distance), depth (deepest under), mean] } for every shown piece
  F.player = (it, pts = null) => {
    const { pg, c } = it, K = F.skin(c.mod); pg.root.updateMatrixWorld(true);
    const skin = pg.body.children.find((o) => o.userData.eggRatio), inv = skin.matrixWorld.clone().invert(), m = new THREE.Matrix4(), v = new THREE.Vector3(), out = {}; let id = 0;
    pg.body.traverse((o) => {
      if (!o.isMesh) return; id++; if (o === skin || !shown(o, pg.root)) return;
      m.multiplyMatrices(inv, o.matrixWorld); const kind = o === pg.satchel ? 'satchel' : o === pg.hat ? 'hat' : pg.head.getObjectById(o.id) ? 'head' : o.parent === pg.body ? 'body' : o.parent.position.z < -0.5 ? 'foot' : Math.abs(o.parent.position.x) > 0.3 ? 'flipper' : 'gear';
      F.pieces(o.geometry).forEach((vs, k) => { let lo = Infinity, sum = 0; for (const i of vs) { const d = F.dist(K, v.fromBufferAttribute(o.geometry.attributes.position, i).applyMatrix4(m)); lo = Math.min(lo, d); sum += d; } const nm = `${kind}#${id}.${k}(${vs.length})`; out[nm] = [lo, sum / vs.length]; if (pts) { const a = []; for (const i of vs) { v.fromBufferAttribute(o.geometry.attributes.position, i).applyMatrix4(m); a.push(v.x, v.y, v.z); } pts.push([nm, a]); } });
    });
    return out;
  };
  // how near a piece is to anything else worn (what carries it: a lens on its frame, a clasp on its bag), metres
  const cloud = (list) => { const cell = 0.05, map = new Map(); for (const [k, pts] of list) for (let i = 0; i < pts.length; i += 3) { const c = `${Math.floor(pts[i] / cell)},${Math.floor(pts[i + 1] / cell)},${Math.floor(pts[i + 2] / cell)}`; if (!map.has(c)) map.set(c, []); map.get(c).push(pts[i], pts[i + 1], pts[i + 2], k); } return { cell, map }; };
  F.carried = (list, names) => { const { cell, map } = cloud(list), out = {}; for (const [k, pts] of list) { if (!names.includes(k)) continue; let bd = 1; for (let i = 0; i < pts.length; i += 3) { const x = Math.floor(pts[i] / cell), y = Math.floor(pts[i + 1] / cell), z = Math.floor(pts[i + 2] / cell); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) { const l = map.get(`${x + a},${y + b},${z + c}`); if (l) for (let j = 0; j < l.length; j += 4) if (l[j + 3] !== k) bd = Math.min(bd, Math.hypot(l[j] - pts[i], l[j + 1] - pts[i + 1], l[j + 2] - pts[i + 2])); } } out[k] = bd; } return out; };
  F.folk = (mod, id, pose, ph, pts = null) => {
    const tmp = new THREE.Vector3(), f = window.S.folkOf(mod).folk[id], q = f.poses[pose], K = F.skin(mod), inv = q.M.clone().invert(), v = new THREE.Vector3(), g = q.geo, s = f.h * q.M.getMaxScaleOnAxis(), A = g.morphAttributes.position, out = {}, P = g.attributes.position;
    F.pieces(g).forEach((vs, k) => { let lo = Infinity, sum = 0; for (const i of vs) { v.fromBufferAttribute(P, i); if (A) { v.x += A[0].getX(i) * Math.cos(ph) + A[1].getX(i) * Math.sin(ph); v.y += A[0].getY(i) * Math.cos(ph) + A[1].getY(i) * Math.sin(ph); v.z += A[0].getZ(i) * Math.cos(ph) + A[1].getZ(i) * Math.sin(ph); } v.applyMatrix4(inv); if (pts) { if (!pts.at(-1) || pts.at(-1)[0] !== k) pts.push([k, []]); pts.at(-1)[1].push(v.x, v.y, v.z); } const d = F.dist(K, v) * s; lo = Math.min(lo, d); sum += d; } const c = g.attributes.color, col = new THREE.Color().fromBufferAttribute(c, vs[0]).getHexString(); if (vs.length <= 200 && !A) for (let t = Math.min(...vs); t <= Math.max(...vs); t += 3) { v.set(0, 0, 0); for (let e = 0; e < 3; e++) v.add(tmp.fromBufferAttribute(P, t + e)); v.divideScalar(3).applyMatrix4(inv); lo = Math.min(lo, F.dist(K, v) * s); }   // (small pieces: the middles of their triangles too)
      const nm = `${k}:${col}(${vs.length})`; out[nm] = [lo, sum / vs.length]; if (pts) pts.at(-1)[0] = nm; });
    return out;
  };
};
