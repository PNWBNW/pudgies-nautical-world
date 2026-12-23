const fs = require('fs');
module.exports = async (page, h) => {
  const S = JSON.parse(fs.readFileSync(__dirname + '/gfx-world/spots.json'));
  await page.goto(h.url); await page.waitForTimeout(1000); await page.click('#start'); await page.waitForTimeout(800);
  const r = await page.evaluate(async (c) => { const THREE = await import('/vendor/three.module.min.js'); const d = window.__dive; d.P.pos.set(c[0], c[1] + 2.2, c[2] - 6); d.P.yaw = 0; d.P.pitch = -0.25; for (let i = 0; i < 90; i++) { d.P.pos.set(c[0], c[1] + 2.2, c[2] - 6); d.P.yaw = 0; d.P.pitch = -0.25; d.step(1 / 60); }
    const cam = d.camera; cam.updateMatrixWorld(); const f = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    const out = {}; let tot = 0; d.world.group.parent.traverse(o => { if (!o.isMesh) return; let v = true; for (let p = o; p; p = p.parent) if (!p.visible) v = false; if (!v) return; if (o.frustumCulled && !f.intersectsObject(o)) return; const g = o.geometry, n = (g.index ? g.index.count : g.attributes.position.count) / 3; const t = n * (o.isInstancedMesh ? o.count : 1); tot += t; const k = Math.round(n) + (o.isInstancedMesh ? 'i' : '') + (o.parent === d.world.group ? 'W' : ''); out[k] = out[k] || [0, 0, 0]; out[k][0] += Math.round(t); out[k][1]++; out[k][2] += o.isInstancedMesh ? o.count : 1; }); return { tot: Math.round(tot), top: Object.entries(out).sort((a, b) => b[1][0] - a[1][0]).slice(0, 22) }; }, S.coral);
  console.log(r.tot); for (const [k, v] of r.top) console.log(k, 'tris', v[0], 'meshes', v[1], 'inst', v[2]);
};
