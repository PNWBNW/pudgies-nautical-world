// Exit criterion: "a hidden, creeping player can always reach it".
// For each of the three Whisper Weed patches (and 2 seeds each): a pile of 3 at the patch's lip facing its flat, a
// stallion grazing there. The penguin starts on the far side of the patch, in the thick weed at the top, and creeps
// across (the stick at 45%, the creep zone's slow speed) through weed at least 0.5 thick, until the lock ring is on the
// stallion; then DASH. The alarm must stay 0 all the way, and it is caught. Then the senses, measured on the next
// stallion: hidden but swimming fast is first noticed within 7 m (heard); not hidden and slow, within 10 m, or 14 m
// only while its head is up.
// node harness.js ch3c/part5/creep.js [--mobile]
const L = require('/tmp/claude-0/s/926375762468/scratchpad/ch3c/part5/lib.js');
const SEEDS = [1, 2];
module.exports = async (page, h) => {
  if (!process.argv.includes('--mobile')) await page.setViewportSize({ width: 844, height: 390 });
  const res = [];
  for (const patch of [0, 1, 2]) for (const seed of SEEDS) {
    await L.gotoWV(page, h, L.seed5('catch', { ...{}, talked: [...L.TALKED, 'tip-tame'] }));
    await L.dive(page, 'snorkel');
    await L.setup(page);
    const r = await page.evaluate(([patch, seed]) => {
      const d = window.__dive, P = d.P, B = window.__b, parts = B.parts, g = parts.grapes, sn = parts.sneak, w = d.world, V = B.V, C = window.__ch3.C;
      let s = (seed * 31 + patch) * 2654435761 >>> 0; C.rand = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
      parts.stallion.reroll(seed * 104729 + patch);
      const out = { patch, seed };
      const FL = [[-92, 116], [-126, 16], [126, 32]];
      const W = g.patches[patch];
      let dx = FL[patch][0] - W.x, dz = FL[patch][1] - W.z; const n = Math.hypot(dx, dz); dx /= n; dz /= n;
      let e = 0; while (w.weedDensity(W.x + dx * e, W.z + dz * e) >= 0.5 && e < 15) e += 0.25;
      const Q = new V(W.x + dx * (e - 1), -0.35, W.z + dz * (e - 1));
      const hold = (p, secs) => { for (let T = 0; T < secs; T += 1 / 30) { P.pos.copy(p); P.vel.set(0, 0, 0); P.air = 30; B.tick(); } };
      hold(Q, 0.5);
      g.set(3); B.wait(0.1);
      for (let k = 0; k < 3; k++) { B.press('b'); B.wait(0.3); }
      const pile = g.piles[patch]; out.pile = pile && pile.n;
      // the far side: back across the patch, the last point still 0.5 thick
      let f = 0; while (w.weedDensity(W.x - dx * f, W.z - dz * f) >= 0.55 && f < 15) f += 0.25;
      const F = new V(W.x - dx * (f - 0.75), -0.35, W.z - dz * (f - 0.75));
      out.farDensity = +w.weedDensity(F.x, F.z).toFixed(2);
      let T = 0; while (!(sn.visit && sn.visit.state === 'graze') && T < 30) { P.pos.copy(F); P.vel.set(0, 0, 0); P.air = 30; B.tick(); T += 1 / 30; }
      const v = sn.visit; out.coat = v && v.h.coat;
      if (!v || v.state !== 'graze') return out;
      out.startD = +sn.bodyDist(v.h, P.pos).toFixed(2);
      // creep: the stick at 45% (inside the creep zone: slow), the view on its lips, only stepping into thick weed
      let maxA = 0, maxSp = 0, minDens = 1, allHidden = true, word = null; T = 0;
      B.bot = true; B.thr = 0.45;
      while (sn.visit === v && v.state === 'graze' && !v.inReach && T < 40) {
        const lp = v.h.s.mouthAnchor.getWorldPosition(new V());
        const ux = lp.x - P.pos.x, uz = lp.z - P.pos.z, un = Math.hypot(ux, uz) || 1;
        B.thr = w.weedDensity(P.pos.x + ux / un * 0.6, P.pos.z + uz / un * 0.6) >= 0.5 ? 0.45 : 0;
        B.aim(new V(lp.x, -0.35, lp.z), 0.3);
        B.tick(); T += 1 / 30;
        maxA = Math.max(maxA, sn.alarm); maxSp = Math.max(maxSp, Math.hypot(P.vel.x, P.vel.z)); minDens = Math.min(minDens, w.weedDensity(P.pos.x, P.pos.z));
        if (!sn.isHidden(P)) allHidden = false;
        if (B.thr === 0 && T > 2) break;
      }
      B.bot = false;
      out.creepT = +T.toFixed(1); out.maxAlarm = +maxA.toFixed(3); out.maxSpeed = +maxSp.toFixed(2); out.minDensity = +minDens.toFixed(2); out.allHidden = allHidden;
      out.inReach = !!v.inReach; out.endD = +sn.bodyDist(v.h, P.pos).toFixed(2); out.creeping = sn.creeping;
      out.ring = !!(document.querySelector('#lock') && getComputedStyle(document.querySelector('#lock')).display !== 'none');
      const c0 = sn.caught; B.press('a'); B.wait(0.7);
      out.caught = sn.caught > c0; out.riding = sn.riding;
      // (no taming part yet: it shakes you off after a moment and goes to another patch)
      B.wait(2.5);
      // the senses, on the next one (20 s on)
      const senses = (mode) => {
        let TT = 0; const away = new V(pile.x + pile.dx * 40, -0.35, pile.z + pile.dz * 40);
        while (!(sn.visit && sn.visit.state === 'graze') && TT < 40) { P.pos.copy(away); P.vel.set(0, 0, 0); P.air = 30; B.tick(); TT += 1 / 30; }
        const vv = sn.visit; if (!vv || vv.state !== 'graze') return { none: true };
        let st, spd;
        if (mode === 'hidden-fast') { st = new V(pile.x - pile.dx * 1, -0.35, pile.z - pile.dz * 1); const bk = new V(W.x - dx * (f - 1), -0.35, W.z - dz * (f - 1)); st = bk; spd = 1; }
        else { const a = Math.atan2(pile.dx, pile.dz) + 0.5; st = new V(vv.h.pos.x + Math.sin(a) * 20, -0.35, vv.h.pos.z + Math.cos(a) * 20); spd = 0.3; }
        hold(st, 0.1);
        const o = { mode, first: null, glance: null, hidden: null, speed: null };
        B.bot = true; B.thr = spd; let t2 = 0;
        while (t2 < 30 && sn.visit === vv && vv.state === 'graze') {
          const lp = vv.h.s.mouthAnchor.getWorldPosition(new V());
          if (mode !== 'hidden-fast' && sn.bodyDist(vv.h, P.pos) < 4) break;
          B.aim(new V(lp.x, -0.35, lp.z), 0.4); B.tick(); t2 += 1 / 30;
          if (vv.noticed && o.first === null) { o.first = +vv.d.toFixed(2); o.glance = vv.glanceT > 0 || vv.alarm > 0.25; o.hidden = vv.hidden; o.speed = +P.vel.length().toFixed(2); o.how = vv.noticed; }
          if (mode !== 'hidden-fast' && o.first !== null) break;
        }
        B.bot = false;
        // let it go (bolt it from afar if it is still there) and wait for it to leave
        if (sn.visit === vv && vv.state === 'graze') { hold(new V(vv.h.pos.x + 3, -0.35, vv.h.pos.z), 1.5); }
        hold(away, 3.6);
        return o;
      };
      out.hiddenFast = senses('hidden-fast');
      out.openSlow = senses('open-slow');
      out.log = sn.log.map((x) => x.ev + '@' + x.t + (x.why ? ':' + x.why : ''));
      return out;
    }, [patch, seed]);
    console.log(JSON.stringify(r));
    res.push(r);
  }
  for (const r of res) {
    const tag = `patch ${'ABC'[r.patch]} seed ${r.seed} (${r.coat})`;
    L.check(`${tag}: crept from the far side (${r.startD} m) to the lock ring unnoticed, alarm 0`, r.inReach && r.maxAlarm === 0 && r.allHidden && r.maxSpeed <= 1.2, JSON.stringify({ startD: r.startD, endD: r.endD, t: r.creepT, maxAlarm: r.maxAlarm, maxSpeed: r.maxSpeed, minDensity: r.minDensity, allHidden: r.allHidden }));
    L.check(`${tag}: DASH from there: caught`, r.caught, `caught ${r.caught}`);
    const hf = r.hiddenFast || {}, os = r.openSlow || {};
    L.check(`${tag}: hidden but fast: first noticed (heard) within 7 m`, hf.first !== null && hf.how === 'heard' && hf.first <= 7 && hf.hidden && hf.speed > 1.2, JSON.stringify(hf));
    L.check(`${tag}: in the open, slow: first noticed within 10 m, or 14 m with its head up`, os.first !== null && os.how === 'seen' && (os.first <= 10 || (os.glance && os.first <= 14)), JSON.stringify(os));
  }
  L.summary(h);
};
