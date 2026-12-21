// Exit: "swimming in at full speed always spooks it". For each patch, a stallion grazing at a pile; the bot starts 16 m
// from its body already at full speed (the stick pushed all the way, the view on it) from 12 headings x 3 heights (the
// surface band through the weed, its own depth, low along the floor), on the snorkel and on scuba, and keeps going;
// the moment it is within reach it taps DASH. It must never land on its back. Variants: a tap DASH at 6 m; the C key
// held is NOT pressed (keyboard W = full stick). Records where it bolted.
const L = require('./vlib.js');
module.exports = async (page, h) => {
  if (!process.argv.includes('--mobile')) await page.setViewportSize({ width: 844, height: 390 });
  const all = [];
  for (const outfit of (process.env.OUTFITS || 'snorkel,scuba').split(',')) for (let pi = 0; pi < 3; pi++) {
    await L.gotoWV(page, h, L.seedV('catch', { grapes: 3 }));
    await L.dive(page, outfit);
    await L.setup(page);
    const rows = await page.evaluate(([pi]) => {
      const d = window.__dive, P = d.P, B = window.__v, g = B.parts.grapes, sn = B.parts.sneak, w = d.world, V = B.V;
      B.seedRand(7 + pi);
      const Wp = g.patches[pi];
      for (let i = 0; i < 10; i++) { P.pos.set(Wp.x, -0.35, Wp.z); P.vel.set(0, 0, 0); B.tick(); }
      for (let k = 0; k < 3; k++) { B.tap('b'); B.idle(0.3); }
      const pile = g.piles[pi];
      const far = new V(pile.x - pile.dx * 30, -0.35, pile.z - pile.dz * 30);
      const out = [];
      sn.TUNE.RETRY = 0.5;   // (the test only: the next one comes straight back after a bolt, so every approach meets a grazing one)
      for (const hk of ['top', 'level', 'low']) for (let a = 0; a < 12; a++) for (const mode of ['reach', 'dash6']) {
        // wait (far off, hidden) for one grazing
        let T = 0; while (!(sn.visit && sn.visit.state === 'graze') && T < 40) { P.pos.copy(far); P.vel.set(0, 0, 0); P.air = 300; B.tick(); T += 1 / 30; }
        if (!(sn.visit && sn.visit.state === 'graze')) { out.push({ hk, a, mode, err: 'no graze' }); continue; }
        B.idle(0.5);
        const hb = sn.visit.h, c = hb.pos.clone(), ang = a / 12 * 6.283;
        const y = hk === 'top' ? -0.35 : hk === 'level' ? c.y : Math.max(c.y - 2, -(Math.abs(Wp.floor || 4.5)) + 0.6);
        const s = new V(c.x + Math.sin(ang) * 16, y, c.z + Math.cos(ang) * 16);
        if (w.solids && (w.solids.withRocks || w.solids).dist && (w.solids.withRocks || w.solids).dist(s.x, s.y, s.z) < 0.6) { out.push({ hk, a, mode, err: 'start in rock' }); continue; }
        const dir = c.clone().sub(s).normalize();
        P.pos.copy(s); P.vel.copy(dir).multiplyScalar(d.TUNE.CRUISE[P.outfit]); B.face(c, 1); P.air = Math.max(P.air, 20);
        const c0 = sn.caught, b0 = sn.bolts; let minD = 99, boltD = null, tapped = false, hiddenFrac = 0, n = 0, maxV = 0;
        B.on = true; B.my = 1; T = 0;
        while (T < 6) {
          B.face(c, 0.5); B.tick(); T += 1 / 30; n++;
          const v = sn.visit; maxV = Math.max(maxV, P.vel.length());
          if (sn.bolts > b0 && boltD === null) { boltD = +minD.toFixed(1); }
          if (!v || v.h !== hb || v.state !== 'graze') { if (sn.caught > c0 || sn.bolts > b0) break; continue; }
          const dd = sn.bodyDist(hb, P.pos); minD = Math.min(minD, dd); if (sn.isHidden(P)) hiddenFrac++;
          if (!tapped && ((mode === 'reach' && dd <= 3.5) || (mode === 'dash6' && dd <= 6))) { tapped = true; B.tap('a'); }
        }
        B.on = false; B.my = 0;
        if (sn.bolts > b0 && boltD === null) boltD = +minD.toFixed(1);
        B.idle(0.8);
        const caught = sn.caught > c0;
        // let it go again if it was caught (the shake-off), and move away
        B.idle(2.5);
        out.push({ hk, a, mode, caught, bolted: sn.bolts > b0, boltD, minD: +minD.toFixed(1), tapped, hidden: +(hiddenFrac / Math.max(1, n)).toFixed(2), maxV: +maxV.toFixed(1) });
      }
      return out;
    }, [pi]);
    for (const r of rows) all.push({ outfit, pi, ...r });
    const bad = rows.filter((r) => r.caught), meaningful = rows.filter((r) => !r.err && r.minD < 7);
    console.log(outfit, 'patch', 'ABC'[pi], 'runs', rows.length, 'came within 7 m', meaningful.length, 'caught', bad.length, 'errors', rows.filter((r) => r.err).length,
      'bolt dist (min/median/max)', (() => { const b = rows.filter((r) => r.boltD !== null).map((r) => r.boltD).sort((x, y) => x - y); return b.length ? [b[0], b[b.length >> 1], b[b.length - 1]].join('/') : '-'; })());
    if (bad.length) console.log('CAUGHT', JSON.stringify(bad));
  }
  const ok = all.filter((r) => !r.err);
  L.check(`full speed never lands on its back (${ok.length} approaches, ${ok.filter((r) => r.minD < 7).length} came within 7 m)`, ok.every((r) => !r.caught), JSON.stringify(all.filter((r) => r.caught).slice(0, 5)));
  L.check('every full-speed approach that came within 7 m spooked it', ok.filter((r) => r.minD < 7).every((r) => r.bolted), JSON.stringify(ok.filter((r) => r.minD < 7 && !r.bolted).slice(0, 5)));
  const nb = ok.filter((r) => !r.bolted);
  console.log('not bolted:', nb.length, 'their closest approach (m):', nb.map((r) => r.minD).sort((a, b) => a - b).slice(0, 10).join(','));
  L.check(`every full-speed approach that came within 10 m spooked it (${ok.filter((r) => r.minD < 10).length})`, ok.filter((r) => r.minD < 10).every((r) => r.bolted), JSON.stringify(nb.filter((r) => r.minD < 10).slice(0, 5)));
  L.summary(h);
};
