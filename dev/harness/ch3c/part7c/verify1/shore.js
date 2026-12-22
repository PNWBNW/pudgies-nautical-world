// A rider whose card is open reins in beside you "at the surface". Where you are in the shallows by a shore (the land
// on your right, where they pull up), do they end up on the sand / island, out of the water, or within 0.3 m of the
// floor? For each rider: the shallowest swimmable water (0.35..1.4 m deep) within 7 m of their loop; you wait there at
// the top until they pass within talking reach, then press TALK (BUBBLE), and wait 3 s.
// node harness.js ch3c/part7c/verify1/shore.js [--mobile]
const L = require('../../part7/lib.js');
const scan = require('./scan.js');
module.exports = async (page, h) => {
  if (!process.argv.includes('--mobile')) await page.setViewportSize({ width: 844, height: 390 });
  await L.gotoWV(page, h, L.seedStep('grapes', { talked: ['hello', 'hattie', 'dusty'] }));
  await L.dive(page, 'snorkel');
  await page.waitForFunction(() => window.__ch3 && window.__ch3.parts && window.__ch3.parts.cowboys, null, { timeout: 60000 });
  await L.setup(page);
  await page.evaluate(scan.install);
  const r = await page.evaluate(() => {
    const d = window.__dive, P = d.P, B = window.__b, c3 = window.__ch3, cb = c3.parts.cowboys, st = c3.parts.story, V = B.V, w = d.world, S = window.__vs;
    S.reset(); S.run(1); if (st.open) st.hide();
    const out = {};
    const waterline = (x, z) => { const s = w.surfaceAt(new V(x, -0.2, z)); return s === 0 ? d.topside.waveY(x, z) : (s ?? 0); };
    for (const rd of cb.riders) {
      if (rd.park) continue;
      // candidates: shallow water by the loop, not inside anything
      let best = null;
      for (let i = 0; i < rd.n; i += 3) for (let a = 0; a < 16; a++) for (const R of [3, 6, 9, 12, 15]) {
        const x = rd.px[i] + Math.cos(a * 0.3927) * R, z = rd.pz[i] + Math.sin(a * 0.3927) * R, dep = w.floorDepth(x, z);
        if (dep < 0.35 || dep > 1.4 || w.isSolid(new V(x, -0.3, z))) continue;
        if (!best || dep < best.dep) best = { x, z, dep, i, R };
      }
      if (!best) { out[rd.id] = { none: true }; continue; }
      // which way is shallower (land): your right side to it
      const gx = w.floorDepth(best.x + 1, best.z) - w.floorDepth(best.x - 1, best.z), gz = w.floorDepth(best.x, best.z + 1) - w.floorDepth(best.x, best.z - 1);
      const dx = -gx, dz = -gz, yaw = Math.atan2(dz, -dx);
      // wait by the loop (3 m off it, toward the shallows) until they pass within reach; then (card open) swim to the shallows
      const lx = rd.px[best.i], lz = rd.pz[best.i], ux = (best.x - lx) / best.R, uz = (best.z - lz) / best.R;
      const wx = lx + ux * 3, wz = lz + uz * 3;
      let T = 0, got = false;
      while (T < 120 && !got) { for (let k = 0; k < 6; k++) { P.pos.set(wx, -0.35, wz); P.vel.set(0, 0, 0); P.yaw = yaw; P.pitch = 0; B.tick(); } T += 0.2; got = rd.f.row.near(P) !== null; }
      const rec = { at: [+best.x.toFixed(1), +best.z.toFixed(1)], depth: +best.dep.toFixed(2), waited: +T.toFixed(1), reach: got };
      if (got) {
        // press TALK if theirs is the word, else tap their mark (talkTo)
        if (c3.C.act.best === rd.f.row) B.press('b'); else st.talkTo(rd.id);
        rec.speaker = st.speaker;
        S.swim(new V(best.x, -0.35, best.z), 1, 0.5, 15); rec.open = st.open;
        for (let k = 0; k < 90; k++) { P.pos.set(best.x, -0.35, best.z); P.vel.set(0, 0, 0); P.yaw = yaw; P.pitch = 0; B.tick(); if (k % 6 === 0) S.scan(); }
        const f = rd.f, mid = f.pos.y + (cb.B.sit.probe.top + cb.B.sit.probe.under) * 0.5 * f.h;
        rec.rein = +rd.rein.toFixed(2); rec.stillOpen = st.open; rec.player = [+P.pos.x.toFixed(1), +P.pos.y.toFixed(2), +P.pos.z.toFixed(1)];
        rec.riderAt = [+f.pos.x.toFixed(1), +f.pos.y.toFixed(2), +f.pos.z.toFixed(1)];
        rec.floorThere = +(-w.floorDepth(f.pos.x, f.pos.z)).toFixed(2);
        rec.midOff = +(mid - waterline(f.pos.x, f.pos.z)).toFixed(2);
        rec.inSolid = w.isSolid(new V(f.pos.x, f.pos.y, f.pos.z));
        // the stallion under them
        const mp = rd.real ? rd.real.pos : rd.mount.position;
        rec.mountFloorGap = +(mp.y - (-w.floorDepth(mp.x, mp.z))).toFixed(2);
        let g = 0; while (st.open && g++ < 8) st.hide();
      }
      out[rd.id] = rec;
      S.run(1);
    }
    out.scan = { floor: Object.fromEntries(Object.entries(S.floor).filter(([k]) => ['sunny', 'rosa', 'abe'].includes(k))), solid: S.solid, onSolid: S.onSolid };
    return out;
  });
  console.log(JSON.stringify(r));
  for (const id of ['sunny', 'rosa', 'abe']) {
    const x = r[id]; if (!x || x.none) { console.log('no shallow candidate for', id); continue; }
    L.check(`${id}: reached from the shallows (${x.depth} m deep) and reined in`, x.reach && x.speaker === id && x.stillOpen && x.rein > 0.95, JSON.stringify(x));
    L.check(`${id}: reined in at the surface (middle within 0.6 m of the waterline: ${x.midOff})`, Math.abs(x.midOff) <= 0.6, JSON.stringify(x));
    L.check(`${id}: reined in in the water, not over land (floor there ${x.floorThere})`, x.floorThere < -0.3 && !x.inSolid, JSON.stringify(x));
  }
  const worst = Object.entries(r.scan.floor).sort((a, b) => a[1].d - b[1].d)[0];
  L.check(`riders' feet never within 0.3 m of the floor (closest ${worst && worst[0]} ${worst && worst[1].d})`, Object.values(r.scan.floor).every((x) => x.d >= 0.3), JSON.stringify(r.scan.floor));
  L.check('riders never in or resting on a solid', !r.scan.solid.length && !r.scan.onSolid.length, JSON.stringify([r.scan.solid, r.scan.onSolid]));
  L.summary(h);
};
