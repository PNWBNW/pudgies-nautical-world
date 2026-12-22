const V = require('../part4/verify3/v3lib.js');
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await V.gotoWV(page, h, V.seedStep('grapes', { talked: ['hello', 'hattie', 'dusty'] }));
  await V.dive(page);
  const loop = await page.evaluate(() => { const r = window.__ch3.parts.cowboys.folk.sunny.rider; return { x: r.px[0], z: r.pz[0], x1: r.px[8], z1: r.pz[8] }; });
  const yaw = V.yawTo(loop.x + 3, loop.z, loop.x1, loop.z1);
  await V.put(page, loop.x + 3, -0.4, loop.z, yaw, 0, 5);
  for (let i = 0; i < 40; i++) {
    await page.waitForTimeout(1000);
    const o = await page.evaluate(() => { const c = window.__ch3, f = c.parts.cowboys.folk.sunny, P = window.__dive.P; return { d: +P.pos.distanceTo(f.pos).toFixed(1), fy: +f.pos.y.toFixed(2), P: P.pos.toArray().map((v) => +v.toFixed(1)), word: c.C.act.word, best: c.C.act.best && c.C.act.best.id, marks: [...document.querySelectorAll('#ch3-marks .ch3-mark:not(.hidden)')].map((b) => b.getAttribute('aria-label')) }; });
    const mk = await V.markRect(page, 'Talk to Sunny Marlow');
    console.log(i, JSON.stringify(o), JSON.stringify(mk));
  }
};
