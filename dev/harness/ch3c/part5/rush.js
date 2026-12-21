// Exit criterion: "swimming in at full speed always spooks it".
// A pile of 3 at Whisper Weed B's lip; a stallion grazing at it. Per seed (10 seeds: herd coats, glances, arrival times),
// three rushes at full stick, each from 25 m out on a different heading: from open water (the way it came in), along
// the lip, and from inside the patch over the weed (hidden, so only heard). Each must bolt before the penguin is in
// reach (never a lock ring), and each time the pile stays and the next stallion is grazing at it about 20 s after the
// bolt. Then: an ordinary dash within 8 m (hidden, still, out of reach) bolts it, a bubble ring within 8 m bolts it,
// and a DASH from in reach while swimming in fast is a rush (it bolts, no catch).
// node harness.js ch3c/part5/rush.js [--mobile]     (SEEDS=n to run fewer)
const L = require('./lib.js');
const N = +(process.env.SEEDS || 10);
module.exports = async (page, h) => {
  if (!process.argv.includes('--mobile')) await page.setViewportSize({ width: 844, height: 390 });
  const res = [];
  for (let seed = 1; seed <= N; seed++) {
    await L.gotoWV(page, h, L.seed5('catch'));
    await L.dive(page, 'snorkel');
    await L.setup(page);
    const r = await page.evaluate((seed) => {
      const d = window.__dive, P = d.P, B = window.__b, parts = B.parts, g = parts.grapes, sn = parts.sneak, w = d.world, V = B.V, C = window.__ch3.C;
      let s = seed * 2654435761 >>> 0; C.rand = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
      parts.stallion.reroll(seed * 7919);
      const out = { seed, rushes: [], extra: {} };
      const W = g.patches[1];
      // stand inside the edge facing flat B and drop 3
      let dx = -126 - W.x, dz = 16 - W.z; const n = Math.hypot(dx, dz); dx /= n; dz /= n;
      let e = 0; while (w.weedDensity(W.x + dx * e, W.z + dz * e) >= 0.5 && e < 15) e += 0.25;
      const Q = new V(W.x + dx * (e - 1), -0.35, W.z + dz * (e - 1));
      const hold = (p, secs) => { for (let T = 0; T < secs; T += 1 / 30) { P.pos.copy(p); P.vel.set(0, 0, 0); P.air = 30; B.tick(); } };
      hold(Q, 0.5);
      g.set(3); B.wait(0.1);
      for (let k = 0; k < 3; k++) { B.press('b'); B.wait(0.3); }
      const pile = g.piles[1]; out.pile = pile && pile.n;
      // wait somewhere it can't see us (far off in open water) for it to graze
      const away = (ang) => new V(pile.x + Math.sin(ang) * 40, -0.35, pile.z + Math.cos(ang) * 40);
      const waitGraze = (maxT) => { let T = 0; const A = away(Math.atan2(-pile.dx, -pile.dz) + 2.2); while (!(sn.visit && sn.visit.state === 'graze') && T < maxT) { P.pos.copy(A); P.vel.set(0, 0, 0); P.air = 30; B.tick(); T += 1 / 30; } return T; };
      const headings = [['open water', Math.atan2(pile.dx, pile.dz)], ['along the lip', Math.atan2(pile.dx, pile.dz) + Math.PI / 2], ['over the weed', Math.atan2(-pile.dx, -pile.dz)]];
      let lastBolt = null;
      for (const [name, a] of headings) {
        const T0 = B.t, wt = waitGraze(40);
        const r = { name, waited: +wt.toFixed(1), coat: sn.visit && sn.visit.h.coat };
        if (lastBolt !== null) r.sinceBolt = +(B.t - lastBolt).toFixed(1);
        if (!sn.visit || sn.visit.state !== 'graze') { r.noGraze = true; out.rushes.push(r); continue; }
        const v = sn.visit, b0 = sn.bolts;
        // 25 m out on this heading, at the top, facing it
        const st = new V(v.h.pos.x + Math.sin(a) * 25, -0.35, v.h.pos.z + Math.cos(a) * 25);
        if (name === 'over the weed') { st.set(pile.x - pile.dx * 9, -0.35, pile.z - pile.dz * 9); r.startDensity = +w.weedDensity(st.x, st.z).toFixed(2); r.startD = +sn.bodyDist(v.h, st).toFixed(1); }
        hold(st, 0.2);
        let minD = 99, everReach = false, hiddenAt = null, T = 0, boltD = null;
        B.bot = true; B.thr = 1;
        while (T < 12) {
          const tgt = v.h.s.mouthAnchor.getWorldPosition(new V());
          B.aim(new V(tgt.x, name === 'over the weed' ? -0.35 : Math.max(tgt.y, -2), tgt.z), 0.5);
          B.tick(); T += 1 / 30;
          const dd = sn.bodyDist(v.h, P.pos); minD = Math.min(minD, dd);
          if (sn.visit === v && v.inReach) everReach = true;
          if (sn.bolts > b0) { boltD = +dd.toFixed(2); r.why = v.why; r.speed = +P.vel.length().toFixed(2); r.hidden = sn.isHidden(P); break; }
        }
        B.bot = false;
        r.bolted = sn.bolts > b0; r.minD = +minD.toFixed(2); r.boltD = boltD; r.everReach = everReach; r.t = +T.toFixed(2);
        lastBolt = B.t;
        // let it swim off
        hold(away(0), 3.6);
        r.pileAfter = pile.n;
        out.rushes.push(r);
      }
      // the next graze after the third bolt
      waitGraze(40); out.lastSince = +(B.t - lastBolt).toFixed(1);
      // an ordinary dash, hidden and still in the weed, out of reach but within 8 m
      {
        const v = sn.visit; const b0 = sn.bolts;
        let H = null;
        for (let rr = 4.5; rr <= 7 && !H; rr += 0.25) for (let k = 0; k < 36; k++) { const ang = k / 36 * 6.283, x = pile.x + Math.sin(ang) * rr, z = pile.z + Math.cos(ang) * rr; if (w.weedDensity(x, z) >= 0.6) { const p = new V(x, -0.35, z); const bd = sn.bodyDist(v.h, p); if (bd > 3.6 && bd < 7.5) { H = p; break; } } }
        out.extra.dashFrom = H ? +sn.bodyDist(v.h, H).toFixed(2) : null;
        if (H) {
          hold(H, 1); P.yaw = Math.atan2(v.h.pos.x - P.pos.x, v.h.pos.z - P.pos.z) + 1.4; out.extra.alarmBefore = +sn.alarm.toFixed(2);
          B.press('a'); B.wait(0.1);
          out.extra.dashBolts = sn.bolts > b0; out.extra.dashWhy = v.why;
        }
        hold(away(0), 3.6);
      }
      // a bubble ring near it
      waitGraze(40);
      {
        const v = sn.visit; const b0 = sn.bolts;
        const p = new V(v.h.pos.x + Math.sin(v.h.yaw + 1.6) * 7.5, -0.35, v.h.pos.z + Math.cos(v.h.yaw + 1.6) * 7.5);
        // hidden? not needed: a ring from just out of sight range (open water, 10+ m from its body, head down)
        hold(p, 0.2); out.extra.ringFrom = +sn.bodyDist(v.h, P.pos).toFixed(2);
        B.aim(v.h.pos, 1); out.extra.alarmBeforeRing = +sn.alarm.toFixed(2);
        const b1 = sn.bolts;
        g.set(0);   // (BUBBLE is a ring now, not DROP)
        out.extra.word = C.act.word;
        B.press('b');
        let T = 0; while (sn.bolts === b1 && T < 3) { P.vel.set(0, 0, 0); B.tick(); T += 1 / 30; }
        out.extra.ringBolts = sn.bolts > b0; out.extra.ringWhy = v.why; out.extra.ringAfter = +T.toFixed(2);
        hold(away(0), 3.6);
      }
      // a jump from in reach while swimming in fast: a rush, no catch
      waitGraze(40);
      {
        const v = sn.visit, b0 = sn.bolts, c0 = sn.caught;
        const tgt = v.h.s.mouthAnchor.getWorldPosition(new V());
        const p = new V(tgt.x + Math.sin(v.h.yaw) * 3, tgt.y + 0.4, tgt.z + Math.cos(v.h.yaw) * 3);
        hold(p, 0.05); B.aim(tgt, 1);
        P.vel.set(-Math.sin(v.h.yaw) * 5, 0, -Math.cos(v.h.yaw) * 5);
        out.extra.rushSpeed = +P.vel.length().toFixed(2); out.extra.rushD = +sn.bodyDist(v.h, P.pos).toFixed(2);
        const st = d.input.state; st.a.pressed = true; st.a.down = true; d.step(1 / 30); st.a.down = false; st.a.released = true; d.step(1 / 30);
        out.extra.rushBolts = sn.bolts > b0; out.extra.rushCaught = sn.caught > c0; out.extra.rushWhy = v.why;
      }
      out.log = sn.log.map((x) => x.ev + '@' + x.t + (x.why ? ':' + x.why : ''));
      return out;
    }, seed);
    console.log(JSON.stringify(r));
    res.push(r);
  }
  for (const r of res) {
    for (const x of r.rushes) {
      L.check(`seed ${r.seed}: full speed from ${x.name} (${x.coat}) bolts before reach`, !x.noGraze && x.bolted && !x.everReach && x.boltD > 3.5, JSON.stringify(x));
      L.check(`seed ${r.seed}: after the ${x.name} bolt the pile stays`, x.pileAfter === 3, `pile ${x.pileAfter}`);
      if (x.sinceBolt !== undefined) L.check(`seed ${r.seed}: next one grazing ~20 s after the bolt`, x.sinceBolt >= 19 && x.sinceBolt <= 22, `${x.sinceBolt} s`);
    }
    L.check(`seed ${r.seed}: next one grazing ~20 s after the third bolt`, r.lastSince >= 19 && r.lastSince <= 22, `${r.lastSince} s`);
    L.check(`seed ${r.seed}: an ordinary dash within 8 m bolts it`, r.extra.dashFrom && r.extra.alarmBefore === 0 && r.extra.dashBolts && r.extra.dashWhy === 'dash', JSON.stringify(r.extra));
    L.check(`seed ${r.seed}: a bubble ring within 8 m bolts it`, r.extra.word !== 'DROP' && r.extra.ringBolts && r.extra.ringWhy === 'ring', JSON.stringify(r.extra));
    L.check(`seed ${r.seed}: a jump while swimming in fast is a rush, no catch`, r.extra.rushBolts && !r.extra.rushCaught && r.extra.rushWhy === 'rush', JSON.stringify(r.extra));
  }
  L.summary(h);
};
