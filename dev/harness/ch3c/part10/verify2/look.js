// verify2 (Joshua: "penguins can't just stand on the sea floor; they swim, and at the surface if we interact with them"):
// after the chapter, every ranch penguin in play, with numbers (pose, how far under the top, feet to the floor) and
// pictures from snorkel depth (1.5 m) on the sides a player comes from: Ma Hattie by the pier (where she waits at 'done',
// by the derby board) and Ma Hattie at the line with a derby picked.
const L = require('../lib.js');
module.exports = async (page, h) => {
  const { check } = L;
  await page.setViewportSize({ width: 844, height: 390 });
  await L.gotoWV(page, h, L.seedDone()); await L.dive(page, 'snorkel'); await L.setup(page); await page.waitForTimeout(400);
  const folk = () => page.evaluate(async () => {
    const { floorY } = await import('/js/world.js');
    const c = window.__ch3, cb = c.parts.cowboys, out = [];
    for (const [id, f] of Object.entries(cb.folk)) { if (!f.on || !f.mesh.visible) continue; const fy = floorY(f.pos.x, f.pos.z); out.push({ id, kind: f.kind, pose: f.pose, x: +f.pos.x.toFixed(1), z: +f.pos.z.toFixed(1), belowTop: +(-f.pos.y).toFixed(2), water: +(-fy).toFixed(2), feet: +(f.pos.y - f.h * 0.5 - fy).toFixed(2) }); }
    return out;
  });
  const shotAt = async (name, ang, d = 7, y = -1.5) => {
    await page.evaluate(([ang, d, y]) => { const hz = window.__ch3.parts.cowboys.where('hattie'), P = window.__dive.P; for (let i = 0; i < 40; i++) { P.pos.set(hz.x - Math.sin(ang) * d, y, hz.z - Math.cos(ang) * d); P.vel.set(0, 0, 0); P.yaw = ang; P.pitch = 0.1; window.__dive.step(1 / 30); } }, [ang, d, y]);
    await page.waitForTimeout(300); await page.screenshot({ path: __dirname + `/shots/look-${name}.png` });
  };
  const all = [];
  let f = await folk(); all.push(...f); console.log('DONE', JSON.stringify(f));
  for (const [k, a] of [['n', Math.PI], ['w', Math.PI / 2], ['e', -Math.PI / 2]]) await shotAt('pier-hattie-' + k, a);
  await page.evaluate(() => { window.__ch3.parts.derby.choose('reef'); for (let i = 0; i < 60; i++) window.__dive.step(1 / 30); });
  f = await folk(); all.push(...f); console.log('LINE', JSON.stringify(f));
  for (const [k, a] of [['w', Math.PI / 2], ['nw', Math.PI * 0.75], ['e', -Math.PI / 2]]) await shotAt('line-hattie-' + k, a, 6, -1.3);
  const bad = all.filter((x) => x.pose === 'stand' || (x.kind !== 'ride' && x.feet < 1.0) || (x.kind === 'tread' && x.belowTop > 1.2));
  check('every ranch penguin swims, treads at the top or rides; feet at least 1 m off the floor', bad.length === 0, JSON.stringify(bad));
  L.summary(h);
};
