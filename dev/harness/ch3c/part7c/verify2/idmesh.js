const L = require('../../part7/lib.js');
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await L.gotoWV(page, h, L.seedStep('grapes', { talked: ['hello', 'hattie', 'dusty'] }));
  await L.dive(page, 'snorkel');
  await page.waitForFunction(() => window.__ch3 && window.__ch3.parts && window.__ch3.parts.cowboys, null, { timeout: 60000 });
  await L.setup(page);
  await page.evaluate(async () => { window.__THREE = await import('/vendor/three.module.min.js'); });
  console.log(JSON.stringify(await page.evaluate(() => { const T = window.__THREE, d = window.__dive, P = d.P, c3 = window.__ch3, w = d.world, V = window.__b.V;
    for (let i = 0; i < 60; i++) { P.pos.set(6, -0.5, 58); P.vel.set(0, 0, 0); d.step(1 / 30); }
    const rc = new T.Raycaster(new V(2.95, -1.6, 62.17), new V(0, -1, 0)); rc.far = 3; rc.camera = d.camera;
    const hits = rc.intersectObjects(c3.C.scene.children.filter((o) => !o.isSprite), true).filter((h) => h.object.isMesh && !h.object.isSprite).slice(0, 8).map((h) => { const o = h.object, chain = []; for (let q = o; q; q = q.parent) chain.push((q.name || q.type) + (q.visible ? '' : '(hidden)')); return { d: h.distance.toFixed(2), n: o.geometry.attributes.position.count, chain: chain.join('<'), mat: o.material.type, vc: !!o.material.vertexColors, ud: JSON.stringify(o.userData).slice(0, 80), inst: o.isInstancedMesh ? o.count : 0 }; });
    return { floorY: -w.floorDepth(2.95, 62.17), solid: w.isSolid(new V(2.95, -1.85, 62.17)), sdist: w.solidDist(new V(2.95, -1.85, 62.17)), hits, corrals: c3.C.L.corrals.map((k) => [k.id, k.x, k.z, k.r]) }; })));
};
