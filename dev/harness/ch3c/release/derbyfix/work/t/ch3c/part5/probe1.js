const L = require('./lib.js');
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await L.gotoWV(page, h, L.seed5('catch', { grapes: 4 }));
  await L.dive(page, 'snorkel');
  await L.setup(page);
  const r = await page.evaluate(() => {
    const d = window.__dive, P = d.P, B = window.__b, g = B.parts.grapes, w = d.world;
    const out = { lips: g.lips.map((ls) => ls.filter((_, i) => i % 6 === 0).map((l) => [+l.x.toFixed(1), +l.y.toFixed(2), +l.z.toFixed(1), +l.dense.toFixed(2)])), centers: g.patches.map((p) => [p.x, p.z, +p.floor.toFixed(2)]) };
    // at weed B, the side toward flat B, at the surface inside the patch
    const wB = g.patches[1];
    const dirx = -126 - wB.x, dirz = 16 - wB.z, n = Math.hypot(dirx, dirz);
    let s = 0; while (w.weedDensity(wB.x + dirx / n * s, wB.z + dirz / n * s) >= 0.5) s += 0.25;
    out.edgeS = s;
    const Q = { x: wB.x + dirx / n * (s - 1), z: wB.z + dirz / n * (s - 1) };
    out.Q = [Q.x, Q.z, w.weedDensity(Q.x, Q.z)];
    for (let i = 0; i < 30; i++) { P.pos.set(Q.x, -0.35, Q.z); P.vel.set(0, 0, 0); P.yaw = Math.atan2(dirx, dirz); P.pitch = 0; B.tick(); }
    out.word = window.__ch3.C.act.word; out.zone = g.zone(P);
    for (let k = 0; k < 3; k++) { B.press('b'); B.wait(0.3); }
    out.pile = g.piles[1] && { x: g.piles[1].x, y: g.piles[1].y, z: g.piles[1].z, n: g.piles[1].n };
    out.count = g.count;
    // wait for the visit
    let t = 0; while (t < 20 && !(B.parts.sneak.visit && B.parts.sneak.visit.state === 'graze')) { P.pos.set(Q.x, -0.35, Q.z); P.vel.set(0, 0, 0); B.tick(); t += 1 / 30; }
    out.arrivedAfter = t; out.look = B.parts.sneak.look(P); out.log = B.parts.sneak.log;
    return out;
  });
  console.log(JSON.stringify(r));
  await page.waitForTimeout(500);
  await page.screenshot({ path: __dirname + '/shots/probe-graze-surface.png' });
  // look from under water at the stallion
  await page.evaluate(() => { const d = window.__dive, P = d.P, s = window.__b.parts.sneak, v = s.visit; if (!v) return; const hp = v.h.pos; for (let i = 0; i < 20; i++) { P.pos.set(hp.x + Math.sin(v.h.yaw + 1.2) * 6, hp.y + 0.3, hp.z + Math.cos(v.h.yaw + 1.2) * 6); P.vel.set(0, 0, 0); window.__b.aim(hp, 1); P.air = 30; window.__b.tick(); } });
  await page.waitForTimeout(500);
  console.log(JSON.stringify(await page.evaluate(() => ({ log: window.__b.parts.sneak.log, v: window.__b.parts.sneak.look(window.__dive.P), P: window.__dive.P.pos.toArray() }))));
  await page.screenshot({ path: __dirname + '/shots/probe-graze-side.png' });
  L.summary(h);
};
