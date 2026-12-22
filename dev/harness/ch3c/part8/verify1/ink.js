// The ink look of what part 8 adds, from the ride's own camera on a 'done' save (the course stays dressed): rings,
// crates, jellies, a sandbar, a kelp lane, the arch with the riders back about their day. Tags read off the meshes.
const V = require('./vlib.js');
const { check } = V;
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await V.gotoWV(page, h, V.seed8({ step: 'done', done: true, derbyWon: true, helpedAbe: true, tries: 1 }, 1, 'done'));
  await V.dive(page, 'snorkel'); await V.setup(page);
  const tags = await page.evaluate(() => window.__ch3.parts.derby.meshes.map((m) => ({ type: m.type, n: m.count, hero: !!m.userData.inkHero, soft: !!m.material.userData.inkSoft, flat: !!m.material.userData.inkFlat, vis: m.visible })));
  console.log(JSON.stringify(tags));
  check('every derby mesh tagged for the ink (hero or soft/flat)', tags.every((t) => t.hero || t.soft || t.flat));
  await page.evaluate(() => { const R = window.__ch3.parts.ride; if (!R.riding) { R.place('near'); R.mount(null, { seated: true }); } for (let i = 0; i < 40; i++) window.__b.tick(); });
  for (const [name, s, lat, back] of [['rings', 22, 0, 8], ['crates', 60, 0, 8], ['sandbar', 100, 0, 9], ['jellies', 170, 0, 6], ['lane', 120, 0, 0], ['arch', 598, 0, 14]]) {
    await page.evaluate(([name, s, lat, back]) => { const c = window.__ch3, D = c.parts.derby, R = c.parts.ride; let p, yaw; if (name === 'lane') { const ln = D.LANES[0]; const u = 0.35; p = { x: ln.ax + ln.ux * u * ln.ch, z: ln.az + ln.uz * u * ln.ch }; yaw = Math.atan2(ln.ux, ln.uz); } else { const q = D.sample(s); yaw = Math.atan2(q.tx, q.tz); const pp = D.posAt(s, lat); p = { x: pp.x - Math.sin(yaw) * back, z: pp.z - Math.cos(yaw) * back }; } R.warp(p.x, p.z, yaw); for (let i = 0; i < 50; i++) window.__b.tick(); }, [name, s, lat, back]);
    await page.waitForTimeout(150);
    await page.screenshot({ path: __dirname + `/shots/ink-${name}.png`, scale: 'css' });
  }
  V.summary(h);
};
