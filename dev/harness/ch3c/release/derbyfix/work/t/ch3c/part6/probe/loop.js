const L = require('../lib.js');
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await L.gotoWV(page, h, L.seed6('derby', { talked: ['hello', 'hattie', 'dusty', 'saddled'] }, L.STAL('Maple', 'sunset', 1)));
  await L.dive(page, 'snorkel');
  const r = await page.evaluate(() => new Promise((res) => {
    const d = window.__dive, c = window.__ch3; const t0 = performance.now(); let frames = 0; const g0 = c.C.hooks.time?.();
    const s0 = d.step; let steps = 0, dts = 0; d.step = (dt) => { steps++; dts += dt; return s0(dt); };
    const f = () => { frames++; if (performance.now() - t0 < 2000) requestAnimationFrame(f); else res({ frames, g: (c.C.hooks.time?.() - g0), steps, dts, mode: d.G && d.G.mode, keys: Object.keys(d).slice(0, 40) }); }; f();
  }));
  console.log(JSON.stringify(r));
};
