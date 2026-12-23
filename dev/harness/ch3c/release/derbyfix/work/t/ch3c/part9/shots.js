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
    await page.evaluate(([cam, tgt, hp]) => { const d = window.__dive; d.G.paused = true; d.penguin.root.visible = !hp; d.camera.position.set(...cam); d.camera.lookAt(...tgt); d.camera.updateMatrixWorld(); }, [cam, tgt, hidePlayer]);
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
  await look('wanderer', [w.x + 3, -0.5, w.z + 3, 0], [w.x + 1.6, w.y + 0.9, w.z + 1.4], [w.x, w.y + 0.2, w.z], 30);
  // the slugs on corral #2's posts
  const sl = await page.evaluate(() => window.__ch3.parts.snails.slugSpots.slice(4, 8).map((s) => ({ x: s.x, y: s.y, z: s.z, ox: s.out.x, oz: s.out.z })));
  const s0 = sl[1];
  await look('slug', [s0.x + s0.ox * 3, -1, s0.z + s0.oz * 3, 0], [s0.x + s0.ox * 1.1, s0.y + 0.25, s0.z + s0.oz * 1.1], [s0.x, s0.y, s0.z], 30);
  L.summary(h);
};
