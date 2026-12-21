// close-ups of the folk (not a test): the game paused, the camera set by hand. node harness.js ch3c/part4/look.js
const L = require('./lib.js');
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 900, height: 700 });
  await L.gotoWV(page, h, L.seedStep('arrive', { talked: ['hello', 'hattie'] }));
  await L.dive(page);
  await L.run(page, 1);
  await page.evaluate(() => { document.getElementById('hud').style.display = 'none'; });
  const ids = (process.env.WHO || 'hattie,dusty,hollis,pip,tumble,sunny,rosa,abe,barnaby,jinx').split(',');
  for (const id of ids) {
    for (const [tag, ang, up] of [['front', 0.35, 0.15], ['side', 1.5, 0.1], ['back', 2.7, 0.3]]) {
      await page.evaluate(([id, ang, up]) => {
        const d = window.__dive, c = window.__ch3.parts.cowboys, f = c.folk[id];
        d.G.paused = false;
        if (!f.on) c.place(id, { x: -70, y: -0.2, z: -120, yaw: 0 });
        // stand the diver out of the way but near (so they are drawn and turned), then stop the world
        const P = d.P; P.pos.set(f.pos.x + Math.sin(f.yaw) * 9, Math.min(-0.4, f.pos.y), f.pos.z + Math.cos(f.yaw) * 9); P.vel.set(0, 0, 0);
        for (let i = 0; i < 3; i++) d.step(1 / 30);
        d.G.paused = true;
        f.mesh.visible = true; if (f.rider) f.rider.mount.visible = true;
        const a = f.mesh.rotation.y + ang, r = f.h * (f.rider ? 3.4 : 2.3), cy = f.mesh.position.y + f.h * (f.rider ? 0.1 : 0.55);
        d.camera.position.set(f.mesh.position.x + Math.sin(a) * r, cy + up * r, f.mesh.position.z + Math.cos(a) * r);
        d.camera.lookAt(f.mesh.position.x, cy, f.mesh.position.z); d.camera.updateMatrixWorld();
        d.penguin.root.visible = false;
      }, [id, ang, up]);
      await page.waitForTimeout(350);
      await page.screenshot({ path: `${__dirname}/shots/look-${id}-${tag}.png` });
    }
  }
  L.summary(h);
};
