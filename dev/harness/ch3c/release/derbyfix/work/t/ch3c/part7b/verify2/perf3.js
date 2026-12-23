// verify2: submitted triangles and draw calls per frame on mending day, with the guide (beacon + floats) shown, from the
// barn door along the floats to corral #3, four headings and two pitches each, at the top and 3 m down; and the shader
// programs built (none mid-dive). Budget ~600k triangles / 260 draw calls.
const L = require('../lib.js');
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
  await L.gotoWV(page, h, L.seed7()); await L.dive(page, 'snorkel'); await L.setup(page);
  const perFrame = () => page.evaluate(() => new Promise((res) => { requestAnimationFrame(() => { window.__tri = 0; window.__calls = 0; requestAnimationFrame(() => res({ tri: Math.round(window.__tri), calls: window.__calls })); }); }));
  const G = await page.evaluate(() => { const c = window.__ch3; c.parts.story.hide?.(); const cr = c.C.L.corrals.find((k) => k.id === 3); return { door: c.C.L.wetBarn.door, route: c.parts.mend.route, cr: { x: cr.x, z: cr.z } }; });
  const prog0 = await page.evaluate(() => window.__dive.renderer.info.programs.length);
  const spots = [['door', G.door.x - 3, G.door.z], ...G.route.map((f, i) => ['float ' + i, f.x, f.z]), ['corral 3', G.cr.x - 10, G.cr.z], ['corral 3 in', G.cr.x, G.cr.z]];
  let WT = 0, WC = 0, at = '', guideOn = 0;
  for (const [label, x, z] of spots) for (const y of [-0.35, -3]) {
    let wt = 0, wc = 0;
    for (const pitch of [0, -0.4]) for (const yaw of [0, 1.57, 3.14, 4.71]) {
      const vis = await page.evaluate(([x, y, z, yaw, pitch]) => { const d = window.__dive, P = d.P, B = window.__b; B.bot = true; B.thr = 0; for (let i = 0; i < 20; i++) { P.pos.set(x, y, z); P.vel.set(0, 0, 0); P.air = 30; P.yaw = yaw; P.pitch = pitch; B.tick(); } B.bot = false; d.input.state.enabled = false; P.pos.set(x, y, z); return window.__ch3.parts.mend.meshes.beacon.visible; }, [x, y, z, yaw, pitch]);
      if (vis) guideOn++;
      const r = await perFrame();
      wt = Math.max(wt, r.tri); wc = Math.max(wc, r.calls);
    }
    if (wt > WT) { WT = wt; at = label + ' ' + y; } WC = Math.max(WC, wc);
    console.log(`${label} y ${y}`.padEnd(22), 'worst tri', wt, 'calls', wc);
  }
  const prog1 = await page.evaluate(() => window.__dive.renderer.info.programs.length);
  console.log(JSON.stringify({ WT, WC, at, prog0, prog1, guideOn }));
  L.check(`worst triangles ${WT} (${at}) under 600k`, WT < 600000);
  L.check(`worst draw calls ${WC} under 260`, WC < 260);
  L.check(`the guide was shown while measured (${guideOn} views)`, guideOn > 0);
  L.check(`no shader program built mid-dive (${prog0} -> ${prog1})`, prog1 === prog0);
  L.summary(h);
};
