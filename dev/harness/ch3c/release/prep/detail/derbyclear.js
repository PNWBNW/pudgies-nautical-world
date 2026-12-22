// The life against the derby's own things, now that both are in one build: every corner of every dressed thing and every
// live kind (its whole walk) measured from Ma Hattie at the line, the grid, the rings, crates, sandbars, jellies, the
// kelp stalks and floats (flat distance, below 1 m up), and the riders' real path in the two shortcuts. Then pictures.
const L = require('./lib.js');
module.exports = async (page, h) => {
  const E = require('../tests/part8/lib.js');
  await L.gotoWV(page, h, E.seed8()); await L.dive(page); await L.setup(page);
  await page.evaluate(() => { for (let i = 0; i < 30; i++) window.__b.tick(); });
  const r = await page.evaluate(() => {
    const T = window.__ch3.parts, D = T.derby, l = T.life, G = l.dress.geometry.attributes.position, pts = [];
    for (const c of l.chunks) for (let i = c.v0; i < c.v1; i++) if (G.getY(i) < 1) pts.push([G.getX(i), G.getZ(i), c.name]);
    for (const kd of Object.values(l.kinds)) for (const q of kd.list) if (q.state !== 'far') { pts.push([q.x, q.z, kd.name]); for (const p of q.way || []) pts.push([p[0], p[1], kd.name]); }
    const near = (x, z) => { let b = [99]; for (const p of pts) { const d = Math.hypot(p[0] - x, p[1] - z); if (d < b[0]) b = [+d.toFixed(2), p[2]]; } return b; };
    const out = {}, put = (k, P) => { let b = [99]; for (const p of P) { const n = near(p.x, p.z); if (n[0] < b[0]) b = n; } out[k] = [P.length, ...b]; };
    const inst = (n) => { const o = []; return o; };
    put('hattie at the line', [D.lineSpot]); put('grid', D.gridAt);
    const V = window.__dive.P.pos.constructor, w = new V();
    const at = (a) => a.map((q) => (q.x !== undefined ? q : q.s !== undefined ? D.posAt(q.s, q.lat || 0) : null)).filter(Boolean);
    put('rings', at(D.RINGS)); put('crates', at(D.CRATES)); put('sandbars', at(D.BARS)); put('jellies', at(D.JELLIES));
    // whatever the derby has drawn as instances: their places
    const M = new (window.__dive.camera.matrixWorld.constructor)(); const kinds = [];
    window.__dive.scene.traverse((o) => { if (o.isInstancedMesh && /derby|kelp|float/i.test(o.name)) { const P = []; for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, M); w.setFromMatrixPosition(M).applyMatrix4(o.matrixWorld); if (Math.hypot(w.x, w.z) > 1) P.push({ x: w.x, z: w.z }); } kinds.push(o.name + ' ' + P.length); if (P.length) put('mesh ' + o.name, P); } });
    return { out, kinds, line: D.lineSpot };
  });
  console.log(JSON.stringify(r, null, 1));
  L.check('nothing within 1.2 m of Ma Hattie at the line', r.out['hattie at the line'][1] >= 1.2, JSON.stringify(r.out['hattie at the line']));
  L.check('nothing within 1.5 m of the grid', r.out.grid[1] >= 1.5, JSON.stringify(r.out.grid));
  for (const k of ['rings', 'crates', 'sandbars', 'jellies']) L.check(`nothing on the ${k}`, r.out[k][1] >= 0.8, JSON.stringify(r.out[k]));
  L.summary(h);
};
