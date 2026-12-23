const L = require('./v2lib.js');
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 960, height: 540 });
  await L.gotoWV(page, h, L.seedV('mend', { talked: ['hollis'] }));
  await L.dive(page, 'snorkel'); await L.v2(page);
  const r = await page.evaluate(async () => {
    const c = window.__ch3, d = window.__dive, F = c.parts.cowboys.folk, P = d.P; c.parts.snails.TUNE.HOLD = 1e9;
    window.__b.wait(1, 0);
    const ids = ['hollis', 'pip', 'tumble']; const cx = ids.reduce((a, k) => a + F[k].pos.x, 0) / 3, cz = ids.reduce((a, k) => a + F[k].pos.z, 0) / 3;
    const x = cx - 6.5, z = cz; const fl = -d.world.floorDepth(x, z); const y = Math.max(-1.5, fl + 0.6);
    for (let i = 0; i < 40; i++) { P.pos.set(x, y, z); P.vel.set(0, 0, 0); P.yaw = Math.atan2(cx - x, cz - z); P.pitch = 0.12; d.step(1 / 30); }
    const T = await import('/vendor/three.module.min.js');
    const rc = new T.Raycaster(); const hits = {};
    for (const [nx, ny] of [[-0.7, 0.7], [-0.4, 0.5], [-0.9, 0.3], [0.2, 0.8]]) { rc.setFromCamera(new T.Vector2(nx, ny), d.camera); for (const it of rc.intersectObjects(d.scene.children, true).slice(0, 6)) { const o = it.object; hits[(o.name || o.type) + '|' + (o.parent && o.parent.name) + '|' + (o.material && o.material.transparent)] = +it.distance.toFixed(1); } }
    return { cam: [d.camera.position.x, d.camera.position.y, d.camera.position.z].map((v) => +v.toFixed(1)), hits };
  });
  console.log(JSON.stringify(r, null, 1));
  await page.screenshot({ path: __dirname + '/shots/probe3.png' });
};
