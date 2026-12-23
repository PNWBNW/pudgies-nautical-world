// Rosa's loop: what is under her stand-in stallion, all the way round
const { L } = require('./lib.js');
module.exports = async (page, h) => {
  await L.gotoWV(page, h, L.seedStep('grapes')); await L.dive(page);
  console.log(JSON.stringify(await page.evaluate(async () => {
    const T = await import('./vendor/three.module.min.js'), d = window.__dive, cb = window.__ch3.parts.cowboys, f = cb.folk.rosa, r = f.rider; d.scene.updateMatrixWorld(true);
    const skip = new Set(); d.scene.traverse((o) => { if (o === r.mount || o.isSkinnedMesh || o.isPoints || o.isSprite) skip.add(o); });
    const ms = []; d.world.group.traverse((o) => { if (o.isMesh && !skip.has(o) && !(o.material.transparent)) ms.push(o); }); d.scene.traverse((o) => { if (o.isMesh && !skip.has(o) && !ms.includes(o) && /life|chunk|deco/i.test(o.name + (o.parent?.name || ''))) ms.push(o); });
    r.mount.geometry.computeBoundingBox(); const bb = r.mount.geometry.boundingBox, low = bb.min.y * r.mount.scale.y - 1.3;
    const rc = new T.Raycaster(), D = new T.Vector3(0, -1, 0), o = new T.Vector3(); const out = [];
    for (let i = 0; i < r.n; i += 2) { const x = r.px[i], z = r.pz[i], bot = r.py[i] + low; let top = -99, nm = ''; const dx = r.px[(i + 1) % r.n] - x, dz = r.pz[(i + 1) % r.n] - z, l = Math.hypot(dx, dz) || 1;
      for (const a of [-0.8, -0.4, 0, 0.4, 0.8]) for (const b of [-0.25, 0, 0.25]) { rc.set(o.set(x + dx / l * a - dz / l * b, -0.05, z + dz / l * a + dx / l * b), D); const q = rc.intersectObjects(ms, false)[0]; if (q && q.point.y > top) { top = q.point.y; nm = [q.object.name || q.object.parent?.name || q.object.uuid.slice(0, 4), q.object.isInstancedMesh ? 'inst' + q.object.count : 'mesh', q.object.geometry.index ? q.object.geometry.index.count / 3 : 0, q.object.material.type].join(' '); } }
      const fl = -d.world.floorDepth(x, z); out.push({ i, x: +x.toFixed(1), z: +z.toFixed(1), seat: +r.py[i].toFixed(2), bot: +bot.toFixed(2), floor: +fl.toFixed(2), top: +top.toFixed(2), clr: +(bot - top).toFixed(2), nm }); }
    out.sort((a, b) => a.clr - b.clr); const pb = window.__ch3.parts.cowboys.folk.rosa; return { low, h: pb.h, own: (() => { const q = pb.near || pb.mesh, m = q.isMesh ? q : pb.mesh; m.updateMatrixWorld(true); const b = new T.Box3().setFromObject(m); return { top: b.max.y, bottom: b.min.y, my: r.mount.position.y, seatNow: r.mount.position.y + 1.3 }; })(), spots: Object.values(window.__ch3.parts.cowboys.folk).filter((q) => !q.rider).map((q) => { let m = 99; for (let i = 0; i < r.n; i++) m = Math.min(m, Math.hypot(r.px[i] - q.pos.x, r.pz[i] - q.pos.z)); return [q.id, +m.toFixed(1)]; }).filter((q) => q[1] < 8), near: d.world.colliders.filter((c) => Math.hypot(c.x - 3, c.z - 61.8) < 4).slice(0, 5), meshes: ms.length, worst: out.slice(0, 14), under02: out.filter((q) => q.clr < 0.2).length, of: out.length, seat: [Math.min(...r.py), Math.max(...r.py)] };
  }), null, 0).replace(/\},/g, '},\n'));
};
