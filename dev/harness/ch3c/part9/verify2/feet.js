// The user's note: penguins can't just stand on the sea floor. At the moment of baby.js's giving card (player at the
// surface by Hollis), where are Hollis, Pip and Tumble, and how much water is under each body's lowest point?
const L = require('../verify1/lib.js');
module.exports = async (page, h) => {
  const { check } = L;
  await page.setViewportSize({ width: 844, height: 390 });
  await L.gotoWV(page, h, L.seedV('done', { talked: ['hello', 'hattie', 'dusty', 'hollis', 'mama', 'saddled'], snailsCarried: ['s7'], done: true }, { snailsGiven: ['s4', 's2', 's1', 's3', 's5', 's6'], wandererFound: true }, { snails: ['s1', 's2', 's3', 's4', 's5', 's6'], wanderer: true }));
  await L.dive(page, 'snorkel'); await L.setup(page);
  const H = await page.evaluate(() => window.__ch3.parts.cowboys.SPOTS.hollis);
  const probe = () => page.evaluate(() => {
    const cb = window.__ch3.parts.cowboys, W = window.__dive.world, out = {};
    for (const id of ['hollis', 'pip', 'tumble']) {
      const f = cb.folk[id]; if (!f || !f.on) { out[id] = null; continue; }
      const root = f.mesh || f.group || f.root; let low = Infinity;
      if (root) { root.updateWorldMatrix(true, true); const b = new (window.__dive.P.pos.constructor)(); root.traverse((o) => { if (o.isMesh && o.geometry && o.visible) { o.geometry.computeBoundingBox(); const bb = o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld); low = Math.min(low, bb.min.y); } }); }
      const p = f.pos; out[id] = { p: [p.x, p.y, p.z].map((v) => +v.toFixed(2)), low: +low.toFixed(2), floor: +W.floorY?.(p.x, p.z)?.toFixed?.(2), depth: +W.floorDepth(p.x, p.z).toFixed(2), kind: f.kind, idle: f.idle || f.mode || null };
    }
    return out;
  });
  const t0 = await probe();
  console.log('start', JSON.stringify(t0));
  await page.evaluate((H) => { const B = window.__b; B.swim({ x: H.x, y: -0.3, z: H.z - 2.2 }, 1, 1.0, 60); B.wait(0.6, 0); }, H);
  const t1 = await probe();
  console.log('by hollis', JSON.stringify(t1));
  await page.screenshot({ path: __dirname + '/shots/by-hollis.png' });
  for (const [id, f] of Object.entries(t1)) if (f) check(id + ': open water under the lowest point (>= 0.5 m)', f.low - (-f.depth) >= 0.5, JSON.stringify(f));
  L.summary(h);
};
