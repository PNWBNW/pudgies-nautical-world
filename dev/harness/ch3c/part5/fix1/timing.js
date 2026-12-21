// fix1: verify1/timing.js with the dash from 7.5 m behind the lips (not 6): at 6 m the stallion, settling onto its
// grazing spot, comes within 3.5 m of the penguin, so the lock ring is on and the DASH (rightly, now) is the jump.
// After a bolt the pile stays and the next stallion grazes there 20 s later ("a retry is just a wait"), whatever spooked
// it: the alarm, a missed dash, a bubble ring. Run after the player has spent TITLE seconds on the title screen first
// (a real child reads the title, picks a card), which advances the game clock but not the chapter's.
const L = require('../verify1/vlib.js');
const TITLE = +(process.env.TITLE || 60);
module.exports = async (page, h) => {
  if (!process.argv.includes('--mobile')) await page.setViewportSize({ width: 844, height: 390 });
  for (const how of ['alarm', 'dash', 'ring']) {
    await L.gotoWV(page, h, L.seedV('catch', { grapes: 3 }));
    await page.evaluate((n) => { const d = window.__dive; for (let i = 0; i < n * 30; i++) d.step(1 / 30); }, TITLE);
    await L.dive(page, 'snorkel');
    await L.setup(page);
    const r = await page.evaluate(([how]) => {
      const d = window.__dive, P = d.P, B = window.__v, g = B.parts.grapes, sn = B.parts.sneak, V = B.V;
      B.seedRand(3);
      const W = g.patches[1];
      // inside the patch near its north edge, drop 3
      const at = new V(W.x, -0.35, W.z + 4);
      for (let i = 0; i < 20; i++) { P.pos.copy(at); P.vel.set(0, 0, 0); B.tick(); }
      const word = B.C.act.word;
      for (let k = 0; k < 3; k++) { B.tap('b'); B.idle(0.3); }
      const pile = g.piles[1];
      // wait hidden, still, until it grazes
      let T = 0; while (!(sn.visit && sn.visit.state === 'graze') && T < 30) { P.pos.copy(at); P.vel.set(0, 0, 0); B.tick(); T += 1 / 30; }
      const out = { how, word, pileN: pile && pile.n, grazing: !!(sn.visit && sn.visit.state === 'graze'), Gtime: +d.G.time.toFixed(1) };
      const h0 = sn.visit && sn.visit.h;
      // spook it
      const lp = h0.pos.clone();
      if (how === 'alarm') { const q = new V(lp.x + pile.dx * 9, lp.y, lp.z + pile.dz * 9); P.pos.copy(q); B.go(lp, 1, 1, 6, 1, () => sn.visit && sn.visit.state === 'bolt'); }
      else if (how === 'dash') { P.pos.set(lp.x + pile.dx * 7.5, lp.y, lp.z + pile.dz * 7.5); P.vel.set(0, 0, 0); B.face(lp); B.tick(); out.dashFrom = +sn.bodyDist(h0, P.pos).toFixed(2); out.ringBefore = !!sn.visit.inReach; B.tap('a'); }
      else { P.pos.set(lp.x + pile.dx * 5, lp.y, lp.z + pile.dz * 5); P.vel.set(0, 0, 0); B.face(lp); B.tick(); B.tap('b'); }
      // move away to open water (out of sight) and wait for the next graze
      let t0 = null; T = 0;
      while (T < 120) { if (!t0 && sn.visit && sn.visit.state === 'bolt') t0 = T; if (sn.bolts && t0 === null) t0 = T; P.pos.set(W.x, -0.35, W.z); P.vel.set(0, 0, 0); P.air = 30; B.tick(); T += 1 / 30; if (t0 !== null && T - t0 > 1 && sn.visit && sn.visit.state === 'graze') break; }
      out.bolts = sn.bolts; out.boltWhy = (sn.log.find((e) => e.ev === 'bolt') || {}).why;
      out.nextGrazeAfter = t0 === null ? null : +(T - t0).toFixed(1);
      out.pileAfter = g.piles[1] && g.piles[1].n;
      out.log = sn.log.map((e) => e.ev + '@' + e.t).join(' ');
      return out;
    }, [how]);
    console.log(JSON.stringify(r));
    L.check(`${how}: DROP showed and 3 dropped, it came to graze`, r.word === 'DROP' && r.pileN === 3 && r.grazing, JSON.stringify(r));
    L.check(`${how}: it bolted (${r.boltWhy})`, r.bolts >= 1);
    L.check(`${how}: the pile stayed and the next one was grazing about 20 s after the bolt`, r.pileAfter >= 1 && r.nextGrazeAfter !== null && r.nextGrazeAfter >= 18 && r.nextGrazeAfter <= 24, `next graze ${r.nextGrazeAfter} s after the bolt (title time ${TITLE} s, G.time at graze ${r.Gtime}) ${r.log}`);
  }
  L.summary(h);
};
