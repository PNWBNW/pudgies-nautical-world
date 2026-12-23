const V = require('./v3lib.js');
module.exports = async (page, h) => {
  const M = V.mobile;
  await page.setViewportSize({ width: 844, height: 390 });
  await V.gotoWV(page, h, V.seedStep('grapes', { talked: ['hello', 'hattie', 'dusty'] }));
  await V.dive(page, 'snorkel');
  const loop = await page.evaluate(() => { const r = window.__ch3.parts.cowboys.folk.sunny.rider; return { x: r.px[0], z: r.pz[0], x1: r.px[8], z1: r.pz[8] }; });
  const yaw = V.yawTo(loop.x + 3, loop.z, loop.x1, loop.z1);
  await V.put(page, loop.x + 3, -0.4, loop.z, yaw, 0, 5);
  let mk; const t1 = Date.now(); let got = null;
  while (Date.now() - t1 < 60000) { await page.waitForTimeout(250); mk = await V.markRect(page, 'Talk to Sunny Marlow'); if (mk && mk.hit) { got = mk; break; } }
  // how fast does the mark move? sample 10 x 100 ms
  const tr = [];
  for (let i = 0; i < 10; i++) { const m = await V.markRect(page, 'Talk to Sunny Marlow'); const sn = await V.snap(page); tr.push([m && m.x, m && m.y, sn.cam.slice(8, 11).map((v) => +v.toFixed(3)).join(','), sn.cam.slice(12, 15).map((v) => +v.toFixed(2)).join(','), await page.evaluate(() => [window.__dive.G.surfStill?.toFixed?.(1), window.__ch3.parts.talk.any])]); await page.waitForTimeout(100); }
  console.log(JSON.stringify(tr));
  // tap exactly where the mark is now, in one evaluate (no lag): dispatch a real mouse click at its live position
  mk = await V.markRect(page, 'Talk to Sunny Marlow');
  if (M) await page.touchscreen.tap(mk.x, mk.y); else await page.mouse.click(mk.x, mk.y);
  await page.waitForTimeout(300);
  console.log('after tap', JSON.stringify(await V.state(page)));
  const tr2 = [];
  for (let i = 0; i < 10; i++) { const sn = await V.snap(page); tr2.push([sn.cam.slice(8, 11).map((v) => +v.toFixed(3)).join(','), sn.cam.slice(12, 15).map((v) => +v.toFixed(2)).join(','), sn.pos.map((v) => +v.toFixed(2)).join(',')]); await page.waitForTimeout(300); }
  console.log(JSON.stringify(tr2));
  V.summary(h);
};
