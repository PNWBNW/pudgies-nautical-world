// The lock ring is the game's "now you can jump" sign. A child creeping in sees the ring settle on the stallion and
// taps DASH. Does a DASH tapped while the ring is showing always land (never a "Too fast!" bolt)?
// For each patch x seeds: creep in hidden (stick 0.5) along the line to its body; the moment the ring shows, tap DASH
// after a reaction of R frames (0, 4, 8), either still pushing the stick or letting go. Count catches and bolts.
const L = require('./vlib.js');
const SEEDS = +(process.env.SEEDS || 4);
module.exports = async (page, h) => {
  if (!process.argv.includes('--mobile')) await page.setViewportSize({ width: 844, height: 390 });
  const rows = [];
  for (let pi = 0; pi < 3; pi++) for (let seed = 1; seed <= SEEDS; seed++) for (const [react, hold] of [[0, false], [4, true], [8, false]]) {
    await L.gotoWV(page, h, L.seedV('catch', { grapes: 3 }));
    await L.dive(page, 'snorkel');
    await L.setup(page);
    const r = await page.evaluate(([pi, seed, react, hold]) => {
      const d = window.__dive, P = d.P, B = window.__v, g = B.parts.grapes, sn = B.parts.sneak, w = d.world, V = B.V;
      B.seedRand(seed * 31 + pi); B.parts.stallion.reroll(seed * 977 + pi);
      const Wp = g.patches[pi], a0 = seed * 1.7 + pi;
      // a drop point just inside the edge on a side picked by the seed
      let e = 0; while (w.weedDensity(Wp.x + Math.cos(a0) * e, Wp.z + Math.sin(a0) * e) >= 0.3 && e < 15) e += 0.25;
      const at = new V(Wp.x + Math.cos(a0) * (e - 0.5), -0.35, Wp.z + Math.sin(a0) * (e - 0.5));
      for (let i = 0; i < 10; i++) { P.pos.copy(at); P.vel.set(0, 0, 0); B.tick(); }
      for (let k = 0; k < 3; k++) { B.tap('b'); B.idle(0.3); }
      const pile = g.piles[pi]; if (!pile) return { pi, seed, err: 'no pile' };
      // hide 6 m from the pile on the inside, in the thickest weed
      let H = null, best = -1;
      for (let a = 0; a < 36; a++) { const x = pile.x + Math.cos(a / 36 * 6.283) * 6, z = pile.z + Math.sin(a / 36 * 6.283) * 6, dd = w.weedDensity(x, z); if (dd > best) { best = dd; H = new V(x, -0.35, z); } }
      let T = 0; while (!(sn.visit && sn.visit.state === 'graze') && T < 30) { P.pos.copy(H); P.vel.set(0, 0, 0); P.air = 30; B.tick(); T += 1 / 30; }
      if (!(sn.visit && sn.visit.state === 'graze')) return { pi, seed, err: 'no graze' };
      B.on = true; B.my = 0.5; T = 0; let seenRing = false, framesSince = 0, maxA = 0, noRingFrames = 0;
      const lock = document.getElementById('lock');
      while (T < 30 && sn.visit && sn.visit.state === 'graze') {
        const hp = sn.visit.h.pos, lp = sn.visit.h.s.mouthAnchor.getWorldPosition(new V());
        const tgt = new V((hp.x + lp.x) / 2, -0.35, (hp.z + lp.z) / 2);
        const base = Math.atan2(tgt.x - P.pos.x, tgt.z - P.pos.z); let go = null;
        for (const off of [0, 0.3, -0.3, 0.6, -0.6, 0.9, -0.9, 1.3, -1.3]) { const a = base + off; if (w.weedDensity(P.pos.x + Math.sin(a) * 0.8, P.pos.z + Math.cos(a) * 0.8) >= 0.55) { go = a; break; } }
        const lp3 = sn.visit.h.s.mouthAnchor.getWorldPosition(new V()); const pt = Math.max(-1.0, Math.min(0.3, Math.atan2(lp3.y - P.pos.y, Math.hypot(lp3.x - P.pos.x, lp3.z - P.pos.z)))); P.pitch += (pt - P.pitch) * 0.2;
        if (!seenRing) { if (go === null) { B.my = 0; } else { P.yaw += Math.atan2(Math.sin(go - P.yaw), Math.cos(go - P.yaw)) * 0.3; B.my = 0.5; } }
        else { B.my = hold ? 0.5 : 0; framesSince++; if (framesSince > react) break; }
        B.tick(); T += 1 / 30; maxA = Math.max(maxA, sn.alarm);
        if (!seenRing && !lock.classList.contains('hidden') && sn.visit && sn.visit.inReach) seenRing = true;
        if (sn.visit && sn.visit.inReach === false && sn.bodyDist(sn.visit.h, P.pos) <= 3.5) noRingFrames++;
        if (!seenRing && go === null && T > 8) return { pi, seed, err: 'no weed path', d: +sn.bodyDist(sn.visit.h, P.pos).toFixed(2), y: +P.pos.y.toFixed(2), hidden: sn.isHidden(P), lockHidden: lock.classList.contains('hidden'), inReach: sn.visit.inReach, pitch: +P.pitch.toFixed(2) };
      }
      const dPre = sn.visit && sn.bodyDist(sn.visit.h, P.pos), ringNow = !lock.classList.contains('hidden');
      const c0 = sn.caught; B.tap('a'); B.idle(0.6); B.on = false;
      return { pi, seed, react, hold, seenRing, ringNow, dPre: dPre && +dPre.toFixed(2), maxA: +maxA.toFixed(2), caught: sn.caught > c0, why: (sn.log.find((e) => e.ev === 'bolt') || {}).why || null };
    }, [pi, seed, react, hold]);
    console.log(JSON.stringify(r));
    rows.push(r);
  }
  const ok = rows.filter((r) => !r.err && r.seenRing);
  const bolted = ok.filter((r) => !r.caught);
  L.check('every approach reached the ring hidden (no weed-path dead ends)', rows.every((r) => !r.err && r.seenRing), JSON.stringify(rows.filter((r) => r.err || !r.seenRing)));
  L.check(`a DASH tapped while the ring shows always lands (${ok.length - bolted.length}/${ok.length})`, bolted.length === 0, JSON.stringify(bolted));
  L.summary(h);
};
