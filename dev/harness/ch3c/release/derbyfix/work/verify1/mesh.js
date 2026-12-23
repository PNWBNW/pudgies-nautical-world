// the drawn floor (triangles) against floorY, and each reef piece's own base against the drawn floor, within the changed strip
const V = require('./q.js'), fs = require('fs');
module.exports = async (page, h) => {
  await V.setup(page, h);
  const r = await page.evaluate(async () => {
    const W = await import('./js/world.js'), T = await import('./vendor/three.module.min.js'), d = window.__dive, w = d.world, D = window.__ch3.parts.derby;
    let p = null; d.scene.traverse((x) => { const q = x.isMesh && x.geometry.attributes.position; if (q && q.count === 217 * 217) p = q; }); const S = 400, N = 216;
    const vy = (i, j) => p.getY(j * (N + 1) + i);
    const drawn = (x, z) => { const fx = (x + S / 2) / S * N, fz = (z + S / 2) / S * N, i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j; const a = vy(i, j), b = vy(i, j + 1), c = vy(i + 1, j + 1), e = vy(i + 1, j); return u + v <= 1 ? a + u * (e - a) + v * (b - a) : c + (1 - u) * (b - c) + (1 - v) * (e - c); };
    let mx = 0, mn = 0; for (let x = -32; x < 34; x += 0.5) for (let z = -47; z < -30; z += 0.5) { const q = drawn(x, z) - W.floorY(x, z); mx = Math.max(mx, q); mn = Math.min(mn, q); }
    const out = [];
    for (const [n, t] of Object.entries(w.reef.T)) for (let i = 0; i < t.n; i++) { const x = t.posA[i * 4], y = t.posA[i * 4 + 1], z = t.posA[i * 4 + 2]; if (x > -34 && x < 36 && z > -48 && z < -29) out.push([n, i, +x.toFixed(2), +y.toFixed(3), +z.toFixed(2), +(y - W.floorY(x, z)).toFixed(3), +(y - drawn(x, z)).toFixed(3), +Math.hypot(t.matA[i * 16 + 4], t.matA[i * 16 + 5], t.matA[i * 16 + 6]).toFixed(2)]); }
    const sh = w.shells.filter((s) => s.home.x > -34 && s.home.x < 36 && s.home.z > -48 && s.home.z < -29).map((s) => [+s.home.x.toFixed(1), +s.home.z.toFixed(1), +(s.home.y - drawn(s.home.x, s.home.z)).toFixed(3)]);
    return { cell: S / N, mx, mn, out, sh };
  });
  fs.writeFileSync(__dirname + '/logs/mesh-' + process.env.TAG + '.json', JSON.stringify(r)); console.log(process.env.TAG, 'cell', r.cell, 'drawn-floorY max', r.mx.toFixed(3), 'min', r.mn.toFixed(3), 'pieces', r.out.length, 'shells', JSON.stringify(r.sh));
};
