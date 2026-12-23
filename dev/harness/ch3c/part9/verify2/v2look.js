// verify2 stills (DPR 1, the game's own camera unless said): each snail as you hold still beside it (the play view), a
// close look at each (camera set), Old Wanderer and her babies, the slugs on corral #2's posts, and the user's note:
// Hollis, Pip and Tumble from 1.5 m deep on four sides (their spot off the porch, and on mending day), water under the
// feet. Also measures each one's lowest point over the sea floor.
const L = require('./v2lib.js');
const MOB = process.argv.includes('--mobile');
const SH = __dirname + '/shots/' + (MOB ? 'm-' : '') + 'look-';
module.exports = async (page, h) => {
  const { check } = L;
  if (!MOB) await page.setViewportSize({ width: 960, height: 540 });
  const step = process.env.STEP || 'done';
  await L.gotoWV(page, h, L.seedV(step, step === 'done' ? { done: true, derbyWon: true, talked: ['hollis'] } : { talked: ['hollis'] }));
  await L.dive(page, 'snorkel'); await L.v2(page);
  await page.evaluate(() => { window.__ch3.parts.snails.TUNE.HOLD = 1e9; });
  if (!process.env.FOLKONLY) {
    const ids = await page.evaluate(() => window.__ch3.parts.snails.spots.map((s) => s.id));
    for (const id of ids) {
      // play view: still beside it, facing it
      await page.evaluate((id) => { const B = window.__b, d = window.__dive, P = d.P, sn = window.__ch3.parts.snails, a = B.spotFor(id), c = sn.centre(id); const bx = a.x + (a.x - c.x) * 1.6, bz = a.z + (a.z - c.z) * 1.6; for (let i = 0; i < 30; i++) { P.pos.set(bx, a.y, bz); P.vel.set(0, 0, 0); P.yaw = Math.atan2(c.x - bx, c.z - bz); P.pitch = Math.atan2(c.y - a.y, Math.hypot(c.x - bx, c.z - bz)); d.step(1 / 30); } }, id);
      await page.waitForTimeout(250);
      await page.screenshot({ path: SH + 'play-' + id + '.png' });
      // close: the camera 0.7 m off its face, from the head's side
      await page.evaluate((id) => { const d = window.__dive, sn = window.__ch3.parts.snails, s = sn.spots.find((o) => o.id === id), c = sn.centre(id), k = id === 's8' ? 1.8 : 0.6;
        const cx = c.x + s.up.x * k * 0.7 + s.dir.x * k * 0.7, cy = Math.min(-0.2, c.y + s.up.y * k * 0.7 + s.dir.y * k * 0.7 + 0.1), cz = c.z + s.up.z * k * 0.7 + s.dir.z * k * 0.7;
        d.G.paused = true; d.penguin.root.visible = false; d.camera.position.set(cx, cy, cz); d.camera.lookAt(c.x, c.y, c.z); d.camera.updateMatrixWorld(); }, id);
      await page.waitForTimeout(250);
      await page.screenshot({ path: SH + 'close-' + id + '.png' });
      await page.evaluate(() => { const d = window.__dive; d.G.paused = false; d.penguin.root.visible = true; });
    }
    // slugs on corral #2 (by Saddle Key), play view at 1 m deep
    await page.evaluate(() => { const d = window.__dive, P = d.P, sn = window.__ch3.parts.snails, q = sn.slugSpots.filter((o) => o.cr.x > 0 && o.cr.z > 0)[0]; const x = q.x + q.out.x * 3.2, z = q.z + q.out.z * 3.2; for (let i = 0; i < 30; i++) { P.pos.set(x, -1.0, z); P.vel.set(0, 0, 0); P.yaw = Math.atan2(q.x - x, q.z - z); P.pitch = -0.3; d.step(1 / 30); } });
    await page.waitForTimeout(250);
    await page.screenshot({ path: SH + 'slugs.png' });
  }
  // the folk, from 1.5 m deep, 6.5 m off, on four sides
  const folk = ['hollis', 'pip', 'tumble'];
  const meas = await page.evaluate((folk) => { const c = window.__ch3, d = window.__dive, B = window.__b; B.wait(1, 0); return folk.map((id) => { const f = c.parts.cowboys.folk[id]; const bb = new (d.P.pos.constructor)(); f.mesh.updateMatrixWorld(true); let lo = 1e9; f.mesh.traverse((o) => { if (o.isMesh && o.geometry) { o.geometry.computeBoundingBox(); const p = o.geometry.attributes.position; const v = bb; for (let i = 0; i < p.count; i += 3) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); lo = Math.min(lo, v.y); } } }); return { id, x: +f.pos.x.toFixed(1), y: +f.pos.y.toFixed(2), z: +f.pos.z.toFixed(1), low: +lo.toFixed(2), floor: +(-d.world.floorDepth(f.pos.x, f.pos.z)).toFixed(2) }; }); }, folk);
  console.log('folk', JSON.stringify(meas));
  check(`(${step}) each of Hollis, Pip, Tumble: body top at the water (|y| < 0.6) and at least 1.5 m of water under the lowest point`, meas.every((m) => Math.abs(m.y) < 0.6 && m.low - m.floor >= 1.5), JSON.stringify(meas.map((m) => [m.id, +(m.low - m.floor).toFixed(2)])));
  const cx = meas.reduce((a, m) => a + m.x, 0) / 3, cz = meas.reduce((a, m) => a + m.z, 0) / 3;
  for (const [nm, ax, az] of [['south', 0, -1], ['north', 0, 1], ['east', 1, 0], ['west', -1, 0]]) {
    const r = await page.evaluate(([cx, cz, ax, az]) => { const d = window.__dive, P = d.P, x = cx + ax * 6.5, z = cz + az * 6.5; const fl = -d.world.floorDepth(x, z); const y = Math.max(-1.5, fl + 0.6); for (let i = 0; i < 40; i++) { P.pos.set(x, y, z); P.vel.set(0, 0, 0); P.yaw = Math.atan2(cx - x, cz - z); P.pitch = 0.12; d.step(1 / 30); } return { y, fl: +fl.toFixed(2), solid: d.world.solidDist(P.pos) }; }, [cx, cz, ax, az]);
    await page.waitForTimeout(250);
    await page.screenshot({ path: SH + 'folk-' + step + '-' + nm + '.png' });
    console.log('folk view', nm, JSON.stringify(r));
  }
  L.summary(h);
};
