// verify1 (exit 4): grapes.inPatch allocates nothing per call. (a) CDP heap sampling over 400k calls: bytes attributed
// to inPatch's frame; (b) it returns the same object every call; (c) its answers equal the old formula (hypot, a fresh
// object) at 20k random points; (d) zone(P) over a sweep matches the old one.
const L = require('../lib.js');
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await L.gotoWV(page, h, L.seed5('grapes', { grapes: 0 }));
  await L.dive(page, 'snorkel'); await L.setup(page);
  const eq = await page.evaluate(() => {
    const g = window.__ch3.parts.grapes, ps = g.patches;
    const old = (x, z) => { let best = -1, bq = Infinity, be = Infinity; for (let i = 0; i < ps.length; i++) { const w = ps[i], dx = x - w.x, dz = z - w.z; const u = (dx * w.cs - dz * w.sn) / (w.w / 2), v = (dx * w.sn + dz * w.cs) / (w.h / 2), qq = Math.hypot(u, v); const edge = qq <= 1 ? 0 : (qq - 1) * (Math.hypot(dx, dz) / qq); if (edge < be || (edge === be && qq < bq)) { best = i; bq = qq; be = edge; } } return best < 0 ? null : { i: best, q: bq, edge: be }; };
    let bad = 0, same = true, first = g.inPatch(0, 0), maxErr = 0, inside = 0;
    for (let k = 0; k < 20000; k++) {
      const x = (Math.random() - 0.5) * 400, z = (Math.random() - 0.5) * 400;
      const a = g.inPatch(x, z), b = old(x, z);
      if (a !== first) same = false;
      if (!a || !b || a.i !== b.i) { bad++; continue; }
      maxErr = Math.max(maxErr, Math.abs(a.q - b.q), Math.abs(a.edge - b.edge));
      if (a.q < 1) inside++;
    }
    // zone at points round each patch, at depth
    let zbad = 0, zn = 0;
    for (const w of ps) for (let k = 0; k < 400; k++) {
      const x = w.x + (Math.random() - 0.5) * (w.w + 20), z = w.z + (Math.random() - 0.5) * (w.h + 20);
      const P = { pos: { x, y: -2, z } }, zz = g.zone(P), o = old(x, z), want = o && o.edge <= g.TUNE.EDGE ? o.i : -1;
      zn++; if (zz !== want) zbad++;
    }
    return { patches: ps.length, bad, same, maxErr, inside, zbad, zn };
  });
  console.log(JSON.stringify(eq));
  L.check(`inPatch matches the old formula at 20k points (index mismatches ${eq.bad}, max error ${eq.maxErr})`, eq.bad === 0 && eq.maxErr < 1e-9);
  L.check(`inPatch returns one scratch object every call`, eq.same);
  L.check(`zone() matches the old one (${eq.zbad}/${eq.zn} differ; ${eq.inside} random points inside)`, eq.zbad === 0 && eq.inside > 0);
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('HeapProfiler.enable');
  const measure = async (fnName) => {
    await cdp.send('HeapProfiler.collectGarbage');
    await cdp.send('HeapProfiler.startSampling', { samplingInterval: 64, includeObjectsCollectedByMajorGC: true, includeObjectsCollectedByMinorGC: true });
    await page.evaluate((fnName) => { const g = window.__ch3.parts.grapes; let s = 0; const keep = window.__keep = window.__keep || new Array(8).fill(null); const nr = { i: 1 }; const f = fnName === 'inPatch' ? (x, z) => g.inPatch(x, z) : fnName === 'noop' ? (x, z) => nr : window.__oldIP; for (let k = 0; k < 400000; k++) { const r = f((k % 997) - 500, (k % 613) - 300); keep[k & 7] = r; if (r) s += r.i; } window.__sink = s; }, fnName);
    const { profile } = await cdp.send('HeapProfiler.stopSampling');
    // bytes per node id, then by function name anywhere up the stack
    const byId = new Map(); for (const s of profile.samples) byId.set(s.nodeId, (byId.get(s.nodeId) || 0) + s.size);
    let tot = 0, inFn = 0;
    const walk = (n, names) => { const nm = n.callFrame.functionName; const here = byId.get(n.id) || 0; tot += here; if (names.includes(fnName) || nm === fnName) inFn += here; for (const c of n.children || []) walk(c, names.concat(nm)); };
    walk(profile.head, []);
    return { tot, inFn };
  };
  await page.evaluate(() => { const ps = window.__ch3.parts.grapes.patches; window.__oldIP = function oldIP(x, z) { let best = -1, bq = Infinity, be = Infinity; for (let i = 0; i < ps.length; i++) { const w = ps[i], dx = x - w.x, dz = z - w.z; const u = (dx * w.cs - dz * w.sn) / (w.w / 2), v = (dx * w.sn + dz * w.cs) / (w.h / 2), qq = Math.hypot(u, v); const edge = qq <= 1 ? 0 : (qq - 1) * (Math.hypot(dx, dz) / qq); if (edge < be || (edge === be && qq < bq)) { best = i; bq = qq; be = edge; } } return best < 0 ? null : { i: best, q: bq, edge: be }; }; });
  const base = await measure('noop'), now = await measure('inPatch'), was = await measure('oldIP'), base2 = await measure('noop'), now2 = await measure('inPatch');
  console.log(JSON.stringify({ base, now, was, base2, now2 }));
  const extra = Math.max(now.tot, now2.tot) - Math.max(base.tot, base2.tot);
  // (the game's own frame loop allocates in the background: the totals carry +-20 kB of noise; the bytes sampled in
  // inPatch's own frames are the measure, with the old formula as the control that the sampler sees such allocation)
  L.check(`no allocation in inPatch: ${now.inFn}/${now2.inFn} B sampled in its frames over 400k calls (old formula ${was.inFn} B in its frames; totals ${now.tot}/${now2.tot} vs no-op ${base.tot}/${base2.tot}, old ${was.tot})`, now.inFn + now2.inFn < 2048 && was.inFn > 100000 && extra < 65536);
  L.summary(h);
};
