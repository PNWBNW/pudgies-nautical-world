// verify1 (exit 1): a grazing stallion becomes the favourite within 1.5 s of being looked at from 8 to 24 m.
// Differences from the builder's fav.js: the herd is left alone until a stallion is grazing on its own (not forced),
// the penguin is put down ONCE and turned toward it ONCE (no teleport per frame: it drifts, the camera eases round as in
// play), timing starts at that turn. Negatives: from 30 m, from 5 m, and looking 1.2 rad away: never the favourite.
// Two in view: the one in the middle of the view wins.
const L = require('../lib.js');
module.exports = async (page, h) => {
  const mobile = process.argv.includes('--mobile');
  if (!mobile) await page.setViewportSize({ width: 844, height: 390 });
  await L.gotoWV(page, h, L.seed5('catch', { grapes: 0 }));
  await L.dive(page, 'snorkel'); await L.setup(page);
  const cases = [
    { D: 8.6, mode: 'under' }, { D: 12, mode: 'under' }, { D: 16, mode: 'under' }, { D: 20, mode: 'under' }, { D: 23.3, mode: 'under' },
    { D: 9, mode: 'top' }, { D: 14, mode: 'top' }, { D: 19, mode: 'top' }, { D: 23, mode: 'top' },
    { D: 15, mode: 'toptilt' }, { D: 22, mode: 'toptilt' },
    { D: 30, mode: 'under', neg: 'too far' }, { D: 5, mode: 'under', neg: 'too near' }, { D: 15, mode: 'under', off: 1.2, neg: 'looking away' },
  ];
  const rows = [];
  if (process.env.TOPSWEEP) { cases.length = 0; for (let k = 0; k < 16; k++) cases.push({ D: 10 + (k % 8) * 1.8, mode: 'top' }); }
  for (let ci = 0; ci < cases.length; ci++) {
    const c = cases[ci];
    let r;
    for (let att = 0; att < 4; att++) {
    r = await page.evaluate(([c, ci]) => {
      const d = window.__dive, P = d.P, B = window.__b, st = B.parts.stallion, V = B.V, W = d.world, SOL = W.solids.withRocks || W.solids;
      st.reroll(900 + ci * 7);
      for (const o of st.wild) o.seen = 0;
      st.fav = null;
      // the penguin far off (out of every band's reach) while the herd goes about its business until one grazes
      const park = () => { P.pos.set(-98, -0.4, -130); P.vel.set(0, 0, 0); P.yaw = 0; P.pitch = 0; P.air = 30; };
      B.bot = true; B.thr = 0;
      let hb = null, T0 = 0;
      for (; T0 < 70 && !hb; T0 += 1 / 30) { park(); B.tick(); hb = st.wild.find((o) => !o.owner && o.state === 'graze' && o.eating && o.t > 1.6) || null; }
      if (!hb) return { err: 'nothing grazed in 70 s' };
      const hi = st.wild.indexOf(hb);
      // a spot D m away in open water (and every other stallion more than 26 m from it, so only this one is in play)
      let S = null;
      for (let k = 0; k < 96 && !S; k++) {
        const a = k / 96 * 6.283, top = c.mode !== 'under';
        let y = top ? -0.35 : Math.min(-1.2, hb.pos.y + 0.6);
        const dy = y - hb.pos.y, rr = Math.sqrt(Math.max(1, c.D * c.D - dy * dy));
        const x = hb.pos.x + Math.sin(a) * rr, z = hb.pos.z + Math.cos(a) * rr;
        if (!top) y = Math.max(y, -W.floorDepth(x, z) + 1.4);
        const dd = Math.hypot(x - hb.pos.x, y - hb.pos.y, z - hb.pos.z);
        if (Math.abs(dd - c.D) > 1.5) continue;
        if (SOL.dist(x, y, z) < 1.8 || -W.floorDepth(x, z) > y - 0.8) continue;
        // no other stallion in the same look (within 0.6 rad of the line to it and 6 to 26 m off)
        const ux = (hb.pos.x - x) / dd, uy = (hb.pos.y - y) / dd, uz = (hb.pos.z - z) / dd;
        if (st.wild.some((o) => { if (o === hb) return false; const ox = o.pos.x - x, oy = o.pos.y - y, oz = o.pos.z - z, od = Math.hypot(ox, oy, oz); return od > 6 && od < 26 && Math.acos(Math.max(-1, Math.min(1, (ox * ux + oy * uy + oz * uz) / od))) < 0.6; })) continue;
        S = new V(x, y, z);
      }
      if (!S) return { err: 'no spot', hi };
      P.pos.copy(S); P.vel.set(0, 0, 0); P.air = 30;
      const turn = () => { P.yaw = Math.atan2(hb.pos.x - P.pos.x, hb.pos.z - P.pos.z) + (c.off || 0); P.pitch = c.mode === 'top' ? 0 : Math.max(-1, Math.min(1, Math.atan2(hb.pos.y - P.pos.y, Math.hypot(hb.pos.x - P.pos.x, hb.pos.z - P.pos.z)))); };
      turn();
      let T = 0, favAt = null, wrong = null, lifted = false, dMin = 1e9, dMax = 0, eatingAtStart = hb.eating;
      for (; T < 3; T += 1 / 30) {
        B.tick();
        const dd = hb.pos.distanceTo(P.pos); dMin = Math.min(dMin, dd); dMax = Math.max(dMax, dd);
        if (!hb.eating && hb.moodName === 'curious' && hb.look) lifted = true;
        if (st.fav && st.fav !== hb && !wrong) wrong = st.wild.indexOf(st.fav);
        if (st.fav === hb && favAt === null) { favAt = T; break; }
      }
      // camera aim at the end, for the record
      const cd = new V(); d.camera.getWorldDirection(cd); const toH = hb.pos.clone().sub(d.camera.position).normalize();
      B.bot = false;
      return { hi, coat: hb.coat, waited: +T0.toFixed(1), eatingAtStart, favAt: favAt === null ? null : +favAt.toFixed(2), wrong, lifted, dMin: +dMin.toFixed(1), dMax: +dMax.toFixed(1), py: +P.pos.y.toFixed(2), surfaced: !!P.surfaced, camAng: +Math.acos(cd.dot(toH)).toFixed(2), below: +(P.pos.y - hb.pos.y).toFixed(1), noseAng: +Math.acos(Math.max(-1, Math.min(1, (hb.pos.x - P.pos.x) * P.fwd.x / hb.pos.distanceTo(P.pos) + (hb.pos.y - P.pos.y) * P.fwd.y / hb.pos.distanceTo(P.pos) + (hb.pos.z - P.pos.z) * P.fwd.z / hb.pos.distanceTo(P.pos)))).toFixed(2) };
    }, [c, ci + att * 1000]);
    if (!r.err) break;
    }
    rows.push(r);
    console.log(JSON.stringify({ ...c, ...r }));
    const tag = `${c.mode} ${c.D} m${c.off ? ' looking ' + c.off + ' rad off' : ''}`;
    if (r.err) { L.check(`${tag}: set up`, false, r.err); continue; }
    if (ci === 6) { await page.screenshot({ path: `${__dirname}/shots/fav-top14${mobile ? '-m' : ''}.png` }); }
    if (c.neg) {
      L.check(`${tag} (${c.neg}): never the favourite in 3 s`, r.favAt === null, JSON.stringify(r));
    } else {
      L.check(`${tag}: was grazing on its own when looked at`, r.eatingAtStart);
      L.check(`${tag}: favourite within 1.5 s (${r.favAt} s; ${r.dMin}-${r.dMax} m)`, r.favAt !== null && r.favAt <= 1.5 && r.dMin >= 8 && r.dMax <= 24.5, JSON.stringify(r));
      L.check(`${tag}: it lifted its head and looked back`, r.lifted);
      L.check(`${tag}: no other stallion was picked`, r.wrong === null);
    }
  }
  // two in view: A in the middle at 18 m, B 0.3 rad off the middle at 11 m: A must be picked
  const two = await page.evaluate(() => {
    const d = window.__dive, P = d.P, B = window.__b, st = B.parts.stallion, V = B.V, W = d.world, SOL = W.solids.withRocks || W.solids;
    st.reroll(4242); st.fav = null; for (const o of st.wild) o.seen = 0;
    B.bot = true; B.thr = 0;
    // find open water for the penguin with open water 11 and 18 m ahead
    for (let k = 0; k < 400; k++) {
      const x = -60 + (k % 20) * 6, z = -60 + Math.floor(k / 20) * 6, yw = (k * 0.7) % 6.283;
      const y = -2.5;
      if (-W.floorDepth(x, z) > y - 2 || SOL.dist(x, y, z) < 2) continue;
      const ax = x + Math.sin(yw) * 18, az = z + Math.cos(yw) * 18, bx = x + Math.sin(yw + 0.3) * 11, bz = z + Math.cos(yw + 0.3) * 11;
      const ay = -W.floorDepth(ax, az) + 1.25, by = -W.floorDepth(bx, bz) + 1.25;
      if (ay > -3 || by > -3 || SOL.dist(ax, ay + 0.5, az) < 1.5 || SOL.dist(bx, by + 0.5, bz) < 1.5) continue;
      const [A, Bh] = st.wild;
      for (const [hh, xx, yy, zz] of [[A, ax, ay, az], [Bh, bx, by, bz]]) { hh.pos.set(xx, yy, zz); hh.tgt.set(xx, yy, zz); hh.vel.set(0, 0, 0); hh.state = 'graze'; hh.t = 60; hh.visible = true; }
      // the rest far away
      for (const o of st.wild.slice(2)) { o.pos.set(x + 200, -5, z + 200); o.tgt.copy(o.pos); o.state = 'graze'; o.t = 60; }
      P.pos.set(x, y, z); P.vel.set(0, 0, 0); P.yaw = yw; P.pitch = Math.atan2(ay - y, 18);
      let T = 0;
      for (; T < 3 && !st.fav; T += 1 / 30) { P.air = 30; B.tick(); }
      B.bot = false;
      return { picked: st.fav === A ? 'A (middle)' : st.fav === Bh ? 'B (off-centre, nearer)' : 'none', T: +T.toFixed(2), dA: +A.pos.distanceTo(P.pos).toFixed(1), dB: +Bh.pos.distanceTo(P.pos).toFixed(1) };
    }
    B.bot = false;
    return { err: 'no spot' };
  });
  console.log(JSON.stringify(two));
  L.check(`two in view: the one in the middle is picked (${two.picked}, ${two.T} s)`, two.picked === 'A (middle)', JSON.stringify(two));
  L.summary(h);
};
