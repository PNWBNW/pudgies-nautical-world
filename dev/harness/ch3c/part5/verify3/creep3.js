// verify3/creep3.js — exit: "a hidden, creeping player can always reach it". For EVERY grazing lip of all three
// patches (36 each), a stallion grazing at a pile there:
//  1. geometry: the nearest point (to its body) where a penguin is hidden (weed >= 0.5), at the surface (snorkel, y
//     -0.35) and at any depth: must be inside the 3.5 m reach (so a hidden player can always get the ring);
//  2. a real creep: from a thick-weed spot 7 to 10 m into the patch, the bot creeps (stick 45%) at the top to the best
//     hidden surface spot, then straight at its head (ducking under if it must), DASH when the ring shows. Records any
//     frame it was not hidden before the ring, the alarm, the catch.
// FROM/TO: patches (default 0..2).
const L = require('./v3.js');
module.exports = async (page, h) => {
  if (!L.mobile) await page.setViewportSize({ width: 844, height: 390 });
  await L.gotoWV(page, h, L.seed('catch', { grapes: 6 }));
  await L.dive(page, 'snorkel');
  await L.setup(page);
  const all = [];
  for (let pi = +(process.env.FROM || 0); pi <= +(process.env.TO ?? 2); pi++) {
    const rows = await page.evaluate(async (pi) => {
      const { floorY } = await import('/js/world.js');
      const d = window.__dive, P = d.P, Q = window.__q, V = Q.V, parts = window.__ch3.parts, g = parts.grapes, sn = parts.sneak, ch3 = window.__ch3.ch3;
      const park = (x, y, z, yaw = 0) => { for (let k = 0; k < 4; k++) { P.pos.set(x, y, z); P.vel.set(0, 0, 0); P.yaw = yaw; P.pitch = 0; P.air = 30; d.step(1 / 30); } };
      const out = [];
      const head = new V(), tmp = new V();
      for (let li = 0; li < g.lips[pi].length; li++) {
        for (let i = 0; i < 40 && sn.visit; i++) Q.run(1);
        g.piles.forEach((p) => p && g.clear(p));
        if (ch3.s.step !== 'catch') ch3.setStep('catch');
        const lip = g.lips[pi][li];
        park(lip.x - lip.dx * 0.5, -0.4, lip.z - lip.dz * 0.5);
        g.set(6); g.drop(P); g.drop(P); g.drop(P);
        const pile = g.piles[pi];
        if (!pile || Math.hypot(pile.x - lip.x, pile.z - lip.z) > 0.01) { out.push({ li, err: 'pile not on this lip' }); continue; }
        park(lip.x + lip.dx * 40, -0.4, lip.z + lip.dz * 40);
        if (!sn.visit) sn.arriveNow(0.05);
        Q.run(16, () => sn.visit && sn.visit.state === 'graze');
        Q.run(1.5);
        const vi = sn.visit;
        if (!vi || vi.state !== 'graze') { out.push({ li, err: 'no graze' }); continue; }
        const H = vi.h;
        // 1. geometry (the stallion standing still now: probe positions without moving the penguin)
        let bestTop = { d: 99 }, bestAny = { d: 99 };
        for (let x = -7; x <= 7; x += 0.25) for (let z = -7; z <= 7; z += 0.25) {
          const px = H.pos.x + x, pz = H.pos.z + z;
          if (g.weedDensity(px, pz) < 0.5) continue;
          const fl = floorY(px, pz);
          const dTop = sn.bodyDist(H, tmp.set(px, -0.35, pz));
          if (dTop < bestTop.d) bestTop = { d: dTop, x: px, z: pz };
          // any depth down to the floor + 0.6 (where the penguin can be)
          const lo = (fl ?? -6) + 0.6;
          for (let y = -0.35; y >= lo; y -= 0.25) { const dd = sn.bodyDist(H, tmp.set(px, y, pz)); if (dd < bestAny.d) bestAny = { d: dd, x: px, y, z: pz }; }
        }
        const r = { li, topD: +bestTop.d.toFixed(2), anyD: +bestAny.d.toFixed(2), stY: +H.pos.y.toFixed(1) };
        // 2. a real creep
        const W = g.patches[pi]; const ux = W.x - pile.x, uz = W.z - pile.z, un = Math.hypot(ux, uz);
        let S = null;
        for (let R = 8; R <= 12 && !S; R += 0.5) { const x = pile.x + ux / un * R, z = pile.z + uz / un * R; if (g.weedDensity(x, z) >= 0.6) S = new V(x, -0.35, z); }
        if (!S) { r.err = 'no start'; out.push(r); continue; }
        park(S.x, S.y, S.z, Math.atan2(bestTop.x - S.x, bestTop.z - S.z));
        const c0 = sn.caught, b0 = sn.bolts;
        let unhid = 0, maxAl = 0, stage = 0, ringT = null;
        const tgt = new V(bestTop.x, -0.35, bestTop.z);
        Q.run(40, (t) => {
          const v = sn.visit;
          if (sn.caught > c0 || !v || v.state !== 'graze') return true;
          if (!sn.isHidden(P)) unhid++;
          maxAl = Math.max(maxAl, v.alarm);
          if (Q.lockShown()) { ringT = t; r.ringD = +sn.bodyDist(H, P.pos).toFixed(2); r.ringY = +P.pos.y.toFixed(1); Q.tapA(); Q.mY = 0; return true; }
          if (stage === 0) { const s = Q.steer(tgt); Q.mY = 0.45; if (s.dh < 0.4) stage = 1; }
          else {   // from the best hidden spot: straight at the head, staying where it is hidden (only down, not out)
            H.s.mouthAnchor.getWorldPosition(head);
            if (bestAny.y !== undefined) head.set(bestAny.x, bestAny.y, bestAny.z);
            const s = Q.steer(head); Q.mY = 0.45; if (s.d < 0.3) Q.mY = 0;
          }
          return false;
        });
        Q.run(1);
        Object.assign(r, { caught: sn.caught > c0, bolted: sn.bolts > b0, unhid, maxAl: +maxAl.toFixed(2), ringT: ringT && +ringT.toFixed(1) });
        Q.run(2.5);
        out.push(r);
      }
      return out;
    }, pi);
    rows.forEach((r) => (r.pi = pi));
    all.push(...rows);
    const bad = rows.filter((r) => r.err);
    L.check(`patch ${pi}: every lip set up (${rows.length})`, bad.length === 0, JSON.stringify(bad.slice(0, 3)));
    const far = rows.filter((r) => !(r.anyD <= 3.5));
    L.check(`patch ${pi}: from every lip, a hidden spot is inside the 3.5 m reach`, far.length === 0, `worst anyD ${Math.max(...rows.map((r) => r.anyD))} ; ${JSON.stringify(far.slice(0, 4))}`);
    const farTop = rows.filter((r) => !(r.topD <= 3.5));
    console.log(`INFO patch ${pi}: lips reachable from the top band while hidden: ${rows.length - farTop.length}/${rows.length}; topD worst ${Math.max(...rows.map((r) => r.topD))}`);
    const notCaught = rows.filter((r) => !r.err && !r.caught);
    L.check(`patch ${pi}: the real creep caught it at every lip`, notCaught.length === 0, JSON.stringify(notCaught.slice(0, 5)));
    const noticed = rows.filter((r) => !r.err && (r.unhid > 0 || r.maxAl > 0.001));
    L.check(`patch ${pi}: hidden all the way to the ring, the alarm stayed 0`, noticed.length === 0, JSON.stringify(noticed.slice(0, 5)));
  }
  console.log('ringD', JSON.stringify(all.map((r) => r.ringD)));
  L.summary(h);
};
