// verify2: "a hidden, creeping player can always reach it". For EVERY grazing lip of a patch (PATCH=0|1|2): a pile there,
// a stallion grazing on it, the penguin starts inside the weed 9 m from it on the far side (DEPTH: -1.5 under the
// canopy by default, or -0.35 in the surface band), and creeps straight at it with the thumb at THR (0.5) using the
// right thumb to steer; DASH the moment the lock ring shows. Pass: on every lip the ring shows, it never bolts, and the
// DASH lands. Reported: the alarm's peak and why (seen / heard), and whether the penguin was still hidden when the ring
// showed. A second pass per lip, for any lip that failed: is there ANY hidden spot (density >= 0.5) within the 3.5 m reach?
const L = require('../../part5/verify2/vlib.js');
const PATCH = +(process.env.PATCH ?? 1), DEPTH = +(process.env.DEPTH ?? -1.5), THR = +(process.env.THR || 0.5);
module.exports = async (page, h) => {
  if (!process.argv.includes('--mobile')) await page.setViewportSize({ width: 844, height: 390 });
  await L.gotoWV(page, h, L.seed('catch', { grapes: 6 }));
  await L.dive(page, 'snorkel');
  await L.setup(page);
  const res = await page.evaluate(([PATCH, DEPTH, THR]) => {
    const d = window.__dive, P = d.P, v = window.__v, V = v.V, parts = window.__ch3.parts, g = parts.grapes, sn = parts.sneak, C = window.__ch3.C;
    let s = 777 + PATCH; C.rand = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    const W = g.patches[PATCH], lips = g.lips[PATCH];
    const place = (x, y, z, yaw) => { for (let k = 0; k < 8; k++) { P.pos.set(x, y, z); P.vel.set(0, 0, 0); P.yaw = yaw; P.pitch = 0; P.air = 30; P.floatUp = false; d.step(1 / 30); } };
    const rows = [];
    for (let li = 0; li < lips.length; li++) {
      const lip = lips[li], row = { li, a: +lip.a.toFixed(2) };
      // end any visit, clear the piles, drop 3 here (part 6: a caught one is being tamed: let it slide off first)
      if (parts.tame && parts.tame.busy) { parts.tame.slideOff(); v.run(2); }
      for (let k = 0; k < 200 && sn.visit; k++) { if (sn.visit.state === 'onback' || sn.visit.state === 'jump') { v.run(2); continue; } v.run(4); }
      for (const p of g.piles) if (p) g.clear(p);
      place(W.x + 70, -0.4, W.z + 70, 0);
      v.run(0.2);
      place(lip.x - lip.dx * 0.6, -0.4, lip.z - lip.dz * 0.6, 0);
      g.set(6); for (let k = 0; k < 3; k++) g.drop(P);
      const pile = g.piles[PATCH];
      row.onLip = pile ? Math.hypot(pile.x - lip.x, pile.z - lip.z) < 0.01 : false;
      place(W.x + 70, -0.4, W.z + 70, 0);
      v.run(1.0);   // (the bunches settle)
      if (!sn.visit && !sn.arriveNow(0.05)) { row.skip = 'no arrive'; rows.push(row); continue; }
      v.run(18, () => sn.visit && sn.visit.state === 'graze' && sn.visit.t > 1);
      if (!(sn.visit && sn.visit.state === 'graze')) { row.skip = 'no graze'; rows.push(row); continue; }
      const hh = sn.visit.h;
      // start: inside the weed, 9 m from it on the far side (along it -> the patch middle), else the middle
      let ux = W.x - hh.pos.x, uz = W.z - hh.pos.z; const un = Math.hypot(ux, uz); ux /= un; uz /= un;
      let sx = hh.pos.x + ux * 9, sz = hh.pos.z + uz * 9;
      if (g.weedDensity(sx, sz) < 0.5) { sx = W.x; sz = W.z; }
      place(sx, DEPTH, sz, Math.atan2(-ux, -uz));
      sn.visit.alarm = 0;
      row.startD = +sn.bodyDist(hh, P.pos).toFixed(1); row.startHidden = sn.isHidden(P);
      const b0 = sn.bolts, c0 = sn.caught;
      let maxA = 0, why = {}, ring = null, T = 0, outOfCover = 0;
      v.run(30, () => {
        const vi = sn.visit; T += 1 / 30;
        if (!vi || vi.state !== 'graze') return true;
        maxA = Math.max(maxA, vi.alarm); if (vi.noticed) why[vi.noticed] = (why[vi.noticed] || 0) + 1;
        if (!sn.isHidden(P)) outOfCover++;
        v.steer(new V(hh.pos.x, Math.min(hh.pos.y, DEPTH > -1 ? -0.35 : hh.pos.y), hh.pos.z)); v.mY = THR;
        if (v.lockShown() && document.getElementById('lockname').textContent === parts.stallion.label(hh.coat)) {
          ring = { d: +sn.bodyDist(hh, P.pos).toFixed(2), hidden: sn.isHidden(P), t: +T.toFixed(1) };
          v.tapA(); v.mY = 0; return true;
        }
        return false;
      });
      v.run(1);
      Object.assign(row, { ring, caught: sn.caught > c0, bolted: sn.bolts > b0, maxA: +maxA.toFixed(2), why, outOfCoverFrames: outOfCover, endD: sn.visit ? null : null });
      if (!row.caught) {
        // is there ANY hidden spot within the reach of its body? (scan a 12 m square)
        let best = 99;
        for (let x = -8; x <= 8; x += 0.25) for (let z = -8; z <= 8; z += 0.25) {
          const px = hh.pos.x + x, pz = hh.pos.z + z;
          if (g.weedDensity(px, pz) < 0.5) continue;
          for (const y of [-0.35, -1.5, -2.5]) { const dd = sn.bodyDist(hh, new V(px, y, pz)); if (dd < best) best = dd; }
        }
        row.bestHiddenD = +best.toFixed(2);
      }
      rows.push(row);
    }
    return { rows, nLips: lips.length };
  }, [PATCH, DEPTH, THR]);
  for (const r of res.rows) console.log(JSON.stringify(r));
  const rows = res.rows.filter((r) => !r.skip);
  const bad = rows.filter((r) => !r.caught || r.bolted);
  console.log(`lips ${res.nLips}, run ${rows.length}, skipped ${res.rows.length - rows.length}, alarm peak max ${Math.max(...rows.map((r) => r.maxA))}, ring while hidden ${rows.filter((r) => r.ring && r.ring.hidden).length}/${rows.length}`);
  L.check(`patch ${PATCH} depth ${DEPTH} thr ${THR}: every lip run (none skipped), piles on the lip asked`, res.rows.every((r) => !r.skip && r.onLip), JSON.stringify(res.rows.filter((r) => r.skip || !r.onLip).slice(0, 4)));
  L.check(`patch ${PATCH} depth ${DEPTH} thr ${THR}: a straight hidden creep from 9 m reaches and catches it on every lip, no bolt`, bad.length === 0, JSON.stringify(bad.slice(0, 6)));
  L.check(`patch ${PATCH}: hidden creep never raises the alarm past half (never snorts)`, rows.every((r) => r.maxA <= 0.5), JSON.stringify(rows.filter((r) => r.maxA > 0.5).map((r) => [r.li, r.maxA, r.why])));
  L.summary(h);
};
