// part 7b (1): a grazing herd stallion lifts its head and counts as seen when you look at it from 8 to 24 m: it is your
// favourite within 1.5 s. For several stallions, at 9, 14, 20 and 23 m: (a) facing it (the penguin's nose on it), (b) a
// snorkeller floating at the top with a level gaze (yaw toward it, pitch 0: the camera above looks down at it). The
// stick is idle (a real frame loop through __dive.step). Also: it really grazed before (eating, head down), lifts its
// head while looked at (not eating, looking at you), and goes back to grazing after you look away.
const L = require('./lib.js');
module.exports = async (page, h) => {
  const mobile = process.argv.includes('--mobile');
  if (!mobile) await page.setViewportSize({ width: 844, height: 390 });
  await L.gotoWV(page, h, L.seed5('catch', { grapes: 0 }));
  await L.dive(page, 'snorkel'); await L.setup(page);
  const rows = await page.evaluate(() => {
    const d = window.__dive, P = d.P, B = window.__b, st = B.parts.stallion, V = B.V, W = d.world, SOL = W.solids.withRocks || W.solids;
    const out = [];
    const far = (k) => { P.pos.set(-98 + k, -0.4, -130); P.vel.set(0, 0, 0); };
    for (const [hi, D, mode] of [[0, 9, 'face'], [1, 14, 'face'], [2, 20, 'face'], [3, 23, 'face'], [4, 14, 'top'], [5, 20, 'top'], [6, 9, 'top'], [0, 23, 'top']]) {
      st.reroll(500 + hi * 3 + D);
      const hb = st.wild[hi];
      // somewhere it can graze: its band's middle, on the sand
      const fy = window.__ch3.C.world.floorY ? 0 : 0;
      for (const o of st.wild) o.seen = 0;
      st.fav = null;
      hb.state = 'graze'; hb.t = 60; hb.vel.set(0, 0, 0); hb.tgt.set(hb.pos.x, -W.floorDepth(hb.pos.x, hb.pos.z) + 1.25, hb.pos.z); hb.pos.y = hb.tgt.y;
      // settle: the penguin far off, looking away, while it noses down to the sea lettuce
      B.bot = true; B.thr = 0;
      for (let i = 0; i < 180; i++) { far(0); P.yaw = 0; P.pitch = 0; B.tick(); }
      const grazing0 = hb.state === 'graze' && hb.eating;
      // a spot D m from it (flat), in open water, not in rock, under the surface
      let S = null;
      for (let k = 0; k < 24 && !S; k++) {
        const a = k / 24 * 6.283, x = hb.pos.x + Math.sin(a) * D, z = hb.pos.z + Math.cos(a) * D;
        const y = mode === 'top' ? -0.4 : Math.max(-W.floorDepth(x, z) + 1.2, Math.min(-0.6, hb.pos.y + 0.5));
        if (SOL.dist(x, y, z) > 1.5 && -W.floorDepth(x, z) < y - 0.8) S = new V(x, y, z);
      }
      if (!S) { out.push({ hi, D, mode, err: 'no spot' }); continue; }
      let T = 0, favAt = null, lifted = false; const trace = [];
      for (; T < 3; T += 1 / 30) {
        P.pos.copy(S); P.vel.set(0, 0, 0); P.air = 30;
        const yw = Math.atan2(hb.pos.x - P.pos.x, hb.pos.z - P.pos.z);
        P.yaw = yw; P.pitch = mode === 'top' ? 0 : Math.atan2(hb.pos.y - P.pos.y, Math.hypot(hb.pos.x - P.pos.x, hb.pos.z - P.pos.z));
        B.tick();
        if (!hb.eating && hb.look && hb.moodName === 'curious') lifted = true;
        if (Math.round(T * 30) % 6 === 0) trace.push(hb.state + ':' + hb.seen.toFixed(2) + ':' + hb.lookAng.toFixed(2) + ':' + (st.fav ? st.wild.indexOf(st.fav) + '@' + st.fav.lookAng.toFixed(2) + '/' + st.fav.seen.toFixed(1) + '/' + st.fav.pos.distanceTo(P.pos).toFixed(1) : '-'));
        if (st.fav === hb && favAt === null) { favAt = T; break; }
      }
      const dist = Math.hypot(hb.pos.x - P.pos.x, hb.pos.y - P.pos.y, hb.pos.z - P.pos.z);
      // look away: it goes back to grazing (head down) within a few seconds, still at its spot
      let back = false;
      for (let i = 0; i < 90; i++) { P.pos.copy(S); P.vel.set(0, 0, 0); P.yaw = Math.atan2(hb.pos.x - P.pos.x, hb.pos.z - P.pos.z) + Math.PI; P.pitch = 0; B.tick(); if (hb.state === 'graze' && hb.eating) back = true; }
      out.push({ hi, D, mode, coat: hb.coat, grazing0, favAt: favAt === null ? null : +favAt.toFixed(2), lifted, back, dist: +dist.toFixed(1), surfaced: !!P.surfaced, y: +S.y.toFixed(1), sy: +hb.pos.y.toFixed(1), trace: favAt === null ? trace : undefined });
    }
    B.bot = false;
    return out;
  });
  for (const r of rows) {
    console.log(JSON.stringify(r));
    const tag = `stallion ${r.hi} at ${r.D} m (${r.mode === 'top' ? 'at the top, level gaze' : 'facing it'})`;
    if (r.err) { L.check(tag + ': set up', false, r.err); continue; }
    L.check(`${tag}: it was grazing, head down`, r.grazing0);
    L.check(`${tag}: favourite within 1.5 s (${r.favAt} s)`, r.favAt !== null && r.favAt <= 1.5, JSON.stringify(r));
    L.check(`${tag}: it lifted its head and looked back`, r.lifted);
    L.check(`${tag}: looked away, it grazes again`, r.back);
  }
  L.summary(h);
};
