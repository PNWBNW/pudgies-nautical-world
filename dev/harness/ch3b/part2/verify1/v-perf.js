// Waterville's budget: submitted triangles and draw calls per frame (as vfy/perf-rime.js counts them), over a grid
// across the whole map at the surface and at 3 m (four headings), plus every landmark at two pitches, plus the top-down
// spike all the way round the course. Budget 600k tris / 260 calls.
const V = require('./vlib.js');
module.exports = async (page, h) => {
  const mobile = process.argv.includes('--mobile');
  await page.addInitScript(() => {
    window.__tri = 0; window.__calls = 0;
    const P = WebGL2RenderingContext.prototype;
    const t = (mode, n, inst) => { window.__calls++; if (mode === 4) window.__tri += (n / 3) * inst; };
    const de = P.drawElements; P.drawElements = function (m, n, ...a) { t(m, n, 1); return de.call(this, m, n, ...a); };
    const da = P.drawArrays; P.drawArrays = function (m, f, n) { t(m, n, 1); return da.call(this, m, f, n); };
    const dei = P.drawElementsInstanced; P.drawElementsInstanced = function (m, n, ty, o, i) { t(m, n, i); return dei.call(this, m, n, ty, o, i); };
    const dai = P.drawArraysInstanced; P.drawArraysInstanced = function (m, f, n, i) { t(m, n, i); return dai.call(this, m, f, n, i); };
  });
  if (!mobile) await page.setViewportSize({ width: 844, height: 390 });
  const perFrame = () => page.evaluate(() => new Promise((res) => { requestAnimationFrame(() => { window.__tri = 0; window.__calls = 0; requestAnimationFrame(() => res({ tri: Math.round(window.__tri), calls: window.__calls })); }); }));
  await V.open(page, h, V.REAL, 'waterville');
  console.log('title', JSON.stringify(await perFrame()));
  await V.dive(page, 'snorkel');
  let WT = 0, WC = 0, wtAt = '', wcAt = '';
  const views = async (label, x, y, z, pitches = [0, -0.5], yaws = [0, 1.57, 3.14, 4.71], settle = 40) => {
    let wt = 0, wc = 0;
    for (const pitch of pitches) for (const yaw of yaws) {
      await page.evaluate(([x, y, z, yaw, pitch, n]) => { const d = window.__dive, P = d.P; d.input.state.enabled = false; for (let i = 0; i < n; i++) { P.pos.set(x, y, z); P.vel.set(0, 0, 0); P.yaw = yaw; P.pitch = pitch; P.air = 30; d.step(1 / 30); } }, [x, y, z, yaw, pitch, settle]);
      await page.waitForTimeout(60);
      const r = await perFrame();
      wt = Math.max(wt, r.tri); wc = Math.max(wc, r.calls);
    }
    if (wt > WT) { WT = wt; wtAt = label; } if (wc > WC) { WC = wc; wcAt = label; }
    return [wt, wc];
  };
  // grid
  const rows = [];
  for (let x = -160; x <= 160; x += 40) for (let z = -160; z <= 160; z += 40) {
    const s = await views(`grid ${x},${z} surface`, x, -0.4, z, [0.05], undefined, 25);
    const u = await views(`grid ${x},${z} 3m`, x, -3, z, [-0.2], undefined, 25);
    rows.push([x, z, s[0], s[1], u[0], u[1]]);
  }
  const top = rows.sort((a, b) => Math.max(b[2], b[4]) - Math.max(a[2], a[4])).slice(0, 5);
  console.log('grid worst five', JSON.stringify(top));
  // landmarks
  const L = await page.evaluate(() => window.__dive.world.landmarks);
  const B = L.wetBarn;
  const lm = [['spawn', L.spawn.x, -0.4, L.spawn.z], ['barn in', B.x, -3.5, B.z], ['barn pocket', B.x, -2.2, B.z], ['barn door', B.x0 - 6, -4, -50], ['pier under', L.pier.x, -1.5, L.pier.z - 3],
    ['marlow shore', L.marlow.x, -0.4, L.marlow.z - 30], ['marlow north', 0, -0.4, -30], ['saddle', L.saddleKey.x - 14, -0.4, L.saddleKey.z], ['arch', L.derby.arch.x + 8, -0.5, L.derby.arch.z + 3],
    ...L.corrals.map((c) => ['corral ' + c.id, c.x, -1, c.z - 12]), ...L.weeds.map((q) => ['weed ' + q.id, q.x, -1.5, q.z]), ...L.flats.map((f) => ['flat ' + f.id, f.x, -1, f.z]),
    ['dip', L.blueDip.x, -12, L.blueDip.z], ['dip floor', L.blueDip.x, -20, L.blueDip.z], ['pools', L.pools[0].x, -0.8, L.pools[0].z], ['middle', 0, -0.4, 0], ['middle 3m', 0, -3, 0]];
  for (const [n, x, y, z] of lm) { const r = await views(n, x, y, z); console.log(n.padEnd(16), 'tri', r[0], 'calls', r[1]); }
  console.log('FREE-SWIM WORST tri', WT, '@', wtAt, ' calls', WC, '@', wcAt);
  V.check('busiest free-swim view within 600k triangles', WT <= 600000, `${WT} @ ${wtAt}`);
  V.check('busiest free-swim view within 260 draw calls', WC <= 260, `${WC} @ ${wcAt}`);
  // the spike, all the way round
  let ST = 0, SC = 0;
  await page.evaluate(() => window.__dive.story.spike(true, { at: 0 }));
  for (let i = 0; i < 240; i += 12) {
    await page.evaluate((i) => { const d = window.__dive; d.story.spike(true, { at: i }); for (let k = 0; k < 30; k++) d.step(1 / 30); }, i);
    await page.waitForTimeout(60);
    const r = await perFrame(); ST = Math.max(ST, r.tri); SC = Math.max(SC, r.calls);
  }
  console.log('SPIKE WORST tri', ST, 'calls', SC);
  V.check('the top-down spike, all round the course, within budget', ST <= 600000 && SC <= 260, `${ST} / ${SC}`);
  await page.evaluate(() => window.__dive.story.spike(false));
  V.summary(h, 'v-perf' + (mobile ? ' mobile' : ''));
};
