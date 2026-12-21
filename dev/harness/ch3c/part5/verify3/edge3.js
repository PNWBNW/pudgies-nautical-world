// verify3/edge3.js — the design's numbers, each measured on its own (patch 0, lip 20 unless said):
//  one bunch brings nobody (40 s); two do, grazing 6-12 s later, from open water; it faces the weed (tail to open water);
//  10 s a bunch of eating; a glance every 3-5 s for ~1 s; it stays till the pile is eaten, then leaves; seen/heard ranges;
//  a bolt keeps the pile and the carried grapes, the next one grazing ~20 s later; a bubble ring within 8 m bolts it;
//  reduced motion: the clusters hold still.
const L = require('./v3.js');
module.exports = async (page, h) => {
  if (!L.mobile) await page.setViewportSize({ width: 844, height: 390 });
  await L.gotoWV(page, h, L.seed('catch', { grapes: 6 }));
  await L.dive(page, 'snorkel');
  await L.setup(page);
  const r = await page.evaluate(() => {
    const d = window.__dive, P = d.P, Q = window.__q, V = Q.V, c = window.__ch3, g = c.parts.grapes, sn = c.parts.sneak, ch3 = c.ch3;
    const out = {};
    const lip = g.lips[0][20];
    const far = new V(lip.x + lip.dx * 45, -0.35, lip.z + lip.dz * 45);   // out in open water, 45 m off
    const hold = (p, secs, f) => { let T = 0; for (; T < secs; T += 1 / 30) { P.pos.copy(p); P.vel.set(0, 0, 0); P.air = 30; d.step(1 / 30); if (f && f(T) === true) break; } return T; };
    const reset = () => { if (sn.visit && sn.visit.state !== 'bolt') sn.visit.alarm = 1; for (let i = 0; i < 60 && sn.visit; i++) hold(far, 1); g.piles.forEach((p) => p && g.clear(p)); if (ch3.s.step !== 'catch') ch3.setStep('catch'); };
    const dropN = (n) => { const at = new V(lip.x - lip.dx * 0.5, -0.4, lip.z - lip.dz * 0.5); hold(at, 0.1); g.set(6); for (let k = 0; k < n; k++) g.drop(P); };
    // one bunch
    reset(); dropN(1); hold(far, 40);
    out.one = { visit: !!sn.visit, n: g.piles[0] && g.piles[0].n };
    // two: arrival time, from open water, facing
    reset(); dropN(2);
    const t0 = d.G.time; let tg = null, startD = null;
    hold(far, 20, () => { const v = sn.visit; if (v && startD === null) startD = Math.hypot(v.h.pos.x - lip.x, v.h.pos.z - lip.z); if (v && v.state === 'graze') { tg = d.G.time - t0; return true; } });
    out.two = { tg: tg && +tg.toFixed(2), startD: startD && +startD.toFixed(1) };
    const v = sn.visit;
    if (v) {
      const fx = Math.sin(v.h.yaw), fz = Math.cos(v.h.yaw);
      out.face = +(fx * -lip.dx + fz * -lip.dz).toFixed(2);   // 1 = facing straight into the weed (tail to open water)
      // eating and glancing until the 2-bunch pile is gone
      let ups = [], last = false, lastT = 0, upT = 0, eatT = 0, T = 0, left = 0;
      hold(far, 60, (t) => { const vv = sn.visit; if (!vv || vv.state !== 'graze') return true; const up = vv.glanceT > 0; if (up && !last) { ups.push(+(t - lastT).toFixed(2)); lastT = t; } if (up) upT += 1 / 30; if (vv.h.eating) eatT += 1 / 30; last = up; T = t; });
      out.eat = { T: +T.toFixed(1), eatT: +eatT.toFixed(1), gaps: ups.slice(1), ups: ups.length, upT: +upT.toFixed(1), state: sn.visit && sn.visit.state, pile: g.piles[0] && g.piles[0].n };
      hold(far, 5);
      out.leftAfter = sn.visit ? sn.visit.state : 'gone';
    }
    // seen / heard ranges (a fresh visit; the penguin placed at a distance from its body, held there 1.5 s)
    const visit3 = () => { reset(); dropN(4); hold(far, 16, () => sn.visit && sn.visit.state === 'graze'); hold(far, 0.3); return sn.visit; };
    const probe = (dist, hidden, speed, glance) => {
      const vv = visit3(); if (!vv) return 'no visit';
      const H = vv.h;
      // a point at `dist` from its body: out over open water (not hidden) or into the weed (hidden)
      let p = null;
      const dir = hidden ? -1 : 1;
      for (let s = 0.5; s < 45; s += 0.1) {
        const q = new V(H.pos.x + lip.dx * s * dir, -0.35, H.pos.z + lip.dz * s * dir);
        if (sn.bodyDist(H, q) >= dist) { p = q; break; }
      }
      if (!p) return { err: 'no point', yaw: H.yaw, pitch: H.pitch, st: vv.state, vis: H.group.visible, mouth: (() => { const m = new V(); H.s.mouthAnchor.getWorldPosition(m); return [m.x, m.y, m.z]; })(), dist, hidden, at: [H.pos.x, H.pos.z], bd0: sn.bodyDist(H, new V(H.pos.x, -0.35, H.pos.z)) };
      if (hidden) for (let k = 0; k < 40 && g.weedDensity(p.x, p.z) < 0.5; k++) { p.x -= lip.dx * 0.1; p.z -= lip.dz * 0.1; }
      let noticed = null, maxA = 0, bd = sn.bodyDist(H, p);
      for (let T = 0; T < 1.5; T += 1 / 30) {
        P.pos.copy(p); P.vel.set(speed, 0, 0); P.air = 30;
        if (glance !== undefined) { vv.glanceT = glance ? 0.9 : 0; vv.glanceAt = 9; vv.lookSide = vv.lookSide || 1; }
        d.step(1 / 30);
        if (sn.visit && sn.visit.noticed) noticed = sn.visit.noticed;
        maxA = Math.max(maxA, sn.alarm);
        if (!sn.visit || sn.visit.state !== 'graze') break;
      }
      return { noticed, maxA: +maxA.toFixed(2), d: +bd.toFixed(1), hid: sn.isHidden(P) };
    };
    out.seen9 = probe(9.3, false, 0, false);
    out.seen11down = probe(11, false, 0, false);
    out.seen13up = probe(13, false, 0, true);
    out.seen15up = probe(15, false, 0, true);
    out.heard6 = probe(6, true, 2.0, false);
    out.heard8 = probe(8, true, 2.0, false);
    out.hiddenSlow2 = probe(2.5, true, 0.9, true);
    // a bolt: the pile stays, carried kept, the next one grazing ~20 s later
    const vv = visit3();
    if (vv) {
      g.set(2);
      const n0 = g.piles[0].n, tb = d.G.time;
      const b0 = sn.bolts; let t2 = null;
      hold(new V(vv.h.pos.x + lip.dx * 5, -0.35, vv.h.pos.z + lip.dz * 5), 4, () => sn.bolts > b0);   // in the open, 5 m off: seen, it bolts
      const tb2 = d.G.time;
      hold(new V(vv.h.pos.x + lip.dx * 30, -0.35, vv.h.pos.z + lip.dz * 30), 0.2);
      out.boltPile = g.piles[0] && g.piles[0].n; out.boltCarried = g.count; out.bolted = sn.bolts - b0;
      hold(far, 40, () => { const x = sn.visit; if (x && x.state === 'graze') { t2 = d.G.time - tb2; return true; } });
      out.retry = t2 && +t2.toFixed(1); out.pileStill = !!g.piles[0];
    }
    // a bubble ring within 8 m: bolt
    const v4 = visit3();
    if (v4) { const b0 = sn.bolts; sn.onRing(v4.h.pos.clone().add(new V(lip.dx * 6, 1, lip.dz * 6))); hold(far, 0.2); out.ring6 = sn.bolts > b0; }
    const v5 = visit3();
    if (v5) { const b0 = sn.bolts; sn.onRing(v5.h.pos.clone().add(new V(lip.dx * 9, 0, lip.dz * 9))); hold(far, 0.2); out.ring9 = sn.bolts > b0; }
    out.fishHas = d.fish && d.fish.list ? d.fish.list.some((f) => f.sp && /stallion/i.test(f.sp.name)) : false;
    return out;
  });
  console.log(JSON.stringify(r));
  L.check('one bunch: nobody comes in 40 s', !r.one.visit && r.one.n === 1, JSON.stringify(r.one));
  L.check('two bunches: grazing 6 to 12 s after the pile, in from open water (>= 15 m off at first)', r.two.tg >= 6 && r.two.tg <= 12.6 && r.two.startD >= 15, JSON.stringify(r.two));
  L.check('it grazes facing the weed, tail to open water', r.face > 0.8, `${r.face}`);
  L.check('it eats about 10 s a bunch (2 bunches: ~20 s eating), stays till the pile is eaten, then leaves', r.eat && Math.abs(r.eat.eatT - 20) < 2 && !r.eat.pile && r.leftAfter !== 'graze', JSON.stringify(r.eat) + ' ' + r.leftAfter);
  L.check('it glances up every 3 to 5 s (gaps between glance starts 3.9-6.1 s incl. the 1 s up)', r.eat && r.eat.gaps.length >= 3 && r.eat.gaps.every((x) => x >= 3.9 && x <= 6.2), JSON.stringify(r.eat && r.eat.gaps));
  L.check('seen: in the open at 9.3 m, head down', r.seen9.noticed === 'seen', JSON.stringify(r.seen9));
  L.check('not seen at 11 m with its head down', !r.seen11down.noticed, JSON.stringify(r.seen11down));
  L.check('seen at 13 m with its head up, not at 15 m', r.seen13up.noticed === 'seen' && !r.seen15up.noticed, JSON.stringify([r.seen13up, r.seen15up]));
  L.check('heard: hidden but 2 m/s at 6 m; not at 8 m', r.heard6.noticed === 'heard' && r.heard6.hid && !r.heard8.noticed, JSON.stringify([r.heard6, r.heard8]));
  L.check('hidden and slow at 2.5 m, mid-glance: not noticed, alarm 0', !r.hiddenSlow2.noticed && r.hiddenSlow2.maxA === 0 && r.hiddenSlow2.hid, JSON.stringify(r.hiddenSlow2));
  L.check('a bolt: the pile stays, grapes carried kept, the next one grazing 20 s later', r.bolted === 1 && r.boltPile >= 3 && r.boltCarried === 2 && r.pileStill && r.retry >= 19 && r.retry <= 21.5, JSON.stringify({ b: r.bolted, p: r.boltPile, c: r.boltCarried, retry: r.retry, still: r.pileStill }));
  L.check('a bubble ring at 6 m bolts it; at 9 m it does not', r.ring6 === true && r.ring9 === false, JSON.stringify([r.ring6, r.ring9]));
  // reduced motion: the clusters hold still
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const rm = await page.evaluate(() => {
    const d = window.__dive, P = d.P, g = window.__ch3.parts.grapes, m = g.clusters.length ? window.__dive.scene.getObjectByName('ch3-grapes') : null;
    const c = g.clusters[0]; const a = new Float32Array(16), b = new Float32Array(16);
    for (let k = 0; k < 3; k++) { P.pos.set(c.x + 5, -0.4, c.z); P.vel.set(0, 0, 0); d.step(1 / 30); }
    const A = Array.from(m.instanceMatrix.array.slice(0, 16));
    for (let k = 0; k < 30; k++) { P.pos.set(c.x + 5, -0.4, c.z); P.vel.set(0, 0, 0); d.step(1 / 30); }
    const B = Array.from(m.instanceMatrix.array.slice(0, 16));
    return { calm: window.__ch3.C.calm(), same: A.every((x, i) => Math.abs(x - B[i]) < 1e-6) };
  });
  L.check('reduced motion: C.calm() is on and the clusters hold still', rm.calm && rm.same, JSON.stringify(rm));
  L.summary(h);
};
