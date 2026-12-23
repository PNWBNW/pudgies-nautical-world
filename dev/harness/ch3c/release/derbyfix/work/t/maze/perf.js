// baseline perf: tris / calls at start, reef, 98 m
module.exports = async (page, h) => {
  await page.addInitScript(() => {
    window.__tri = 0; window.__calls = 0;
    const P = WebGL2RenderingContext.prototype;
    const t = (mode, n, inst) => { window.__calls++; if (mode === 4) window.__tri += (n / 3) * inst; };
    const de = P.drawElements; P.drawElements = function (m, n, ...a) { t(m, n, 1); return de.call(this, m, n, ...a); };
    const da = P.drawArrays; P.drawArrays = function (m, f, n) { t(m, n, 1); return da.call(this, m, f, n); };
    const dei = P.drawElementsInstanced; P.drawElementsInstanced = function (m, n, ty, o, i) { t(m, n, i); return dei.call(this, m, n, ty, o, i); };
    const dai = P.drawArraysInstanced; P.drawArraysInstanced = function (m, f, n, i) { t(m, n, i); return dai.call(this, m, f, n, i); };
  });
  await page.setViewportSize({ width: 844, height: 390 });
  const perFrame = async () => { let best = { tri: 0, calls: 0 }; for (let i = 0; i < 4; i++) { const r = await page.evaluate(() => new Promise((res) => { requestAnimationFrame(() => { window.__tri = 0; window.__calls = 0; requestAnimationFrame(() => res({ tri: Math.round(window.__tri), calls: window.__calls })); }); })); if (r.tri > best.tri) best = r; } return best; };
  await page.goto(h.url); await page.waitForTimeout(2000);
  await page.click('#start'); await page.waitForTimeout(1500);
  console.log('start', JSON.stringify(await perFrame()));
  const at = async (name, x, y, z, yaws) => { let worst = { tri: 0, calls: 0 };
    for (const yaw of yaws) { await page.evaluate(([x, y, z, yaw, name]) => { const d = window.__dive; d.setOutfit('scuba', false); d.P.pos.set(x, y, z); d.P.vel.set(0, 0, 0); d.P.yaw = yaw; d.P.pitch = 0; d.P.air = 290; for (let i = 0; i < (name.includes('ink') ? 20 : 240); i++) { d.P.pos.set(x, y, z); d.P.air = 290; d.P.ghost = true; d.step(1 / 30); } }, [x, y, z, yaw, name]); await page.waitForTimeout(500); const r = await perFrame(); worst = { tri: Math.max(worst.tri, r.tri), calls: Math.max(worst.calls, r.calls) }; }
    console.log(name, JSON.stringify(worst), JSON.stringify(await page.evaluate(() => ({ fish: window.__dive.fish.fish.length, groups: window.__dive.fish.groups.length })))); };
  await at('reef', 40, -9, 40, [0, 1.57, 3.14, 4.71]);
  await at('reef2', -45, -12, 30, [0, 1.57, 3.14, 4.71]);
  await at('twilight', 70, -24, 60, [0, 1.57, 3.14, 4.71]);
  await at('deep98', 0, -97, 200, [0, 1.57, 3.14, 4.71]);
  // the busy twilight view again, with two squid and five ink clouds in front of the diver
  await page.evaluate(() => { const d = window.__dive; for (let i = 0; i < 5; i++) d.fx.ink(new d.P.pos.constructor(70 + 7 + i * 1.5, -24 + (i % 2), 60 + (i - 2) * 3), new d.P.pos.constructor(0, 0, 0), 2.6); d.fish.spawnAt('squib', 78, 22, 60); d.fish.spawnAt('squib', 76, 23, 63); });
  await at('twilight + 5 ink clouds', 70, -24, 60, [1.57]);
  for (const [n, x, y, z] of [['maze throat above', -35, -14, 72], ['maze throat', -35.3, -26, 80], ['maze anchor hall', -37, -34.5, 89.5], ['maze fork', -35.5, -38, 99], ['maze hall of faces', -42, -41, 107.5], ['maze shard hall', -30.5, -46.5, 116.5], ['maze back way', -29.5, -72, 141], ['maze ruin door out', -3, -96, 194]]) await at(n, x, y, z, [0, 1.57, 3.14, 4.71]);
};
