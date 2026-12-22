// Part 5's worst views: triangles and draw calls per frame (the perf-waterville.js counter), 844x390, the story at the
// catch with grapes carried. Each grape flat and Whisper Weed patch, at the top and under, four headings x two pitches,
// with: the herd out (7 wild stallions), a pile down at the patch and a stallion grazing at it, the grape pip, the
// creep ring. Plus a view of band B's herd from 15 m with every wild stallion pulled into view. Budget 600k / 260.
// node harness.js ch3c/part5/perf5.js [--mobile]
const L = require('./lib.js');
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
  await L.gotoWV(page, h, L.seed5('catch', { grapes: 6 }));
  await L.dive(page, 'snorkel');
  await L.setup(page);
  let WT = 0, WC = 0, wtAt = '', wcAt = '';
  const at = async (label, x, y, z, prep) => {
    let wt = 0, wc = 0;
    for (const pitch of [0, -0.5]) for (const yaw of [0, 1.57, 3.14, 4.71]) {
      await page.evaluate(([x, y, z, yaw, pitch]) => { const d = window.__dive, P = d.P; d.input.state.enabled = false; for (let i = 0; i < 30; i++) { P.pos.set(x, y, z); P.vel.set(0, 0, 0); P.yaw = yaw; P.pitch = pitch; P.air = 30; window.__b.tick(); } }, [x, y, z, yaw, pitch]);
      await page.waitForTimeout(120);
      const r = await perFrame();
      wt = Math.max(wt, r.tri); wc = Math.max(wc, r.calls);
    }
    if (wt > WT) { WT = wt; wtAt = label; } if (wc > WC) { WC = wc; wcAt = label; }
    console.log('  ' + label.padEnd(30), 'worst tri', wt, 'worst calls', wc);
  };
  const W = await page.evaluate(() => { const L = window.__dive.world.landmarks; return { weeds: L.weeds, flats: L.flats }; });
  for (const f of W.flats) { await at('flat ' + f.id + ' top', f.x, -0.35, f.z); await at('flat ' + f.id + ' under', f.x, -Math.max(f.y - 1.2, 1), f.z); }
  // a pile at each patch and a stallion grazing at the last
  for (let pi = 0; pi < 3; pi++) {
    const info = await page.evaluate((pi) => {
      const d = window.__dive, P = d.P, B = window.__b, g = B.parts.grapes, sn = B.parts.sneak, Wp = g.patches[pi];
      for (let i = 0; i < 10; i++) { P.pos.set(Wp.x, -0.35, Wp.z); P.vel.set(0, 0, 0); B.tick(); }
      if (g.count < 2) g.set(6);
      B.press('b'); B.wait(0.3); B.press('b'); B.wait(0.3);
      let T = 0; while (!(sn.visit && sn.visit.state === 'graze' && sn.visit.pile.patch === pi) && T < 40) { P.pos.set(Wp.x, -0.35, Wp.z); P.vel.set(0, 0, 0); P.air = 30; B.tick(); T += 1 / 30; }
      sn.TUNE.SEEN_RATE = 0; sn.TUNE.HEARD_RATE = 0; sn.TUNE.FAST_K = 0;
      return { x: Wp.x, z: Wp.z, floor: Wp.floor, graze: !!(sn.visit && sn.visit.state === 'graze'), coat: sn.visit && sn.visit.h.coat };
    }, pi);
    console.log('  patch', pi, JSON.stringify(info));
    await at('weed ' + 'ABC'[pi] + ' top (grazing)', info.x, -0.35, info.z);
    await at('weed ' + 'ABC'[pi] + ' under (grazing)', info.x, -2.5, info.z);
    await page.evaluate(() => { const sn = window.__b.parts.sneak; sn.TUNE.SEEN_RATE = 0.8; sn.TUNE.HEARD_RATE = 0.5; sn.TUNE.FAST_K = 0.6; });
  }
  // the whole herd pulled into one view (band B's home), from 15 m
  const hv = await page.evaluate(() => { const st = window.__b.parts.stallion, hm = st.homes[1]; st.wild.forEach((h, i) => { if (h.owner) return; h.pos.set(hm.x + (i - 3) * 3, -2, hm.z + (i % 2) * 3); }); return { x: hm.x, z: hm.z }; });
  await at('herd of 7 in view', hv.x + 15, -2, hv.z);
  console.log('WORST tri', WT, '@', wtAt, ' calls', WC, '@', wcAt);
  L.check('busiest part-5 view within 600k tris', WT <= 600000, `${WT} @ ${wtAt}`);
  L.check('busiest part-5 view within 260 draw calls', WC <= 260, `${WC} @ ${wcAt}`);
  L.summary(h);
};
