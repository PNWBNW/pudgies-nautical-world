// the riders out training on their own stallions: a picture beside each, from under water and from the top; how low the stallion reaches; frame cost
const { L, snap } = require('./lib.js');
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 }); await L.gotoWV(page, h, L.seedStep('grapes', { talked: ['hello', 'hattie', 'dusty'] })); await L.dive(page);
  for (const id of ['sunny', 'rosa', 'abe']) for (const [n, up, dist] of [['near', -1.7, 4.5], ['top', -0.05, 5], ['far', -1.8, 30]]) {
    const r = await page.evaluate(([id, up, dist]) => { const d = window.__dive, P = d.P, cb = window.__ch3.parts.cowboys, f = cb.folk[id]; d.G.paused = false; d.input.state.enabled = false;
      for (let i = 0; i < 90; i++) { const a = f.yaw + 1.2; P.pos.set(f.pos.x + Math.sin(a) * dist, up, f.pos.z + Math.cos(a) * dist); P.vel.set(0, 0, 0); P.yaw = a + Math.PI; P.pitch = 0; P.air = 30; d.step(1 / 30); }
      const V = P.pos.constructor, real = f.rider.real, o = { real: !!real, rv: real?.visible, mv: f.rider.mount.visible }; if (real?.visible) { const s = new V(); real.s.seatAnchor.getWorldPosition(s); o.off = +s.distanceTo(f.mesh.position).toFixed(3); let lo = 99, hi = -99; const v = new V(); real.group.traverse((m) => { if (!m.isMesh) return; const q = m.geometry.attributes.position, n = Math.min(q.count, 9000); for (let i = 0; i < n; i += 2) { v.fromBufferAttribute(q, i); if (m.isSkinnedMesh) m.applyBoneTransform(i, v); v.applyMatrix4(m.matrixWorld); if (v.y < lo) lo = v.y; if (v.y > hi) hi = v.y; } }); o.below = +(f.mesh.position.y - lo).toFixed(2); o.lo = +lo.toFixed(2); o.floor = +(-d.world.floorDepth(f.pos.x, f.pos.z)).toFixed(2); }
      const c = d.camera; const a = f.yaw + 1.2; c.position.set(f.pos.x + Math.sin(a) * dist, up - 0.15, f.pos.z + Math.cos(a) * dist); c.lookAt(f.pos.x, f.pos.y - 0.2, f.pos.z); c.updateMatrixWorld(); d.penguin.root.visible = false; d.G.paused = true; d.renderer.render(d.scene, c); o.tris = d.renderer.info.render.triangles; o.calls = d.renderer.info.render.calls; return o; }, [id, up, dist]);
    console.log(id, n, JSON.stringify(r)); await page.waitForTimeout(500); await snap(page, `mount-${id}-${n}`);
  }
};
