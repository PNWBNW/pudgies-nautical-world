// part 7b (4): grapes.inPatch(x, z) allocates nothing: it hands back one scratch object, filled in place. (a) two calls
// return the same object, with the right numbers each time (checked against the same sum done here); (b) the V8
// sampling heap profiler (through CDP, counting objects collected since) finds no per-call allocation in inPatch (or
// zone) over 300,000 calls, once warmed up. With
// GAME_ROOT=.../part7b/oldbuild (OLD=1) the profiler does find them: the probe is real.
const L = require('./lib.js');
module.exports = async (page, h) => {
  const OLD = !!process.env.OLD;
  await page.setViewportSize({ width: 844, height: 390 });
  await L.gotoWV(page, h, L.seed5('catch', { grapes: 2 }));
  await L.dive(page, 'snorkel');
  const a = await page.evaluate(() => {
    const g = window.__ch3.parts.grapes, W = g.patches;
    const ref = (x, z) => {   // the same rule, done here
      let best = -1, bq = Infinity, be = Infinity;
      for (let i = 0; i < W.length; i++) { const w = W[i], dx = x - w.x, dz = z - w.z, u = (dx * w.cs - dz * w.sn) / (w.w / 2), v = (dx * w.sn + dz * w.cs) / (w.h / 2), q = Math.hypot(u, v), e = q <= 1 ? 0 : (q - 1) * (Math.hypot(dx, dz) / q); if (e < be || (e === be && q < bq)) { best = i; bq = q; be = e; } }
      return { i: best, q: bq, edge: be };
    };
    const pts = [[W[0].x, W[0].z], [W[1].x + 3, W[1].z - 2], [W[2].x + 12, W[2].z], [0, 0], [-60, -50]];
    let ok = true; const rows = [];
    const r0 = g.inPatch(pts[0][0], pts[0][1]);
    for (const [x, z] of pts) { const r = g.inPatch(x, z), e = ref(x, z); const good = r.i === e.i && Math.abs(r.q - e.q) < 1e-9 && Math.abs(r.edge - e.edge) < 1e-9; ok = ok && good; rows.push([r.i, +r.q.toFixed(3), +r.edge.toFixed(2), good]); }
    return { same: r0 === g.inPatch(1, 2), ok, rows };
  });
  console.log(JSON.stringify(a));
  // warm up first (interpreted code boxes every double it works out, whatever the code: that isn't the code's doing)
  await page.evaluate(() => { const g = window.__ch3.parts.grapes, P = window.__dive.P, W = g.patches; let s = 0; for (let k = 0; k < 200000; k++) { const r = g.inPatch(W[k % 3].x + (k % 17) - 8, W[k % 3].z + (k % 13) - 6); s += r ? r.edge : 0; s += g.zone(P); } window.__sink = s; });
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('HeapProfiler.enable');
  await cdp.send('HeapProfiler.collectGarbage');
  await cdp.send('HeapProfiler.startSampling', { samplingInterval: 64, includeObjectsCollectedByMajorGC: true, includeObjectsCollectedByMinorGC: true });
  await page.evaluate(() => {
    const g = window.__ch3.parts.grapes, P = window.__dive.P, W = g.patches;
    let s = 0;
    for (let k = 0; k < 300000; k++) { const x = W[k % 3].x + (k % 17) - 8, z = W[k % 3].z + (k % 13) - 6; const r = g.inPatch(x, z); s += r ? r.edge : 0; }
    for (let k = 0; k < 100000; k++) s += g.zone(P);
    window.__sink = s;
  });
  const prof = (await cdp.send('HeapProfiler.stopSampling')).profile;
  const by = {};
  const walk = (n) => { const f = n.callFrame.functionName || '(anon)'; by[f] = (by[f] || 0) + n.selfSize; (n.children || []).forEach(walk); };
  walk(prof.head);
  const inP = (by.inPatch || 0), zn = (by.zone || 0);
  console.log(JSON.stringify({ inPatchBytes: inP, zoneBytes: zn, top: Object.entries(by).sort((p, q) => q[1] - p[1]).slice(0, 5) }));
  if (OLD) { L.check(`(old build) the profiler sees inPatch allocate: ${inP} bytes`, inP > 100000); L.summary(h); return; }
  L.check('inPatch hands back one scratch object (the same object each call)', a.same);
  L.check('with the right numbers each time', a.ok, JSON.stringify(a.rows));
  L.check(`no per-call allocation in inPatch over 300,000 calls (${inP} bytes sampled: under 4 kB, not ~12 MB), nor in zone over 100,000 (${zn})`, inP < 4096 && zn < 4096);
  L.summary(h);
};
