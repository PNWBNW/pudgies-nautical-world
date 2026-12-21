// verify2/perf.js: submitted triangles and draw calls per frame (the vfy/perf-rime.js counting), with ALL the folk in
// view at the busiest Waterville view (corral #1, per ch3c/part3b/perf-waterville.js) and at each folk's own place,
// both outfits; plus: shader programs compiled after the dive started, and the scene node count the folk add.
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
  const mobile = process.argv.includes('--mobile');
  if (!mobile) await page.setViewportSize({ width: 844, height: 390 });
  const perFrame = () => page.evaluate(() => new Promise((res) => { requestAnimationFrame(() => { window.__tri = 0; window.__calls = 0; requestAnimationFrame(() => res({ tri: Math.round(window.__tri), calls: window.__calls })); }); }));
  await V.gotoWV(page, h, V.seedStep('arrive'));
  await page.waitForTimeout(1500);
  await V.dive(page, 'scuba');
  await page.evaluate(() => { window.__dive.input.state.enabled = false; });
  await V.run(page, 2); await page.waitForTimeout(500);
  const progs0 = await page.evaluate(() => window.__dive.renderer.info.programs.length);
  const nodes = await page.evaluate(() => { let n = 0; window.__dive.scene.traverse(() => n++); const c = window.__ch3.parts.cowboys; let m = 0; for (const f of c.list) f.mesh.traverse(() => m++); for (const r of c.riders) r.mount.traverse(() => m++); return { scene: n, folk: m, mats: new Set(c.list.map((f) => f.mesh.material.uuid)).size }; });
  console.log('scene nodes', nodes.scene, 'folk+mount nodes', nodes.folk, 'folk materials', nodes.mats);
  let WT = 0, WC = 0, at0 = '';
  const at = async (label, x, y, z, yaws = [0, 1.57, 3.14, 4.71], pitches = [0, -0.4]) => {
    let wt = 0, wc = 0, vis = 0;
    for (const outfit of ['scuba', 'snorkel']) for (const pitch of pitches) for (const yaw of yaws) {
      await page.evaluate(([x, y, z, yaw, pitch, o]) => { const d = window.__dive, P = d.P; if (P.outfit !== o) d.setOutfit(o); for (let i = 0; i < 45; i++) { P.pos.set(x, y, z); P.vel.set(0, 0, 0); P.yaw = yaw; P.pitch = pitch; P.air = 250; d.step(1 / 30); } }, [x, y, z, yaw, pitch, outfit]);
      await page.waitForTimeout(120);
      const r = await perFrame();
      vis = Math.max(vis, await page.evaluate(() => { const d = window.__dive, cam = d.camera; const fr = new (cam.projectionMatrix.constructor)(); const THREE_F = window.__frust; let n = 0; for (const f of window.__ch3.parts.cowboys.list) if (f.mesh.visible) { const v = f.mesh.position.clone().project(cam); if (Math.abs(v.x) < 1 && Math.abs(v.y) < 1 && v.z < 1) n++; } return n; }));
      wt = Math.max(wt, r.tri); wc = Math.max(wc, r.calls);
    }
    if (wt > WT) { WT = wt; at0 = label; } WC = Math.max(WC, wc);
    console.log(label.padEnd(34), 'worst tri', wt, 'worst calls', wc, 'folk on screen', vis);
    return { wt, wc, vis };
  };
  const f = (id) => V.folk(page, id);
  const ha = await f('hattie'), du = await f('dusty'), ho = await f('hollis');
  await at('pier by Ma Hattie (surface)', ha.ax - 2, -0.4, ha.az - 5);
  await at('Wet Barn by Dusty', du.ax - 3, du.ay, du.az);
  await at('porch (surface)', ho.ax, -0.4, ho.az - 4);
  // everyone at the busiest view: corral #1, the ten folk in a row, the three riders and their mounts beside them
  await page.evaluate(() => {
    const c = window.__ch3.parts.cowboys, L = window.__dive.world.landmarks, k = L.corrals[0], w = window.__dive.world;
    let i = 0;
    for (const f of c.list) { if (f.rider) continue; const x = k.x - 7 + i * 2, z = k.z; c.place(f.id, { x, y: -w.floorDepth(x, z), z, yaw: Math.PI, turn: false }); i++; }
    c.TUNE.SEE = 1e4;
    for (const r of c.riders) { const j = c.riders.indexOf(r); r.len = 1e-3; r.px.fill(k.x - 4 + j * 4); r.pz.fill(k.z - 3); r.py.fill(-2.2); r.s = 0; r.v = 0; r.rest = 1e9; }
  });
  const k = await page.evaluate(() => window.__dive.world.landmarks.corrals[0]);
  const all = await at('ALL folk + 3 mounts at corral #1 (under)', k.x, -2.6, k.z + 12, [3.14, 2.8, 3.5], [0, -0.2]);
  await page.screenshot({ path: V.SHOTS + `/perf-all${mobile ? '-m' : ''}.png` });
  const all2 = await at('ALL folk at corral #1 (surface)', k.x, -0.4, k.z + 13, [3.14, 2.8, 3.5], [0, -0.3]);
  // and the whole perf-waterville worst view (corral 1 under, all headings) with the folk there
  const all3 = await at('corral 1 under, all headings, folk there', k.x, -3, k.z);
  const progs1 = await page.evaluate(() => window.__dive.renderer.info.programs.length);
  console.log('WORST', WT, '@', at0, 'calls', WC);
  V.check('all ten folk on screen in the gathered view', all.vis >= 10 || all2.vis >= 10, `${all.vis} / ${all2.vis}`);
  V.check('busiest view with all folk within 600k triangles', WT <= 600000, String(WT));
  V.check('busiest view with all folk within 260 draw calls', WC <= 260, String(WC));
  V.check('no shader program compiled after the dive started', progs1 === progs0, `${progs0} -> ${progs1}`);
  V.check('folk share one material', nodes.mats === 1, String(nodes.mats));
  V.summary(h);
};
