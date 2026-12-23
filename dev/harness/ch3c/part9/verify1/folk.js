// The user's note: penguins must swim, at the top when you talk with them. Hollis, Pip, Tumble (and Ma Hattie) from
// under the water and at the top, the game's own camera; how far each body's lowest point is above the sand; the slugs.
const L = require('./lib.js');
module.exports = async (page, h) => {
  const { check } = L;
  await page.setViewportSize({ width: 844, height: 390 });
  await L.gotoWV(page, h, L.seedV('derby', { talked: ['hello', 'hattie', 'dusty', 'hollis', 'rope', 'supper'], mended: 5 }));
  await L.dive(page, 'snorkel'); await L.setup(page);
  await page.evaluate(() => window.__b.wait(2, 0));
  const folk = await page.evaluate(() => {
    const out = {}, cb = window.__ch3.parts.cowboys, W = window.__dive.world;
    for (const id of ['hollis', 'pip', 'tumble', 'hattie']) {
      const f = cb.folk[id]; if (!f) continue;
      f.mesh.updateWorldMatrix(true, true);
      let minY = Infinity; const v = new f.pos.constructor();
      f.mesh.traverse((o) => { if (o.isMesh && o.geometry?.attributes?.position && o.visible) { const a = o.geometry.attributes.position; for (let i = 0; i < a.count; i += 3) { v.fromBufferAttribute(a, i).applyMatrix4(o.matrixWorld); if (v.y < minY) minY = v.y; } } });
      const floor = -W.floorDepth(f.pos.x, f.pos.z);
      out[id] = { pos: f.pos.toArray().map((x) => +x.toFixed(2)), minY: +minY.toFixed(2), floor: +floor.toFixed(2), clear: +(minY - floor).toFixed(2), kind: f.kind, on: f.on };
    }
    return out;
  });
  console.log(JSON.stringify(folk));
  for (const id of ['hollis', 'pip', 'tumble']) check(`${id}: open water under the feet (>= 1.5 m)`, folk[id] && folk[id].clear >= 1.5, JSON.stringify(folk[id]));
  check('Ma Hattie: open water under her (>= 1.5 m)', folk.hattie && folk.hattie.clear >= 1.5, JSON.stringify(folk.hattie));
  const H = folk.hollis.pos;
  // under the water, 2 m down, 5 m south, looking at them; then at the top, 4 m off
  await page.evaluate((H) => { const d = window.__dive, P = d.P, B = window.__b; for (let i = 0; i < 40; i++) { P.pos.set(H[0] - 2, -2.0, H[2] - 6); P.vel.set(0, 0, 0); P.yaw = Math.atan2(2, 6); P.pitch = 0.25; B.tick(); } }, H);
  await page.screenshot({ path: __dirname + '/shots/folk-under.png' });
  await page.evaluate((H) => { const d = window.__dive, P = d.P, B = window.__b; for (let i = 0; i < 40; i++) { P.pos.set(H[0] + 6, -1.2, H[2] + 1); P.vel.set(0, 0, 0); P.yaw = Math.atan2(-6, -1); P.pitch = 0.1; B.tick(); } }, H);
  await page.screenshot({ path: __dirname + '/shots/folk-side.png' });
  await page.evaluate((H) => { const d = window.__dive, P = d.P, B = window.__b; for (let i = 0; i < 6; i++) { P.pos.set(H[0], -2.2, H[2] - 5); P.vel.set(0, 0, 0); B.tick(); } B.swim({ x: H[0], y: -0.2, z: H[2] - 4.5 }, 1, 0.4, 10); P.yaw = 0; B.wait(1, 0); }, H);
  await page.screenshot({ path: __dirname + '/shots/folk-top.png' });
  // slugs: corral #1 post, 1.5 m off, under the water
  const sl = await page.evaluate(() => { const S = window.__ch3.parts.snails; const s = S.slugSpots[1]; return { x: s.x, y: s.y, z: s.z, out: s.out.toArray() }; });
  await page.evaluate((s) => { const d = window.__dive, P = d.P, B = window.__b; const x = s.x + s.out[0] * 1.6, z = s.z + s.out[2] * 1.6; for (let i = 0; i < 40; i++) { P.pos.set(x, Math.min(-0.6, s.y + 0.3), z); P.vel.set(0, 0, 0); P.yaw = Math.atan2(s.x - x, s.z - z); P.pitch = -0.15; B.tick(); } }, sl);
  await page.screenshot({ path: __dirname + '/shots/slug-play.png' });
  await page.evaluate((s) => { const d = window.__dive; d.G.paused = true; d.penguin.root.visible = false; d.camera.position.set(s.x + s.out[0] * 0.7, s.y + 0.15, s.z + s.out[2] * 0.7); d.camera.lookAt(s.x, s.y, s.z); d.camera.updateMatrixWorld(); }, sl);
  await page.waitForTimeout(300); await page.screenshot({ path: __dirname + '/shots/slug-close.png' });
  L.summary(h);
};
