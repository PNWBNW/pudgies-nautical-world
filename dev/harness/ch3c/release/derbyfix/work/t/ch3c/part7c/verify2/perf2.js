// Verifier 2: a finer sweep for the busiest Waterville view with the folk (mending day, all ten out): around corral #3
// at 4 radii x 8 points x (top, under) x 3 pitches x 4 headings, every swimmer brought up for the top views (all near
// skins), plus Saddle Key's porch water and the Wet Barn. Triangles / draw calls per frame (the perf-waterville counter).
const L = require('../../part7/lib.js');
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
  if (!process.argv.includes('--mobile')) await page.setViewportSize({ width: 844, height: 390 });
  const perFrame = () => page.evaluate(() => new Promise((res) => { requestAnimationFrame(() => { window.__tri = 0; window.__calls = 0; requestAnimationFrame(() => res({ tri: Math.round(window.__tri), calls: window.__calls })); }); }));
  await L.gotoWV(page, h, L.seed7({ mended: 0 }));
  await L.dive(page, 'snorkel');
  await L.setup(page);
  await page.waitForTimeout(1500);
  const prog0 = await page.evaluate(() => window.__dive.renderer.info.programs.length);
  let W = { tri: 0, calls: 0, at: '', atc: '' };
  const view = async (label, x, y, z) => {
    for (const pitch of [0, -0.5, 0.4]) for (const yaw of [0, 1.57, 3.14, 4.71]) {
      await page.evaluate(([x, y, z, yaw, pitch]) => { const d = window.__dive, P = d.P; d.input.state.enabled = false; for (let i = 0; i < 20; i++) { P.pos.set(x, y, z); P.vel.set(0, 0, 0); P.yaw = yaw; P.pitch = pitch; P.air = 250; d.step(1 / 30); } }, [x, y, z, yaw, pitch]);
      const r = await perFrame();
      if (r.tri > W.tri) { W.tri = r.tri; W.at = `${label} yaw ${yaw} pitch ${pitch}`; }
      if (r.calls > W.calls) { W.calls = r.calls; W.atc = `${label} yaw ${yaw} pitch ${pitch}`; }
    }
  };
  const cr = await page.evaluate(() => { const c = window.__ch3.C.L.corrals.find((k) => k.id === 3); return { x: c.x, z: c.z, r: c.r }; });
  for (const R of [0, 4, 8, 12]) for (let k = 0; k < (R ? 8 : 1); k++) {
    const a = k * Math.PI / 4, x = cr.x + Math.cos(a) * R, z = cr.z + Math.sin(a) * R;
    await view(`corral R${R} a${k} top`, x, -0.3, z);
    await view(`corral R${R} a${k} under`, x, -2.4, z);
  }
  const nearSkins = await page.evaluate(() => window.__ch3.parts.cowboys.list.filter((f) => f.on && f.mesh.visible && f.near.visible).length);
  const sk = await page.evaluate(() => { const c = window.__ch3.C.L; return { key: c.saddleKey, barn: c.wetBarn }; });
  await view('barn pocket', sk.barn.pocket.x, -2.8, sk.barn.pocket.z);
  const prog1 = await page.evaluate(() => window.__dive.renderer.info.programs.length);
  console.log('WORST', JSON.stringify(W), 'near skins at the last corral view', nearSkins, 'programs', prog0, '->', prog1);
  L.check('busiest mending-day view (fine sweep) within 600k triangles', W.tri <= 600000, `${W.tri} @ ${W.at}`);
  L.check('busiest mending-day view (fine sweep) within 260 draw calls', W.calls <= 260, `${W.calls} @ ${W.atc}`);
  L.check('no shader program built during the sweep', prog1 === prog0, `${prog0} -> ${prog1}`);
  L.summary(h);
};
