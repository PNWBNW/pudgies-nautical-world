// Item 5: does the race camera ever draw coral or fish beyond 70 m? Each half second of a whole race: how far off the sea floor is at the
// furthest corner of the view, the fish drawn beyond 70 m, and the reef's far-copy squares in the frustum wholly beyond 70 m (with their triangles).
const V = require('../ch3c/part8/verify3/v3lib.js');
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await V.L.gotoWV(page, h, V.L.seed8()); await V.L.dive(page, 'snorkel'); await V.setup(page);
  await V.atLine(page, 1); await V.tapB(page);
  const r = await page.evaluate(async () => {
    const T = await import('./vendor/three.module.min.js'), W = window.__v3, D = window.__ch3.parts.derby, d = window.__dive, cam = d.camera, C = window.__ch3.C;
    const fr = new T.Frustum(), m = new T.Matrix4(), v = new T.Vector3(), mm = new T.Matrix4(); let far = 0, n = 0, fish = 0, fishAll = 0, sq = 0, sqTri = 0, maxFish = 0, maxSqTri = 0, frames = 0;
    W.on = true; W.my = 1; for (let i = 0; i < 300 && D.stateName !== 'race'; i++) W.tick();
    const meshes = []; C.scene.traverse((o) => { if (o.isMesh && !o.isInstancedMesh && o.material?.customProgramCacheKey && String(o.material.customProgramCacheKey()).startsWith('flora')) meshes.push(o); });
    while (!D.me.done && n++ < 200 * 30) {
      const T0 = D.posAt(D.me.s + 6, 0), h = window.__ch3.parts.ride.h, a = Math.atan2(T0.x - h.pos.x, T0.z - h.pos.z) - window.__ch3.parts.ride.yaw; W.mx = Math.max(-1, Math.min(1, -Math.atan2(Math.sin(a), Math.cos(a)) * 4)); W.my = 1; W.tick();
      if (n % 15 || D.stateName !== 'race') continue; frames++;
      cam.updateMatrixWorld(); m.copy(cam.matrixWorld).invert().premultiply(cam.projectionMatrix); fr.setFromProjectionMatrix(m);
      for (const [x, y] of [[-1, 1], [1, 1]]) { v.set(x, y, 0.5).unproject(cam).sub(cam.position).normalize(); far = Math.max(far, v.y < -0.01 ? (cam.position.y + 5) / -v.y : 1e4); }
      let f70 = 0; for (const md of d.fish.meshes) for (let i = 0; i < md.mesh.count; i++) { md.mesh.getMatrixAt(i, mm); v.setFromMatrixPosition(mm); fishAll++; if (v.distanceTo(cam.position) > 70) f70++; } fish += f70; maxFish = Math.max(maxFish, f70);
      let tri = 0; for (const o of meshes) { const g = o.geometry; g.boundingSphere || g.computeBoundingSphere(); const s = g.boundingSphere.clone().applyMatrix4(o.matrixWorld); if (o.visible && fr.intersectsSphere(s) && s.center.distanceTo(cam.position) - s.radius > 70) { sq++; tri += g.index.count / 3; } } sqTri += tri; maxSqTri = Math.max(maxSqTri, tri);
    }
    W.on = false; return { frames, furthestFloorInView: +far.toFixed(1), reefSquares: meshes.length, fishDrawn: fishAll / frames, fishBeyond70PerFrame: fish / frames, maxFish, squaresBeyond70PerFrame: sq / frames, maxTrisBeyond70: maxSqTri, place: D.me.place, camY: cam.position.y };
  });
  console.log(JSON.stringify(r)); V.summary(h);
};
