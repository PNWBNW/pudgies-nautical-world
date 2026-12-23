// frame rate and game-time ratio while riding (real loop)
const L = require('../lib.js');
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await L.gotoWV(page, h, L.seed6('derby', { talked: ['hello', 'hattie', 'dusty', 'saddled'] }, L.STAL('Maple', 'sunset', 1)));
  await L.dive(page, 'snorkel');
  const R = (f, a) => page.evaluate(f, a);
  await R(() => { const c = window.__ch3, Rd = c.parts.ride, d = window.__dive; Rd.place('near'); Rd.h.pos.set(-160, -1.48, -140); Rd.h.yaw = 0; Rd.mount(null, { seated: true }); d.P.pos.set(-160, -0.4, -140); });
  await page.waitForTimeout(800);
  for (let i = 0; i < 3; i++) {
    const r = await R(() => new Promise((res) => { let n = 0, worst = 0, last = performance.now(); const t0 = last; const f = () => { const t = performance.now(); worst = Math.max(worst, t - last); last = t; n++; if (t - t0 < 1000) requestAnimationFrame(f); else res({ fps: n, worst: Math.round(worst) }); }; requestAnimationFrame(f); }));
    console.log('fps', JSON.stringify(r));
  }
  L.summary(h);
};
