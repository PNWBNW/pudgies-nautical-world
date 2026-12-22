// The fish's own share of a frame (the only thing this work adds to a view), over many places, turns and shuffles: triangles
// and draw calls sent for fish and little shoals. Base first, then here: most seen, and how the two compare.
const L = require('./lib.js'); const fs = require('fs'); const path = require('path');
const mob = process.argv.includes('--mobile'), OUT = path.join(__dirname, 'logs', `budget-base${mob ? '-mobile' : ''}.json`);
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await L.gotoWV(page, h, L.seed7()); await L.dive(page); await L.setup(page);
  const r = await page.evaluate((SPOTS) => {
    const d = window.__dive, P = d.P, T = [], C = [], dt = 1 / 30;
    const extra = [[42, -85, 42 + 1, -110], [55, -92, 80, -92], [29, -92, 0, -92], [42, -78, 42, -50], [-56, -50, -80, -50], [-20, -100, -50, -110], [80, -40, 60, -20], [-70, 90, -90, 100]].map(([x, z, fx, fz]) => ['', x, -0.6, z, fx, fz]);
    const all = SPOTS.concat(extra), each = all.map(() => 0);
    for (let go = 0; go < 3; go++) all.forEach(([, x, y, z, fx, fz], i) => {
      d.fish.reset(); P.pos.set(fx, y, fz); d.fish.populate(fx, y, fz, 0);
      for (let k = 0; k < 330; k++) {
        const u = Math.min(1, k / 180); P.pos.set(fx + (x - fx) * u, y, fz + (z - fz) * u); P.vel.set(0, 0, 0); P.air = 30; P.yaw = k * 0.06; P.pitch = 0; d.step(dt);
        if (k % 5) continue;
        let t = 0, c = 0; const add = (n, tri) => { if (n) { t += n * tri; c++; } };
        for (const m of d.fish.meshes) if (m.live) { add(m.mesh.count, m.triangles); if (m.far) add(m.far.mesh.count, m.far.triangles); }
        if (d.fish.shoals) add(d.fish.shoals.mesh.count, d.fish.shoals.mesh.geometry.attributes.position.count / 3);
        T.push(t); C.push(c); each[i] = Math.max(each[i], t);
      }
    });
    const q = (l, k) => l.slice().sort((a, b) => a - b)[Math.floor((l.length - 1) * k)];
    return { n: T.length, half: q(T, 0.5), p95: q(T, 0.95), most: q(T, 1), calls: q(C, 1), callsHalf: q(C, 0.5), each };
  }, L.SPOTS);
  console.log(JSON.stringify(r));
  if (!L.SEA) { fs.writeFileSync(OUT, JSON.stringify(r)); L.summary(h); return; }
  const b = JSON.parse(fs.readFileSync(OUT, 'utf8'));
  L.check('fish triangles at the busiest: at most 45k over the base', r.most - b.most <= 45000, `${b.most} -> ${r.most} (+${r.most - b.most}); half the time ${b.half} -> ${r.half}`);
  L.check('fish draw calls at the busiest: at most 12 over the base', r.calls - b.calls <= 12, `${b.calls} -> ${r.calls}`);
  L.check('place by place, too', r.each.every((t, i) => t - b.each[i] <= 45000), r.each.map((t, i) => t - b.each[i]).join(' '));
  L.summary(h);
};
