// a sheet over f(u, v, out), u and v in 0..1; normals by differences on f itself, so two sheets cut from one
// surface shade as one (the white front and the coloured back meet with no crease)
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _d = new THREE.Vector3(), _n = new THREE.Vector3();
const fromAxis = (p, u, v, n) => n.x * p.x + n.z * p.z < -1e-6;   // (a normal pointing in at the body's axis: turn it)
function sheet(nu, nv, f, inward = fromAxis) {
  const pos = [], nor = [], idx = [], e = 1e-3;
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const u = i / nu, v = j / nv;
    f(u, v, _a); pos.push(_a.x, _a.y, _a.z);
    f(Math.min(1, u + e), v, _b); f(Math.max(0, u - e), v, _c); _b.sub(_c);
    f(u, Math.min(1, v + e), _c); f(u, Math.max(0, v - e), _d); _c.sub(_d);
    _n.crossVectors(_b, _c);
    if (_n.lengthSq() < 1e-14) _n.set(0, _a.y > 0.5 ? 1 : -1, 0);
    _n.normalize();
    if (inward(_a, u, v, _n)) _n.negate();
    nor.push(_n.x, _n.y, _n.z);
  }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; idx.push(a, b, d, a, d, c); }
  // wind the faces to agree with the normals
  { let s = 0; for (let k = 0; k < idx.length; k += 3) { const i0 = idx[k] * 3, i1 = idx[k + 1] * 3, i2 = idx[k + 2] * 3;
    _a.set(pos[i1] - pos[i0], pos[i1 + 1] - pos[i0 + 1], pos[i1 + 2] - pos[i0 + 2]); _b.set(pos[i2] - pos[i0], pos[i2 + 1] - pos[i0 + 1], pos[i2 + 2] - pos[i0 + 2]);
    _c.crossVectors(_a, _b); s += _c.x * nor[i0] + _c.y * nor[i0 + 1] + _c.z * nor[i0 + 2]; }
  if (s < 0) for (let k = 0; k < idx.length; k += 3) { const t = idx[k + 1]; idx[k + 1] = idx[k + 2]; idx[k + 2] = t; } }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setIndex(idx);
  return g;
}
const ball = (seg = 6, rings = 4) => new THREE.SphereGeometry(1, seg, rings);
function tri(p0, p1, p2) {   // one flat triangle, seen from both sides
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([...p0, ...p1, ...p2, ...p0, ...p2, ...p1], 3));
  g.computeVertexNormals();
  return g;
}
