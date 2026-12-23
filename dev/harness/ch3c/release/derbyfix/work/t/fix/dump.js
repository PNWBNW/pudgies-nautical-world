// Everything resting on Waterville's floor, dumped (OUT=file): the plants, corals and stones, shells, boulders, crabs, buoys, landmarks,
// fish homes, stallions, folk, kelp; with the floor under each.
const V = require('../ch3c/part8/verify3/v3lib.js'), fs = require('fs');
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await V.L.gotoWV(page, h, V.L.seed8()); await V.L.dive(page, 'snorkel'); await V.setup(page);
  const r = await page.evaluate(async () => {
    const W = await import('./js/world.js'); const w = window.__dive.world, c = window.__ch3, D = c.parts.derby, F = (n) => +n.toFixed(3), out = { reef: {} };
    for (const [n, t] of Object.entries(w.reef.T)) if (t.n) { out.reef[n] = []; for (let i = 0; i < t.n; i++) { const x = t.posA[i * 4], y = t.posA[i * 4 + 1], z = t.posA[i * 4 + 2]; out.reef[n].push([F(x), F(y), F(z), F(y - W.floorY(x, z)), F(t.matA[i * 16]), F(D.project(x, z, 0, 0, 239).d)]); } }
    out.shells = w.shells.map((s) => [F(s.home.x), F(s.home.y), F(s.home.z), F(s.home.y - W.floorY(s.home.x, s.home.z))]);
    out.crabs = w.reef.crabs.list.map((s) => [F(s.hx), F(s.hz)]);
    out.colliders = w.colliders.map((q) => [q.kind, F(q.x), F(q.y ?? 0), F(q.z), F(q.r ?? 0)]);
    out.boulders = w.solids.boulders.map((b) => [F(b.x), F(b.y), F(b.z), F(b.bound), F(D.project(b.x, b.z, 0, 0, 239).d), F(D.project(b.x, b.z, 0, 0, 239).s)]);
    const L = w.landmarks; out.land = JSON.parse(JSON.stringify(L));
    out.folk = Object.fromEntries(Object.entries(c.parts.cowboys.SPOTS).map(([k, o]) => [k, o && [F(o.x), F(o.z), F(W.floorY(o.x, o.z))]]));
    out.derby = { line: D.lineSpot, grid: D.gridAt, LEN: D.LEN };
    out.wild = (c.parts.stallion.wild || []).map((q) => [q.coat, F(q.pos.x), F(q.pos.z)]);
    out.airStops = L.airStops; const f = window.__dive.fish; out.fishKeys = Object.keys(f).slice(0, 40); out.fish = (f.list || f.all || f.fish || []).map((q) => [q.sp?.id || q.sp?.name, F(q.pos.x), F(q.pos.y), F(q.pos.z)]);
    out.floor = []; for (let x = -180; x <= 180; x += 2) for (let z = -180; z <= 180; z += 2) out.floor.push([x, z, F(W.floorY(x, z))]);
    return out; });
  fs.writeFileSync(process.env.OUT, JSON.stringify(r)); console.log('fish', r.fish.length, r.fishKeys.join(), 'crabs', r.crabs.length, 'boulders', r.boulders.length);
  console.log('near boulders', JSON.stringify(r.boulders.filter((b) => b[4] < 12))); console.log(JSON.stringify(r.derby), JSON.stringify(r.folk));
};
