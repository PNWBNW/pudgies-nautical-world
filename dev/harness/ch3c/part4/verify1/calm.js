// prefers-reduced-motion: the folk stand still (no bob, hop, wave, rock), the riders don't bob, the marks don't bounce.
const V = require('./vlib.js');
module.exports = async (page, h) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  if (!process.argv.includes('--mobile')) await page.setViewportSize({ width: 844, height: 390 });
  await V.gotoWV(page, h, V.seedStep('arrive'));
  await V.dive(page, 'snorkel');
  V.check('C.calm() is true', await page.evaluate(() => window.__ch3.C.calm()));
  const ha = await V.who(page, 'hattie');
  await V.put(page, ha.ax - 2, -0.3, ha.az - 4, 0, 0, 10);   // (the hello opens: Hattie would be waving)
  const sample = () => page.evaluate(() => { const c = window.__ch3.parts.cowboys; const o = {}; for (const f of c.list) if (f.on && !f.rider) o[f.id] = [f.mesh.position.y, f.mesh.rotation.x, f.mesh.rotation.z, f.mesh.scale.y]; for (const r of c.riders) o[r.id] = [r.pos.y - r.f.at.y + r.f.h * 0.5, r.f.mesh.rotation.z]; return o; });
  const a = await sample(); await V.run(page, 2.3); const b = await sample();
  let moved = [];
  for (const id of Object.keys(a)) if (a[id].some((v, i) => Math.abs(v - b[id][i]) > 1e-4)) moved.push(id + ':' + a[id].map((v, i) => (b[id][i] - v).toFixed(3)).join('/'));
  V.check('no bob/hop/wave/rock on any of the folk', moved.length === 0, moved.join(' '));
  const anim = await page.evaluate(() => { const m = document.querySelector('#ch3-marks .ch3-mark svg'); return m ? getComputedStyle(m).animationName : 'no mark'; });
  V.check('speech marks do not bounce', anim === 'none' || anim === 'no mark', anim);
  V.summary(h);
};
