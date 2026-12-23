// stills at DPR 1: the snails close, Old Wanderer and her babies, a slug on a corral post, the tank from the water,
// Hollis and the kids treading (ripples, paddling feet). The game is paused and the camera placed by hand for each.
const L = require('../part8/lib.js');
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  const given = ['s1', 's2', 's3', 's4', 's5', 's6', 's7'];
  await L.gotoWV(page, h, L.seed6('graze', { talked: ['hello', 'hattie', 'dusty', 'hollis', 'baby-1', 'saddled'], seenOpening: true }, { ...L.STAL('Pickle', 'coral', 1), snailsGiven: given, wandererFound: true }));
  await L.dive(page, 'snorkel');
  await page.evaluate(() => { window.__ch3.parts.snails.TUNE.HOLD = 1e9; });
  const look = async (name, P, cam, tgt, frames = 30, hidePlayer = true) => {
    await L.put(page, P[0], P[1], P[2], P[3] || 0, 0, frames);
    await page.evaluate(([cam, tgt, hp]) => { const d = window.__dive; d.G.paused = true; d.penguin.root.visible = !hp; d.camera.position.set(...cam); d.camera.lookAt(...tgt); d.camera.updateMatrixWorld(); d.topside?.update(0, d.camera, null); window.__ch3.parts.snails.update(1 / 30, d.P, d.G.time, d.camera); }, [cam, tgt, hidePlayer]);
    await page.waitForTimeout(250);
    await page.screenshot({ path: __dirname + '/shots/' + name + '.png' });
    await page.evaluate(() => { const d = window.__dive; d.G.paused = false; d.penguin.root.visible = true; });
  };
  // reset the wild ones for the close-ups: nothing carried, nothing given (a fresh seed for this part)
  const sp = await page.evaluate(() => window.__ch3.parts.snails.spots.map((s) => ({ id: s.id, x: s.x, y: s.y, z: s.z, u: [s.up.x, s.up.y, s.up.z] })));
  // the tank from the water at Hollis's spot (the camera at the top, looking at the porch)
  const H = await page.evaluate(() => window.__ch3.parts.cowboys.SPOTS.hollis);
  await look('tank-from-water', [H.x + 2, -0.3, H.z - 3, 0], [H.x - 3, 0.6, H.z - 4], [-3.5, 1.2, 34.5], 60);
  await look('tank-close', [-3.5, -0.3, 30, 0], [-3.0, 1.9, 31.4], [-3.5, 1.2, 34.5], 60);
  await look('folk-ripples', [H.x + 1, -0.3, H.z - 7, 0], [H.x + 2.5, 1.6, H.z - 7], [H.x - 2.5, -0.4, H.z], 90);
  await look('folk-under', [H.x + 2, -1.6, H.z - 6, 0], [H.x + 1.5, -1.8, H.z - 6], [H.x - 2.5, -0.9, H.z], 90);
  // Old Wanderer and her babies
  const w = sp.find((s) => s.id === 's8');
  await look('wanderer', [w.x + 3, -0.5, w.z + 3, 0], [w.x + 1.1, w.y + 0.75, w.z + 0.9], [w.x - 0.2, w.y + 0.2, w.z - 0.3], 30);
  // the slugs on corral #2's posts
  const sl = await page.evaluate(() => window.__ch3.parts.snails.slugSpots.slice(4, 8).map((s) => ({ x: s.x, y: s.y, z: s.z, ox: s.out.x, oz: s.out.z })));
  const s0 = sl[1];
  for (const [k, q] of sl.entries()) await look('slug' + k, [q.x + q.ox * 5, -1, q.z + q.oz * 5, 0], [q.x + q.ox * 1.3, q.y + 0.4, q.z + q.oz * 1.3], [q.x, q.y, q.z], 20);
  L.summary(h);
};
