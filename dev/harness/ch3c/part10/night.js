const L = require('./lib.js');
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 960, height: 540 });
  await L.gotoWV(page, h, L.seedDone());
  await L.dive(page, 'snorkel'); await L.setup(page); await L.run(page, 1);
  console.log(await page.evaluate(() => { const C = window.__ch3.C; return { w: typeof C.world.setNight, t: typeof C.hooks.topside?.setNight, keys: Object.keys(C.hooks).join(',') }; }));
  for (const k of [0, 1]) {
    await page.evaluate((k) => { const C = window.__ch3.C; C.world.setNight(k); C.hooks.topside?.setNight?.(k); const P = window.__dive.P; P.pos.set(-60, -2, -40); P.vel.set(0, 0, 0); for (let i = 0; i < 30; i++) window.__b.tick(); }, k);
    await L.run(page, 0.3);
    const li = await page.evaluate(() => { const sc = window.__ch3.C.scene; const o = []; sc.traverse((x) => { if (x.isLight) o.push(x.type + ':' + x.intensity.toFixed(2)); }); return o.join(' ') + ' fog ' + sc.fog.color.getHexString(); });
    console.log(k, li);
    await page.screenshot({ path: __dirname + `/shots/night-${k}.png`, scale: 'css' });
  }
};
