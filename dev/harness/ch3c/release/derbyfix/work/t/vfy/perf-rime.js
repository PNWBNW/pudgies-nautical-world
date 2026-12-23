// Submitted triangles and draw calls per frame on the Rime Coast, at many spots, four headings each (two pitches).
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
  const perFrame = () => page.evaluate(() => new Promise((res) => { requestAnimationFrame(() => { window.__tri = 0; window.__calls = 0; requestAnimationFrame(() => res({ tri: Math.round(window.__tri), calls: window.__calls })); }); }));
  await require('/tmp/claude-0/s/926375762468/scratchpad/ch3c/release/derbyfix/work/t/unlock-helper.js').gotoMap(page, h, 'rime'); await page.waitForFunction(() => window.__dive, null, { timeout: 60000 }); await page.waitForTimeout(1500);
  console.log('title', JSON.stringify(await perFrame()));
  await page.click('#start'); await page.waitForTimeout(800);
  await page.evaluate(() => { window.__dive.setOutfit('scuba'); });
  let WT = 0, WC = 0, wtAt = '', wcAt = '';
  const at = async (label, x, y, z) => {
    let wt = 0, wc = 0;
    for (const pitch of [0, -0.5]) for (const yaw of [0, 1.57, 3.14, 4.71]) {
      await page.evaluate(([x, y, z, yaw, pitch]) => { const d = window.__dive, P = d.P; d.input.state.enabled = false; for (let i = 0; i < 60; i++) { P.pos.set(x, y, z); P.vel.set(0, 0, 0); P.yaw = yaw; P.pitch = pitch; P.air = 250; d.step(1 / 30); } }, [x, y, z, yaw, pitch]);
      await page.waitForTimeout(150);
      const r = await perFrame();
      wt = Math.max(wt, r.tri); wc = Math.max(wc, r.calls);
    }
    if (wt > WT) { WT = wt; wtAt = label; } if (wc > WC) { WC = wc; wcAt = label; }
    console.log(label.padEnd(26), 'worst tri', wt, 'worst calls', wc);
  };
  const L = await page.evaluate(() => { const w = window.__dive.world; return { L: w.landmarks, beds: w.forests.map((f) => [f.name, f.x, f.z]), tr: [-180, -120, -60, -20, 30, 80, 130, 175].map((x) => [x, w.trenchAt(x)]) }; });
  const { spawn, crownBerg: cb, pupsPlayground: pg, warningPost: wp, seaIce, trenchEnd: te, clam } = L.L;
  const pit = pg.pit; await at('pit rim', pit.x - 20, pit.rim + 6, pit.z); await at('pit mid', pit.x - 6, -75, pit.z); await at('pit floor', pit.x - 3, pit.floor + 4, pit.z); await at('post side', wp.x - 3, -14, wp.z - 5); await at('spawn', spawn.x, spawn.y, spawn.z);
  await at('spawn 6m', spawn.x, -6, spawn.z + 10);
  for (const [n, x, z] of L.beds) await at('kelp ' + n, x, -4, z);
  for (const [x, t] of L.tr) { await at('lip ' + x, x, -14, t.z - t.half - 4); await at('trench ' + x + ' mid', x, -Math.min(t.floor - 3, 50), t.z); await at('trench ' + x + ' floor', x, -(t.floor - 3), t.z); }
  await at('playground', pg.x, -40, pg.z); await at('playground edge', pg.x0 + 6, -38, pg.z);
  for (const g of pg.grottos || []) await at('grotto ' + g.name, g.inside.x, g.inside.y, g.inside.z);
  await at('crown below', cb.x, -30, cb.z - 15); await at('crown surface', cb.x, -0.6, cb.z - 40);
  await at('clam', clam.x, clam.y + 2, clam.z);
  await at('post', wp.x, -12, wp.z - 14);
  for (const hl of seaIce.holes.slice(0, 4)) await at('ice hole', hl.x, -6, hl.z);
  await at('trench end', te.x - 10, -95, te.z);
  await at('edge W', -200, -8, 40); await at('edge N', 0, -10, 170); await at('edge E', 200, -20, 60);
  console.log('WORST tri', WT, '@', wtAt, ' calls', WC, '@', wcAt);
  const errs = h.log.filter((l) => /pageerror|\[error\]/.test(l)); console.log('errors', errs.length, errs.slice(0, 3));
};
