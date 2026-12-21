// Dropping grapes and the visit (docs/CHAPTER3.md "Sneak and catch: Dropping"). For each of the three patches:
// BUBBLE reads DROP only in the patch or within 2 m of its edge, with grapes carried (not 3 m out, not with none);
// each tap drops one bunch, and the pile is on the patch's grazing lip nearest the penguin (open floor, weed 0.5 thick
// within 2.5 m, deeper floor further out). One bunch is not a pile (nothing comes in 20 s); the second makes one. A
// stallion is grazing at it 6 to 12 s after it became a pile, coming in from open water (its path's far point is out
// past the lip, away from the patch), eats one bunch every 10 s while left alone, and when the pile is gone it looks
// happy for a moment and swims off. Grapes not dropped stay carried.
// node harness.js ch3c/part5/drop.js [--mobile]
const L = require('./lib.js');
module.exports = async (page, h) => {
  if (!process.argv.includes('--mobile')) await page.setViewportSize({ width: 844, height: 390 });
  const res = [];
  for (const patch of [0, 1, 2]) {
    await L.gotoWV(page, h, L.seed5('catch', { grapes: 4 }));
    await L.dive(page, 'snorkel');
    await L.setup(page);
    const r = await page.evaluate((patch) => {
      const d = window.__dive, P = d.P, B = window.__b, parts = B.parts, g = parts.grapes, sn = parts.sneak, w = d.world, V = B.V, C = window.__ch3.C;
      const out = { patch };
      const FL = [[-92, 116], [-126, 16], [126, 32]];
      const W = g.patches[patch];
      let dx = FL[patch][0] - W.x, dz = FL[patch][1] - W.z; const n = Math.hypot(dx, dz); dx /= n; dz /= n;
      const at = (p, secs = 0.2) => { for (let T = 0; T < secs; T += 1 / 30) { P.pos.copy(p); P.vel.set(0, 0, 0); P.air = 30; B.tick(); } };
      // walk out from the middle toward the flat: where the patch's edge (the ellipse) is
      let e = 0; while (g.inPatch(W.x + dx * e, W.z + dz * e).edge === 0 && e < 30) e += 0.1;
      const word = (off) => { at(new V(W.x + dx * (e + off), -0.35, W.z + dz * (e + off))); return C.act.word; };
      out.words = { inside: word(-2), out1_5: word(1.5), out3: word(3) };
      g.set(0); out.words.insideNone = word(-2); g.set(4);
      // drop one, from just inside the thick part
      let k = 0; while (w.weedDensity(W.x + dx * k, W.z + dz * k) >= 0.5 && k < 15) k += 0.25;
      const Q = new V(W.x + dx * (k - 1), -0.35, W.z + dz * (k - 1));
      at(Q, 0.3);
      const t0 = B.t;
      B.press('b'); B.wait(1);
      const pile = g.piles[patch];
      out.one = { n: pile && pile.n, carried: g.count };
      // the lip rule
      if (pile) {
        out.lip = { here: +w.weedDensity(pile.x, pile.z).toFixed(2), floorDepth: +pile.y.toFixed(2) };
        let best = 0; for (let a = 0; a < 24; a++) for (let rr = 0.25; rr <= 2.5; rr += 0.25) best = Math.max(best, w.weedDensity(pile.x + Math.cos(a / 24 * 6.283) * rr, pile.z + Math.sin(a / 24 * 6.283) * rr));
        out.lip.denseNear = +best.toFixed(2);
        out.lip.outward = +(pile.dx * dx + pile.dz * dz).toFixed(2);   // its outward direction faces our side
        out.lip.nearest = +Math.hypot(pile.x - Q.x, pile.z - Q.z).toFixed(2);
        out.lip.nearestOfAll = +Math.min(...g.lips[patch].map((l) => Math.hypot(l.x - Q.x, l.z - Q.z))).toFixed(2);
      }
      // one bunch: nothing comes (20 s), even hiding right here
      at(Q, 20);
      out.oneVisit = !!sn.visit;
      // the second: a pile; the time it is grazing
      B.press('b'); B.wait(0.3);
      out.two = { n: pile.n, carried: g.count };
      const tP = B.t;
      let T = 0, sawE = null; while (!(sn.visit && sn.visit.state === 'graze') && T < 20) { at(Q, 1 / 30); T += 1 / 30; if (sn.visit && !sawE) sawE = sn.visit.E.clone(); }
      out.arrive = +(B.t - tP).toFixed(2);
      out.visitT = sn.visit && +sn.visit.T.toFixed(2);
      // the path's far point: out past the lip, away from the patch
      if (sawE) out.Eout = +(((sawE.x - pile.x) * pile.dx + (sawE.z - pile.z) * pile.dz)).toFixed(1);
      // it eats: one bunch per 10 s (glances pause it), then happy, then gone
      const eats = []; let left = pile.n; T = 0;
      const v = sn.visit;
      while (sn.visit === v && T < 60) { at(Q, 1 / 30); T += 1 / 30; if (pile.n < left) { eats.push(+T.toFixed(1)); left = pile.n; } if (v.state === 'leave' && out.happy === undefined) out.happy = v.h.moodName; }
      out.eats = eats; out.goneAfter = +T.toFixed(1); out.pileGone = g.piles[patch] === null; out.carried = g.count; out.alarmMax = +(v.maxAlarm || 0).toFixed(2);
      out.log = sn.log.map((x) => x.ev + '@' + x.t + (x.why ? ':' + x.why : ''));
      return out;
    }, patch);
    console.log(JSON.stringify(r));
    res.push(r);
  }
  for (const r of res) {
    const tag = `patch ${'ABC'[r.patch]}`;
    L.check(`${tag}: DROP inside and 1.5 m out with grapes; BUBBLE 3 m out, and inside with none`, r.words.inside === 'DROP' && r.words.out1_5 === 'DROP' && r.words.out3 !== 'DROP' && r.words.insideNone !== 'DROP', JSON.stringify(r.words));
    L.check(`${tag}: a tap drops one bunch (4 carried -> 3)`, r.one.n === 1 && r.one.carried === 3, JSON.stringify(r.one));
    L.check(`${tag}: the pile is on the nearest grazing lip: open floor, thick weed within 2.5 m`, r.lip && r.lip.here < 0.4 && r.lip.denseNear >= 0.5 && Math.abs(r.lip.nearest - r.lip.nearestOfAll) < 0.01 && r.lip.outward > 0.3, JSON.stringify(r.lip));
    L.check(`${tag}: one bunch is not a pile (nothing in 20 s)`, !r.oneVisit);
    // (fix1: judged on the visit's own T, 6 to 12 s from the pile; the bot's clock starts ~0.34 s after the drop, so arrive = T - 0.34)
    L.check(`${tag}: two make a pile: a stallion grazing there ${r.arrive} s later (6 to 12), in from open water`, r.two.n === 2 && r.visitT >= 6 && r.visitT <= 12.05 && Math.abs(r.arrive - r.visitT) < 0.5 && r.Eout > 5, JSON.stringify({ two: r.two, arrive: r.arrive, T: r.visitT, Eout: r.Eout }));
    const gap = r.eats.length === 2 ? r.eats[1] - r.eats[0] : 0;
    L.check(`${tag}: left alone it eats a bunch about every 10 s (glances add a little), then happy, then off`, r.eats.length === 2 && r.eats[0] >= 9.9 && r.eats[0] <= 17 && gap >= 9.9 && gap <= 17 && r.happy === 'happy' && r.pileGone && r.alarmMax === 0, JSON.stringify({ eats: r.eats, happy: r.happy, gone: r.goneAfter, pileGone: r.pileGone }));
    L.check(`${tag}: the grapes not dropped stay carried`, r.carried === 2, `carried ${r.carried}`);
  }
  L.summary(h);
};
