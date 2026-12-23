// Which way do the baby and its name tag face? From the water you come from (south, where Hollis and the folk are) and
// from the north. Stills from the top of the water at 4 m with the game's camera, and the tag's facing vs the camera.
const L = require('./lib.js');
module.exports = async (page, h) => {
  const { check } = L;
  await page.setViewportSize({ width: 844, height: 390 });
  await L.gotoWV(page, h, L.seedV('done', { talked: ['hello', 'hattie', 'dusty', 'hollis', 'mama', 'baby-0'], done: true }, { snailsGiven: ['s1', 's2', 's3', 's4', 's5', 's6', 's7'], wandererFound: true }, { snails: ['s1', 's2', 's3', 's4', 's5', 's6', 's7'], wanderer: true }));
  await L.dive(page, 'snorkel'); await L.setup(page);
  const info = await page.evaluate(() => {
    const S = window.__ch3.parts.snails, tag = S.meshes.tag, d = window.__dive, W = d.world;
    tag.updateWorldMatrix(true, false);
    const n = new tag.position.constructor(0, 0, 1).transformDirection(tag.matrixWorld);
    const p = new tag.position.constructor(); tag.getWorldPosition(p);
    const T = S.TANK, K = W.landmarks.saddleKey;
    // the nearest open water within 9 m of the tank (the wave radius), by bearing
    const water = [];
    for (let a = 0; a < 360; a += 15) { for (let r = 2; r <= 9; r += 0.5) { const x = T.x + Math.sin(a * Math.PI / 180) * r, z = T.z + Math.cos(a * Math.PI / 180) * r; if (W.floorDepth(x, z) > 0.6) { water.push({ a, r }); break; } } }
    return { n: [n.x, n.y, n.z].map((v) => +v.toFixed(2)), p: [p.x, p.y, p.z].map((v) => +v.toFixed(2)), T, K, H: window.__ch3.parts.cowboys.SPOTS.hollis, water };
  });
  console.log(JSON.stringify(info));
  const T = info.T;
  for (const [nm, dz] of [['south', -4.5], ['north', 4.5]]) {
    await page.evaluate(([T, dz]) => { const d = window.__dive, P = d.P, B = window.__b; for (let i = 0; i < 8; i++) { P.pos.set(T.x + 0.3, -2.4, T.z + dz * 1.6); P.vel.set(0, 0, 0); B.tick(); } B.swim({ x: T.x + 0.3, y: -0.2, z: T.z + dz * 1.4 }, 1, 0.4, 10); P.yaw = Math.atan2(T.x - P.pos.x, T.z - P.pos.z); B.wait(1.5, 0); }, [T, dz]);
    const where = await page.evaluate(() => { const d = window.__dive; return { p: d.P.pos.toArray().map((v) => +v.toFixed(1)), cam: d.camera.position.toArray().map((v) => +v.toFixed(1)), above: d.topside.above, depth: +d.world.floorDepth(d.P.pos.x, d.P.pos.z).toFixed(2) }; });
    console.log(nm, JSON.stringify(where));
    await page.screenshot({ path: __dirname + '/shots/tank-' + nm + '.png' });
  }
  const camTo = (z) => Math.sign(z - T.z);
  check('the name tag faces the south water (where you swim past, where the folk are)', info.n[2] < -0.5, JSON.stringify(info.n));
  L.summary(h);
};
