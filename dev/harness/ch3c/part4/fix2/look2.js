// verify2/look.js: are the ranch folk the same species as the player (the pudgy penguin, penguin.js createPenguin)?
// In the game's own scene and ink pass: on Ma Hattie's pier, each of the ten folk stood beside a createPenguin(LOOKS.ranchHand)
// (the lab's cowboy look) and the player model, upright (tread), front and side. The game's frame loop is stopped
// (G.mode 'cutscene' makes frame() return early) and each shot is drawn by hand with the ink pass. Shots in shots/.
const V = require('../verify2/vlib.js');
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 1000, height: 640 });
  await V.gotoWV(page, h, V.seedStep('grapes', { talked: ['hello', 'hattie', 'dusty'] }));
  await page.waitForTimeout(1000);
  await V.dive(page, 'snorkel');
  await V.run(page, 0.5);
  await page.evaluate(([d, sm]) => { window.__dist = d; window.__same = sm[0]; window.__farlod = sm[1]; }, [+(process.env.DIST || 6.2), [!!process.env.SAMEH, !!process.env.FARLOD]]);
  const ok = await page.evaluate(async () => {
    const d = window.__dive, PG = await import('/js/penguin.js');
    const ref = PG.createPenguin(PG.LOOKS.ranchHand), me = PG.createPenguin({ ...PG.LOOKS.player, outfit: 'none', satchel: false, hatOn: true });
    for (const p of [ref, me]) { p.root.userData.inkHero = true; d.scene.add(p.root); p.root.rotation.set(-Math.PI / 2 + 0.05, 0, 0); for (let i = 0; i < 90; i++) p.update(1 / 60, { tread: 1 }); }
    window.__ref = ref; window.__me = me;
    d.ink?.patchScene?.();
    return true;
  });
  V.check('createPenguin and LOOKS importable in the build', ok);
  const shoot = async (name, id, az) => {
    const info = await page.evaluate(([id, az]) => {
      const d = window.__dive, c = window.__ch3.parts.cowboys, L = d.world.landmarks, f = c.folk[id];
      const x0 = L.pier.x0 - 9, z0 = L.pier.z, y0 = 0.88;
      // stand the folk on the pier (a stand-still pose), the reference and the player beside it
      if (f.rider) { f.rider.len = 1e-3; f.rider.px.fill(x0); f.rider.pz.fill(z0); f.rider.py.fill(y0); f.rider.s = 0; f.rider.v = 0; f.rider.rest = 1e9; f.rider.mount.visible = false; }
      else c.place(id, { x: x0, y: y0, z: z0, yaw: 0 });
      for (const o of c.list) if (o !== f) o.mesh.visible = false;
      for (const r of c.riders) r.mount.visible = false;
      f.mesh.visible = true; if (window.__farlod) { f.far.visible = true; f.near.visible = false; } f.mesh.position.set(x0, y0, z0); f.mesh.rotation.set(0, 0, 0); f.mesh.scale.setScalar(f.h);
      d.G.mode = 'cutscene';
      const ref = window.__ref, me = window.__me;
      // the lab's penguins: body origin is the centre; put their feet on the planks, scaled to the folk's height
      const fit = (p, x) => { p.root.position.set(x, 0, z0); p.root.scale.setScalar(1); p.root.updateMatrixWorld(true); const b = new (d.camera.position.constructor)(); const box = { min: 1e9, max: -1e9 }; p.root.traverse((o) => { if (o.isMesh && o.visible && o.geometry) { o.geometry.computeBoundingBox(); const bb = o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld); box.min = Math.min(box.min, bb.min.y); box.max = Math.max(box.max, bb.max.y); } }); const hgt = box.max - box.min; const k = (window.__same ? f.h * f.top : f.h) / hgt; p.root.scale.setScalar(k); p.root.position.y = y0 - (box.min - 0) * k; return hgt; };
      const hr = fit(ref, x0 + 1.6), hm = fit(me, x0 - 1.6);
      // camera: az 0 = from +z (the folk face +z at yaw 0)
      const cam = d.camera, at = { x: x0, y: y0 + f.h * 0.55, z: z0 }, dist = +(window.__dist || 6.2);
      cam.position.set(at.x + Math.sin(az) * dist, at.y + 0.4, at.z + Math.cos(az) * dist); cam.up.set(0, 1, 0); cam.lookAt(at.x, at.y, at.z); cam.updateMatrixWorld();
      document.getElementById('hud').style.visibility = 'hidden';
      d.ink.patchScene?.(); d.ink.render(); d.ink.render();
      return { hr, hm, tris: f.mesh.geometry.attributes.position.count / 3 };
    }, [id, az]);
    await page.screenshot({ path: `${__dirname + '/shots'}/look-${name}.png` });
    return info;
  };
  const ids = await page.evaluate(() => window.__ch3.parts.cowboys.list.map((f) => f.id));
  for (const id of ids.filter((i) => !process.env.ONLY || process.env.ONLY.split(',').includes(i))) {
    const i = await shoot(id + '-front', id, 0);
    await shoot(id + '-side', id, Math.PI / 2);
    console.log(`  ${id}: folk tris ${i.tris}`);
  }
  // the player's own in-game look next to Ma Hattie (the real player, treading water by the pier)
  await page.evaluate(() => { window.__dive.G.mode = 'play'; document.getElementById('hud').style.visibility = ''; window.__ref.root.visible = false; window.__me.root.visible = false; });
  V.summary(h);
};
