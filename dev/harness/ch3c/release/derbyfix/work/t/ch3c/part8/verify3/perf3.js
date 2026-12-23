// Perf with six riders on screen: submitted triangles and draw calls per real frame (WebGL calls counted, the
// vfy/perf-rime.js pattern), 844x390. At the line (4 headings), the 3-2-1, every ~2 s of a whole race (bot), forced
// six-rider packs at 12 points round the course (everyone within 6 m ahead of you, both laps' features), Jinx's card by
// the arch. Riders in view counted from the camera frustum. Shader programs counted: none compiled after the 3-2-1.
// Budget 600k / 260 (the brief's aim 480k / 210).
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
  const perFrame = () => page.evaluate(() => new Promise((res) => { requestAnimationFrame(() => { window.__tri = 0; window.__calls = 0; requestAnimationFrame(() => {
    const d = window.__dive, cam = d.camera, D = window.__ch3.parts.derby, F = new (cam.frustumCulled === undefined ? Object : Object)();
    const M = cam.projectionMatrix.clone().multiply(cam.matrixWorldInverse); const fr = new (Object.getPrototypeOf(d.scene).constructor === Object ? Object : Object)();
    let inView = 0; const Fr = window.__Fr || (window.__Fr = new (window.__THREE_Frustum || Object)());
    res({ tri: Math.round(window.__tri), calls: window.__calls, programs: d.renderer.info.programs.length, riders: D.riders.filter((r) => r.h && r.h.visible).length });
  }); }); }));
  await V.L.gotoWV(page, h, V.L.seed8()); await V.L.dive(page, 'snorkel'); await V.setup(page);
  // riders in the camera's view (three's Frustum via the camera's own module)
  const inView = () => page.evaluate(async () => { const T = await import('./vendor/three.module.min.js'); const d = window.__dive, cam = d.camera, D = window.__ch3.parts.derby; cam.updateMatrixWorld(); const f = new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); return D.riders.filter((r) => r.h && r.h.visible && f.containsPoint(new T.Vector3(r.x, -0.2, r.z))).length; });
  let W = { tri: 0, calls: 0, triAt: '', callsAt: '' };
  const rec = (label, r, n) => { console.log(label.padEnd(30), 'tri', r.tri, 'calls', r.calls, 'riders in view', n, 'programs', r.programs); if (r.tri > W.tri) { W.tri = r.tri; W.triAt = label + ` (${n} in view)`; } if (r.calls > W.calls) { W.calls = r.calls; W.callsAt = label + ` (${n} in view)`; } };
  await V.atLine(page, 1);
  for (const yaw of [0, 1.57, 3.14, 4.71]) {
    await page.evaluate((y) => { const R = window.__ch3.parts.ride, V = window.__v3; R.yaw = y; R.h.yaw = y; for (let i = 0; i < 40; i++) V.tick(); }, yaw);
    await page.waitForTimeout(200); rec('line yaw ' + yaw, await perFrame(), await inView());
  }
  await V.atLine(page, 1);
  await V.tapB(page);
  await page.evaluate(() => { const V = window.__v3; for (let i = 0; i < 30; i++) V.tick(); });
  let six = 0;
  for (let k = 0; k < 4; k++) { await page.waitForTimeout(150); const n = await inView(); const r = await perFrame(); rec('3-2-1 #' + k, r, n); six = Math.max(six, n); await page.evaluate(() => { for (let i = 0; i < 15; i++) window.__v3.tick(); }); }
  const prog0 = (await perFrame()).programs;
  // the race, sampled
  await page.evaluate((o) => window.__v3.start(o), { seed: 2, help: true, react: 1.5, ringP: 0.7 });
  for (let T = 0; T < 300; T += 2) {
    const st = await page.evaluate(() => { window.__v3.ticks(60); const D = window.__ch3.parts.derby; return { done: D.me.done, raceT: D.state().raceT }; });
    await page.waitForTimeout(60);
    rec('race t' + Math.round(st.raceT), await perFrame(), await inView());
    if (st.done) break;
  }
  const progRace = (await perFrame()).programs;
  // forced packs: everyone just ahead of you, at points round the course (your race paused: the riders placed each frame)
  for (const s of [5, 60, 100, 125, 175, 238, 300, 350, 400, 445, 520, 590]) {
    await page.evaluate((s) => { const c = window.__ch3, D = c.parts.derby, R = c.parts.ride, V = window.__v3; const p = D.posAt(s - 6, 0), q = D.sample(s - 6); R.warp(p.x, p.z, Math.atan2(q.tx, q.tz)); D.riders.forEach((r, i) => { const a = D.posAt(s + 1 + (i % 3) * 3, ((i % 2) ? 2.5 : -2.5)); r.x = a.x; r.z = a.z; r.yaw = Math.atan2(q.tx, q.tz); r.h.visible = true; }); window.__dive.step(1 / 30); }, s);
    await page.evaluate((s) => { const c = window.__ch3, D = c.parts.derby, q = D.sample(s); for (let k = 0; k < 4; k++) { D.riders.forEach((r, i) => { const a = D.posAt(s + 1 + (i % 3) * 3, ((i % 2) ? 2.5 : -2.5)); r.x = a.x; r.z = a.z; r.yaw = Math.atan2(q.tx, q.tz); }); window.__dive.step(1 / 30); } }, s);
    await page.waitForTimeout(100);
    rec('pack s' + s, await perFrame(), await inView());
  }
  const progEnd = (await perFrame()).programs;
  console.log('six riders in view at the 3-2-1:', six);
  V.check('six riders on screen measured (5 riders + you in view at the 3-2-1)', six >= 5, String(six));
  console.log('WORST tri', W.tri, '@', W.triAt, ' calls', W.calls, '@', W.callsAt);
  V.check('under 600k triangles at the busiest derby view', W.tri <= 600000, `${W.tri} @ ${W.triAt}`);
  V.check('under 260 draw calls at the busiest derby view', W.calls <= 260, `${W.calls} @ ${W.callsAt}`);
  console.log((W.tri <= 480000 && W.calls <= 210 ? 'AIM MET' : 'AIM MISSED') + ' (480k / 210)');
  V.check('no shader program compiled after the 3-2-1', progRace === prog0 && progEnd === prog0, JSON.stringify({ prog0, progRace, progEnd }));
  V.summary(h);
};
