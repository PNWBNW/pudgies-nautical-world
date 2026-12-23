// fix1: is a far float (f4) seen from the top near the barn's NE corner? guide on vs off, pixels round its spot
const L = require('../lib.js');
module.exports = async (page, h) => {
  const mobile = process.argv.includes('--mobile');
  if (!mobile || process.env.LAND) await page.setViewportSize({ width: 844, height: 390 });
  await L.gotoWV(page, h, L.seed7());
  await L.dive(page, 'snorkel'); await L.setup(page);
  const spots = process.env.SPOTS ? JSON.parse(process.env.SPOTS) : [[-40, -46.5, 4], [-36, -49, 4], [-56, -61, 2], [-40, -64, 3], [-40, -64, 4], [-28, -74, 4], [-28, -74, 5]];
  for (const [x, z, fi] of spots) {
    const s = await page.evaluate(([x, z, fi]) => {
      const d = window.__dive, P = d.P, B = window.__b, m = window.__ch3.parts.mend, f = m.route[fi];
      window.__ch3.parts.story.hide?.();
      const yaw = Math.atan2(f.x - x, f.z - z);
      for (let i = 0; i < 8; i++) { P.pos.set(x, -2.5, z); P.vel.set(0, 0, 0); P.yaw = yaw; P.pitch = 0; P.air = 30; B.tick(); }
      B.bot = true; B.thr = 0.0; for (let i = 0; i < 160 && !P.surfaced; i++) { P.pos.x = x; P.pos.z = z; P.yaw = yaw; P.pitch = 0.9; P.vel.y = 2; P.air = 30; B.tick(); }
      for (let i = 0; i < 30; i++) { P.pos.x = x; P.pos.z = z; P.yaw = yaw; P.pitch = 0; B.tick(); } B.bot = false;
      const cam = d.camera, v = new d.camera.position.constructor(f.x, 0.62, f.z), dist = cam.position.distanceTo(v); v.project(cam);
      const el = d.renderer.domElement;
      return { surf: !!P.surfaced, camY: +cam.position.y.toFixed(2), dist: +dist.toFixed(1), sx: Math.round((v.x + 1) / 2 * el.width), sy: Math.round((1 - v.y) / 2 * el.height), w: el.width };
    }, [x, z, fi]);
    await L.freeze(page);
    const on = await L.canvasShot(page);
    await page.evaluate(() => { const m = window.__ch3.parts.mend.meshes; m.floats.visible = m.lamps.visible = m.beacon.visible = false; });
    const off = await L.canvasShot(page);
    await L.thaw(page);
    const R = 22 * (mobile && !process.env.LAND ? 2 : 1);
    const r = await L.diff(page, on, off, 12, [s.sx - R, s.sy - R, 2 * R, 2 * R]);
    require('fs').writeFileSync(`${__dirname}/shots/far-${x}_${z}-f${fi}${mobile ? '-m' : ''}.png`, on);
    console.log(JSON.stringify({ at: [x, z], f: fi, ...s, px: r.n, lum: [r.la, r.lb] }));
    await page.evaluate(() => { const m = window.__ch3.parts.mend.meshes; m.floats.visible = m.lamps.visible = m.beacon.visible = true; });
  }
};
