// Stress: the busiest Waterville views (corral 1, pier far end, town) with everything part 5 adds pulled into view at
// once: all 7 wild stallions 6 to 14 m in front, a pile of 6 dropped, a stallion grazing, the grape pip. 4 headings x
// 2 pitches each. Budget 600k / 260.
const L = require('./vlib.js');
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
  await L.gotoWV(page, h, L.seedV('catch', { grapes: 6 }));
  await L.dive(page, 'snorkel');
  await L.setup(page);
  // a grazing visitor at weed B (it stays: no noticing)
  await page.evaluate(() => {
    const d = window.__dive, P = d.P, B = window.__v, g = B.parts.grapes, sn = B.parts.sneak, Wp = g.patches[1];
    for (let i = 0; i < 6; i++) { P.pos.set(Wp.x, -0.35, Wp.z); P.vel.set(0, 0, 0); B.tick(); }
    for (let k = 0; k < 6; k++) { B.tap('b'); B.idle(0.2); }
    sn.TUNE.SEEN_RATE = 0; sn.TUNE.HEARD_RATE = 0; sn.TUNE.FAST_K = 0; sn.TUNE.EAT = 1e9;
    let T = 0; while (!(sn.visit && sn.visit.state === 'graze') && T < 30) { P.pos.set(Wp.x, -0.35, Wp.z); B.tick(); T += 1 / 30; }
  });
  let WT = 0, WC = 0, at = '';
  const view = async (label, x, y, z) => {
    let wt = 0, wc = 0;
    for (const pitch of [0, -0.5]) for (const yaw of [0, 1.57, 3.14, 4.71]) {
      await page.evaluate(([x, y, z, yaw, pitch]) => {
        const d = window.__dive, P = d.P, B = window.__v, st = B.parts.stallion, sn = B.parts.sneak; d.input.state.enabled = false;
        for (let i = 0; i < 20; i++) {
          P.pos.set(x, y, z); P.vel.set(0, 0, 0); P.yaw = yaw; P.pitch = pitch; P.air = 30;
          // the herd and the visitor, in front
          const all = st.wild; all.forEach((h, k) => { const dd = 6 + k * 1.2, s = (k - 3) * 0.18; h.pos.set(x + Math.sin(yaw + s) * dd, Math.min(-1.2, y - 0.5), z + Math.cos(yaw + s) * dd); h.state = h.owner ? h.state : 'graze'; h.t = 9; h.visible = true; });
          B.tick();
        }
      }, [x, y, z, yaw, pitch]);
      await page.waitForTimeout(120);
      const r = await perFrame(); wt = Math.max(wt, r.tri); wc = Math.max(wc, r.calls);
    }
    if (wt > WT) { WT = wt; at = label; } WC = Math.max(WC, wc);
    console.log(label.padEnd(24), wt, wc);
  };
  const W = await page.evaluate(() => window.__dive.world.landmarks);
  for (const c of W.corrals) await view('corral ' + c.id + ' surface', c.x, -0.3, c.z - c.r - 3);
  await view('pier far end surface', W.pier.x1 - 4, -0.3, W.pier.z);
  await view('town surface', W.marlow.x, -0.3, W.marlow.z - W.marlow.rz - 6);
  await view('weed B surface', W.weeds[1].x, -0.35, W.weeds[1].z);
  await page.screenshot({ path: __dirname + '/shots/perf-herd.png' });
  console.log('WORST', WT, '@', at, 'calls', WC);
  L.check('busiest view with the whole herd in front within 600k tris', WT <= 600000, `${WT} @ ${at}`);
  L.check('... and within 260 draw calls', WC <= 260, `${WC}`);
  L.summary(h);
};
