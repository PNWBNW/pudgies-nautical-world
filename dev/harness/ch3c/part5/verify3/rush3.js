// verify3/rush3.js — exit: "swimming in at full speed always spooks it". With a stallion grazing at a pile (each patch,
// several lips), the bot starts 14 to 30 m away on one of 12 headings, at the top or at mid depth, and swims straight at
// its head with the stick fully forward, pressing DASH every 0.6 s once within 9 m (and the moment the ring shows).
// Must never land on its back, and it must bolt every time. Extra attacks:
//  B. hidden and slow to 9 m, then DASH (no ring yet), then DASH again as soon as the cooldown lets (dash-chaining in)
//  C. a CHARGED dash (held A) from 9 to 12 m in the weed, released, then DASH again inside the ring
//  D. full stick through thick weed only (hidden but fast) from inside the patch
// LIPS=n lips per patch (default 4).
const L = require('./v3.js');
const NL = +(process.env.LIPS || 4);
module.exports = async (page, h) => {
  if (!L.mobile) await page.setViewportSize({ width: 844, height: 390 });
  await L.gotoWV(page, h, L.seed('catch', { grapes: 6 }));
  await L.dive(page, 'snorkel');
  await L.setup(page);
  const res = await page.evaluate((NL) => {
    const d = window.__dive, P = d.P, Q = window.__q, V = Q.V, parts = window.__ch3.parts, g = parts.grapes, sn = parts.sneak, st = d.input.state;
    const ch3 = window.__ch3.ch3;
    const rows = [];
    let rs = 12345; const rnd = () => { rs = (rs * 16807) % 2147483647; return rs / 2147483647; };
    const park = (x, y, z, yaw = 0) => { for (let k = 0; k < 4; k++) { P.pos.set(x, y, z); P.vel.set(0, 0, 0); P.yaw = yaw; P.pitch = 0; P.air = 30; P.cool = 0; P.dashT = 0; d.step(1 / 30); } };
    const clearAll = () => { for (let i = 0; i < 40 && sn.visit; i++) Q.run(1); g.piles.forEach((p) => p && g.clear(p)); };
    // a fresh visit: pile at lip `li` of patch `pi`, stallion grazing (the test's arriveNow), penguin parked at `from`
    function setUp(pi, li) {
      clearAll();
      if (ch3.s.step !== 'catch') ch3.setStep('catch');
      const lip = g.lips[pi][li];
      park(lip.x - lip.dx * 0.5, -0.4, lip.z - lip.dz * 0.5);
      g.set(6); g.drop(P); g.drop(P); g.drop(P);
      const p = g.piles[pi];
      // park far away while it comes in
      park(lip.x + lip.dx * 40, -0.4, lip.z + lip.dz * 40);
      if (!sn.visit) sn.arriveNow(0.05);
      Q.run(16, () => sn.visit && sn.visit.state === 'graze');
      Q.run(0.5);
      return { lip, p };
    }
    const head = new V();
    function attack(kind, pi, li, k) {
      const { lip, p } = setUp(pi, li);
      const vi = sn.visit; if (!vi || vi.state !== 'graze') return { kind, pi, li, k, err: 'no visit' };
      const H = vi.h, c0 = sn.caught, b0 = sn.bolts;
      let from, y = -0.4, mode = 'full';
      if (kind === 'A') {   // open water or anywhere on 12 headings
        const a = (k / 12) * Math.PI * 2, R = 14 + rnd() * 16; y = k % 2 ? -0.4 : -1.6;
        from = new V(H.pos.x + Math.sin(a) * R, y, H.pos.z + Math.cos(a) * R);
      } else {   // from inside the patch, through thick weed
        const W = g.patches[pi]; const ux = W.x - lip.x, uz = W.z - lip.z, un = Math.hypot(ux, uz);
        const R = kind === 'D' ? 14 : kind === 'C' ? 11 : 9.5;
        from = new V(lip.x + ux / un * R, -0.4, lip.z + uz / un * R);
        // nudge to thick weed
        for (let s = 0; s < 30 && g.weedDensity(from.x, from.z) < 0.55; s++) { from.x += ux / un * 0.4; from.z += uz / un * 0.4; }
      }
      const yaw = Math.atan2(H.pos.x - from.x, H.pos.z - from.z);
      park(from.x, from.y, from.z, yaw);
      const out = { kind, pi, li, k, start: +sn.bodyDist(H, P.pos).toFixed(1), hiddenStart: sn.isHidden(P) };
      let lastDash = -9, T = 0, stage = 0, chargeT = 0;
      Q.run(25, (t) => {
        T = t;
        const v = sn.visit;
        if (sn.caught > c0) return true;
        if (!v || v.state !== 'graze') return true;
        H.s.mouthAnchor.getWorldPosition(head);
        Q.steer(head, 3);
        const dd = sn.bodyDist(H, P.pos);
        out.minD = Math.min(out.minD ?? 99, dd);
        if (kind === 'A' || kind === 'D') {
          Q.mY = 1;
          if ((dd < 9 && t - lastDash > 0.6) || Q.lockShown()) { if (P.cool <= 0 && P.dashT <= 0) { Q.tapA(); lastDash = t; } }
        } else if (kind === 'B') {
          if (stage === 0) { Q.mY = 0.4; if (dd < 9) { stage = 1; Q.tapA(); lastDash = t; } }
          else { Q.mY = 1; if (P.cool <= 0 && P.dashT <= 0 && t - lastDash > 0.1) { Q.tapA(); lastDash = t; } }
        } else if (kind === 'C') {
          if (stage === 0) { Q.mY = 0.4; if (dd < 11) { stage = 1; st.a.pressed = true; st.a.down = true; chargeT = 0; } }
          else if (stage === 1) { Q.mY = 0; st.a.down = true; chargeT += 1 / 30; if (chargeT > 0.9) { st.a.down = false; st.a.released = true; stage = 2; lastDash = t; } }
          else { Q.mY = 1; if (P.cool <= 0 && P.dashT <= 0 && t - lastDash > 0.1) { Q.tapA(); lastDash = t; } }
        }
        out.maxSp = Math.max(out.maxSp || 0, P.vel.length());
        return false;
      });
      out.caught = sn.caught > c0; out.bolted = sn.bolts > b0; out.why = sn.visit && sn.visit.why || (sn.log.filter((e) => e.ev === 'bolt').slice(-1)[0] || {}).why;
      out.minD = +(out.minD ?? 99).toFixed(2); out.maxSp = +(out.maxSp || 0).toFixed(1); out.T = +T.toFixed(1);
      // after a catch (no tame part) let it shake off
      Q.run(2.5);
      return out;
    }
    for (let pi = 0; pi < 3; pi++) {
      const n = g.lips[pi].length;
      for (let j = 0; j < NL; j++) {
        const li = Math.floor((j + 0.5) * n / NL) % n;
        for (let k = 0; k < 12; k++) rows.push(attack('A', pi, li, k));
        rows.push(attack('B', pi, li, 0));
        rows.push(attack('C', pi, li, 0));
        rows.push(attack('D', pi, li, 0));
      }
    }
    return rows;
  }, NL);
  const by = {};
  for (const r of res) { const k = r.kind; (by[k] ||= []).push(r); }
  for (const [k, rows] of Object.entries(by)) {
    const caught = rows.filter((r) => r.caught), notBolt = rows.filter((r) => !r.bolted && !r.caught), err = rows.filter((r) => r.err);
    L.check(`${k}: never caught at full speed (${rows.length} runs)`, caught.length === 0 && err.length === 0, JSON.stringify(caught.slice(0, 4)) + JSON.stringify(err.slice(0, 2)));
    L.check(`${k}: it bolted every time`, notBolt.length === 0, JSON.stringify(notBolt.slice(0, 4)));
    const why = {}; rows.forEach((r) => { why[r.why] = (why[r.why] || 0) + 1; });
    console.log(k, 'bolt causes', JSON.stringify(why), 'closest', Math.min(...rows.map((r) => r.minD)));
  }
  L.summary(h);
};
