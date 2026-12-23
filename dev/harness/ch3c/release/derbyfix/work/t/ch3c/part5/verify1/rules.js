// The design's "Hidden or seen" table, held still at a distance from its body with a set speed:
//   hidden + slow: never noticed (sat at 2.5 to 3.4 m for 20 s, through its glances)
//   hidden + fast (2 m/s): heard within 7 m, not at 8 m
//   open + slow (0.5 m/s): seen within 10 m; at 12 m only while its head is up; never at 15 m
// and the alarm only on the stallion (its crest/ears: the model's alert), no HUD meter.
const L = require('./vlib.js');
module.exports = async (page, h) => {
  if (!process.argv.includes('--mobile')) await page.setViewportSize({ width: 844, height: 390 });
  await L.gotoWV(page, h, L.seedV('catch', { grapes: 3 }));
  await L.dive(page, 'scuba');
  await L.setup(page);
  const r = await page.evaluate(() => {
    const d = window.__dive, P = d.P, B = window.__v, g = B.parts.grapes, sn = B.parts.sneak, w = d.world, V = B.V;
    B.seedRand(11);
    const Wp = g.patches[1];
    for (let i = 0; i < 10; i++) { P.pos.set(Wp.x, -0.35, Wp.z); P.vel.set(0, 0, 0); B.tick(); }
    B.tap('b'); B.idle(0.3); B.tap('b'); B.idle(0.3); B.tap('b'); B.idle(0.3);
    const pile = g.piles[1];
    const far = new V(pile.x - pile.dx * 30, -0.35, pile.z - pile.dz * 30);
    sn.TUNE.RETRY = 0.5;
    const waitGraze = () => { let T = 0; while (!(sn.visit && sn.visit.state === 'graze') && T < 40) { P.pos.copy(far); P.vel.set(0, 0, 0); B.tick(); T += 1 / 30; } return sn.visit && sn.visit.state === 'graze'; };
    // a spot at body distance D, hidden or open, by search round it
    const spot = (D, hidden) => {
      const hb = sn.visit.h; let bestP = null, be = 9;
      for (let a = 0; a < 72; a++) for (let y = -0.35; y > -4.5; y -= 0.25) for (let rr = D - 1; rr <= D + 4; rr += 0.1) {
        const x = hb.pos.x + Math.cos(a / 72 * 6.283) * rr, z = hb.pos.z + Math.sin(a / 72 * 6.283) * rr;
        const pt = new V(x, y, z), bd = sn.bodyDist(hb, pt);
        if (Math.abs(bd - D) > 0.08) continue;
        const sol = (w.solids.withRocks || w.solids).dist(x, y, z); if (sol < 0.6) continue;
        P.pos.copy(pt); const hid = sn.isHidden(P);
        if (hid === hidden && Math.abs(bd - D) < be) { be = Math.abs(bd - D); bestP = pt; }
        if (bestP) break;
      }
      return bestP;
    };
    const hold = (pt, spd, secs) => {   // held at pt, "moving" at spd (velocity set each frame, across the line of sight)
      let noticed = {}, headUpSeen = 0, maxA = 0, n = 0;
      const hb = sn.visit.h;
      for (let T = 0; T < secs; T += 1 / 30) {
        if (!(sn.visit && sn.visit.state === 'graze')) break;
        P.pos.copy(pt); const tx = -(hb.pos.z - pt.z), tz = hb.pos.x - pt.x, tl = Math.hypot(tx, tz) || 1; P.vel.set(tx / tl * spd, 0, tz / tl * spd); P.air = 300;
        B.tick(); n++;
        const v = sn.visit; if (!v) break;
        if (v.noticed) { noticed[v.noticed] = (noticed[v.noticed] || 0) + 1; if (v.glanceT > 0) headUpSeen++; }
        maxA = Math.max(maxA, v.alarm);
        v.alarm = Math.min(v.alarm, 0.2);   // (keep it from bolting so the whole hold is measured)
      }
      return { noticed, headUpSeen, maxA: +maxA.toFixed(2), n, d: +sn.bodyDist(hb, pt).toFixed(2), v: +P.vel.length().toFixed(2), hidden: sn.isHidden(P) };
    };
    const out = {};
    const cases = [['hs3', 3.2, true, 0.6, 20], ['hs25', 2.5, true, 0.9, 20], ['hf6', 6.5, true, 2, 6], ['hf8', 8, true, 2, 6], ['os9', 9.5, false, 0.5, 6], ['os12', 12, false, 0.5, 12], ['os15', 15.5, false, 0.5, 12]];
    for (const [k, D, hid, spd, secs] of cases) {
      if (!g.piles[1] || g.piles[1].n < 4) { g.set(6); for (let i = 0; i < 5; i++) { P.pos.set(Wp.x, -0.35, Wp.z); P.vel.set(0, 0, 0); B.tick(); } for (let q = 0; q < 4; q++) { B.tap('b'); B.idle(0.2); } }
      if (!waitGraze()) { out[k] = { err: 'no graze' }; continue; }
      const pt = spot(D, hid);
      if (!pt) { out[k] = { err: 'no spot' }; continue; }
      sn.visit.alarm = 0;
      out[k] = hold(pt, spd, secs);
      P.pos.copy(far); B.tick();
    }
    out.hud = [...document.querySelectorAll('[id*=alarm],[class*=alarm]')].map((e) => e.id || e.className);
    return out;
  });
  console.log(JSON.stringify(r));
  const n = (o, k) => (o && o.noticed && o.noticed[k]) || 0;
  L.check('hidden + slow at 3.2 m: never noticed in 20 s', r.hs3 && !r.hs3.err && Object.keys(r.hs3.noticed).length === 0 && r.hs3.maxA === 0 && r.hs3.hidden, JSON.stringify(r.hs3));
  L.check('hidden + slow at 2.5 m: never noticed in 20 s', r.hs25 && !r.hs25.err && Object.keys(r.hs25.noticed).length === 0 && r.hs25.maxA === 0, JSON.stringify(r.hs25));
  L.check('hidden + fast at 6.5 m: heard', n(r.hf6, 'heard') > 0 && !n(r.hf6, 'seen'), JSON.stringify(r.hf6));
  L.check('hidden + fast at 8 m: not heard', r.hf8 && !r.hf8.err && Object.keys(r.hf8.noticed).length === 0, JSON.stringify(r.hf8));
  L.check('open + slow at 9.5 m: seen', n(r.os9, 'seen') > 0, JSON.stringify(r.os9));
  L.check('open + slow at 12 m: seen only with its head up', n(r.os12, 'seen') > 0 && r.os12.headUpSeen === n(r.os12, 'seen'), JSON.stringify(r.os12));
  L.check('open + slow at 15.5 m: never seen', r.os15 && !r.os15.err && n(r.os15, 'seen') === 0, JSON.stringify(r.os15));
  L.check('no alarm meter in the HUD (alarm shows only on the stallion)', r.hud.length === 0, JSON.stringify(r.hud));
  L.summary(h);
};
