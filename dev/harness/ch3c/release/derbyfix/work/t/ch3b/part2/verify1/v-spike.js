// The derby's top-down spike: the camera 12 m up behind a stand-in rider on the course, the sea cleared. Checks the
// geometry (height, angle, the rider on screen and in front of everything), that it switches off cleanly, frame cost,
// and takes pictures round the course for the eye (ink on, and with INK=0 ink off).
const V = require('./vlib.js');
module.exports = async (page, h) => {
  const mobile = process.argv.includes('--mobile'), ink = process.env.INK === '0' ? '0' : '1';
  if (!mobile) await page.setViewportSize({ width: 844, height: 390 });
  await V.seed(page, h, V.REAL, 'waterville');
  await page.evaluate((ink) => localStorage.setItem('ink', ink), ink);
  await page.goto(h.url); await V.ready(page); await page.waitForTimeout(500);
  await V.dive(page, 'snorkel');
  const tag = (mobile ? 'm' : 'd') + '-ink' + ink;
  for (const at of [0, 40, 80, 120, 160, 200]) {
    const g = await page.evaluate(async (at) => {
      const d = window.__dive, THREE = await import('/vendor/three.module.min.js');
      d.story.spike(true, { at });
      for (let k = 0; k < 60; k++) d.step(1 / 30);
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      const cam = d.camera, r = d.story.rider, dir = new THREE.Vector3(); cam.getWorldDirection(dir);
      const ndc = r.position.clone().project(cam);
      // anything solid between the camera and the rider?
      const ray = new THREE.Raycaster(cam.position.clone(), r.position.clone().sub(cam.position).normalize(), 0.1, cam.position.distanceTo(r.position) - 1.2);
      const hits = ray.intersectObjects(d.scene.children, true).filter((x) => x.object.visible && x.object !== r && !x.object.material?.transparent && x.object.type === 'Mesh');
      return { camY: +cam.position.y.toFixed(1), riderY: +r.position.y.toFixed(2), down: +(Math.asin(-dir.y) * 180 / Math.PI).toFixed(1), back: +Math.hypot(cam.position.x - r.position.x, cam.position.z - r.position.z).toFixed(1), ndc: [+ndc.x.toFixed(2), +ndc.y.toFixed(2)], vis: r.visible, block: hits.slice(0, 3).map((x) => x.object.name || x.object.geometry?.type), spiking: d.story.spiking };
    }, at);
    console.log('at', at, JSON.stringify(g));
    V.check(`spike at ${at}: camera ~12 m over the rider, looking ~55 deg down, rider on screen and unblocked`, g.spiking && g.vis && g.camY - g.riderY > 10 && g.camY - g.riderY < 14 && g.down > 45 && g.down < 65 && Math.abs(g.ndc[0]) < 0.6 && Math.abs(g.ndc[1]) < 0.7 && g.block.length === 0, JSON.stringify(g));
    await page.waitForTimeout(250);
    await page.screenshot({ path: V.SHOTS + `spike-${tag}-${at}.png` });
  }
  // off again: the diver's own camera, the sea as it was, no rider
  const off = await page.evaluate(() => { const d = window.__dive; d.story.spike(false); for (let k = 0; k < 40; k++) d.step(1 / 30); return { spiking: d.story.spiking, rider: d.story.rider.visible, camToDiver: +d.camera.position.distanceTo(d.P.pos).toFixed(1) }; });
  V.check('spike off: back behind the diver, no rider', !off.spiking && !off.rider && off.camToDiver < 8, JSON.stringify(off));
  // the spike is reachable only from tests: nothing in the page turns it on
  V.check('no UI starts the spike', await page.evaluate(() => !document.querySelector('[data-spike],#spike')));
  V.summary(h, 'v-spike ' + tag);
};
