// Rosa's loop: what is under her stand-in stallion, all the way round
const { L } = require('./lib.js');
module.exports = async (page, h) => {
  await L.gotoWV(page, h, L.seedStep('grapes')); await L.dive(page);
  require('fs').writeFileSync(__dirname + '/rosa.json', JSON.stringify(await page.evaluate(async () => {
    const T = await import('./vendor/three.module.min.js'), d = window.__dive, cb = window.__ch3.parts.cowboys, f = cb.folk.rosa, r = f.rider; d.scene.updateMatrixWorld(true);
    const skip = new Set(); d.scene.traverse((o) => { if (o === r.mount || o.isSkinnedMesh || o.isPoints || o.isSprite) skip.add(o); });
    const ms = []; d.world.group.traverse((o) => { if (o.isMesh && !skip.has(o) && !(o.material.transparent)) ms.push(o); }); d.scene.traverse((o) => { if (o.isMesh && !skip.has(o) && !ms.includes(o) && /life|chunk|deco/i.test(o.name + (o.parent?.name || ''))) ms.push(o); });
    r.mount.geometry.computeBoundingBox(); const bb = r.mount.geometry.boundingBox, low = bb.min.y * r.mount.scale.y - 1.3;
    const rc = new T.Raycaster(), D = new T.Vector3(0, -1, 0), o = new T.Vector3(); const rows = [];
    for (let z = 10; z <= 72; z += 0.5) { const row = []; for (let x = -30; x <= 36; x += 0.5) { rc.set(o.set(x, -0.05, z), D); const q = rc.intersectObjects(ms, false)[0]; const fl = -d.world.floorDepth(x, z); row.push([+fl.toFixed(2), +(Math.max(fl, q ? q.point.y : fl)).toFixed(2)]); } rows.push(row); }
    return { rows, probe: f.pr || null, pts: Array.from(r.px).map((x, i) => [x, r.pz[i], r.py[i]]) };
  }), null, 0).replace(/\},/g, '},\n'));
};
