// verify2: "swimming in at full speed always spooks it". For a patch (PATCH=0|1|2), the pile on 4 different lips, and
// 12 headings round each grazing stallion, from 20 m out, at two depths (along the surface band, and 2.2 m down):
// full stick, steering at it with the right thumb, DASH tapped the moment any ring shows and every 0.25 s once within
// 5 m (a child mashing the button). Pass: it bolts every time and nobody lands on its back. Also a scuba run (OUTFIT).
// The start spot is placed (a test), everything after it is thumbs only. Runs where the penguin is blocked (rock) and
// never gets within 6 m are reported, not counted.
const L = require('./vlib.js');
const PATCH = +(process.env.PATCH ?? 1), OUTFIT = process.env.OUTFIT || 'snorkel', HEADS = +(process.env.HEADS || 12);
module.exports = async (page, h) => {
  if (!process.argv.includes('--mobile')) await page.setViewportSize({ width: 844, height: 390 });
  await L.gotoWV(page, h, L.seed('catch', { grapes: 6 }));
  await L.dive(page, OUTFIT);
  await L.setup(page);
  const res = await page.evaluate(([PATCH, HEADS]) => {
    const d = window.__dive, P = d.P, v = window.__v, V = v.V, parts = window.__ch3.parts, g = parts.grapes, sn = parts.sneak, C = window.__ch3.C;
    let s = 12345; C.rand = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    const W = g.patches[PATCH], lips = g.lips[PATCH];
    const rows = [];
    const place = (x, y, z, yaw) => { for (let k = 0; k < 8; k++) { P.pos.set(x, y, z); P.vel.set(0, 0, 0); P.yaw = yaw; P.pitch = 0; P.air = d.TUNE.AIR[P.outfit]; P.floatUp = false; d.step(1 / 30); } };
    const waitGraze = () => v.run(40, () => sn.visit && sn.visit.state === 'graze' && sn.visit.t > 1.5);
    for (let li = 0; li < 4; li++) {
      const lip = lips[Math.floor((li + 0.5) * lips.length / 4)];
      // a fresh pile on this lip: drop from just inside the weed by it
      for (const p of g.piles) if (p) g.clear(p);
      v.run(4, () => !sn.visit);
      if (sn.visit) { v.run(6); }
      place(lip.x - lip.dx * 1.5, -0.4, lip.z - lip.dz * 1.5, 0);
      g.set(6); for (let k = 0; k < 3; k++) { g.drop(P); }
      for (let hd = 0; hd < HEADS; hd++) for (const depth of [-0.35, -2.2]) {
        const row = { lip: li, hd, depth };
        const pile = g.piles[PATCH];
        if (!pile || pile.n < 2) { g.set(6); place(lip.x - lip.dx * 1.5, -0.4, lip.z - lip.dz * 1.5, 0); for (let k = 0; k < 3; k++) g.drop(P); }
        // park far away (out of sight) while one comes and settles
        place(W.x + 60, -0.4, W.z + 60, 0);
        if (!sn.visit) { v.run(30, () => !!sn.visit); }
        waitGraze();
        if (!(sn.visit && sn.visit.state === 'graze')) { row.skip = 'no graze'; rows.push(row); continue; }
        const hh = sn.visit.h, a = (hd / HEADS) * Math.PI * 2;
        let sx = hh.pos.x + Math.sin(a) * 20, sz = hh.pos.z + Math.cos(a) * 20;
        const fy = d.world.floorY ? d.world.floorY(sx, sz) : -10;
        const y = Math.max(depth, -1e9);
        place(sx, y, sz, Math.atan2(hh.pos.x - sx, hh.pos.z - sz));
        const c0 = sn.caught, b0 = sn.bolts;
        let minD = 99, T = 0, lastA = 0, ringTaps = 0, maxSp = 0;
        v.run(14, () => {
          T += 1 / 30;
          const vi = sn.visit;
          if (sn.caught > c0) return true;
          if (!vi || vi.state !== 'graze' && vi.state !== 'coming') return true;
          const bd = sn.bodyDist(vi.h, P.pos); minD = Math.min(minD, bd); maxSp = Math.max(maxSp, P.vel.length());
          const st = v.steer(depth > -1 ? new V(vi.h.pos.x, Math.max(-0.4, vi.h.pos.y), vi.h.pos.z) : vi.h.pos);
          v.mY = 1;
          if ((v.lockShown() || bd < 5) && T - lastA > 0.25 && v.a === 0) { v.tapA(); lastA = T; ringTaps++; }
          return false;
        });
        row.caught = sn.caught > c0; row.bolted = sn.bolts > b0; row.minD = +minD.toFixed(2); row.taps = ringTaps; row.maxSp = +maxSp.toFixed(1);
        row.why = (sn.log.filter((e) => e.ev === 'bolt').pop() || {}).why;
        row.boltD = (sn.visit && sn.visit.d) ? +sn.visit.d.toFixed(1) : null;
        rows.push(row);
        // let it go and the next one come (20 s), quickly: wait till the visit is over, then a quick arrival
        v.run(6, () => !sn.visit || sn.visit.state === 'onback' && false);
        if (sn.visit && sn.visit.state === 'onback') v.run(3);
        v.run(5, () => !sn.visit);
        place(W.x + 60, -0.4, W.z + 60, 0);
        if (!sn.visit) sn.arriveNow(0.05);
      }
    }
    return rows;
  }, [PATCH, HEADS]);
  const counted = res.filter((r) => !r.skip && (r.bolted || r.caught || r.minD < 6));
  const notCounted = res.filter((r) => !counted.includes(r));
  for (const r of res) console.log(JSON.stringify(r));
  const caught = counted.filter((r) => r.caught);
  const hist = {}; for (const r of counted) if (r.bolted) hist[r.why] = (hist[r.why] || 0) + 1;
  const minBoltD = Math.min(...counted.filter((r) => r.bolted).map((r) => r.minD));
  console.log('bolt reasons', JSON.stringify(hist), 'closest approach before a bolt', minBoltD);
  const noBolt = counted.filter((r) => !r.bolted && !r.caught);
  L.check(`patch ${PATCH} (${OUTFIT}): full-speed rushes never land on its back (${counted.length} counted)`, caught.length === 0, JSON.stringify(caught));
  L.check(`patch ${PATCH} (${OUTFIT}): every full-speed rush spooks it (bolts)`, noBolt.length === 0, JSON.stringify(noBolt));
  L.check(`patch ${PATCH}: most rushes counted (blocked/never close: ${notCounted.length} of ${res.length})`, notCounted.length <= res.length * 0.25, JSON.stringify(notCounted.slice(0, 6)));
  L.summary(h);
};
