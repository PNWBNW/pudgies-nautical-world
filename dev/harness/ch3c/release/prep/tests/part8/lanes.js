// probe: the floor along the kelp lanes and the course (the stallion needs floor under -1.55 to ride: js/ride.js)
const L = require('./lib.js');
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await L.gotoWV(page, h, L.seed8());
  await L.dive(page, 'snorkel');
  await L.setup(page);
  const o = await page.evaluate(async () => {
    const D = window.__ch3.parts.derby, w = await import('/js/world.js').catch(() => null);
    const fy = w && w.floorY;
    if (!fy) return 'no floorY';
    const out = {};
    for (const ln of D.LANES) { let mx = -99, at = null; for (let u = 0; u <= 1; u += 0.01) { for (const wd of [-1.5, 0, 1.5]) { const x = ln.ax + ln.ux * u * ln.ch + ln.uz * wd, z = ln.az + ln.uz * u * ln.ch - ln.ux * wd, y = fy(x, z); if (y > mx) { mx = y; at = [u.toFixed(2), wd]; } } } out[ln.id] = { shallowest: +mx.toFixed(2), at }; }
    let mx = -99, at = null; for (let s = 0; s < D.LEN; s += 2) for (const lat of [-6, -3, 0, 3, 6]) { const p = D.posAt(s, lat), y = fy(p.x, p.z); if (y > mx) { mx = y; at = [s, lat]; } }
    out.course = { shallowest: +mx.toFixed(2), at };
    return out;
  });
  console.log(JSON.stringify(o));
  L.summary(h);
};
