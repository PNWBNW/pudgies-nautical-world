// Verifier (part 7c, verify1): independent scan of every ranch-folk mesh, every 3rd game frame, through a full tour
// of each chapter 3 step. Different from the builder's water.js:
//  - the riders are left to run ~75 s of their loops (every lap, rest stops) while scanned;
//  - every vertex (skin with stroke, flippers, feet, hat, extras) vs the sea floor, inside a solid, and 0.3 m above a
//    solid (standing on a deck, porch, island or the barn's planks);
//  - poses: nobody but a rider is ever in 'sit', a rider is never out of 'sit'; no one ever in any other pose;
//  - each person reached by swimming (the stick) at the surface from 14 m off, TALK pressed with BUBBLE (a real
//    press), the card's speaker is them; while their card is open they stay at the surface (middle within 0.6 m of
//    the waterline);
//  - the player and camera do not move from a talk (compared with a no-talk idle at the same spot);
//  - swimmers hover off the sand while you wait beside them at the sand.
// node harness.js ch3c/part7c/verify1/scan.js [--mobile]     (STEPS=arrive,mend to pick)
const L = require('../../part7/lib.js');
const STEPS = (process.env.STEPS || 'arrive,grapes,catch,tame,rideback,care,mend,derby,done').split(',');
function install() {
  const d = window.__dive, P = d.P, B = window.__b, c3 = window.__ch3, cb = c3.parts.cowboys, w = d.world, V = B.V;
  if (window.__vs) return;
  const fy = (x, z) => -w.floorDepth(x, z);
  const v = new V(), q = new V();
  const wb = c3.C.L.wetBarn, EAVE = -1.9, RIDGE = -0.9;
  // (the barn roof: one solid slab for collisions, drawn as two slopes; under the drawn slopes is the pocket's air)
  const attic = (p) => { if (!wb || p.x < wb.x0 || p.x > wb.x1 || p.z < wb.z0 || p.z > wb.z1 || p.y < EAVE - 0.01) return false; const cz = (wb.z0 + wb.z1) / 2, half = (wb.z1 - wb.z0) / 2 + 0.7; return p.y < RIDGE - (RIDGE - EAVE) * Math.abs(p.z - cz) / half; };
  const waterline = (p) => { const s = w.surfaceAt(p); return s === 0 ? d.topside.waveY(p.x, p.z) : (s ?? 0); };
  const morphPos = (mesh, i, out) => {
    const g = mesh.geometry, a = g.attributes.position; out.fromBufferAttribute(a, i);
    const m = g.morphAttributes.position, inf = mesh.morphTargetInfluences;
    if (m && m.length && inf) for (let k = 0; k < m.length; k++) { out.x += m[k].getX(i) * inf[k]; out.y += m[k].getY(i) * inf[k]; out.z += m[k].getZ(i) * inf[k]; }
    return out.applyMatrix4(mesh.matrixWorld);
  };
  const S = window.__vs = { n: 0, floor: {}, solid: [], onSolid: [], pose: [], surf: {}, surfBad: [], talkBad: [], seenPose: {}, still: {}, last: {}, upCount: {} };
  S.reset = () => { S.riderBelow = {}; S.n = 0; S.floor = {}; S.solid = []; S.onSolid = []; S.pose = []; S.surf = {}; S.surfBad = []; S.talkBad = []; S.seenPose = {}; S.still = {}; S.last = {}; };
  S.scan = () => {
    S.n++;
    const solidNow = (S.n % 3) === 1;
    const step = c3.ch3.s.step, speaker = c3.parts.story.speaker;
    for (const f of cb.list) {
      if (!f.on) continue;
      // poses
      (S.seenPose[f.id] = S.seenPose[f.id] || {})[f.pose] = 1;
      const okPose = f.rider ? f.pose === 'sit' : (f.pose === 'tread' || f.pose === 'twave' || f.pose === 'swim');
      if (!okPose && S.pose.length < 10) S.pose.push([f.id, f.pose, step]);
      f.mesh.updateMatrixWorld(true);
      // the highest the floor gets within 2.5 m of them: only vertices lower than that + 1 m need the exact floor
      let fTop = -1e9; for (let a = 0; a < 9; a++) { const rr = a === 0 ? 0 : 2.5; fTop = Math.max(fTop, fy(f.pos.x + Math.cos(a * 0.785) * rr, f.pos.z + Math.sin(a * 0.785) * rr)); }
      for (const mesh of [f.mesh, f.near]) {
        const a = mesh.geometry.attributes.position, stepI = mesh === f.mesh ? 1 : 2;
        for (let i = 0; i < a.count; i += stepI) {
          morphPos(mesh, i, v);
          const fl = S.floor[f.id];
          if (v.y < fTop + 1 || !fl) {
            const gap = v.y - fy(v.x, v.z);
            if (!fl || gap < fl.d) S.floor[f.id] = { d: +gap.toFixed(3), pose: f.pose, at: [+v.x.toFixed(2), +v.y.toFixed(2), +v.z.toFixed(2)], u: +(f.u ?? 0).toFixed(2) };
          } else if (v.y - fTop < fl.d) S.floor[f.id] = { d: +(v.y - fTop).toFixed(3), pose: f.pose, at: [+v.x.toFixed(2), +v.y.toFixed(2), +v.z.toFixed(2)], u: +(f.u ?? 0).toFixed(2), bound: true };   // (a lower bound: the floor nowhere higher than fTop near them)
          if (solidNow && (i & 3) === 0) {
            if (w.isSolid(v) && !attic(v)) { if (S.solid.length < 12) S.solid.push([f.id, f.pose, step, +v.x.toFixed(2), +v.y.toFixed(2), +v.z.toFixed(2)]); }
            q.set(v.x, v.y - 0.3, v.z);
            if (w.isSolid(q) && !attic(q) && !attic(v)) { if (S.onSolid.length < 12) S.onSolid.push([f.id, f.pose, step, +v.x.toFixed(2), +v.y.toFixed(2), +v.z.toFixed(2)]); }
          }
        }
      }
      // at the surface: anyone treading, any swimmer up, any rider reined in for a talk or parked, anyone talkable
      const r = f.rider;
      const talkable = f.row.near(P) !== null;
      let mid = null;
      if (r) { if (r.park || (speaker === f.id && r.rein > 0.95) || talkable) mid = f.pos.y + (cb.B.sit.probe.top + cb.B.sit.probe.under) * 0.5 * f.h; }
      else if (f.pose !== 'swim' || talkable || speaker === f.id) mid = f.mesh.position.y;
      if (mid !== null) {
        q.set(f.pos.x, mid, f.pos.z);
        const off = Math.abs(mid - waterline(q));
        const s = S.surf[f.id] = S.surf[f.id] || { max: 0, n: 0 }; s.n++; s.max = Math.max(s.max, +off.toFixed(3));
        if (off > 0.6 && r && talkable && !(r.park || speaker === f.id)) { (S.riderBelow = S.riderBelow || {})[f.id] = Math.max(S.riderBelow[f.id] || 0, +off.toFixed(2)); }
        else if (off > 0.6 && S.surfBad.length < 12) S.surfBad.push([f.id, f.pose, step, +mid.toFixed(2), +off.toFixed(2), talkable ? 'talkable' : speaker === f.id ? 'speaking' : 'shown']);
        if (r && speaker === f.id && r.rein > 0.95 && off > 0.6 && S.talkBad.length < 12) S.talkBad.push([f.id, 'rider', +off.toFixed(2)]);
      }
      // a swimmer that is talkable or speaking while still below the top: fail
      if (!r && (talkable || speaker === f.id) && f.pose === 'swim' && f.u < 0.9 && S.talkBad.length < 12) S.talkBad.push([f.id, 'talkable below', +f.u.toFixed(2), +f.mesh.position.y.toFixed(2)]);
      // motion
      const sig = [f.mesh.position.x, f.mesh.position.y, f.mesh.position.z, f.mesh.rotation.x, f.mesh.rotation.y, f.mesh.rotation.z, f.infl ? f.infl[0] : 0, f.infl ? f.infl[1] : 0];
      const l = S.last[f.id];
      if (l && f.mesh.visible) { const st = S.still[f.id] = S.still[f.id] || { same: 0, n: 0 }; st.n++; if (sig.every((x, k) => Math.abs(x - l[k]) < 1e-6)) st.same++; }
      S.last[f.id] = sig;
    }
  };
  // tick n seconds, scanning every 3rd frame; bot stick at thr
  S.run = (secs, thr = 0) => { B.bot = true; B.thr = thr; let k = 0; for (let T = 0; T < secs; T += 1 / 30) { B.tick(); if ((k++ % 6) === 0) S.scan(); } B.bot = false; };
  // swim with the stick to t (aimed as a thumb would), scanning
  S.swim = (t, thr = 1, r = 0.8, maxT = 60) => {
    B.bot = true; B.thr = thr; let T = 0, k = 0;
    while (T < maxT) { const dd = B.aim(t, 0.35); if (dd < r) break; B.tick(); if ((k++ % 6) === 0) S.scan(); T += 1 / 30; }
    B.bot = false; B.thr = 0; return T;
  };
}
module.exports = async (page, h) => {
  const mobile = process.argv.includes('--mobile');
  if (!mobile) await page.setViewportSize({ width: 844, height: 390 });
  let first = true;
  for (const step of STEPS) {
    const late = ['rideback', 'care', 'mend', 'derby', 'done'].includes(step);
    const save = late ? L.seed6(step, { talked: L.TALKED7.slice(), ...(step === 'derby' || step === 'done' ? { mended: 5, talked: [...L.TALKED7, 'rope', 'supper'] } : {}) }, L.STAL('Clover', 'lilac', 1)) : L.seedStep(step, { talked: step === 'arrive' ? [] : ['hello', 'hattie', 'dusty'] });
    if (first) { first = false; await L.gotoWV(page, h, save); } else { await page.evaluate((s) => localStorage.setItem('deep-breath-v1', JSON.stringify(s)), save); await page.reload(); await L.ready(page); await page.waitForTimeout(300); }
    await L.dive(page, 'snorkel');
    await page.waitForFunction(() => window.__ch3 && window.__ch3.parts && window.__ch3.parts.cowboys && window.__ch3.parts.story, null, { timeout: 60000 });
    await page.waitForTimeout(500);
    await L.setup(page);
    await page.evaluate(install);
    // 1. settle, then each non-rider: swim to them at the top, press BUBBLE on TALK
    const tour = await page.evaluate(() => {
      const d = window.__dive, P = d.P, B = window.__b, c3 = window.__ch3, cb = c3.parts.cowboys, st = c3.parts.story, V = B.V, S = window.__vs, w = d.world;
      S.reset(); B.warn = false; B.minAir = 1e9;
      S.run(2); if (st.open) st.hide();
      if (c3.ch3.s.step === 'mend') S.run(3);
      const out = { step: c3.ch3.s.step, ids: [], talk: {}, deep: {}, move: {} };
      const ids = cb.list.filter((f) => f.on && !f.rider).map((f) => f.id);
      out.ids = ids;
      const wb = c3.C.L.wetBarn;
      const breathe = () => { if (P.air < P.airMax * 0.7) { S.swim(new V(P.pos.x, -0.3, P.pos.z), 1, 0.4, 10); S.run(3); } };
      for (const id of ids) {
        const f = cb.folk[id], sx = f.spot.x, sz = f.spot.z, inBarn = f.water < -1;
        if (inBarn) {
          P.pos.set(wb.door.x - 12, -0.4, wb.door.z); P.vel.set(0, 0, 0); S.run(1);
          S.swim(new V(wb.door.x - 4, -0.4, wb.door.z), 1, 1.2, 30); S.run(1.5);
          S.swim(new V(wb.door.x - 1, -3.8, wb.door.z), 1, 0.8, 20);
          S.swim(new V(wb.door.x + 3, -4.4, wb.door.z), 0.8, 0.8, 20);
          S.swim(new V(sx - 3, -2.8, sz), 0.8, 0.6, 20);
        } else {
          // from 14 m off in the most open direction, swim at the top to them
          let bx = sx + 14, bz = sz, bd = -1;
          for (let a = 0; a < 12; a++) { const qx = sx + Math.cos(a * Math.PI / 6) * 14, qz = sz + Math.sin(a * Math.PI / 6) * 14, dq = w.floorDepth(qx, qz); if (dq > bd && !w.isSolid(new V(qx, -0.4, qz))) { bd = dq; bx = qx; bz = qz; } }
          P.pos.set(bx, -0.4, bz); P.vel.set(0, 0, 0); P.yaw = Math.atan2(sx - bx, sz - bz); P.pitch = 0; S.run(1);
          S.swim(new V(sx, -0.4, sz), 1, 3.2, 25); S.swim(new V(sx, -0.4, sz), 0.5, 1.0, 8);
        }
        let T = 0, got = false;
        while (T < 8 && !got) { S.run(0.2); T += 0.2; got = c3.C.act.word === 'TALK' && c3.C.act.best === f.row; }
        const rec = { got, t: +T.toFixed(1), u: +(f.u ?? 1).toFixed(2), pose: f.pose, word: c3.C.act.word, best: c3.C.act.best?.id || null, py: +P.pos.y.toFixed(2) };
        if (got) {
          // baseline drift (no talk) then the talk: the player and camera must move no more than idling does
          const p0 = P.pos.clone(), c0 = d.camera.position.clone(); S.run(1); const idleP = P.pos.distanceTo(p0), idleC = d.camera.position.distanceTo(c0);
          const p1 = P.pos.clone(), c1 = d.camera.position.clone(), q1 = d.camera.quaternion.clone();
          B.press('b');
          rec.speaker = st.speaker; rec.kind = st.kind; rec.open = st.open;
          S.run(1.5);
          rec.dP = +P.pos.distanceTo(p1).toFixed(3); rec.dC = +d.camera.position.distanceTo(c1).toFixed(3); rec.dQ = +(1 - Math.abs(d.camera.quaternion.dot(q1))).toFixed(5);
          rec.idleP = +idleP.toFixed(3); rec.idleC = +idleC.toFixed(3);
          rec.upWhileTalking = +(f.u ?? 1).toFixed(2); rec.poseTalking = f.pose; rec.y = +f.mesh.position.y.toFixed(2);
          let guard = 0; while (st.open && guard++ < 8) st.hide();
          S.run(0.5);
        }
        out.talk[id] = rec;
        breathe();
        // swimmers: wait 3 m off them down by the sand: they must not touch it
        if (f.kind === 'swim') {
          const hx = f.home.x + 3, hz = f.home.z, gy = Math.max(-w.floorDepth(hx, hz) + 0.9, -5);
          if (inBarn) { S.swim(new V(wb.door.x + 3, -4.4, wb.door.z), 0.8, 0.8, 20); S.swim(new V(f.home.x + 2.5, f.home.y - 0.3, f.home.z), 0.6, 0.6, 15); }
          else { P.pos.set(hx, gy, hz); P.vel.set(0, 0, 0); }
          S.run(3);
          out.deep[id] = { u: +f.u.toFixed(2), pose: f.pose, py: +P.pos.y.toFixed(2), y: +f.mesh.position.y.toFixed(2) };
          if (inBarn) { S.swim(new V(wb.door.x + 3, -4.4, wb.door.z), 0.8, 0.8, 20); S.swim(new V(wb.door.x - 2, -3.8, wb.door.z), 1, 0.8, 20); S.swim(new V(wb.door.x - 4, -0.4, wb.door.z), 1, 1, 20); }
          else { P.pos.set(hx, -0.4, hz); P.vel.set(0, 0, 0); }
          S.run(2);
        }
      }
      out.warn = B.warn; out.minAir = +B.minAir.toFixed(1);
      return out;
    });
    // 2. the riders: 75 s of loops scanned (you far off at the spawn), then a talk with each
    const riders = await page.evaluate(() => {
      const d = window.__dive, P = d.P, B = window.__b, c3 = window.__ch3, cb = c3.parts.cowboys, st = c3.parts.story, V = B.V, S = window.__vs;
      const sp = c3.C.L.spawn || { x: -98, z: -130 };
      P.pos.set(sp.x, -0.4, sp.z); P.vel.set(0, 0, 0);
      const s0 = cb.riders.map((r) => r.s);
      S.run(75);
      const out = { laps: cb.riders.map((r, i) => ({ id: r.id, s0: +s0[i].toFixed(1), s: +r.s.toFixed(1), len: +r.len.toFixed(1), park: !!r.park })), talk: {} };
      for (const r of cb.riders) {
        if (r.park) { out.talk[r.id] = { parked: true }; continue; }
        P.pos.set(r.pos.x + 3, -0.4, r.pos.z - 3); P.vel.set(0, 0, 0); S.run(0.15);
        st.talkTo(r.id); S.run(3);
        out.talk[r.id] = { rein: +r.rein.toFixed(2), speaker: st.speaker, y: +r.pos.y.toFixed(2) };
        let g = 0; while (st.open && g++ < 8) st.hide(); S.run(3);
      }
      return out;
    });
    const scan = await page.evaluate(() => { const S = window.__vs; return { riderBelow: S.riderBelow, n: S.n, floor: S.floor, solid: S.solid, onSolid: S.onSolid, pose: S.pose, surf: S.surf, surfBad: S.surfBad, talkBad: S.talkBad, seenPose: S.seenPose, still: S.still }; });
    console.log('STEP', step, JSON.stringify({ tour, riders, scan }));
    const ids = tour.ids;
    const worst = Object.entries(scan.floor).sort((a, b) => a[1].d - b[1].d)[0];
    L.check(`${step}: [${scan.n} scans] no folk vertex within 0.3 m of the sea floor (closest ${worst && worst[0]} ${worst && worst[1].d} m)`, scan.n > 300 && Object.values(scan.floor).every((x) => x.d >= 0.3), JSON.stringify(scan.floor));
    L.check(`${step}: no folk vertex inside a solid`, scan.solid.length === 0, JSON.stringify(scan.solid));
    L.check(`${step}: no folk vertex resting on a solid (within 0.3 m above one)`, scan.onSolid.length === 0, JSON.stringify(scan.onSolid));
    L.check(`${step}: poses: riders only 'sit', everyone else only tread/twave/swim`, scan.pose.length === 0, JSON.stringify(scan.pose) + ' ' + JSON.stringify(scan.seenPose));
    L.check(`${step}: everyone at the top / talkable / speaking / reined in has the middle within 0.6 m of the waterline`, scan.surfBad.length === 0 && scan.talkBad.length === 0, JSON.stringify(scan.surfBad) + JSON.stringify(scan.talkBad) + JSON.stringify(scan.surf));
    L.check(`${step}: a passing rider is talkable (TALK/speech mark) only while at the surface (middle within 0.6 m)`, Object.keys(scan.riderBelow || {}).length === 0, JSON.stringify(scan.riderBelow));
    L.check(`${step}: swum to at the top, TALK (theirs) on BUBBLE for each of ${ids.join(',')}`, ids.length >= 5 && ids.every((id) => tour.talk[id].got), JSON.stringify(tour.talk));
    L.check(`${step}: BUBBLE opens each one's own card`, ids.every((id) => tour.talk[id].speaker === id && tour.talk[id].open), JSON.stringify(Object.fromEntries(ids.map((id) => [id, [tour.talk[id].speaker, tour.talk[id].kind]]))));
    L.check(`${step}: a swimmer stays up (treading) while their card is open`, ids.every((id) => tour.talk[id].poseTalking === 'tread' || tour.talk[id].poseTalking === 'twave'), JSON.stringify(Object.fromEntries(ids.map((id) => [id, [tour.talk[id].upWhileTalking, tour.talk[id].poseTalking]]))));
    L.check(`${step}: talking moves neither you nor the camera beyond idle drift`, ids.every((id) => { const t = tour.talk[id]; return t.dP <= t.idleP + 0.02 && t.dC <= t.idleC + 0.03; }), JSON.stringify(Object.fromEntries(ids.map((id) => [id, [tour.talk[id].dP, tour.talk[id].idleP, tour.talk[id].dC, tour.talk[id].idleC, tour.talk[id].dQ]]))));
    L.check(`${step}: every rider reined in at the surface or parked`, ['sunny', 'rosa', 'abe'].every((id) => riders.talk[id] && (riders.talk[id].parked || (riders.talk[id].rein > 0.95 && riders.talk[id].speaker === id))), JSON.stringify(riders.talk));
    L.check(`${step}: riders actually ran their loops while scanned`, riders.laps.every((l) => l.park || Math.abs(l.s - l.s0) > 1), JSON.stringify(riders.laps));
    L.check(`${step}: every folk out moves between frames (still in < 5% of frames)`, Object.entries(scan.still).every(([id, s]) => s.same / s.n < 0.05), JSON.stringify(scan.still));
    L.check(`${step}: snorkel all the way, no air warning`, !tour.warn, `min air ${tour.minAir}`);
  }
  L.summary(h);
};
module.exports.install = install;
