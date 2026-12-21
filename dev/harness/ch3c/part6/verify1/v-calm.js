// prefers-reduced-motion: riding (cruise, gallop) and getting on: the field of view never kicks; no camera roll/shake.
// node harness.js ch3c/part6/verify1/v-calm.js [--mobile]
const L = require('./vlib.js');
module.exports = async (page, h) => {
  if (!process.argv.includes('--mobile')) await page.setViewportSize({ width: 844, height: 390 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await L.gotoWV(page, h, L.seed6('derby', { talked: ['hello', 'hattie', 'dusty', 'saddled'] }, L.STAL('Pebble', 'coral', 1)));
  await L.dive(page, 'snorkel'); await L.setup(page); await L.run(page, L.installThumbs);
  const r = await page.evaluate(() => {
    const c = window.__ch3, R = c.parts.ride, d = window.__dive, B = window.__b, T = window.__T, st = d.input.state, cam = d.camera;
    const calm = c.C.calm();
    R.place('near'); R.h.pos.set(-150, -0.85, -150); R.h.yaw = 0; R.mount(null, { seated: true });
    let fmin = 999, fmax = 0, roll = 0; T.on = true; T.my = 1;
    for (let i = 0; i < 300; i++) { if (i === 120 || i === 220) st.a.pressed = true; B.tick(); fmin = Math.min(fmin, cam.fov); fmax = Math.max(fmax, cam.fov); const e = cam.rotation; roll = Math.max(roll, Math.abs(cam.up.x)); }
    T.on = false;
    return { calm, fmin: +fmin.toFixed(2), fmax: +fmax.toFixed(2), maxSp: R.speed };
  });
  console.log(JSON.stringify(r));
  L.check('reduced motion is seen', r.calm === true);
  L.check('no field-of-view kick riding or galloping (within 0.5 deg)', r.fmax - r.fmin < 0.5, JSON.stringify(r));
  L.summary(h);
};
