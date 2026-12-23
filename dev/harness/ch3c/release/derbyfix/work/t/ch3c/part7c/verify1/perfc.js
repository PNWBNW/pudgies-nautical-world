// Perf with the folk swimming: triangles and draw calls per rendered frame (counted at the GL calls), 844x390, at the
// views with the most folk close up (the near, full-ring skins): mending day at corral #3 from inside the ring and
// close to the workers (up and below), the Saddle Key group all up treading, Hattie by the pier, Dusty up in the barn.
// Also: no shader program compiled after 2 s into the dive while swimmers rise, sink and swap poses.
// node harness.js ch3c/part7c/verify1/perfc.js [--mobile]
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
  let WT = 0, WC = 0, wtAt = '', wcAt = '';
  const at = async (label, x, y, z, n = 8) => {
    let wt = 0, wc = 0, near = 0;
    for (let k = 0; k < n; k++) {
      const yaw = (k / n) * 6.283, pitch = k % 2 ? -0.35 : 0.05;
      near = await page.evaluate(([x, y, z, yaw, pitch]) => { const d = window.__dive, P = d.P; d.input.state.enabled = false; for (let i = 0; i < 30; i++) { P.pos.set(x, y, z); P.vel.set(0, 0, 0); P.yaw = yaw; P.pitch = pitch; P.air = 250; d.step(1 / 30); } return window.__ch3.parts.cowboys.list.filter((f) => f.mesh.visible && f.near.visible).length; }, [x, y, z, yaw, pitch]);
      await page.waitForTimeout(80);
      const r = await perFrame();
      wt = Math.max(wt, r.tri); wc = Math.max(wc, r.calls);
    }
    if (wt > WT) { WT = wt; wtAt = label; } if (wc > WC) { WC = wc; wcAt = label; }
    console.log('  ' + label.padEnd(36), 'worst tri', wt, 'worst calls', wc, 'near-skin folk', near);
  };
  // mending day: everyone at corral #3
  await L.gotoWV(page, h, L.seed7());
  await L.dive(page, 'snorkel');
  await page.waitForFunction(() => window.__ch3 && window.__ch3.parts && window.__ch3.parts.cowboys, null, { timeout: 60000 });
  await L.setup(page);
  await page.waitForTimeout(2000);
  const prog0 = await page.evaluate(() => window.__dive.renderer.info.programs.length);
  const G = await page.evaluate(() => { const c = window.__ch3, cr = c.C.L.corrals.find((k) => k.id === 3), cb = c.parts.cowboys; for (let i = 0; i < 90; i++) window.__b.tick(); const p = {}; for (const f of cb.list) if (f.on) p[f.id] = { x: f.pos.x, y: f.pos.y, z: f.pos.z, sx: f.spot.x, sz: f.spot.z }; return { cr: { x: cr.x, z: cr.z, r: cr.r }, p }; });
  const { cr, p } = G;
  await at('mend: in the ring, under', cr.x, -2.4, cr.z);
  await at('mend: in the ring, top (all up)', cr.x, -0.3, cr.z);
  for (const id of ['barnaby', 'jinx', 'dusty', 'hattie', 'pip']) if (p[id]) { await at(`mend: by ${id}, top`, p[id].sx + 2, -0.3, p[id].sz + 2); await at(`mend: by ${id}, under`, p[id].x + 2.5, Math.max(p[id].y, -3.5), p[id].z + 2.5); }
  for (const a of [0, 1.57, 3.14, 4.71]) await at(`mend: ring ${a} top`, cr.x + Math.cos(a) * (cr.r + 6), -0.3, cr.z + Math.sin(a) * (cr.r + 6));
  const progMend = await page.evaluate(() => window.__dive.renderer.info.programs.length);
  // an ordinary day: Saddle Key's group, the pier, the barn
  await page.evaluate((s) => localStorage.setItem('deep-breath-v1', JSON.stringify(s)), L.seedStep('grapes', { talked: ['hello', 'hattie', 'dusty'] }));
  await page.reload(); await L.ready(page); await page.waitForTimeout(300);
  await L.dive(page, 'snorkel');
  await page.waitForFunction(() => window.__ch3 && window.__ch3.parts && window.__ch3.parts.cowboys, null, { timeout: 60000 });
  await L.setup(page);
  await page.waitForTimeout(2000);
  const prog2 = await page.evaluate(() => window.__dive.renderer.info.programs.length);
  const Q = await page.evaluate(() => { const cb = window.__ch3.parts.cowboys, o = {}; for (const f of cb.list) if (f.on && !f.rider) o[f.id] = { sx: f.spot.x, sz: f.spot.z }; return o; });
  await at('Saddle Key group, top (all up)', (Q.hollis.sx + Q.pip.sx) / 2, -0.3, Q.hollis.sz - 3, 12);
  await at('Saddle Key group, under', (Q.hollis.sx + Q.pip.sx) / 2, -1.4, Q.hollis.sz - 6, 8);
  await at('Hattie by the pier', Q.hattie.sx + 2, -0.3, Q.hattie.sz - 2);
  await at('Dusty up in the barn pocket', Q.dusty.sx - 2.5, -2.8, Q.dusty.sz);
  const prog3 = await page.evaluate(() => window.__dive.renderer.info.programs.length);
  console.log('WORST tri', WT, '@', wtAt, ' calls', WC, '@', wcAt, ' programs mend', prog0, '->', progMend, ' day', prog2, '->', prog3);
  L.check('busiest folk views within 600k triangles', WT <= 600000, `${WT} @ ${wtAt}`);
  L.check('busiest folk views within 260 draw calls', WC <= 260, `${WC} @ ${wcAt}`);
  L.check('no shader program compiled after 2 s in (mending day; ordinary day) as swimmers rise/sink/swap poses', progMend === prog0 && prog3 === prog2, `${prog0}->${progMend}; ${prog2}->${prog3}`);
  L.summary(h);
};
