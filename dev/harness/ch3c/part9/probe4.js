const L = require('./lib.js');
module.exports = async (page, h) => {
  await L.gotoWV(page, h, L.seed9({}));
  await L.dive(page, 'snorkel');
  const o = await page.evaluate(async () => {
    const THREE = await import(new URL('vendor/three.module.min.js', location.href).href);
    const d = window.__dive, w = d.world, cr = w.landmarks.corrals[1];
    const rc = new THREE.Raycaster(); const out = [];
    const objs = []; d.scene.traverse((o) => { if (o.isMesh && o.visible !== false) objs.push(o); });
    for (const a of [0.3, 1.2, 2.0, 4.0, 5.2]) {
      const fy = -w.floorDepth(cr.x + Math.cos(a) * (cr.r + 5), cr.z + Math.sin(a) * (cr.r + 5));
      const o = new THREE.Vector3(cr.x + Math.cos(a) * (cr.r + 5), fy + 1.0, cr.z + Math.sin(a) * (cr.r + 5));
      rc.set(o, new THREE.Vector3(-Math.cos(a), 0, -Math.sin(a))); rc.far = 8;
      const hits = rc.intersectObjects(objs, false).slice(0, 3).map((h) => [h.object.name || h.object.type, +h.distance.toFixed(2), h.instanceId]);
      out.push([a, hits]);
    }
    return { n: objs.length, out };
  });
  console.log(JSON.stringify(o));
};
