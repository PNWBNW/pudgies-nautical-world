// Wide things standing on the islands: how far a corner of their foot is over the ground (they are sunk 4 to 10 cm)
const L = require('./lib.js');
module.exports = async (page, h) => {
  await L.gotoWV(page, h, L.seed7({}, 'grapes'));
  const r = await page.evaluate(() => { const l = window.__ch3.parts.life, R = { boat: 0.9, crate: 0.42, barrel: 0.24, 'rope coil': 0.3, basket: 0.24 }, out = []; for (const a of l.anchors) if (a.on === 'land' && R[a.kind] && a.y < 1.05) { let g = 0; for (let k = 0; k < 8; k++) { const y = l.landY(a.x + Math.cos(k * 0.785) * R[a.kind], a.z + Math.sin(k * 0.785) * R[a.kind]); g = Math.max(g, a.y - (y ?? 0) - (a.kind === 'boat' ? 0.1 : 0.04)); } out.push([a.kind, a.x, a.z, +a.y.toFixed(2), +g.toFixed(3)]); } return out; });
  console.log(r.map((q) => q.join(' ')).join('\n')); L.check('no corner of a wide thing hangs more than 5 cm over the ground', r.every((q) => q[4] <= 0.05), Math.max(...r.map((q) => q[4]))); L.summary(h);
};
