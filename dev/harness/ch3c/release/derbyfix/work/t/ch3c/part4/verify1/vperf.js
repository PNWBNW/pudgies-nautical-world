// Adversarial perf: at the busiest Waterville views (pier, town, Saddle Key, corrals, Wet Barn, a weed bed), every one of
// the ten folk and the three riders' mounts is placed in a fan 5-12 m in front of the camera, for 4 headings x 2 pitches.
// Budget 600k tris / 260 draw calls. Also: no shader program compiled after the dive started. 844x390 (and --mobile).
const V = require('./vlib.js');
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
  await V.gotoWV(page, h, V.seedStep('grapes', { talked: ['hello', 'hattie', 'dusty'] })); await page.waitForTimeout(1200);
  await V.dive(page, 'scuba');
  await page.evaluate(() => { window.__dive.input.state.enabled = false; });
  await V.run(page, 2); await page.waitForTimeout(300);
  const progs0 = await page.evaluate(() => window.__dive.renderer.info.programs.length);
  const W = await page.evaluate(() => window.__dive.world.landmarks);
  let WT = 0, WC = 0, at1 = '', at2 = '', vis = 0;
  async function view(label, x, y, z) {
    for (const pitch of [0, -0.45]) for (const yaw of [0, 1.57, 3.14, 4.71]) {
      const n = await page.evaluate(([x, y, z, yaw, pitch]) => {
        const d = window.__dive, P = d.P, c = window.__ch3.parts.cowboys;
        const fx = Math.sin(yaw), fz = Math.cos(yaw), rx = Math.cos(yaw), rz = -Math.sin(yaw);
        let i = 0;
        for (const f of c.list) { if (f.rider) continue; const k = i - 3.5, dd = 6 + (i % 3) * 2.5; c.place(f.id, { x: x + fx * dd + rx * k * 1.4, y: y - 0.8, z: z + fz * dd + rz * k * 1.4, yaw: yaw + Math.PI }); i++; }
        let j = 0;
        for (const r of c.riders) { const k = j - 1; r.len = 1e-3; r.px.fill(x + fx * 10 + rx * k * 3.5); r.pz.fill(z + fz * 10 + rz * k * 3.5); r.py.fill(y - 0.5); r.s = 0; r.v = 0; r.rest = 1e9; j++; }
        for (let s = 0; s < 45; s++) { P.pos.set(x, y, z); P.vel.set(0, 0, 0); P.yaw = yaw; P.pitch = pitch; P.air = 250; d.step(1 / 30); }
        return c.list.filter((f) => f.mesh.visible).length;
      }, [x, y, z, yaw, pitch]);
      await page.waitForTimeout(120);
      const r = await perFrame();
      vis = Math.max(vis, n);
      if (r.tri > WT) { WT = r.tri; at1 = `${label} yaw ${yaw} pitch ${pitch}`; }
      if (r.calls > WC) { WC = r.calls; at2 = `${label} yaw ${yaw} pitch ${pitch}`; }
    }
    console.log(label.padEnd(24), 'running worst', WT, WC);
  }
  const { pier, wetBarn: b, saddleKey: k } = W;
  await view('pier mid surface', pier.x, -0.3, pier.z - 5); await view('pier mid under', pier.x, -3, pier.z - 5);
  await view('town surface', W.marlow.x, -0.3, W.marlow.z - W.marlow.rz - 6);
  await view('Saddle Key surface', k.x, -0.3, k.z - k.r - 6); await view('Saddle Key under', k.x, -2.5, k.z - k.r - 6);
  for (const c of W.corrals) await view('corral ' + c.id, c.x, -Math.max(c.y - 1.5, 1.2), c.z - c.r - 3);
  await view('Wet Barn door', b.door.x - 3, b.door.y, b.door.z);
  for (const w of W.weeds.slice(0, 2)) await view('weed ' + w.id, w.x, -Math.min(w.floor - 1.5, 6), w.z);
  await page.screenshot({ path: __dirname + '/shots/vperf-last.png' });
  const progs1 = await page.evaluate(() => window.__dive.renderer.info.programs.length);
  console.log('WORST tri', WT, '@', at1, '| calls', WC, '@', at2, '| folk drawn at once (max)', vis);
  V.check('all folk in view: <= 600k tris', WT <= 600000, String(WT));
  V.check('all folk in view: <= 260 draw calls', WC <= 260, String(WC));
  V.check('no new shader programs after dive start', progs1 === progs0, `${progs0} -> ${progs1}`);
  V.summary(h);
};
