// verify1: perf along the new guide's route on mending day (the floats and beacon in view): the barn door (top and
// 3 m down), each float, and 20 m short of the corral; 4 headings x 2 pitches; tris and draw calls per frame (the
// perf7 counter), budget 600k / 260; no shader program built after 2 s into the dive.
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
  if (!process.argv.includes('--mobile')) await page.setViewportSize({ width: 844, height: 390 });
  const perFrame = () => page.evaluate(() => new Promise((res) => { requestAnimationFrame(() => { window.__tri = 0; window.__calls = 0; requestAnimationFrame(() => res({ tri: Math.round(window.__tri), calls: window.__calls })); }); }));
  await L.gotoWV(page, h, L.seed7());
  await L.dive(page, 'snorkel'); await L.setup(page);
  await page.waitForTimeout(2000);
  const prog0 = await page.evaluate(() => window.__dive.renderer.info.programs.length);
  const G = await page.evaluate(() => { const c = window.__ch3, m = c.parts.mend, cr = c.C.L.corrals.find((k) => k.id === 3); return { route: m.route, door: c.C.L.wetBarn.door, cr: { x: cr.x, z: cr.z } }; });
  const spots = [['door top', G.door.x - 3, -0.4, G.door.z], ['door 3 m down', G.door.x - 2, -3, G.door.z]];
  G.route.forEach((f, i) => spots.push([`float ${i}`, f.x + 1.5, -0.4, f.z + 1.5]));
  spots.push(['20 m short', G.cr.x - 20, -0.4, G.cr.z + 3]);
  let WT = 0, WC = 0, at = '', guideOn = true;
  for (const [label, x, y, z] of spots) {
    let wt = 0, wc = 0;
    for (const pitch of [0, -0.5]) for (const yaw of [0, 1.57, 3.14, 4.71]) {
      const vis = await page.evaluate(([x, y, z, yaw, pitch]) => { const d = window.__dive, P = d.P; d.input.state.enabled = false; for (let i = 0; i < 40; i++) { P.pos.set(x, y, z); P.vel.set(0, 0, 0); P.yaw = yaw; P.pitch = pitch; P.air = 250; d.step(1 / 30); } const m = window.__ch3.parts.mend.meshes; return m.beacon.visible && m.floats.visible; }, [x, y, z, yaw, pitch]);
      guideOn = guideOn && vis;
      await page.waitForTimeout(80);
      const r = await perFrame();
      wt = Math.max(wt, r.tri); wc = Math.max(wc, r.calls);
    }
    if (wt > WT) { WT = wt; at = label; } WC = Math.max(WC, wc);
    console.log(label.padEnd(16), 'worst tri', wt, 'calls', wc);
  }
  const prog1 = await page.evaluate(() => window.__dive.renderer.info.programs.length);
  L.check(`the guide was shown at every spot`, guideOn);
  L.check(`route views within 600k tris (${WT} @ ${at})`, WT < 600000);
  L.check(`route views within 260 draw calls (${WC})`, WC < 260);
  L.check(`no shader program built mid-dive (${prog0} -> ${prog1})`, prog0 === prog1);
  L.summary(h);
};
