// every instance/mesh/collider/landmark: dump positions + floor under it, to diff between base and build
const V = require('./q.js'), fs = require('fs');
module.exports = async (page, h) => {
  await V.setup(page, h);
  const r = await page.evaluate(async () => {
    const W = await import('./js/world.js'), T = await import('./vendor/three.module.min.js'), d = window.__dive, w = d.world, o = { inst: [], col: [], shells: [], air: [], lm: [], floor: [], misc: {}, buried: 0 };
    const m = new T.Matrix4(), p = new T.Vector3(), box = new T.Box3(); let mi = 0;
    d.scene.updateMatrixWorld(true);
    d.scene.traverse((x) => { if (!x.isInstancedMesh) return; const id = mi++; x.geometry.boundingBox || x.geometry.computeBoundingBox(); for (let i = 0; i < x.count; i++) { x.getMatrixAt(i, m); m.premultiply(x.matrixWorld); p.setFromMatrixPosition(m); if (Math.hypot(m.elements[0], m.elements[1], m.elements[2]) < 1e-4) continue; box.copy(x.geometry.boundingBox).applyMatrix4(m); o.inst.push([id, x.name || x.geometry.type, i, p.x, p.y, p.z, W.floorY(p.x, p.z), box.min.y, box.max.y].map((k) => typeof k === 'number' ? +k.toFixed(3) : k)); } });
    for (const c of w.colliders || []) o.col.push([c.kind, c.x, c.y, c.z, c.r, W.floorY(c.x, c.z)].map((k) => typeof k === 'number' ? +k.toFixed(3) : k));
    for (const s of w.shells) o.shells.push([s.x ?? s.pos?.x, s.y ?? s.pos?.y, s.z ?? s.pos?.z].map((k) => +(+k).toFixed(3)).concat(+W.floorY(s.x ?? s.pos?.x, s.z ?? s.pos?.z).toFixed(3)));
    const seen = new Set(); const walk = (v, path) => { if (!v || typeof v !== 'object' || seen.has(v) || path.length > 90) return; seen.add(v); if (typeof v.x === 'number' && typeof v.z === 'number') { o.lm.push([path, +v.x.toFixed(2), +(v.y ?? 0).toFixed(2), +v.z.toFixed(2), +W.floorY(v.x, v.z).toFixed(2)]); } if (v.isObject3D || v.isBufferGeometry || v.isMaterial) return; for (const k of Object.keys(v)) walk(v[k], path + '.' + k); };
    walk(w.landmarks, 'L'); walk(w.airStops || d.airStops, 'air'); walk(w.snailSpots, 'snail');
    for (let x = -180; x <= 180; x += 2) for (let z = -180; z <= 180; z += 2) o.floor.push(+W.floorY(x, z).toFixed(3));
    const cb = window.__ch3.parts.cowboys; for (const [k, f] of Object.entries(cb.folk)) o.lm.push(['folk.' + k, +f.mesh.position.x.toFixed(2), +f.mesh.position.y.toFixed(2), +f.mesh.position.z.toFixed(2), +W.floorY(f.mesh.position.x, f.mesh.position.z).toFixed(2)]);
    return o;
  });
  fs.writeFileSync(__dirname + '/logs/dump-' + process.env.TAG + '.json', JSON.stringify(r)); console.log(r.inst.length, r.col.length, r.shells.length, r.lm.length);
};
