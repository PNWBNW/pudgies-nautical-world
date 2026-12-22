// ---------- a plain tide stallion for the riders, until js/stallion.js is here (unit: one stallion tall, facing +z) ----------
function mountGeo(coat, pale) {
  const pts = [[0.02, 0.13], [-0.07, 0.04], [0.03, 0.0], [0.09, 0.08], [0.02, 0.2], [-0.04, 0.34], [0.0, 0.5], [0.07, 0.66], [0.02, 0.8], [0.05, 0.9], [0.2, 0.89], [0.36, 0.82]].map(([z, y]) => new THREE.Vector3(0, y, z));
  const curve = new THREE.CatmullRomCurve3(pts);
  const rad = (u) => (u < 0.3 ? lerp(0.022, 0.07, u / 0.3) : u < 0.55 ? lerp(0.07, 0.135, (u - 0.3) / 0.25) : u < 0.74 ? lerp(0.135, 0.085, (u - 0.55) / 0.19) : u < 0.86 ? lerp(0.085, 0.1, (u - 0.74) / 0.12) : lerp(0.1, 0.03, (u - 0.86) / 0.14));
  const c = new THREE.Vector3(), t = new THREE.Vector3(), n = new THREE.Vector3(), X = new THREE.Vector3(1, 0, 0);
  const body = sheet(20, 8, (u, w, out) => {
    curve.getPoint(u, c); curve.getTangent(u, t); n.crossVectors(t, X).normalize();
    const r = rad(u), a = w * TAU;
    out.copy(c).addScaledVector(X, Math.cos(a) * r * 0.8).addScaledVector(n, Math.sin(a) * r);
  }, (p, u, w, nn) => { curve.getPoint(u, c); return nn.x * (p.x - c.x) + nn.y * (p.y - c.y) + nn.z * (p.z - c.z) < 0; });   // (normals: outward from the spine)
  const parts = [{ geo: body, color: coat }];
  // the crest fin like a mane, the fluttering fin on the back, a pale belly plate, eyes
  parts.push({ geo: tri([0, 0.97, 0.06], [0, 0.93, -0.12], [0, 0.72, -0.07]), color: pale });
  parts.push({ geo: tri([0, 0.97, 0.06], [0, 1.02, -0.04], [0, 0.93, -0.12]), color: pale });
  parts.push({ geo: tri([0, 0.6, -0.1], [0, 0.5, -0.27], [0, 0.38, -0.14]), color: pale });
  for (const s of [-1, 1]) parts.push({ geo: ball(5, 3), pos: [0.07 * s, 0.9, 0.1], scale: [0.018, 0.026, 0.026], color: '#10131f' });
  const g = mergeColored(parts);
  g.setAttribute('pgLift', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count).fill(0.2), 1));
  g.userData.triangles = g.attributes.position.count / 3;
  return g;
}
const SEAT = { y: 0.52, z: -0.24 };   // where a rider sits: on its back, behind the neck (in stallion units)
const MOUNT_H = 2.5;                  // about a penguin and a half tall

