// verify3: stills from snorkel depth of the ranch penguins after the chapter (Joshua: penguins swim, and at the surface
// to be talked to; never standing on the sea floor): by the board, and at the line with the Tidal Crown picked (grid).
const V = require('./v3lib.js');
const L = require('../lib.js');
module.exports = async (page, h) => {
  const { check } = V;
  await page.setViewportSize({ width: 844, height: 390 });
  await L.gotoWV(page, h, L.seedDone()); await L.dive(page, 'snorkel'); await L.setup(page); await page.waitForTimeout(500);
  const folk = () => page.evaluate(async () => { const { floorY } = await import('/js/world.js'); const out = []; for (const [id, f] of Object.entries(window.__ch3.parts.cowboys.folk)) { if (!f.on || !f.mesh.visible) continue; const fy = floorY(f.pos.x, f.pos.z); out.push({ id, kind: f.kind, pose: f.pose, under: +(-f.pos.y).toFixed(2), water: +(-fy).toFixed(2), feet: +(f.pos.y - f.h * 0.5 - fy).toFixed(2) }); } return out; });
  const shot = async (name, tx, tz, ang, d, y) => { await page.evaluate(([tx, tz, ang, d, y]) => { const P = window.__dive.P; for (let i = 0; i < 40; i++) { P.pos.set(tx - Math.sin(ang) * d, y, tz - Math.cos(ang) * d); P.vel.set(0, 0, 0); P.yaw = ang; P.pitch = 0.05; window.__dive.step(1 / 30); } }, [tx, tz, ang, d, y]); await page.waitForTimeout(300); await page.screenshot({ path: __dirname + `/shots/look-${name}.png` }); };
  const f1 = await folk(); console.log('DONE', JSON.stringify(f1));
  const hz = await page.evaluate(() => window.__ch3.parts.cowboys.where('hattie'));
  await shot('hattie-done', hz.x, hz.z, Math.PI * 0.8, 6, -1.4);
  await page.evaluate(() => { window.__ch3.parts.derby.choose('crown'); for (let i = 0; i < 90; i++) window.__dive.step(1 / 30); });
  const f2 = await folk(); console.log('LINE', JSON.stringify(f2));
  const ls = await page.evaluate(() => window.__ch3.parts.derby.lineSpot);
  await shot('line-hattie', ls.x, ls.z, Math.PI / 2, 6, -1.4);
  const g = await page.evaluate(() => { const D = window.__ch3.parts.derby; return D.gridAt[1]; });
  await shot('grid', g.x, g.z, Math.PI * 0.6, 9, -1.2);
  const bad = [...f1, ...f2].filter((x) => x.pose === 'stand' || (x.kind !== 'ride' && x.feet < 1));
  check('every ranch penguin up in the water (treading near the top, swimming or riding)', bad.length === 0, JSON.stringify(bad));
  check('the ones you talk to tread at the top (Ma Hattie within 1.2 m of the surface)', [...f1, ...f2].filter((x) => x.id === 'hattie').every((x) => x.under < 1.2), JSON.stringify([...f1, ...f2].filter((x) => x.id === 'hattie')));
  V.summary(h);
};
