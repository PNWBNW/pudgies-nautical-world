// verify2 (exit 1), my own: a stallion that is grazing ON ITS OWN (not forced) is approached the way a child would:
// swim at it from ~34 m at full stick at the top, let go of the stick at STOP m, keep the view on it (camera, by thumb,
// level gaze at the top or eyes on it), and time how long until it is the favourite. "Looked at" starts when it is
// 8-24 m off, on screen (projected inside the viewport, not just inside the cone), and the penguin is slow (< 2.2 m/s).
// Also an off-centre look (the view 12 degrees to one side of it), and two in view: the one aimed at wins.
const V5 = require('../../part5/verify1/vlib.js');
const L = require('../lib.js');
module.exports = async (page, h) => {
  const mobile = process.argv.includes('--mobile');
  if (!mobile) await page.setViewportSize({ width: 1024, height: 576 });
  await V5.gotoWV(page, h, V5.seedV('catch', { grapes: 0, talked: ['hello', 'hattie', 'dusty', 'tip-creep'] }));
  await V5.dive(page, 'snorkel'); await V5.setup(page);
  const cases = [];
  for (const [seed, stop, off, gaze] of (process.env.NEAR ? [[2, 9, 0, 'eyes'], [4, 9.5, 0.1, 'eyes'], [9, 10, 0, 'eyes'], [11, 8.6, 0, 'eyes']] : [[1, 20, 0, 'level'], [2, 16, 0, 'eyes'], [3, 22, 0.21, 'level'], [4, 15, 0, 'eyes'], [5, 18, -0.21, 'eyes'], [6, 20, 0, 'level'], [7, 14, 0.15, 'level'], [8, 23, 0.2, 'eyes'], [9, 21, 0, 'eyes'], [10, 14, -0.25, 'eyes'], [11, 23, 0, 'level'], [12, 19, 0.3, 'eyes']])) {
    const r = await page.evaluate(([seed, stop, off, gaze]) => {
      const d = window.__dive, P = d.P, B = window.__v, st = B.parts.stallion, W = d.world, V = B.V, cam = d.camera;
      const SOL = W.solids.withRocks || W.solids;
      B.seedRand(seed * 17); st.reroll(900 + seed * 7);
      for (const o of st.wild) o.seen = 0; st.fav = null;
      // let the herd live while the penguin is far away (south of everything), until one grazes by itself
      let hb = null, T0 = 0;
      B.on = true; B.my = 0;
      while (!hb && T0 < 90) {
        P.pos.set(-140, -0.35, -170); P.vel.set(0, 0, 0); P.air = 30; B.tick(); T0 += 1 / 30;
        if (T0 > 2) hb = st.wild.find((o) => !o.owner && o.state === 'graze' && o.eating && o.t > 2) || null;
      }
      B.on = false;
      if (!hb) return { err: 'none grazed in 90 s' };
      // a start ~34 m off (flat), at the top, in open water, with a clear straight swim to STOP m from it
      let S = null;
      for (let k = 0; k < 36 && !S; k++) {
        const a = k / 36 * 6.283, x = hb.pos.x + Math.sin(a) * 34, z = hb.pos.z + Math.cos(a) * 34;
        let ok = W.floorDepth(x, z) > 2.5;
        for (let t = 0; t <= 1 && ok; t += 0.05) { const xx = x + (hb.pos.x - x) * t * (34 - stop + 2) / 34, zz = z + (hb.pos.z - z) * t * (34 - stop + 2) / 34; if (SOL.dist(xx, -0.4, zz) < 1.4 || W.floorDepth(xx, zz) < 1.5) ok = false; }
        if (ok) S = new V(x, -0.35, z);
      }
      if (!S) return { err: 'no clear approach' };
      for (let i = 0; i < 15; i++) { P.pos.copy(S); P.vel.set(0, 0, 0); P.yaw = Math.atan2(hb.pos.x - S.x, hb.pos.z - S.z); P.pitch = 0; B.tick(); }
      // swim at it until STOP m (flat distance)
      const flat = () => Math.hypot(hb.pos.x - P.pos.x, hb.pos.z - P.pos.z);
      B.on = true; B.my = stop < 11 ? 0.3 : 1; let Tg = 0;
      while (flat() > stop && Tg < 40) { const yw = Math.atan2(hb.pos.x - P.pos.x, hb.pos.z - P.pos.z); P.yaw += Math.atan2(Math.sin(yw - P.yaw), Math.cos(yw - P.yaw)) * 0.3; P.pitch *= 0.7; B.tick(); Tg += 1 / 30; }
      const spookedOnWay = hb.state === 'shy' || hb.state === 'dart';
      // let go; keep the view on it
      B.my = 0;
      let T = 0, tSlow = null, tLooked = null, tFav = null, lifted = false, minD = 99, maxD = 0, onScr = 0, frames = 0, spooked = false, speed0 = P.vel.length();
      const v = new V();
      while (T < 5) {
        const yw = Math.atan2(hb.pos.x - P.pos.x, hb.pos.z - P.pos.z) + off;
        P.yaw += Math.atan2(Math.sin(yw - P.yaw), Math.cos(yw - P.yaw)) * 0.35;
        const want = gaze === 'level' ? 0 : Math.max(-1.0, Math.atan2(hb.pos.y - P.pos.y, Math.hypot(hb.pos.x - P.pos.x, hb.pos.z - P.pos.z)));
        P.pitch += (want - P.pitch) * 0.35;
        B.tick(); T += 1 / 30;
        const dd = hb.pos.distanceTo(P.pos);
        v.copy(hb.pos).project(cam);
        const on = v.z < 1 && Math.abs(v.x) < 0.95 && Math.abs(v.y) < 0.95, mid = v.z < 1 && Math.abs(v.x) < 0.45 && Math.abs(v.y) < 0.45;
        frames++; if (on) onScr++;
        if (hb.state === 'shy' || hb.state === 'dart') spooked = true;
        if (tSlow === null && P.vel.length() < 2.2) tSlow = T;
        if (tLooked === null && P.vel.length() < 2.2 && dd > 8 && dd < 24 && mid) tLooked = T;
        if (tLooked !== null) { minD = Math.min(minD, dd); maxD = Math.max(maxD, dd); }
        if (!hb.eating && hb.moodName === 'curious' && hb.look) lifted = true;
        if (st.fav === hb && tFav === null) { tFav = T; break; }
      }
      v.copy(hb.pos).project(cam);
      return { seed, stop, off, gaze, coat: hb.coat, speed0: +speed0.toFixed(2), spookedOnWay, spooked, tSlow: tSlow && +tSlow.toFixed(2), tLooked: tLooked && +tLooked.toFixed(2), tFav: tFav && +tFav.toFixed(2), lifted, d: +hb.pos.distanceTo(P.pos).toFixed(1), minD: +minD.toFixed(1), maxD: +maxD.toFixed(1), onScr: +(onScr / frames).toFixed(2), scr: [+v.x.toFixed(2), +v.y.toFixed(2)], depth: +hb.pos.y.toFixed(1), py: +P.pos.y.toFixed(2), fav: st.fav ? st.wild.indexOf(st.fav) : null, favScr: st.fav && st.fav !== hb ? (() => { const w = st.fav.pos.clone().project(cam); return [+w.x.toFixed(2), +w.y.toFixed(2), +st.fav.pos.distanceTo(P.pos).toFixed(1)]; })() : null, hbIdx: st.wild.indexOf(hb) };
    }, [seed, stop, off, gaze]);
    console.log(JSON.stringify(r));
    cases.push(r);
    const tag = `seed ${seed}, let go at ${stop} m, ${gaze} gaze${off ? `, view ${Math.round(off * 57.3)} deg off` : ''}`;
    if (r.err) { L.check(tag + ': set up', false, r.err); continue; }
    if (seed === 1 || seed === 3) { await L.freeze(page); await L.redraw(page); require('fs').writeFileSync(`${__dirname}/shots/fav-${seed}${mobile ? '-m' : ''}.png`, await page.screenshot()); await L.thaw(page); }
    L.check(`${tag}: not spooked on the way or while looking`, !r.spookedOnWay && !r.spooked, JSON.stringify(r));
    if (r.tLooked === null) { console.log(`INFO ${tag}: never in the middle of the view (at ${r.scr}), not a looked-at case; fav ${r.tFav}`); continue; }
    const other = r.tFav === null && r.favScr && Math.hypot(r.favScr[0], r.favScr[1]) < Math.hypot(r.scr[0], r.scr[1]);
    L.check(`${tag}: favourite within 1.5 s of being looked at (looked ${r.tLooked}, fav ${r.tFav}${other ? '; another nearer the middle won: fine' : ''})`, other || (r.tFav !== null && r.tLooked !== null && r.tFav - r.tLooked <= 1.5), JSON.stringify(r));
    L.check(`${tag}: it lifted its head and looked back`, r.lifted);
  }
  // two in view, side by side: the one the view is aimed at wins
  const two = await page.evaluate(() => {
    const d = window.__dive, P = d.P, B = window.__v, st = B.parts.stallion, W = d.world, V = B.V;
    B.seedRand(99); st.reroll(4242);
    const [a, b] = st.wild; for (const o of st.wild.slice(2)) { o.pos.set(o.pos.x + 400, o.pos.y, o.pos.z + 400); o.tgt.copy(o.pos); }
    // put both grazing 16 m in front of an open spot, 6 m apart
    const g = st.wild.find((o) => true);
    const base = new V(a.pos.x, 0, a.pos.z);
    let S = null;
    for (let k = 0; k < 36 && !S; k++) { const an = k / 36 * 6.283, x = base.x + Math.sin(an) * 16, z = base.z + Math.cos(an) * 16; if (W.floorDepth(x, z) > 3 && (W.solids.withRocks || W.solids).dist(x, -0.4, z) > 2) S = new V(x, -0.35, z); }
    if (!S) return { err: 'no spot' };
    const yw = Math.atan2(base.x - S.x, base.z - S.z), sx = Math.cos(yw), sz = -Math.sin(yw);
    const out = {};
    for (const [aim, name] of [[a, 'a'], [b, 'b']]) {
      for (const o of st.wild) o.seen = 0; st.fav = null;
      for (const [o, s] of [[a, -1], [b, 1]]) { const x = base.x + sx * 3 * s, z = base.z + sz * 3 * s; o.pos.set(x, Math.max(-W.floorDepth(x, z) + 1.3, -3), z); o.tgt.copy(o.pos); o.state = 'graze'; o.t = 60; o.vel.set(0, 0, 0); }
      let T = 0, fav = null;
      B.on = true; B.my = 0;
      while (T < 3 && !fav) { P.pos.copy(S); P.vel.set(0, 0, 0); P.yaw = Math.atan2(aim.pos.x - S.x, aim.pos.z - S.z); P.pitch = 0; B.tick(); T += 1 / 30; if (st.fav) fav = st.fav; }
      B.on = false;
      out[name] = { fav: fav === a ? 'a' : fav === b ? 'b' : fav ? 'other#' + st.wild.indexOf(fav) : null, T: +T.toFixed(2), all: st.wild.map((o) => [o.state, o.owner ? 'own' : '', +o.seen.toFixed(2), +o.lookAng.toFixed(2), +o.pos.distanceTo(P.pos).toFixed(1)]) };
    }
    return out;
  });
  console.log('two', JSON.stringify(two));
  if (two.err) L.check('two in view: set up', false, two.err);
  else { L.check('two in view: aiming at A picks A', two.a.fav === 'a', JSON.stringify(two)); L.check('two in view: aiming at B picks B', two.b.fav === 'b', JSON.stringify(two)); }
  L.summary(h);
};
