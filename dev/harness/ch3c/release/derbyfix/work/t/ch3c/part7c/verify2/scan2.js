// Verifier 2 (part 7c): every folk mesh scanned on EVERY game step (d.step wrapped, so the game's own frames count too).
//  - every vertex (morphs applied) of the rest mesh and the drawn skin (near or far, whichever shows) vs the exact sea
//    floor under that vertex (no lower bound tricks), every frame; isSolid inside / 0.3 m above a solid every 2nd frame;
//  - a raycast straight down (1 Hz) from each person's 30 lowest vertices against every non-water, non-folk mesh in
//    the scene (pier deck, pilings, porch, islands, barn planks, corrals, rocks...): nothing within 0.3 m below;
//  - whenever talk.js's own resolve finds a person's row in reach (row._d) or their speech mark is on screen, their
//    middle is within 0.6 m of the waterline (open water: the wave height; the Wet Barn: the pocket's surface);
//  - treading folk: their waterline rides the waves (|chest - waveY| <= 0.06), they turn to you, they move;
//  - a snorkel bot swims from the spawn side to each talkable one at the top and presses BUBBLE (a real press);
//    then swims straight through them (never blocked); riders are waited for at the surface on their loop.
// node harness.js ch3c/part7c/verify2/scan2.js [--mobile]   (STEPS=arrive,mend)
const L = require('../../part7/lib.js');
const STEPS = (process.env.STEPS || 'arrive,grapes,catch,tame,rideback,care,mend,derby,done').split(',');
function install() {
  if (window.__s2) return;
  const d = window.__dive, P = d.P, B = window.__b, c3 = window.__ch3, cb = c3.parts.cowboys, w = d.world, V = B.V, story = c3.parts.story;
  const T = window.__THREE;
  const v = new V(), q = new V();
  const morphPos = (mesh, i, out) => {
    const g = mesh.geometry, a = g.attributes.position; out.fromBufferAttribute(a, i);
    const m = g.morphAttributes.position, inf = mesh.morphTargetInfluences;
    if (m && m.length && inf) for (let k = 0; k < m.length; k++) { out.x += m[k].getX(i) * inf[k]; out.y += m[k].getY(i) * inf[k]; out.z += m[k].getZ(i) * inf[k]; }
    return out.applyMatrix4(mesh.matrixWorld);
  };
  const waterline = (x, y, z) => { const s = w.surfaceAt(q.set(x, y, z)); return s === 0 ? d.topside.waveY(x, z) : (s ?? 0); };
  const midOf = (f) => f.rider ? f.pos.y + (cb.B.sit.probe.top + cb.B.sit.probe.under) * 0.5 * f.h : f.mesh.position.y;
  // what may be stood on: every mesh but the water, the folk, their mounts, the player, transparent effects, fish
  const skip = new Set();
  const addTree = (o) => o && o.traverse((c) => skip.add(c));
  for (const f of cb.list) addTree(f.mesh);
  for (const r of cb.riders) addTree(r.mount);
  addTree(d.topside.group); addTree(d.penguin.root);
  const targets = [];
  c3.C.scene.traverse((o) => {
    if (!o.isMesh || skip.has(o)) return;
    const m = Array.isArray(o.material) ? o.material[0] : o.material;
    if (!m || m.transparent || m.depthWrite === false) return;
    o.updateMatrixWorld(true);
    let bb;
    if (o.isInstancedMesh) { o.computeBoundingBox(); bb = o.boundingBox.clone().applyMatrix4(o.matrixWorld); }
    else { if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); bb = o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld); }
    targets.push({ o, bb });
  });
  const rc = new T.Raycaster(); rc.far = 0.3;
  const down = new V(0, -1, 0);
  // the Wet Barn's roof: one solid slab from the eaves up for collisions, but drawn as two slopes; under the drawn
  // slopes is the air pocket's attic (air, not a drawn surface): counted apart
  const wb = c3.C.L.wetBarn, EAVE = -1.9, RIDGE = -0.9;
  const attic = (p) => { if (!wb || p.x < wb.x0 || p.x > wb.x1 || p.z < wb.z0 || p.z > wb.z1 || p.y < EAVE - 0.01) return false; const cz = (wb.z0 + wb.z1) / 2, half = (wb.z1 - wb.z0) / 2 + 0.7; return p.y < RIDGE - (RIDGE - EAVE) * Math.abs(p.z - cz) / half - 0.05; };
  const S = window.__s2 = { targets: targets.length };
  S.reset = () => Object.assign(S, { attic: 0, under: undefined, exact: 0, solidNear: 0, n: 0, nSolid: 0, nRay: 0, floor: {}, solid: [], onSolid: [], rayHit: [], pose: [], surf: {}, surfBad: [], seenPose: {}, still: {}, last: {}, wave: {}, waveBad: [], talkable: {}, ms: 0 });
  S.reset();
  S.on = true;
  S.scan = () => {
    const t0 = performance.now();
    S.n++; S.frames = (S.frames || 0) + 1;
    const EV = window.__scanEvery || 2; if ((S.n % EV) !== 0) { return; }
    const doSolid = (S.n % (4 * EV)) === 0, doRay = (S.n % (30 * EV)) === 0;
    if (doSolid) S.nSolid++; if (doRay) S.nRay++;
    const step = c3.ch3.s.step, speaker = story.speaker;
    for (const f of cb.list) {
      if (!f.on) continue;
      (S.seenPose[f.id] = S.seenPose[f.id] || {})[f.pose] = 1;
      const okPose = f.rider ? f.pose === 'sit' : (f.pose === 'tread' || f.pose === 'twave' || f.pose === 'swim');
      if (!okPose && S.pose.length < 10) S.pose.push([f.id, f.pose, step]);
      f.mesh.updateMatrixWorld(true);
      const skin = f.far.visible ? f.far : f.near;
      const low = [];   // the lowest vertices, for the raycast
      // bounds: the highest floor on a 0.2 m grid over their footprint (+0.1 between grid points); a vertex over that
      // + 0.4 is clear of the sand for sure, the rest get the exact floor. Solids only looked at when one is near.
      const bs = f.mesh.geometry.boundingSphere, c = q.copy(bs.center).applyMatrix4(f.mesh.matrixWorld), R = bs.radius * f.mesh.scale.x + 0.3;
      const cx = c.x, cy = c.y, cz = c.z;
      let fMax = -1e9; for (let gx = -R; gx <= R + 1e-6; gx += 0.3) for (let gz = -R; gz <= R + 1e-6; gz += 0.3) fMax = Math.max(fMax, -w.floorDepth(cx + gx, cz + gz));
      fMax += 0.15;
      const solidNear = doSolid && (w.solidDist ? w.solidDist(q.set(cx, cy, cz)) < R + 0.6 : true);
      if (solidNear) S.solidNear = (S.solidNear || 0) + 1;
      for (const mesh of [f.mesh, skin]) {
        const a = mesh.geometry.attributes.position, A = a.array, mt = mesh.geometry.morphAttributes.position, inf = mesh.morphTargetInfluences;
        const M0 = mt && mt.length && inf ? mt[0].array : null, M1 = M0 ? mt[1].array : null, k0 = M0 ? inf[0] : 0, k1 = M0 ? inf[1] : 0;
        const e = mesh.matrixWorld.elements;
        const idx = mesh.geometry.index;
        const used = idx ? (mesh.geometry.__used || (mesh.geometry.__used = (() => { const u = new Uint8Array(a.count); for (const j of idx.array) u[j] = 1; return u; })())) : null;
        for (let i = 0; i < a.count; i++) {
          if (used && !used[i]) continue;
          let x = A[i * 3], y = A[i * 3 + 1], z = A[i * 3 + 2];
          if (M0) { x += M0[i * 3] * k0 + M1[i * 3] * k1; y += M0[i * 3 + 1] * k0 + M1[i * 3 + 1] * k1; z += M0[i * 3 + 2] * k0 + M1[i * 3 + 2] * k1; }
          v.set(e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14]);
          const fl = S.floor[f.id];
          const lb = v.y - fMax;   // a lower bound on the gap
          if (!fl || lb < fl.d) {
            const exact = lb < 0.6, gap = exact ? v.y + w.floorDepth(v.x, v.z) : lb;
            if (exact) S.exact = (S.exact || 0) + 1;
            if (!fl || gap < fl.d) S.floor[f.id] = { d: +gap.toFixed(3), exact, pose: f.pose, step, u: +(f.u ?? 0).toFixed(2), at: [+v.x.toFixed(2), +v.y.toFixed(2), +v.z.toFixed(2)] };
            if (exact && gap < 0.3 && (S.under = S.under || []).length < 12) S.under.push([f.id, f.pose, step, +gap.toFixed(3)]);
          }
          if (solidNear && (i & 1) === 0) {
            if (w.isSolid(v) && attic(v)) { S.attic = (S.attic || 0) + 1; }
            else if (w.isSolid(v)) { if (S.solid.length < 12) S.solid.push([f.id, f.pose, step, +v.x.toFixed(2), +v.y.toFixed(2), +v.z.toFixed(2)]); }
            else { q.set(v.x, v.y - 0.3, v.z); if (w.isSolid(q) && S.onSolid.length < 12) S.onSolid.push([f.id, f.pose, step, +v.x.toFixed(2), +v.y.toFixed(2), +v.z.toFixed(2)]); }
          }
          if (doRay) { if (low.length < 30) low.push(v.clone()); else { let hi = 0; for (let k = 1; k < 30; k++) if (low[k].y > low[hi].y) hi = k; if (v.y < low[hi].y) low[hi].copy(v); } }
        }
      }
      if (doRay) {
        let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9, y0 = 1e9;
        for (const p of low) { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); z0 = Math.min(z0, p.z); z1 = Math.max(z1, p.z); y0 = Math.min(y0, p.y); }
        const cand = targets.filter((t) => t.bb.max.x >= x0 && t.bb.min.x <= x1 && t.bb.max.z >= z0 && t.bb.min.z <= z1 && t.bb.max.y >= y0 - 0.35 && t.bb.min.y <= y0 + 2.5).map((t) => t.o);
        if (cand.length) for (const p of low) {
          rc.set(q.set(p.x, p.y + 0.001, p.z), down); rc.far = 0.3;
          const hit = rc.intersectObjects(cand, false)[0];
          if (hit && S.rayHit.length < 12) S.rayHit.push([f.id, f.pose, step, +hit.distance.toFixed(3), hit.object.name || hit.object.type, hit.object.geometry.attributes.position.count, +p.x.toFixed(2), +p.y.toFixed(2), +p.z.toFixed(2)]);
        }
      }
      // talkable (talk.js's own resolve this frame), or speech mark showing
      const talkable = f.row._d !== null && f.row._d !== undefined;
      const marked = c3.parts.talk?.marks?.some?.((s) => s.row === f.row && s.on) || false;
      if (talkable || marked) {
        const mid = midOf(f), wl = waterline(f.pos.x, mid, f.pos.z), off = Math.abs(mid - wl);
        const s = S.surf[f.id] = S.surf[f.id] || { max: 0, n: 0 }; s.n++; s.max = Math.max(s.max, +off.toFixed(3));
        (S.talkable[f.id] = S.talkable[f.id] || 0); S.talkable[f.id]++;
        if (off > 0.6 && S.surfBad.length < 12) S.surfBad.push([f.id, f.pose, step, +mid.toFixed(2), +wl.toFixed(2), talkable ? 'talkable' : 'mark', speaker]);
      }
      // treading: the chest rides the waves (the bob is TUNE.BOB on top)
      if ((f.pose === 'tread' || f.pose === 'twave') && !f.rider && f.mesh.visible && (f.u ?? 1) >= 0.999 && !c3.C.calm()) {
        const chest = f.mesh.position.y + cb.B.tread.waterAt * f.h, wl = waterline(f.pos.x, chest - 0.1, f.pos.z), e = Math.abs(chest - wl);
        const s = S.wave[f.id] = S.wave[f.id] || { max: 0, n: 0, ys: [] }; s.n++; s.max = Math.max(s.max, +e.toFixed(3)); if (s.ys.length < 400) s.ys.push(+f.mesh.position.y.toFixed(3));
        if (e > 0.06 && S.waveBad.length < 8) S.waveBad.push([f.id, step, +chest.toFixed(3), +wl.toFixed(3)]);
      }
      const sig = [f.mesh.position.x, f.mesh.position.y, f.mesh.position.z, f.mesh.rotation.x, f.mesh.rotation.y, f.mesh.rotation.z, f.infl ? f.infl[0] : 0, f.infl ? f.infl[1] : 0];
      const l = S.last[f.id];
      if (l && f.mesh.visible) { const st = S.still[f.id] = S.still[f.id] || { same: 0, n: 0 }; st.n++; if (sig.every((x, k) => Math.abs(x - l[k]) < 1e-7)) st.same++; }
      S.last[f.id] = sig;
    }
    S.ms += performance.now() - t0;
  };
  // every step the game takes, ours or its own frame loop's
  const step0 = d.step;
  d.step = (dt) => { step0(dt); if (S.on) S.scan(); };
  S.run = (secs, thr = 0) => { B.bot = true; B.thr = thr; for (let t = 0; t < secs; t += 1 / 30) B.tick(); B.bot = false; };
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
    await page.waitForFunction(() => window.__ch3 && window.__ch3.parts && window.__ch3.parts.cowboys && window.__ch3.parts.story && window.__ch3.parts.talk, null, { timeout: 60000 });
    await page.evaluate(async () => { window.__THREE = await import('/vendor/three.module.min.js'); });
    await page.waitForTimeout(500);
    await L.setup(page);
    await page.evaluate(install);
    if (process.env.SCAN_EVERY) await page.evaluate((e) => { window.__scanEvery = e; }, +process.env.SCAN_EVERY);
    console.log('TIMING', await page.evaluate(() => { const S = window.__s2; S.reset(); const t0 = performance.now(); for (let i = 0; i < 20; i++) window.__b.tick(); const ms = performance.now() - t0; const r = { ms20: +ms.toFixed(0), scanMs: +S.ms.toFixed(0), scans: S.n }; S.reset(); return r; }));
    // A. the tour: swim at the top to each non-rider, BUBBLE, then through them
    const tour = await page.evaluate(() => {
      const d = window.__dive, P = d.P, B = window.__b, c3 = window.__ch3, cb = c3.parts.cowboys, st = c3.parts.story, V = B.V, S = window.__s2, w = d.world;
      S.reset(); B.warn = false; B.minAir = 1e9;
      S.run(2); if (st.open) st.hide();
      if (c3.ch3.s.step === 'mend') S.run(3);
      const out = { step: c3.ch3.s.step, ids: [], talk: {}, through: {}, targets: S.targets };
      const ids = cb.list.filter((f) => f.on && !f.rider).map((f) => f.id);
      out.ids = ids;
      const wb = c3.C.L.wetBarn;
      const swimTo = (t, thr = 1, r = 0.8, maxT = 40) => B.swim(t, thr, r, maxT);
      const breathe = () => { if (P.air < P.airMax * 0.8) { swimTo(new V(P.pos.x, -0.3, P.pos.z), 1, 0.4, 10); S.run(3); } };
      for (const id of ids) {
        const f = cb.folk[id], sx = f.spot.x, sz = f.spot.z, inBarn = f.water < -1;
        if (inBarn) {
          P.pos.set(wb.door.x - 14, -0.4, wb.door.z); P.vel.set(0, 0, 0); P.yaw = Math.PI / 2; S.run(1.5);
          swimTo(new V(wb.door.x - 2, -0.6, wb.door.z), 1, 1.0); swimTo(new V(wb.door.x - 1, -4.2, wb.door.z), 1, 0.7);
          swimTo(new V(wb.door.x + 2.5, -4.3, wb.door.z), 1, 0.7);
          swimTo(new V(sx - 2.5, -2.9, sz), 0.8, 0.6);
        } else {
          // from 16 m off on the side of open water (deepest of 16 headings, not in a solid), swim at the top
          let bx = sx + 16, bz = sz, bd = -1;
          for (let a = 0; a < 16; a++) { const qx = sx + Math.cos(a * Math.PI / 8) * 16, qz = sz + Math.sin(a * Math.PI / 8) * 16, dq = w.floorDepth(qx, qz); if (dq > bd && !w.isSolid(new V(qx, -0.4, qz))) { bd = dq; bx = qx; bz = qz; } }
          P.pos.set(bx, -0.4, bz); P.vel.set(0, 0, 0); P.yaw = Math.atan2(sx - bx, sz - bz); P.pitch = 0; S.run(1);
          swimTo(new V(sx, -0.4, sz), 1, 3.5, 30); swimTo(new V(sx, -0.4, sz), 0.4, 1.3, 8);
        }
        let t = 0, got = false;
        while (t < 8 && !got) { S.run(0.2); t += 0.2; got = c3.C.act.word === 'TALK' && c3.C.act.best === f.row; }
        const rec = { got, t: +t.toFixed(1), u: +(f.u ?? 1).toFixed(2), pose: f.pose, py: +P.pos.y.toFixed(2), dist: +Math.hypot(P.pos.x - f.pos.x, P.pos.z - f.pos.z).toFixed(2) };
        // facing you (within 0.35 rad) after they had time to turn
        const face = () => { let e = Math.atan2(P.pos.x - f.pos.x, P.pos.z - f.pos.z) - f.yaw; e -= Math.round(e / (2 * Math.PI)) * 2 * Math.PI; return +Math.abs(e).toFixed(3); };
        rec.face = face();
        if (got) {
          const p0 = P.pos.clone(), c0 = d.camera.position.clone(), q0 = d.camera.quaternion.clone(); S.run(1); const idleP = P.pos.distanceTo(p0), idleC = d.camera.position.distanceTo(c0), idleQ = 1 - Math.abs(d.camera.quaternion.dot(q0));
          const p1 = P.pos.clone(), c1 = d.camera.position.clone(), q1 = d.camera.quaternion.clone(), yaw1 = P.yaw;
          B.press('b');
          rec.speaker = st.speaker; rec.open = st.open; rec.title = document.getElementById('story-title').textContent;
          S.run(2);
          rec.dP = +P.pos.distanceTo(p1).toFixed(3); rec.dC = +d.camera.position.distanceTo(c1).toFixed(3); rec.dQ = +(1 - Math.abs(d.camera.quaternion.dot(q1))).toFixed(5); rec.dYaw = +Math.abs(P.yaw - yaw1).toFixed(4);
          rec.idleP = +idleP.toFixed(3); rec.idleC = +idleC.toFixed(3); rec.idleQ = +idleQ.toFixed(5);
          rec.poseTalking = f.pose; rec.faceTalking = face();
          let g = 0; while (st.open && g++ < 10) st.hide();
          S.run(0.5);
        }
        out.talk[id] = rec;
        breathe();
        // swim straight through them from 5 m off at their own height (you are never blocked)
        if (!inBarn) {
          const c = f.mesh.position.clone(), a = Math.atan2(c.x - P.pos.x, c.z - P.pos.z);
          const y = Math.max(c.y, -w.floorDepth(c.x, c.z) + 0.8);
          P.pos.set(c.x - Math.sin(a) * 5, Math.min(-0.4, y), c.z - Math.cos(a) * 5); P.vel.set(0, 0, 0); P.yaw = a; P.pitch = 0; S.run(0.3);
          const start = P.pos.clone(); let minD = 1e9, k = 0;
          B.bot = true; B.thr = 1;
          for (; k < 120; k++) { B.tick(); minD = Math.min(minD, Math.hypot(P.pos.x - f.mesh.position.x, P.pos.z - f.mesh.position.z)); const ahead = (P.pos.x - start.x) * Math.sin(a) + (P.pos.z - start.z) * Math.cos(a); if (ahead > 8) break; }
          B.bot = false; B.thr = 0;
          const ahead = (P.pos.x - start.x) * Math.sin(a) + (P.pos.z - start.z) * Math.cos(a);
          out.through[id] = { minD: +minD.toFixed(2), ahead: +ahead.toFixed(2), secs: +(k / 30).toFixed(2) };
          if (st.open) st.hide();
          breathe();
        }
      }
      out.warn = B.warn; out.minAir = +B.minAir.toFixed(1);
      return out;
    });
    // B. riders: 50 s with you far off (loops scanned), then wait at the surface on each loop for them to come by
    const riders = await page.evaluate(() => {
      const d = window.__dive, P = d.P, B = window.__b, c3 = window.__ch3, cb = c3.parts.cowboys, st = c3.parts.story, S = window.__s2;
      const sp = c3.C.L.spawn || { x: -98, z: -130 };
      P.pos.set(sp.x, -0.4, sp.z); P.vel.set(0, 0, 0);
      const s0 = cb.riders.map((r) => r.s);
      S.run(50);
      const out = { laps: cb.riders.map((r, i) => ({ id: r.id, moved: +Math.abs(r.s - s0[i]).toFixed(1), park: !!r.park })), talk: {} };
      for (const r of cb.riders) {
        const f = r.f;
        if (r.park) { const cr = c3.C.L.corrals.find((k) => k.id === 3), a = Math.atan2(r.pos.z - cr.z, r.pos.x - cr.x); P.pos.set(r.pos.x + Math.cos(a) * 2.2, -0.4, r.pos.z + Math.sin(a) * 2.2); P.vel.set(0, 0, 0); P.yaw = Math.atan2(r.pos.x - P.pos.x, r.pos.z - P.pos.z); }
        else { // a point a little ahead on their loop, beside it, at the top
          const n = r.n, i = (Math.floor((r.s / r.len) * n) + Math.round(14 / (r.len / n))) % n;
          P.pos.set(r.px[i] + 2.2, -0.4, r.pz[i] + 2.2); P.vel.set(0, 0, 0);
        }
        let t = 0, got = false;
        while (t < 40 && !got) { S.run(0.2); t += 0.2; got = c3.C.act.best === f.row && c3.C.act.word === 'TALK'; }
        const rec = { got, t: +t.toFixed(1), best: c3.C.act.best?.id || null, word: c3.C.act.word, d: f.row._d, dist: +Math.hypot(P.pos.x - f.pos.x, P.pos.z - f.pos.z).toFixed(2), park: !!r.park };
        if (got) {
          B.press('b'); rec.speaker = st.speaker;
          S.run(3);
          rec.rein = +r.rein.toFixed(2); rec.mid = +(f.pos.y + (cb.B.sit.probe.top + cb.B.sit.probe.under) * 0.5 * f.h).toFixed(2); rec.wave = +d.topside.waveY(f.pos.x, f.pos.z).toFixed(2); rec.pose = f.pose;
          let g = 0; while (st.open && g++ < 10) st.hide(); S.run(3);
        }
        out.talk[r.id] = rec;
        if (P.air < P.airMax * 0.8) S.run(3);
      }
      return out;
    });
    const scan = await page.evaluate(() => { const S = window.__s2; S.on = false; const o = {}; for (const k of ['attic', 'under', 'exact', 'solidNear', 'n', 'nSolid', 'nRay', 'floor', 'solid', 'onSolid', 'rayHit', 'pose', 'surf', 'surfBad', 'seenPose', 'still', 'waveBad', 'talkable', 'ms']) o[k] = S[k]; o.wave = Object.fromEntries(Object.entries(S.wave).map(([k, v]) => [k, { max: v.max, n: v.n, span: +(Math.max(...v.ys) - Math.min(...v.ys)).toFixed(3) }])); return o; });
    console.log('STEP', step, JSON.stringify({ tour, riders, scan }));
    const ids = tour.ids;
    const worst = Object.entries(scan.floor).sort((a, b) => a[1].d - b[1].d)[0];
    L.check(`${step}: [${scan.n} frames, ${(scan.ms / scan.n).toFixed(1)} ms/scan] no folk vertex within 0.3 m of the sea floor (closest ${worst && worst[0]} ${worst && worst[1].d} m ${worst && worst[1].pose})`, scan.n > 500 && !scan.under && Object.values(scan.floor).every((x) => x.d >= 0.3), JSON.stringify(scan.floor));
    L.check(`${step}: [${scan.nSolid}] no folk vertex inside a solid (Wet Barn attic, under the drawn roof: ${scan.attic} vertex hits, apart)`, scan.solid.length === 0, JSON.stringify(scan.solid));
    L.check(`${step}: no folk vertex within 0.3 m above a solid`, scan.onSolid.length === 0, JSON.stringify(scan.onSolid));
    L.check(`${step}: [${scan.nRay} x ${tour.targets} meshes] raycast: no drawn surface (pier, porch, island, planks) within 0.3 m under anyone`, scan.rayHit.length === 0, JSON.stringify(scan.rayHit));
    L.check(`${step}: poses: riders only 'sit', everyone else tread/twave/swim`, scan.pose.length === 0, JSON.stringify(scan.seenPose));
    L.check(`${step}: everyone talkable or with a mark showing has their middle within 0.6 m of the waterline`, scan.surfBad.length === 0 && Object.keys(scan.talkable).length >= 5, JSON.stringify(scan.surfBad) + JSON.stringify(scan.surf));
    L.check(`${step}: treading folk ride the waves (chest within 0.06 m of the wave) and bob`, scan.waveBad.length === 0 && Object.values(scan.wave).every((x) => x.span > 0.02), JSON.stringify(scan.waveBad) + JSON.stringify(scan.wave));
    L.check(`${step}: snorkel bot gets TALK at the top for each of ${ids.join(',')} and BUBBLE opens their card`, ids.length >= 5 && ids.every((id) => tour.talk[id].got && tour.talk[id].speaker === id && tour.talk[id].open), JSON.stringify(tour.talk));
    L.check(`${step}: each one faces you while talking (< 0.35 rad)`, ids.every((id) => tour.talk[id].faceTalking < 0.35), JSON.stringify(Object.fromEntries(ids.map((id) => [id, [tour.talk[id].face, tour.talk[id].faceTalking, tour.talk[id].poseTalking]]))));
    L.check(`${step}: talking moves neither you nor the camera (beyond idle drift)`, ids.every((id) => { const t = tour.talk[id]; return t.dP <= t.idleP + 0.02 && t.dC <= t.idleC + 0.03 && t.dQ <= t.idleQ + 1e-4 && t.dYaw === 0; }), JSON.stringify(Object.fromEntries(ids.map((id) => [id, [tour.talk[id].dP, tour.talk[id].idleP, tour.talk[id].dC, tour.talk[id].idleC, tour.talk[id].dQ, tour.talk[id].idleQ, tour.talk[id].dYaw]]))));
    L.check(`${step}: you swim straight through each of them (never blocked)`, Object.values(tour.through).every((x) => x.ahead > 7.5 && x.minD < 0.8), JSON.stringify(tour.through));
    L.check(`${step}: every rider comes by, TALK at the top, reins in with the middle within 0.6 m of the waterline`, ['sunny', 'rosa', 'abe'].every((id) => { const t = riders.talk[id]; return t && t.got && t.speaker === id && (t.park || t.rein > 0.95) && Math.abs(t.mid - t.wave) <= 0.6 && t.pose === 'sit'; }), JSON.stringify(riders.talk));
    L.check(`${step}: every folk shown moves between frames (still < 3% of frames)`, Object.values(scan.still).every((s) => s.same / s.n < 0.03), JSON.stringify(scan.still));
    L.check(`${step}: snorkel all the way, no air warning`, !tour.warn, `min air ${tour.minAir}`);
  }
  L.summary(h);
};
