// verify2 probe for addendum 7: what moves the camera while Sunny's card is up (real time, as part 4's real.js does)
const V = require('../../part4/verify3/v3lib.js');
module.exports = async (page, h) => {
  const M = V.mobile;
  await page.setViewportSize({ width: 844, height: 390 });
  await V.gotoWV(page, h, V.seedStep('grapes', { talked: ['hello', 'hattie', 'dusty'] }));
  await V.dive(page, 'snorkel');
  const loop = await page.evaluate(() => { const r = window.__ch3.parts.cowboys.folk.sunny.rider; return { x: r.px[0], z: r.pz[0], x1: r.px[8], z1: r.pz[8] }; });
  await page.evaluate(() => { window.__dive.P.dived = true; }); await V.put(page, loop.x + 3, -0.4, loop.z, V.yawTo(loop.x + 3, loop.z, loop.x1, loop.z1), 0, 5);
  await page.evaluate(() => { const d = window.__dive, c = window.__ch3; window.__tr = []; const s0 = d.story.update; let last = performance.now(); d.story.update = function (dt, P, cam) { const r = s0.apply(this, arguments); const now = performance.now(); const sn = c.parts.sneak; window.__tr.push({ t: +d.G.time.toFixed(2), fdt: Math.round(now - last), orbit: +d.G.orbit.toFixed(3), still: +d.G.surfStill.toFixed(1), busy: !!d.story.busy?.(), open: !!c.parts.story.open, any: !!c.parts.talk.any, fx: +cam.matrixWorld.elements[8].toFixed(3), fy: +cam.matrixWorld.elements[9].toFixed(3), visit: !!(sn && sn.visit), surf: d.P.surfaced, py: +d.P.pos.y.toFixed(2) }); last = now; return r; }; });
  let mk, got = null; const t1 = Date.now();
  while (Date.now() - t1 < 60000) { await page.waitForTimeout(250); mk = await V.markRect(page, 'Talk to Sunny Marlow'); if (mk && mk.hit) { got = mk; break; } }
  mk = await V.markRect(page, 'Talk to Sunny Marlow');
  await page.evaluate(() => { window.__mark = window.__tr.length; });
  if (M) await page.touchscreen.tap(mk.x, mk.y); else await page.mouse.click(mk.x, mk.y);
  await page.waitForTimeout(3500);
  const tr = await page.evaluate(() => { const i = window.__mark; return window.__tr.slice(Math.max(0, i - 40), i + 120).filter((_, k) => k % 4 === 0); });
  for (const r of tr) console.log(JSON.stringify(r));
};
