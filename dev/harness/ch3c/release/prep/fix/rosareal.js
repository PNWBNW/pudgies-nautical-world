// Rosa on her own stallion, all round her loop, seen by a swimmer 20 m off: the lowest point of the stallion against the ground and everything drawn on it
const { L } = require('./lib.js');
module.exports = async (page, h) => {
  await L.gotoWV(page, h, L.seedStep('grapes', { talked: ['hello', 'hattie', 'dusty'] })); await L.dive(page);
  const o = await page.evaluate(async () => {
    const T = await import('./vendor/three.module.min.js'), d = window.__dive, P = d.P, cb = window.__ch3.parts.cowboys, f = cb.folk.rosa, r = f.rider;
    const ms = []; d.world.group.traverse((q) => { if (q.isMesh && !q.material.transparent) ms.push(q); }); d.scene.traverse((q) => { if (q.isMesh && !q.isSkinnedMesh && !ms.includes(q) && /life|chunk|deco/i.test(q.name + (q.parent?.name || ''))) ms.push(q); });
    const rc = new T.Raycaster(), D = new T.Vector3(0, -1, 0), v = new T.Vector3(), out = []; let hat = -99, big = 0;
    for (let k = 0; k < 230; k++) {
      for (let i = 0; i < 8; i++) { P.pos.set(f.pos.x * 0 + 2, -2.2, 40); const a = Math.atan2(f.pos.x, f.pos.z - 40); P.pos.set(f.pos.x + Math.sin(a) * 18, -2.4, f.pos.z + Math.cos(a) * 18); P.vel.set(0, 0, 0); P.air = 30; d.step(1 / 30); }
      if (!r.real.visible) continue; r.real.group.updateMatrixWorld(true);
      let c = 99, at = null; const pts = [];
      r.real.group.traverse((m) => { if (!m.isMesh) return; const q = m.geometry.attributes.position; for (let i = 0; i < q.count; i += 9) { v.fromBufferAttribute(q, i); if (m.isSkinnedMesh) m.applyBoneTransform(i, v); v.applyMatrix4(m.matrixWorld); if (v.y < f.pos.y - 0.9) pts.push(v.clone()); big = Math.max(big, f.pos.y - v.y); } });
      for (let i = 0; i < pts.length; i += 3) { rc.set(v.set(pts[i].x, -0.05, pts[i].z), D); const q = rc.intersectObjects(ms, false)[0]; const g = Math.max(q ? q.point.y : -99, -d.world.floorDepth(pts[i].x, pts[i].z)); if (pts[i].y - g < c) { c = pts[i].y - g; at = [f.pos.x, f.pos.z, f.pos.y].map((n) => +n.toFixed(1)); } }
      out.push([+c.toFixed(2), at]);
    }
    out.sort((a, b) => a[0] - b[0]); return { n: out.length, worst: out.slice(0, 8), deepest: +big.toFixed(2) }; });
  console.log(JSON.stringify(o)); L.check('Rosa\'s stallion is clear of the seabed and what stands on it all the way round', o.n > 100 && o.worst[0][0] > 0.05, JSON.stringify(o.worst[0])); L.summary(h);
};
