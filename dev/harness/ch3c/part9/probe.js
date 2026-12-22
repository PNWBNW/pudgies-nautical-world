const L = require('../part8/lib.js');
module.exports = async (page, h) => {
  await L.gotoWV(page, h, L.seed8());
  await L.dive(page, 'snorkel');
  const o = await page.evaluate(() => {
    const d = window.__dive, w = d.world, Lm = w.landmarks;
    const out = { spots: Lm.snailSpots.map((s) => ({ ...s, fd: +w.floorDepth(s.x, s.z).toFixed(2) })), masses: [] };
    for (const m of w.solids.masses) { const s = m.sphere; if (!s) continue; out.masses.push([m.name, +s.center.x.toFixed(1), +s.center.y.toFixed(1), +s.center.z.toFixed(1), +s.radius.toFixed(1)]); }
    out.key = Lm.saddleKey; out.pools = Lm.pools;
    // depth grid south of Saddle Key
    const g = [];
    for (let z = 34; z >= 8; z -= 2) { const row = [z]; for (let x = -20; x <= 20; x += 4) row.push(+w.floorDepth(x, z).toFixed(1)); g.push(row.join(' ')); }
    out.grid = g;
    out.folk = ['hollis','pip','tumble','hattie'].map((id)=>{const f=window.__ch3.parts.cowboys.folk[id];return [id, f.spot.x, f.spot.z, +w.floorDepth(f.spot.x,f.spot.z).toFixed(2)];});
    const rosa = window.__ch3.parts.cowboys.LOOPS.rosa.pts; out.rosa = rosa;
    return out;
  });
  console.log(JSON.stringify(o.spots)); console.log(o.masses.filter(m=>m[0]!=='barn wall').map(m=>m.join(',')).join('\n')); console.log(JSON.stringify(o.key), JSON.stringify(o.pools)); console.log(o.grid.join('\n')); console.log(JSON.stringify(o.folk), JSON.stringify(o.rosa));
};
