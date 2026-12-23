// Sunny, Rosa and Abe over whole laps: which mount shows, never both or none near; the saddle under them; their stallion against the seabed; what a race does to it and after
const { L, snap } = require('./lib.js');
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 }); await L.gotoWV(page, h, L.seedStep('grapes', { talked: ['hello', 'hattie', 'dusty'] })); await L.dive(page, 'snorkel'); await L.setup(page);
  for (const id of ['sunny', 'rosa', 'abe']) {
    const r = await page.evaluate((id) => { const d = window.__dive, P = d.P, c = window.__ch3, f = c.parts.cowboys.folk[id], V = P.pos.constructor, s = new V(), v = new V(); let n = 0, both = 0, none = 0, off = 0, real = 0, gap = 99, far = 0; d.input.state.enabled = false;
      for (let i = 0; i < 2400; i++) { const a = f.yaw + 1.3, D = i % 600 < 450 ? 9 : 60; P.pos.set(f.pos.x + Math.sin(a) * D, -1.5, f.pos.z + Math.cos(a) * D); P.vel.set(0, 0, 0); P.yaw = a + Math.PI; P.pitch = 0; P.air = 30; d.step(1 / 30); if (!f.mesh.visible) continue; n++;
        const rh = f.rider.real, rv = !!rh?.visible, mv = f.rider.mount.visible; if (rv && mv) both++; if (!rv && !mv) none++; if (rv) { real++; rh.s.seatAnchor.getWorldPosition(s); off = Math.max(off, s.distanceTo(f.mesh.position)); if (i % 30 === 0) { rh.group.traverse((m) => { if (!m.isMesh) return; const q = m.geometry.attributes.position; for (let k = 0; k < q.count; k += 7) { v.fromBufferAttribute(q, k); if (m.isSkinnedMesh) m.applyBoneTransform(k, v); v.applyMatrix4(m.matrixWorld); gap = Math.min(gap, v.y + d.world.floorDepth(v.x, v.z)); } }); } } else if (mv) far++; }
      return { n, real, far, both, none, off: +off.toFixed(3), gap: +gap.toFixed(2) }; }, id);
    L.check(id + ': one mount at a time, saddle under, clear of the floor', !r.both && !r.none && r.real > 200 && r.off < 0.1 && r.gap > 0, JSON.stringify(r));
    await page.evaluate((id) => { const d = window.__dive, P = d.P, f = window.__ch3.parts.cowboys.folk[id]; for (let i = 0; i < 30; i++) { const a = f.yaw + 1.2; P.pos.set(f.pos.x + Math.sin(a) * 5, -1, f.pos.z + Math.cos(a) * 5); P.vel.set(0, 0, 0); d.step(1 / 30); }
      const c = d.camera, a = f.yaw + 1.2; c.position.set(f.pos.x + Math.sin(a) * 4.6, id === 'rosa' ? f.pos.y + 0.6 : -0.9, f.pos.z + Math.cos(a) * 4.6); c.lookAt(f.pos.x, f.pos.y - 0.2, f.pos.z); c.updateMatrixWorld(); d.penguin.root.visible = false; d.G.paused = true; }, id); await page.waitForTimeout(400); await snap(page, 'rider-' + id); await page.evaluate(() => { window.__dive.G.paused = false; });
  }
  await page.evaluate(() => { window.__dive.input.state.enabled = true; });
  await L.gotoWV(page, h, L.seed8()); await L.dive(page, 'snorkel'); await L.setup(page);
  // a race: all six on a stallion that shows, all the way; then home
  await L.toLine(page); await page.evaluate(L.rbInPage); const q = await page.evaluate(() => { const D = window.__ch3.parts.derby, rb = window.__rb; D.startNow(); rb.start({ help: true }); let bad = 0, n = 0; for (let k = 0; k < 60; k++) { rb.ticks(15); for (const r of D.riders) { if (!r.h) continue; n++; const me = window.__dive.camera.position.distanceTo(r.h.pos) < 40; if (me && !r.h.visible) bad++; } } rb.stop(); return { bad, n, st: D.stateName }; }); L.check('in the race nobody near is without a stallion', !q.bad && q.n > 100, JSON.stringify(q)); await snap(page, 'rider-race');
  L.summary(h);
};
