// my own stills: each wild snail close (0.6 m, from where its head points) and as a player sees it (game camera, ~1.3 m off)
const L = require('./lib.js');
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await L.gotoWV(page, h, L.seedV('grapes', { talked: ['hello', 'hattie', 'dusty', 'hollis', 'tip-snail'] }));
  await L.dive(page, 'snorkel');
  await page.evaluate(() => { window.__ch3.parts.snails.TUNE.HOLD = 1e9; });
  const sp = await page.evaluate(() => window.__ch3.parts.snails.spots.map((s) => ({ id: s.id, x: s.x, y: s.y, z: s.z, u: [s.up.x, s.up.y, s.up.z], d: [s.dir.x, s.dir.y, s.dir.z], size: s.size })));
  for (const s of sp) {
    const k = s.id === 's8' ? 2.6 : 1;
    // close: off the face, ahead of the head, a little to the side
    const side = [s.u[1] * s.d[2] - s.u[2] * s.d[1], s.u[2] * s.d[0] - s.u[0] * s.d[2], s.u[0] * s.d[1] - s.u[1] * s.d[0]];
    const c = [0, 1, 2].map((i) => [s.x, s.y, s.z][i] + (s.u[i] * 0.35 + s.d[i] * 0.45 + side[i] * 0.25) * k);
    c[1] = Math.min(c[1], -0.15);
    await L.put(page, c[0] + 2.5, Math.min(c[1], -0.5), c[2] + 2.5, 0, 0, 15);
    await page.evaluate(([c, t]) => { const d = window.__dive; d.G.paused = true; d.penguin.root.visible = false; d.camera.position.set(...c); d.camera.lookAt(...t); d.camera.updateMatrixWorld(); d.topside?.update?.(0, d.camera, null); window.__ch3.parts.snails.update(1 / 30, d.P, d.G.time, d.camera); }, [c, [s.x + s.u[0] * 0.08 * k, s.y + s.u[1] * 0.08 * k, s.z + s.u[2] * 0.08 * k]]);
    await page.waitForTimeout(300);
    await page.screenshot({ path: __dirname + '/shots/close-' + s.id + '.png' });
    await page.evaluate(() => { const d = window.__dive; d.G.paused = false; d.penguin.root.visible = true; });
    // as played: the diver 1.3 m off its face, facing it, the game's own camera
    const p = [0, 1, 2].map((i) => [s.x, s.y, s.z][i] + s.u[i] * 1.3 * (s.id === 's8' ? 1.5 : 1));
    p[1] = Math.min(p[1], -0.5);
    await page.evaluate(([p, t]) => { const d = window.__dive, P = d.P; const yaw = Math.atan2(t[0] - p[0], t[2] - p[2]); for (let i = 0; i < 40; i++) { P.pos.set(...p); P.vel.set(0, 0, 0); P.yaw = yaw; P.pitch = Math.max(-1, Math.min(1, Math.atan2(t[1] - p[1], Math.hypot(t[0] - p[0], t[2] - p[2])))) * 0.6; d.step(1 / 30); } }, [p, [s.x, s.y, s.z]]);
    await page.waitForTimeout(250);
    await page.screenshot({ path: __dirname + '/shots/play-' + s.id + '.png' });
  }
  L.summary(h);
};
