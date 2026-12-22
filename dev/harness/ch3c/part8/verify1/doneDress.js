// On a 'done' save (and after the race is won, then a reload) where are the rings, crates and jellies drawn?
const V = require('./vlib.js');
const { check } = V;
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await V.gotoWV(page, h, V.seed8({ step: 'done', done: true, derbyWon: true, helpedAbe: true, tries: 1 }, 1, 'done'));
  await V.dive(page, 'snorkel'); await V.setup(page);
  await page.evaluate(() => { for (let i = 0; i < 60; i++) window.__b.tick(); });
  const r = await page.evaluate(() => { const D = window.__ch3.parts.derby; return D.meshes.slice(0, 3).map((m) => { const a = m.instanceMatrix.array, out = []; for (let i = 0; i < Math.min(m.count, 4); i++) out.push([+a[i * 16 + 12].toFixed(1), +a[i * 16 + 13].toFixed(1), +a[i * 16 + 14].toFixed(1)]); return { n: m.count, vis: m.visible, first: out, bs: m.boundingSphere && [m.boundingSphere.center.x.toFixed(1), m.boundingSphere.center.z.toFixed(1), m.boundingSphere.radius.toFixed(1)] }; }); });
  console.log(JSON.stringify(r));
  const atOrigin = r.every((m) => m.first.every((p) => p[0] === 0 && p[2] === 0));
  check('on a done save the rings, crates and jellies are placed on the course (not all at the origin)', !atOrigin, JSON.stringify(r));
  // look at the origin from the surface
  await page.evaluate(() => { const c = window.__ch3, R = c.parts.ride; if (R.riding) R.dismount(); const d = window.__dive, P = d.P; for (let i = 0; i < 60; i++) { P.pos.set(7, -0.3, 0); P.vel.set(0, 0, 0); P.yaw = -Math.PI / 2; P.pitch = 0; d.step(1 / 30); } });
  await page.waitForTimeout(200);
  await page.screenshot({ path: __dirname + '/shots/done-origin.png', scale: 'css' });
  await page.evaluate(() => { const d = window.__dive, P = d.P; for (let i = 0; i < 60; i++) { P.pos.set(0, -1.4, 7); P.vel.set(0, 0, 0); P.yaw = Math.PI; P.pitch = 0.1; d.step(1 / 30); } });
  await page.waitForTimeout(200);
  await page.screenshot({ path: __dirname + '/shots/done-origin-under.png', scale: 'css' });
  const fy = await page.evaluate(async () => (await import('/js/world.js')).floorY(0, 0));
  console.log('floor at origin', fy);
  V.summary(h);
};
