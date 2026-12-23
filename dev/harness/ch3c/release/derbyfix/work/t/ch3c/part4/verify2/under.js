// verify2/under.js: what the folk look like from under the water (the porch from below, Ma Hattie from under the pier),
// and outside the Wet Barn's wall: can Dusty's mark be seen/tapped through the wall?
const V = require('./vlib.js');
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await V.gotoWV(page, h, V.seedStep('grapes', { talked: ['hello', 'hattie', 'dusty'] }));
  await page.waitForTimeout(1000);
  await V.dive(page, 'scuba');
  await V.run(page, 0.5);
  const ho = await V.folk(page, 'hollis');
  for (const [nm, dz, y, pitch] of [['porch-under-8m', -10, -2.5, 0.35], ['porch-under-14m', -16, -3, 0.25]]) {
    await V.put(page, ho.x, y, ho.z + dz, 0, pitch, 40); await page.waitForTimeout(300);
    await page.screenshot({ path: `${V.SHOTS}/under-${nm}.png` });
    const s = await V.state(page); console.log(nm, JSON.stringify(s.marks));
  }
  const ha = await V.folk(page, 'hattie');
  await V.put(page, ha.x - 6, -2.5, ha.z - 3, Math.PI / 2, 0.3, 40); await page.waitForTimeout(300);
  await page.screenshot({ path: `${V.SHOTS}/under-pier.png` });
  // outside the barn wall: a spot outside the barn's footprint within 6 m of Dusty's talk point
  const info = await page.evaluate(() => { const b = window.__dive.world.landmarks.wetBarn, f = window.__ch3.parts.cowboys.folk.dusty; return { b, at: f.at.toArray() }; });
  console.log('barn', JSON.stringify(info));
  const { b, at } = info;
  const tries = [[b.x1 + 1.5, at[1], at[2]], [at[0], at[1], b.z1 + 1.5], [at[0], at[1], b.z0 - 1.5]];
  for (const [x, y, z] of tries) {
    const d = Math.hypot(x - at[0], y - at[1], z - at[2]);
    if (d > 6) { console.log('  outside spot too far', d.toFixed(1)); continue; }
    await V.put(page, x, y, z, V.yawTo(x, z, at[0], at[2]), 0, 30); await page.waitForTimeout(250);
    const p = await page.evaluate(() => window.__dive.P.pos.toArray());
    const s = await V.state(page);
    const inside = p[0] > b.x0 && p[0] < b.x1 && p[2] > b.z0 && p[2] < b.z1;
    console.log(`  outside wall at ${p.map((v) => v.toFixed(1))} inside=${inside} dist ${d.toFixed(1)} word=${s.word} marks=${JSON.stringify(s.marks)}`);
    await page.screenshot({ path: `${V.SHOTS}/under-barnwall-${Math.round(x)}-${Math.round(z)}.png` });
  }
  V.summary(h);
};
