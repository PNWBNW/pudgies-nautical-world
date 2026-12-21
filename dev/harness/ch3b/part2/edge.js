// The edges and the solid things: the warm current turns you back on all four sides (with its toast), and nobody gets
// through it; the floor falls away to the blue edge (15 to 18 m) before it, and the Blue Dip goes to 24 m; the zones
// are Waterville's three; the islands' rock, the Wet Barn's walls and roof, the pier's pilings and the big boulders are
// solid, as rock is on the other maps; fish keep inside. node harness.js ch3b/part2/edge.js [--mobile]
const L = require('./lib.js');
module.exports = async (page, h) => {
  await L.gotoWV(page, h); await page.waitForTimeout(400); await L.startDive(page, 'scuba');
  await page.evaluate(() => document.getElementById('story').classList.add('hidden'));
  // ---- swim hard at each wall for 12 s ----
  for (const [name, x, z, dx, dz] of [['west', -150, 0, -1, 0], ['east', 150, 0, 1, 0], ['north', 0, 150, 0, 1], ['south', 0, -150, 0, -1], ['north-east corner', 150, 150, 0.707, 0.707]]) {
    const r = await page.evaluate(([x, z, dx, dz]) => {
      const d = window.__dive, P = d.P, W = d.world;
      d.input.state.enabled = false;
      P.pos.set(x, -3, z); P.vel.set(0, 0, 0); d.G.edgeToast = -99;
      let far = 0, toast = '';
      const hud = d.hud, t0 = hud.toast; hud.toast = (t, k) => { toast = toast || t; return t0.call(hud, t, k); };
      for (let i = 0; i < 360; i++) { P.yaw = Math.atan2(dx, dz); P.pitch = 0; P.vel.x += dx * 2; P.vel.z += dz * 2; P.air = 300; d.step(1 / 30); far = Math.max(far, P.pos.x * dx + P.pos.z * dz); }
      hud.toast = t0;
      return { far: +far.toFixed(1), edge: +W.edge(P.pos.x, P.pos.z).toFixed(1), toast, floor: +W.floorDepth(P.pos.x, P.pos.z).toFixed(1) };
    }, [x, z, dx, dz]);
    const lim = name.includes('corner') ? 172 * 1.414 + 9 : 172 + 9;
    L.check(`${name}: the warm current turns you back`, r.far < lim && /warm current/.test(r.toast), JSON.stringify(r));
    L.check(`${name}: the blue edge before it is 14 to 19 m deep`, r.floor >= 14 && r.floor <= 19, JSON.stringify(r));
  }
  // ---- depths and zones ----
  const z = await page.evaluate(() => {
    const d = window.__dive, W = d.world, L = W.landmarks;
    let maxD = 0, maxIn = 0;
    for (let x = -172; x <= 172; x += 4) for (let zz = -172; zz <= 172; zz += 4) { const f = W.floorDepth(x, zz); maxD = Math.max(maxD, f); if (Math.max(Math.abs(x), Math.abs(zz)) < 120 && Math.hypot(x - L.blueDip.x, zz - L.blueDip.z) > 30) maxIn = Math.max(maxIn, f); }
    return { dip: +W.floorDepth(L.blueDip.x, L.blueDip.z).toFixed(1), maxD: +maxD.toFixed(1), maxIn: +maxIn.toFixed(1), zones: [0, 5.9, 6, 14.9, 15, 24].map((m) => d.G && window.__dive && (m >= 15 ? 2 : m >= 6 ? 1 : 0)) };
  });
  L.check('the Blue Dip goes to 24 m, nothing deeper anywhere', z.dip >= 23 && z.dip <= 24 && z.maxD <= 24, JSON.stringify(z));
  L.check('the lagoon inside is 8 m at most (outside the Dip)', z.maxIn <= 8.5, JSON.stringify(z));
  const zn = await page.evaluate(() => { const d = window.__dive, P = d.P, out = []; for (const y of [-2, -8, -17]) { d.G.zone = -1; for (let i = 0; i < 10; i++) { P.pos.set(118, y, 138); P.vel.set(0, 0, 0); P.air = 300; d.step(1 / 30); } out.push(d.G.zone + ':' + (document.getElementById('zone')?.innerText || '').replace(/\s+/g, ' ')); } return out; });
  L.check('the zones: Sunny shallows, Ranch reef, Blue edge', /^0:SUNNY SHALLOWS|^0:Sunny shallows/i.test(zn[0]) && /^1:.*Ranch reef/i.test(zn[1]) && /^2:.*Blue edge/i.test(zn[2]), JSON.stringify(zn));
  // ---- solid things ----
  const s = await page.evaluate(() => {
    const d = window.__dive, P = d.P, W = d.world, L = W.landmarks, out = {};
    const hold = (x, y, z, n = 30) => { for (let i = 0; i < n; i++) { P.pos.set(x, y, z); P.vel.set(0, 0, 0); P.air = 300; d.step(1 / 30); } return P.pos.clone(); };
    const swim = (x, y, z, vx, vz, n = 120) => { P.pos.set(x, y, z); for (let i = 0; i < n; i++) { P.vel.set(vx, 0, vz); P.air = 300; d.step(1 / 30); } return P.pos.clone(); };
    // into Marlow Island from the west, just under the surface
    let p = swim(L.marlow.x - 40, -0.6, L.marlow.z, 6, 0);
    out.island = { x: +p.x.toFixed(1), inRock: W.solids.dist(p.x, p.y, p.z) < 0 };
    p = swim(L.saddleKey.x - 20, -0.6, L.saddleKey.z, 6, 0);
    out.saddle = { x: +p.x.toFixed(1), inRock: W.solids.dist(p.x, p.y, p.z) < 0 };
    // through the barn's south wall at mid height
    p = swim(L.wetBarn.x, -4, L.wetBarn.z0 - 4, 0, 5);
    out.barnWall = { z: +p.z.toFixed(2), z0: L.wetBarn.z0 };
    // up through its roof from inside: held under it
    P.pos.set(L.wetBarn.x, -4, L.wetBarn.z); for (let i = 0; i < 90; i++) { P.vel.set(0, 4, 0); P.air = 300; d.step(1 / 30); }
    out.roof = { y: +P.pos.y.toFixed(2) };
    // a piling
    const pz = -50 - 1.5;
    p = swim(-31, -2, pz - 6, 0, 5, 60); out.pile = { z: +p.z.toFixed(2) };
    // a big boulder
    const b = W.colliders.find((c) => c.kind === 'rock' && c.boulder && c.r > 1.2);
    p = hold(b.x, b.y, b.z, 20); out.boulder = { d: +Math.hypot(p.x - b.x, p.y - b.y, p.z - b.z).toFixed(2), r: +b.r.toFixed(2) };
    return out;
  });
  L.check('Marlow Island\'s rock stops you', s.island.x < -22 && !s.island.inRock, JSON.stringify(s.island));
  L.check('Saddle Key\'s rock stops you', s.saddle.x < -6 && !s.saddle.inRock, JSON.stringify(s.saddle));
  L.check('the Wet Barn\'s wall stops you', s.barnWall.z < s.barnWall.z0, JSON.stringify(s.barnWall));
  L.check('the Wet Barn\'s roof holds you under it (in the air pocket)', s.roof.y < -1.9 && s.roof.y > -3.2, JSON.stringify(s.roof));
  L.check('a pier piling stops you', s.pile.z < -51.5, JSON.stringify(s.pile));
  L.check('a big boulder pushes you out', s.boulder.d >= s.boulder.r, JSON.stringify(s.boulder));
  // ---- the fish keep inside ----
  const fishOut = await page.evaluate(() => { const d = window.__dive, P = d.P; let worst = 99; for (const [x, z] of [[160, 0], [-160, 0], [0, 160], [0, -160]]) for (let i = 0; i < 300; i++) { P.pos.set(x, -4, z); P.vel.set(0, 0, 0); P.air = 300; d.step(1 / 30); for (const f of d.fish.fish) if (!f.dead) worst = Math.min(worst, d.world.edge(f.pos.x, f.pos.z)); } return +worst.toFixed(1); });
  L.check('fish stay inside the current', fishOut > -6, String(fishOut));
  L.summary(h);
};
