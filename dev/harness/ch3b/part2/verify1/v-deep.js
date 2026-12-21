// How much of each grape flat and Whisper Weed patch lies deeper than 6 m (and than 5 m), and pictures of flat A / weed A.
const V = require('./vlib.js');
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await V.open(page, h, V.REAL, 'waterville');
  await V.dive(page, 'snorkel');
  const r = await page.evaluate(() => {
    const d = window.__dive, w = d.world, L = w.landmarks, out = {};
    const frac = (c, r, dens) => { let n = 0, o5 = 0, o6 = 0, mx = 0; for (let x = c.x - r; x <= c.x + r; x += 0.5) for (let z = c.z - r; z <= c.z + r; z += 0.5) { if (dens ? w.weedDensity(x, z) < 0.3 : Math.hypot(x - c.x, z - c.z) > r) continue; const v = w.floorDepth(x, z); n++; if (v > 5) o5++; if (v > 6) o6++; mx = Math.max(mx, v); } return { n, over5: +(o5 / n).toFixed(2), over6: +(o6 / n).toFixed(2), max: +mx.toFixed(1) }; };
    for (const f of L.flats) out['flat' + f.id] = frac(f, f.r, false);
    for (const q of L.weeds) out['weed' + q.id + ' (density>0.3)'] = frac(q, Math.max(q.w, q.h), true);
    // fronds in the deep part of weed A: do they still reach the top?
    return out;
  });
  console.log(JSON.stringify(r, null, 1));
  for (const [k, v] of Object.entries(r)) V.check(`${k}: none of it deeper than 6 m`, v.over6 === 0, JSON.stringify(v));
  for (const [name, at] of [['flatA', 'f'], ['weedA', 'w']]) {
    await page.evaluate((at) => {
      const d = window.__dive, P = d.P, L = d.world.landmarks, c = at === 'f' ? L.flats[0] : L.weeds[0];
      for (let i = 0; i < 70; i++) { P.pos.set(c.x, -1.2, c.z - 18); P.vel.set(0, 0, 0); P.yaw = 0; P.pitch = -0.35; P.air = 30; d.step(1 / 30); }
    }, at);
    await page.waitForTimeout(400);
    await page.screenshot({ path: V.SHOTS + `deep-${name}.png` });
  }
  V.summary(h, 'v-deep');
};
