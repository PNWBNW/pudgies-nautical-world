// verify3/dusty3.js: Dusty in the Wet Barn as a player sees him: from the air pocket, from the door side, from the stall side.
const V = require('./v3lib.js');
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 900, height: 600 });
  await V.gotoWV(page, h, V.seedStep('grapes', { talked: ['hello', 'hattie', 'dusty'] }));
  await V.dive(page, 'snorkel');
  const du = await V.folk(page, 'dusty');
  const L = await page.evaluate(() => window.__dive.world.landmarks.wetBarn);
  console.log('  barn', JSON.stringify(L), 'dusty', JSON.stringify(du));
  const views = { pocket: [L.pocket.x, L.pocket.y - 0.3, L.pocket.z - 1.5, -0.6], west: [du.x - 3.5, du.y + 0.8, du.z, 0], south: [du.x, du.y + 0.8, du.z - 3.2, 0], east: [du.x + 3.5, du.y + 0.6, du.z + 0.2, 0] };
  for (const [name, [x, y, z, pitch]] of Object.entries(views)) {
    await V.put(page, x, y, z, V.yawTo(x, z, du.x, du.z), pitch, 60);
    await page.waitForTimeout(600);
    const s = await V.state(page);
    const hit = await page.evaluate(() => { const c = window.__ch3.parts.cowboys.folk.dusty, d = window.__dive; const top = c.mesh.position.y + c.h * c.top; return { top: +top.toFixed(2), feet: +c.mesh.position.y.toFixed(2), cam: d.camera.position.toArray().map((v) => +v.toFixed(2)) }; });
    console.log(`  ${name}: word ${s.btn} marks ${JSON.stringify(s.marks)} ${JSON.stringify(hit)}`);
    await page.screenshot({ path: `${V.SHOTS}/dusty-${name}.png` });
  }
  // what is directly above Dusty's hat: a ray up from his chest through the barn's meshes
  const up = await page.evaluate(async () => {
    const d = window.__dive, f = window.__ch3.parts.cowboys.folk.dusty, T = await import('/vendor/three.module.min.js');
    const rc = new T.Raycaster(new T.Vector3(f.pos.x, f.pos.y + 0.6, f.pos.z), new T.Vector3(0, 1, 0), 0, 6);
    const hits = rc.intersectObjects(d.scene.children, true).filter((h) => h.object !== f.mesh && h.object.parent !== f.mesh && h.object.visible);
    return hits.slice(0, 4).map((h) => ({ d: +h.distance.toFixed(2), y: +h.point.y.toFixed(2), name: h.object.name || h.object.type, mat: h.object.material && (h.object.material.name || h.object.material.type) }));
  });
  console.log('  above Dusty:', JSON.stringify(up), 'hat top at', (du.y + du.h * (await page.evaluate(() => window.__ch3.parts.cowboys.folk.dusty.top))).toFixed(2));
  V.summary(h);
};
