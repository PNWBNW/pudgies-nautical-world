// calm: under prefers-reduced-motion the ride camera gives no field-of-view kick at a gallop (and none without it: +8).
const L = require('./lib.js');
module.exports = async (page, h) => {
  if (!process.argv.includes('--mobile')) await page.setViewportSize({ width: 844, height: 390 });
  const res = {};
  for (const mode of ['no-preference', 'reduce']) {
    await page.emulateMedia({ reducedMotion: mode });
    await L.gotoWV(page, h, L.seed6('mend', {}, L.STAL('Pickle', 'coral', 1)));
    await L.dive(page, 'snorkel');
    await L.setup(page);
    res[mode] = await page.evaluate(() => {
      const c = window.__ch3, p = c.parts, d = window.__dive, B = window.__b, cam = d.camera || c.C.camera;
      if (!p.ride.h) return { err: 'no stallion' };
      p.ride.place('corral'); p.ride.mount(p.ride.h, { seated: true });
      if (p.story.open) p.story.hide();
      B.bot = true; B.thr = 1; for (let i = 0; i < 40; i++) B.tick();
      const st = d.input.state; st.a.pressed = true; st.a.down = true; B.tick(); st.a.down = false; let maxFov = 0;
      for (let i = 0; i < 40; i++) { B.tick(); const f = d.camera.fov; if (f) maxFov = Math.max(maxFov, f); }
      B.bot = false; B.thr = 0;
      return { calm: c.C.calm(), gallop: p.ride.gallop, speed: +p.ride.speed.toFixed(1), maxFov: +maxFov.toFixed(1), base: d.camera.aspect < 1 ? 78 : 62 };
    });
    console.log(mode, JSON.stringify(res[mode]));
  }
  const a = res['no-preference'], b = res.reduce;
  L.check('calm off: the gallop widens the view', a.maxFov > a.base + 2, JSON.stringify(a));
  L.check('calm on: no field-of-view kick', b.calm && b.maxFov > 0 && b.maxFov <= b.base + 0.05, JSON.stringify(b));
  L.summary(h);
};
