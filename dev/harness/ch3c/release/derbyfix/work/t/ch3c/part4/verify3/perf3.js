// verify3/perf3.js: triangles and draw calls per frame on Waterville (counted at the WebGL calls, as vfy/perf-rime.js).
// 1) a sweep: every 30 m over the lagoon at the surface and 3 m down, 4 headings x 2 pitches, to find the busiest views;
// 2) the named views: the pier, the porch from the water, inside the Wet Barn, beside each rider, each corral;
// 3) the busiest three views of the sweep again with ALL ten folk and the three riders gathered 4 to 11 m in front of
//    the camera (full detail), and once with them at 13 to 20 m (the far skin). Budget 600k / 260 (CHAPTER3.md).
const V = require('./v3lib.js');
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
  await V.gotoWV(page, h, V.seedStep('grapes', { talked: ['hello', 'hattie', 'dusty'] }));
  await V.dive(page, 'scuba');
  const fl = await page.evaluate(() => { const w = window.__dive.world, o = []; for (let z = -165; z <= 165; z += 30) for (let x = -165; x <= 165; x += 30) o.push([x, z, w.floorDepth ? w.floorDepth(x, z) : 6]); return o; });
  let W = { tri: 0, calls: 0 };
  const views = [];
  const at = async (label, x, y, z, gather) => {
    let wt = 0, wc = 0, best = null;
    for (const pitch of [0, -0.45]) for (const yaw of [0, 1.57, 3.14, 4.71]) {
      await page.evaluate(([x, y, z, yaw, pitch, gather]) => {
        const d = window.__dive, P = d.P; d.input.state.enabled = false;
        for (let i = 0; i < 40; i++) { P.pos.set(x, y, z); P.vel.set(0, 0, 0); P.yaw = yaw; P.pitch = pitch; P.air = 250; d.step(1 / 30); }
        if (gather) {   // all of them in front of the camera
          const c = window.__ch3.parts.cowboys, fx = Math.sin(yaw), fz = Math.cos(yaw), rx = Math.cos(yaw), rz = -Math.sin(yaw);
          let k = 0;
          for (const f of c.list) {
            const dist = gather[0] + (k % 4) * gather[1], side = ((k % 5) - 2) * 1.6, px = x + fx * dist + rx * side, pz = z + fz * dist + rz * side, py = y - 0.6;
            if (f.rider) { const r = f.rider; r.px.fill(px); r.pz.fill(pz); r.py.fill(py); r.rest = 1e9; }
            else c.place(f.id, { x: px, y: py, z: pz, yaw: yaw + Math.PI });
            k++;
          }
          for (let i = 0; i < 6; i++) d.step(1 / 30);
        }
      }, [x, y, z, yaw, pitch, gather || null]);
      await page.waitForTimeout(120);
      const r = await perFrame();
      const vis = gather ? await page.evaluate(() => { const c = window.__ch3.parts.cowboys; return c.list.filter((f) => f.mesh.visible).length + c.riders.filter((r) => r.mount.visible).length; }) : null;
      if (r.tri > wt) { wt = r.tri; best = { yaw, pitch, vis }; } wc = Math.max(wc, r.calls);
    }
    views.push({ label, x, y, z, tri: wt, calls: wc });
    W.tri = Math.max(W.tri, wt); W.calls = Math.max(W.calls, wc);
    console.log(label.padEnd(34), 'worst tri', wt, 'calls', wc, best && best.vis !== null ? 'drawn folk+mounts ' + best.vis : '');
    return { tri: wt, calls: wc };
  };
  for (const [x, z, dep] of fl) { await at(`grid ${x},${z} surface`, x, -0.5, z); if (dep > 4) await at(`grid ${x},${z} 3 m`, x, -3, z); }
  const L = await page.evaluate(() => window.__dive.world.landmarks);
  const ha = await V.folk(page, 'hattie'), du = await V.folk(page, 'dusty');
  await at('pier, by Ma Hattie', ha.ax, -0.4, ha.az - 4);
  await at('porch from the water', L.saddleKey.porch.x, -0.4, L.saddleKey.porch.z - 5);
  await at('Wet Barn pocket', L.wetBarn.pocket.x, -2.6, L.wetBarn.pocket.z);
  await at('Wet Barn floor by Dusty', du.ax + 2, du.ay, du.az);
  for (const c of L.corrals) await at('corral ' + c.id, c.x, -1.5, c.z - c.r - 3);
  for (const id of ['sunny', 'rosa', 'abe']) { const f = await V.folk(page, id); await at('beside ' + id, f.x + 2.5, id === 'rosa' ? f.y : -0.4, f.z); }
  const top = views.slice().sort((a, b) => b.tri - a.tri).slice(0, 3);
  for (const v of top) { await at('ALL FOLK near @ ' + v.label, v.x, v.y, v.z, [4, 2.3]); await at('ALL FOLK far @ ' + v.label, v.x, v.y, v.z, [13, 2.3]); }
  console.log('WORST tri', W.tri, 'calls', W.calls);
  V.check('worst view, all folk in view included, is under 600k triangles', W.tri < 600000, String(W.tri));
  V.check('and under 260 draw calls', W.calls < 260, String(W.calls));
  V.summary(h);
};
