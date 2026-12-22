// whole-frame triangles and calls at fixed places x 8 headings, mending day, after a swim in; max and mean per place. Also fish-only calls.
const L = require('./lib.js'), fs = require('fs');
const S = [['corral3 S', 42, -0.6, -78], ['corral3 N', 42, -2.4, -106], ['corral3 E', 55, -1.5, -92], ['corral3 W', 29, -1.5, -92], ['corral1 rim', -48, -1.5, -83], ['Barn W', -62, -2, -50], ['pier', -30, -1.4, -63], ['arrival', -96, -1.6, -126], ['Saddle N', 1, -1.4, 22], ['derby E', 70, -1.4, 60], ['derby N', -18, -1.4, 108], ['weed A', -106, -1.4, 90], ['open SE', 80, -1.4, -40]];
module.exports = async (page, h) => {
  await page.addInitScript(() => { window.__tri = 0; window.__calls = 0; const P = WebGL2RenderingContext.prototype, t = (m, n, i) => { window.__calls++; if (m === 4) window.__tri += n / 3 * i; };
    for (const [k, f] of [['drawElements', (a) => t(a[0], a[1], 1)], ['drawArrays', (a) => t(a[0], a[2], 1)], ['drawElementsInstanced', (a) => t(a[0], a[1], a[4])], ['drawArraysInstanced', (a) => t(a[0], a[2], a[3])]]) { const o = P[k]; P[k] = function (...a) { f(a); return o.apply(this, a); }; } });
  if (!L.mob) await page.setViewportSize({ width: 844, height: 390 });
  await L.gotoWV(page, h, L.seed7()); await L.dive(page); await L.setup(page); await page.waitForTimeout(1500);
  const out = {}; let ft = 0, fc = 0;
  for (let lap = 0; lap < (+process.env.LAPS || 2); lap++) for (const [n, x, y, z] of S) {
    const o = out[n] || (out[n] = { tri: [], calls: [] });
    for (let k = 0; k < 8; k++) {
      const r = await page.evaluate(([x, y, z, yaw, first]) => new Promise((res) => { const d = window.__dive, P = d.P; d.G.paused = false; for (let i = 0; i < (first ? 150 : 25); i++) { P.pos.set(x, y, z); P.vel.set(0, 0, 0); P.yaw = yaw; P.pitch = 0; P.air = 20; d.step(1 / 30); }
        requestAnimationFrame(() => { window.__tri = 0; window.__calls = 0; requestAnimationFrame(() => res([Math.round(window.__tri), window.__calls])); }); }), [x, y, z, k * Math.PI / 4 + lap * 0.4, k === 0]);
      o.tri.push(r[0]); o.calls.push(r[1]);
    }
  }
  const m = (l) => Math.round(l.reduce((a, b) => a + b, 0) / l.length); fs.writeFileSync(`${L.OUT}/view-${L.TAG}.json`, JSON.stringify(out));
  for (const n in out) console.log(n.padEnd(12), 'tri max', Math.max(...out[n].tri), 'mean', m(out[n].tri), '| calls max', Math.max(...out[n].calls), 'mean', m(out[n].calls));
  const T = Object.values(out).flatMap((o) => o.tri), C = Object.values(out).flatMap((o) => o.calls); console.log('ALL tri max', Math.max(...T), 'mean', m(T), 'calls max', Math.max(...C), 'mean', m(C)); L.summary(h);
};
