// The life answers the diver: come near each kind, see it do its thing, go away, see it come back
const L = require('./lib.js');
module.exports = async (page, h) => {
  await L.gotoWV(page, h, L.seed7({}, 'grapes')); await L.dive(page); await L.setup(page);
  const r = await page.evaluate(() => {
    const d = window.__dive, P = d.P, l = window.__ch3.parts.life, K = l.kinds; d.input.state.enabled = false;
    const go = (o, dx, dy, dz, n, up) => { for (let i = 0; i < n; i++) { P.pos.x = o.x + dx; P.pos.z = o.z + dz; if (!up || i < 2) P.pos.y = up ? -0.3 : Math.min(-0.8, o.y + dy); if (up) P.dived = true; P.vel.set(0, 0, 0); P.air = 30; P.yaw = Math.atan2(-dx, -dz); P.pitch = 0; d.step(1 / 30); } };
    const q = {}; let o = K.eels.list.find((e) => e.y < -3); go(o, 6, 1, 0, 60); q.eel0 = o.k; go(o, 1.2, 1, 0, 25); q.eel1 = o.k; go(o, 6, 1, 0, 330); q.eel2 = o.k;
    o = K.worms.list.find((e) => e.y < -3); go(o, 5, 1, 0, 60); q.worm0 = o.k; go(o, 0.9, 0.8, 0, 12); q.worm1 = o.k; go(o, 5, 1, 0, 240); q.worm2 = o.k;
    o = K.clams.list.find((e) => e.y < -2.6); go(o, 6, 1, 0, 60); q.clam0 = o.k; const c0 = l.log.clams; go(o, 1, 1, 0, 20); q.clam1 = o.k; q.puff = l.log.clams - c0; go(o, 6, 1, 0, 240); q.clam2 = o.k;
    o = K.crabs.list.find((e) => !e.shore && e.y < -2.6); go(o, 7, 1, 0, 30); let x = o.x, z = o.z; const at = { x, y: o.y, z }; go(at, 1.4, 1, 0, 36); q.crabRan = Math.hypot(o.x - x, o.z - z); x = o.x; z = o.z; go(at, 1.4, 1, 0, 40); q.crabStill = Math.hypot(o.x - x, o.z - z);
    o = K.gulls.list.find((e) => e.state === 'sit' && e.x < -28 && e.x > -31); const g = { x: o.x, y: 0, z: o.z }; go(g, 0, 0, 12, 40, true); q.gull0 = o.state; go(g, 0, 0, 4, 45, true); q.gull1 = o.state; q.gullUp = o.y - o.y0; go(g, 0, 0, 12, 400, true); q.gull2 = o.state; q.gullBack = Math.hypot(o.x - g.x, o.y - o.y0, o.z - g.z);
    o = K.pelicans.list[0]; const p = { x: o.x, y: 0, z: o.z }; go(p, 0, 0, -16, 60, true); const face = () => Math.cos(o.yaw - Math.atan2(P.pos.x - o.x, P.pos.z - o.z)); go(p, 4.5, 0, -2, 90, true); q.peli = face(); q.pelis = l.log.pelicans;
    return q;
  });
  console.log(JSON.stringify(r));
  L.check('garden eels slip into the sand as you near, and come out again', r.eel0 > 0.9 && r.eel1 < 0.15 && r.eel2 > 0.85, [r.eel0, r.eel1, r.eel2].map((v) => v.toFixed(2)).join(' '));
  L.check('feather worms snap shut and open again', r.worm0 > 0.9 && r.worm1 < 0.15 && r.worm2 > 0.85, [r.worm0, r.worm1, r.worm2].map((v) => v.toFixed(2)).join(' '));
  L.check('a clam shuts with a puff of bubbles and opens again', r.clam0 > 0.7 && r.clam1 < 0.1 && r.puff === 1 && r.clam2 > 0.7, [r.clam0, r.clam1, r.puff, r.clam2].join(' '));
  L.check('a crab dashes, then freezes', r.crabRan > 0.35 && r.crabStill < 0.02, `${r.crabRan.toFixed(2)} m, then ${r.crabStill.toFixed(3)} m`);
  L.check('a gull takes off from the rail and comes back to it', r.gull0 === 'sit' && r.gull1 === 'fly' && r.gullUp > 0.8 && r.gull2 === 'sit' && r.gullBack < 0.01, `up ${r.gullUp.toFixed(2)} m, back within ${r.gullBack.toFixed(3)}`);
  L.check('a pelican turns to look at you', r.peli > 0.9 && r.pelis > 0, r.peli.toFixed(2));
  L.summary(h);
};
