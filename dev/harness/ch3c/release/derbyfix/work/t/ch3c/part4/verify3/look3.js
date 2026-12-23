// verify3/look3.js: what the folk look like, in the game's own ink pass. (a) the play camera as a player meets each of
// them (shots/play-<id>.png); (b) a still line-up on the pier, the frame loop stopped (G.mode 'cutscene'), every folk
// beside the player's own penguin model at the same height, front and side, close (shots/close-<id>-<view>.png) and
// the whole cast in a row (shots/cast.png).
const V = require('./v3lib.js');
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 900, height: 600 });
  await V.gotoWV(page, h, V.seedStep('grapes', { talked: ['hello', 'hattie', 'dusty'] }));
  await V.dive(page, 'snorkel');
  const ids = ['hattie', 'dusty', 'hollis', 'pip', 'tumble', 'sunny', 'rosa', 'abe'];
  for (const id of ids) {
    const f = await V.folk(page, id);
    const air = id === 'hollis' || id === 'pip' || id === 'tumble';
    if (['sunny', 'rosa', 'abe'].includes(id)) await page.evaluate((id) => { window.__ch3.parts.cowboys.folk[id].rider.rest = 30; }, id);
    const g = await V.folk(page, id);
    const px = g.x + (id === 'dusty' ? 3.2 : 0), pz = g.z - (id === 'dusty' ? 0 : 3.6), py = id === 'dusty' ? g.ay : id === 'rosa' ? g.y : -0.4;
    await V.put(page, px, py, pz, V.yawTo(px, pz, g.x, g.z), air ? 0.15 : 0, 60);
    await page.waitForTimeout(700);
    await page.screenshot({ path: `${V.SHOTS}/play-${id}.png` });
  }
  // the line-up
  const ok = await page.evaluate(async () => {
    const d = window.__dive, PG = await import('/js/penguin.js');
    const me = PG.createPenguin({ ...PG.LOOKS.player, outfit: 'none', satchel: false, hatOn: true });
    me.root.userData.inkHero = true; d.scene.add(me.root); me.root.rotation.set(-Math.PI / 2 + 0.05, 0, 0); for (let i = 0; i < 120; i++) me.update(1 / 60, {});
    window.__me = me; d.ink?.patchScene?.(); return Object.keys(PG.LOOKS);
  });
  console.log('  LOOKS', JSON.stringify(ok));
  const shot = async (name, id, az, dist, all) => {
    await page.evaluate(([id, az, dist, all]) => {
      const d = window.__dive, c = window.__ch3.parts.cowboys, L = d.world.landmarks;
      const x0 = L.pier.x0 - 20, z0 = L.pier.z, y0 = 0.88;
      d.G.mode = 'cutscene';
      document.getElementById('hud').style.visibility = 'hidden';
      for (const r of c.riders) r.mount.visible = false;
      const row = all ? c.list.map((f) => f.id) : [id];
      c.list.forEach((f) => { f.mesh.visible = false; });
      row.forEach((fid, k) => {
        const f = c.folk[fid], x = x0 + (all ? (k - (row.length - 1) / 2) * 1.35 : 0);
        f.mesh.visible = true; f.mesh.position.set(x, y0, z0); f.mesh.rotation.set(0, 0, 0); f.mesh.scale.set(f.h * f.wide, f.h, f.h);
        f.near.visible = true; f.far.visible = false;
      });
      const me = window.__me, f = c.folk[id];
      me.root.visible = !all;
      if (!all) {   // the player's penguin, its feet on the planks, scaled to the folk's height
        me.root.position.set(0, 0, 0); me.root.scale.setScalar(1); me.root.updateMatrixWorld(true);
        let lo = 1e9, hi = -1e9; me.root.traverse((o) => { if (o.isMesh && o.visible && o.geometry) { o.geometry.computeBoundingBox(); const b = o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld); lo = Math.min(lo, b.min.y); hi = Math.max(hi, b.max.y); } });
        const k = f.h / (hi - lo); me.root.scale.setScalar(k); me.root.position.set(x0 - 1.25, y0 - lo * k, z0);
      }
      const cam = d.camera, at = { x: all ? x0 : x0 - 0.6, y: y0 + (all ? 0.85 : f.h * 0.55), z: z0 };
      cam.position.set(at.x + Math.sin(az) * dist, at.y + 0.35, at.z + Math.cos(az) * dist); cam.up.set(0, 1, 0); cam.lookAt(at.x, at.y, at.z); cam.updateMatrixWorld();
      d.ink.patchScene?.(); d.ink.render(); d.ink.render();
    }, [id, az, dist, all]);
    await page.screenshot({ path: `${V.SHOTS}/${name}.png` });
  };
  for (const id of await page.evaluate(() => window.__ch3.parts.cowboys.list.map((f) => f.id))) {
    await shot(`close-${id}-front`, id, 0, 4.2, false);
    await shot(`close-${id}-side`, id, Math.PI / 2 + 0.3, 4.2, false);
  }
  await shot('cast', 'hattie', 0, 11, true);
  await shot('cast-back', 'hattie', Math.PI, 11, true);
  V.summary(h);
};
