// Geometry check of the Knotted Halls: roof thickness over every bit of its water, tunnel widths along the centre lines,
// node depths, other solids near the path. node harness.js maze/check.js
module.exports = async (page, h) => {
  await page.goto(h.url);
  await page.waitForFunction(() => window.__dive, null, { timeout: 90000 });
  await page.evaluate(async () => { const W = await import('/js/world.js'); window.__W = W; window.THREE = await import('/vendor/three.module.min.js'); window.__cave = await import('/js/cave.js'); });
  const r = await page.evaluate(() => {
    const d = window.__dive, W = window.__W, m = d.world.systems.find((s) => s.name === 'Knotted Halls');
    if (!m) return { err: 'no maze' };
    const out = { mouths: m.mouths.map((o) => ({ n: o.name, at: o.at.toArray().map((v) => +v.toFixed(1)), depth: +o.depth.toFixed(1) })), length: +m.length.toFixed(0) };
    // 1. roof: over every point of the cave's water (away from a mouth), how much rock is there before the open sea?
    const b = m.box, thin = [];
    let minT = 1e9, minAt = null;
    for (let x = b.min.x; x < b.max.x; x += 0.6) for (let z = b.min.z; z < b.max.z; z += 0.6) for (let y = b.min.y; y < b.max.y; y += 0.6) {
      if (m.airDist(x, y, z) >= 0) continue;
      if (m.mouths.some((o) => Math.hypot(x - o.at.x, y - o.at.y, z - o.at.z) < 9)) continue;
      const t = -W.floorDepth(x, z) - y;
      if (t < minT) { minT = t; minAt = [x, y, z].map((v) => +v.toFixed(1)); }
      if (t < 1.6) thin.push([x, y, z, t].map((v) => +v.toFixed(1)));
    }
    out.roof = { minT: +minT.toFixed(2), minAt, thinCount: thin.length, thin: thin.slice(0, 12) };
    // 2. widths: from points along every stretch, the shortest way to a wall across the passage
    const dir = new THREE.Vector3(), p = new THREE.Vector3(), q = new THREE.Vector3(), ax = new THREE.Vector3(), s1 = new THREE.Vector3(), s2 = new THREE.Vector3();
    const { castToWall } = window.__cave;
    let minW = 1e9, minWAt = null; const narrow = [];
    for (const [a, c] of m.segs) {
      ax.subVectors(c.p, a.p); const L = ax.length(); if (L < 0.01) continue; ax.normalize();
      s1.set(0, 1, 0).cross(ax); if (s1.lengthSq() < 0.01) s1.set(1, 0, 0); s1.normalize(); s2.crossVectors(ax, s1).normalize();
      for (let t = 0; t <= 1; t += 0.25) {
        p.copy(a.p).lerp(c.p, t);
        if (m.airDist(p.x, p.y, p.z) > -0.2) continue;   // a pocket's shaft above water etc.
        if (m.mouths.some((o) => p.distanceTo(o.at) < 4)) continue;
        let w = 1e9;
        for (let k = 0; k < 8; k++) {
          const ang = (k / 8) * Math.PI;
          dir.copy(s1).multiplyScalar(Math.cos(ang)).addScaledVector(s2, Math.sin(ang));
          const h1 = castToWall(m, p, dir, 20, q.clone()), d1 = h1 ? h1.distanceTo(p) : 20;
          const h2 = castToWall(m, p, dir.clone().negate(), 20, q.clone()), d2 = h2 ? h2.distanceTo(p) : 20;
          w = Math.min(w, d1 + d2);
        }
        // the sea floor counts as a wall too near the mouths; other solids too
        const other = d.world.solids.dist(p.x, p.y, p.z);
        if (w < minW) { minW = w; minWAt = p.toArray().map((v) => +v.toFixed(1)); }
        if (w < 3.5) narrow.push([...p.toArray().map((v) => +v.toFixed(1)), +w.toFixed(2)]);
        if (other < 1.4) narrow.push(['solid', ...p.toArray().map((v) => +v.toFixed(1)), +other.toFixed(2)]);
      }
    }
    out.width = { min: +minW.toFixed(2), at: minWAt, narrow: narrow.slice(0, 20), nNarrow: narrow.length };
    out.nodes = Object.entries(m.named).map(([k, n]) => [k, +(-n.p.y).toFixed(1), +n.cost.toFixed(0)]);
    out.rooms = m.rooms.map((r) => [r.name, r.pos.toArray().map((v) => +v.toFixed(1))]);
    out.pockets = m.pockets.map((p) => [p.name, p.y, p.pos.toArray().map((v) => +v.toFixed(1))]);
    out.otherMasses = d.world.solids.masses.filter((o) => o !== m && o.box.intersectsBox(m.box)).map((o) => o.name);
    return out;
  });
  console.log(JSON.stringify(r));
};
