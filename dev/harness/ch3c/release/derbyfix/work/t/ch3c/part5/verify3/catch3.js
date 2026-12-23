// verify3/catch3.js — exit: "a careful player catches one in under 3 minutes ... done on the snorkel without an air
// warning". From the spawn, snorkel, thumbs only (left stick, right stick, A = DASH, B = BUBBLE; no teleports, no yaw
// writes). Picks 3 at the flat of PATCH (dives from the top for each, breathes between), swims to the weed until BUBBLE
// reads DROP (wherever that first happens: often the outer edge), taps 3, then hides at a RANDOM thick-weed spot 4.5 to
// 8 m from the pile (not the radial line the builder's bots use), waits at the top facing the pile, creeps straight at
// the stallion's head with a random small thumb (20 to 55%), DASH when the ring shows. Retries after a bolt.
// PATCH=0|1|2 (default all), SEEDS=n (default 6).
const L = require('./v3.js');
const PATCHES = process.env.PATCH !== undefined ? [+process.env.PATCH] : [0, 1, 2];
const N = +(process.env.SEEDS || 6);
module.exports = async (page, h) => {
  if (!L.mobile) await page.setViewportSize({ width: 844, height: 390 });
  const rows = [];
  for (const PATCH of PATCHES) for (let seed = 1; seed <= N; seed++) {
    await L.gotoWV(page, h, L.seed('grapes'));
    await L.dive(page, 'snorkel');
    await L.setup(page);
    const r = await page.evaluate(([seed, PATCH]) => {
      const d = window.__dive, P = d.P, Q = window.__q, V = Q.V, parts = window.__ch3.parts, g = parts.grapes, sn = parts.sneak;
      Q.seedRand(seed * 31 + PATCH); parts.stallion.reroll(seed * 7919 + PATCH * 13);
      let rs = seed * 48271 + PATCH * 7; const rnd = () => { rs = (rs * 16807) % 2147483647; return rs / 2147483647; };
      const out = { seed, PATCH, ph: [], bolts: 0, hidFrames: 0, creepFrames: 0, alarmHidden: 0 };
      const mark = (n) => out.ph.push(`${n}@${Q.t.toFixed(0)}`);
      const breathe = () => { Q.swimTo(new V(P.pos.x + Math.sin(P.yaw) * 2, -0.3, P.pos.z + Math.cos(P.yaw) * 2), 1, 0.5, 12, () => Q.atTop()); Q.run(10, () => P.air >= 27); };
      const lowAir = () => !Q.atTop() && P.air < 11;
      const flat = g.clusters.filter((c) => c.flat === PATCH);
      const fx = flat.reduce((a, c) => a + c.x, 0) / flat.length, fz = flat.reduce((a, c) => a + c.z, 0) / flat.length;
      mark('start');
      Q.swimTo(new V(fx, -0.3, fz), 1, 7, 120);
      mark('flat');
      let guard = 0;
      while (g.count < 3 && Q.t < 170 && guard++ < 12) {
        const ripe = flat.filter((c) => c.ripe).sort((a, b) => Math.hypot(a.x - P.pos.x, a.z - P.pos.z) - Math.hypot(b.x - P.pos.x, b.z - P.pos.z));
        if (!ripe.length) break;
        const c = ripe[0], n0 = g.count;
        if (P.air < 24) breathe();
        Q.swimTo(new V(c.x, -0.3, c.z), 1, 2.0, 25);
        Q.swimTo(new V(c.x, c.y + 0.35, c.z), 0.85, 0.25, 12, () => g.count > n0 || lowAir());
        breathe();
      }
      out.picked = g.count; mark('picked');
      const W = g.patches[PATCH];
      Q.swimTo(new V(W.x, -0.3, W.z), 1, 1, 60, () => Q.word() === 'DROP');
      out.word = Q.word(); mark('drop');
      for (let k = 0; k < 3; k++) { Q.tapB(); Q.run(0.5); }
      const pile = g.piles[PATCH]; out.pile = pile ? pile.n : 0;
      if (!pile) return out;
      // a random thick-weed hiding spot 4.5 to 8 m from the pile
      let H = null;
      for (let k = 0; k < 400 && !H; k++) {
        const a = rnd() * Math.PI * 2, rr = 4.5 + rnd() * 3.5, x = pile.x + Math.cos(a) * rr, z = pile.z + Math.sin(a) * rr;
        if (g.weedDensity(x, z) >= 0.6) H = new V(x, -0.35, z);
      }
      out.hide = H ? [+Math.hypot(H.x - pile.x, H.z - pile.z).toFixed(1)] : null;
      if (!H) return out;
      Q.swimTo(H, 0.45, 0.8, 30);
      mark('hidden');
      const thr = 0.2 + rnd() * 0.35; out.thr = +thr.toFixed(2);
      let caught = false, tries = 0;
      Q.onTick = () => { const v = sn.visit; if (v && v.state === 'graze') { if (sn.isHidden(P)) out.alarmHidden = Math.max(out.alarmHidden, v.alarm); } };
      while (Q.t < 180 && !caught && tries < 6) {
        tries++;
        Q.run(70, () => { Q.steer(new V(pile.x, P.pos.y, pile.z), 1.5); Q.mY = 0; if (lowAir()) breathe(); return (sn.visit && sn.visit.state === 'graze') || Q.t > 180; });
        if (!(sn.visit && sn.visit.state === 'graze')) continue;
        mark('grazing');
        const b0 = sn.bolts, head = new V();
        Q.run(45, () => {
          const vi = sn.visit; if (!vi || vi.state !== 'graze') return true;
          if (lowAir()) { breathe(); return false; }
          vi.h.s.mouthAnchor.getWorldPosition(head); head.y = Math.max(head.y, -0.6);
          Q.steer(head); Q.mY = thr; out.creepFrames++; if (sn.isHidden(P)) out.hidFrames++;
          out.maxSpeed = Math.max(out.maxSpeed || 0, Math.hypot(P.vel.x, P.vel.z));
          if (Q.lockShown()) { out.ring = { name: document.getElementById('lockname')?.textContent, d: +sn.bodyDist(vi.h, P.pos).toFixed(2), hidden: sn.isHidden(P) }; Q.tapA(); Q.mY = 0; return true; }
          return Q.t > 180;
        });
        Q.run(1.0);
        if (sn.caught > 0) { caught = true; break; }
        if (sn.bolts > b0) { out.bolts++; mark('bolted'); Q.swimTo(H, 0.45, 0.8, 25); }
      }
      Q.onTick = null;
      mark('end');
      Object.assign(out, { caught, tCatch: sn.last ? +Q.t.toFixed(1) : null, coat: sn.last && sn.last.coat, off: sn.last && sn.last.offBalance,
        lowAir: Q.lowAir, warnHud: Q.warnHud, floats: Q.floats, minAir: +Q.minAir.toFixed(1), outfit: P.outfit, log: sn.log.map((e) => e.ev + (e.why ? ':' + e.why : '')).join(',') });
      return out;
    }, [seed, PATCH]);
    console.log(JSON.stringify(r));
    if (seed === 1) await page.screenshot({ path: `${L.SHOTS}/catch3-p${PATCH}${L.mobile ? '-m' : ''}.png` });
    rows.push(r);
  }
  for (const r of rows) {
    const id = `patch ${r.PATCH} seed ${r.seed}`;
    L.check(`${id}: picked 3, DROP on BUBBLE, a pile of 3`, r.picked === 3 && r.word === 'DROP' && r.pile === 3, JSON.stringify({ picked: r.picked, word: r.word, pile: r.pile, hide: r.hide }));
    L.check(`${id}: on its back in under 180 s from the dive`, r.caught && r.tCatch < 180, `t ${r.tCatch} ${r.ph.join(' ')} bolts ${r.bolts} thr ${r.thr} hidden ${r.hidFrames}/${r.creepFrames} ring ${JSON.stringify(r.ring)} ${r.log}`);
    L.check(`${id}: snorkel, no air warning (sound or HUD), never floated up`, r.outfit === 'snorkel' && r.lowAir === 0 && r.warnHud === 0 && r.floats === 0, `lowAir ${r.lowAir} hud ${r.warnHud} minAir ${r.minAir}`);
    L.check(`${id}: while hidden at the pile the alarm stayed 0 (hidden + creeping = unnoticed)`, r.alarmHidden < 0.01 || r.bolts > 0, `alarmHidden ${r.alarmHidden} maxSpeed ${r.maxSpeed}`);
  }
  L.summary(h);
};
