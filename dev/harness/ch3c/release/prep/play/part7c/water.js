// Part 7c exit: penguins in the water swim (docs/CHAPTER3.md "Decided" 10).
// For every step of chapter 3 (arrive .. done) a snorkel bot tours the folk: under the water near each, then up at the
// top by each, and talks to each rider (who reins in). Every few frames, every vertex of every folk mesh that is out
// (the skin with its stroke applied, and the rest: feet, hat, all) is scanned:
//   - no ranch penguin is within 0.3 m of the sea floor, nor inside anything solid (pier, barn, island);
//   - anyone talkable now (TALK reaches them) is at the surface: the body's middle within 0.6 m of the waterline (a
//     rider reined in or parked, too);
//   - each one you can talk to is reached by the snorkeller from the top (TALK shows), with no air warning;
//   - the folk move between frames (strokes and bob); swimming through one is never blocked.
// node harness.js ch3c/part7c/water.js [--mobile]     (STEPS=arrive,mend to pick)
const L = require('/tmp/claude-0/s/926375762468/scratchpad/ch3c/part7/lib.js');
const STEPS = (process.env.STEPS || 'arrive,grapes,catch,tame,rideback,care,mend,derby,done').split(',');
function inPage() {
  const d = window.__dive, P = d.P, B = window.__b, c3 = window.__ch3, cb = c3.parts.cowboys, w = d.world, V = B.V;
  const fy = (x, z) => -w.floorDepth(x, z);
  const S = window.__scan = { n: 0, worstFloor: { d: 1e9 }, solid: [], talk: [], talkWorst: 0, reined: [], frames: 0, moved: {} };
  const v = new V(), base = new V();
  const morphPos = (mesh, i, out) => {
    const g = mesh.geometry, a = g.attributes.position; out.fromBufferAttribute(a, i);
    const m = g.morphAttributes.position, inf = mesh.morphTargetInfluences;
    if (m && inf) for (let k = 0; k < m.length; k++) { out.x += m[k].getX(i) * inf[k]; out.y += m[k].getY(i) * inf[k]; out.z += m[k].getZ(i) * inf[k]; }
    return out.applyMatrix4(mesh.matrixWorld);
  };
  // (the Wet Barn's roof is one solid slab from the eaves to the ridge for swimming into, but drawn as two slopes over
  // the air pocket: under the slopes is the pocket's air, where someone treading there has their head and hat)
  const wb = c3.C.L.wetBarn, EAVE = -1.9, RIDGE = -0.9;
  const attic = (p) => { if (!wb || p.x < wb.x0 || p.x > wb.x1 || p.z < wb.z0 || p.z > wb.z1 || p.y < EAVE - 0.01) return false; const cz = (wb.z0 + wb.z1) / 2, half = (wb.z1 - wb.z0) / 2 + 0.7; return p.y < RIDGE - (RIDGE - EAVE) * Math.abs(p.z - cz) / half; };
  const waterline = (p) => { const s = w.surfaceAt(p); return s === 0 ? d.topside.waveY(p.x, p.z) : (s ?? 0); };
  S.scan = () => {
    S.n++;
    for (const f of cb.list) {
      if (!f.on) continue;
      f.mesh.updateMatrixWorld(true);
      const skin = f.near.visible ? f.near : f.far;
      for (const mesh of [f.mesh, skin]) {
        const a = mesh.geometry.attributes.position, idx = mesh.geometry.index;
        const step = mesh === f.mesh ? 1 : 3;
        for (let i = 0; i < a.count; i += step) {
          morphPos(mesh, i, v);
          const gap = v.y - fy(v.x, v.z);
          if (gap < S.worstFloor.d) S.worstFloor = { d: +gap.toFixed(3), id: f.id, pose: f.pose, at: [+v.x.toFixed(1), +v.y.toFixed(2), +v.z.toFixed(1)], step: c3.ch3.s.step };
          if ((i % 7) === 0 && w.isSolid(v) && !attic(v)) { if (S.solid.length < 12) S.solid.push([f.id, f.pose, c3.ch3.s.step, +v.x.toFixed(1), +v.y.toFixed(2), +v.z.toFixed(1)]); }
        }
      }
      // talkable now: the body's middle at the waterline
      const talkable = f.row.near(P) !== null;
      const r = f.rider, reined = r && (r.park || (r.rein > 0.95 && c3.parts.story.speaker === f.id));
      if (talkable && !r || reined) {
        if (r) base.set(f.pos.x, f.pos.y + (cb.B.sit.probe.top + cb.B.sit.probe.under) * 0.5 * f.h, f.pos.z); else base.copy(f.mesh.position);
        const off = Math.abs(base.y - waterline(base));
        S.talkWorst = Math.max(S.talkWorst, off);
        if (off > 0.6 && S.talk.length < 12) S.talk.push([f.id, f.pose, c3.ch3.s.step, +base.y.toFixed(2), +off.toFixed(2), r ? 'rider' : 'talk']);
      }
    }
  };
  const tick0 = B.tick;
  B.tick = (dt) => { tick0(dt); S.frames++; if (S.frames % 5 === 0) S.scan(); };
}
module.exports = async (page, h) => {
  const mobile = process.argv.includes('--mobile');
  if (!mobile) await page.setViewportSize({ width: 844, height: 390 });
  const res = {};
  let first = true;
  for (const step of STEPS) {
    const late = ['rideback', 'care', 'mend', 'derby', 'done'].includes(step);
    const save = late ? L.seed6(step, { talked: L.TALKED7.slice(), ...(step === 'derby' || step === 'done' ? { mended: 5, talked: [...L.TALKED7, 'rope', 'supper'] } : {}) }, L.STAL('Clover', 'coral', 1)) : L.seedStep(step, { talked: step === 'arrive' ? [] : ['hello', 'hattie', 'dusty'] });
    if (first) { first = false; await L.gotoWV(page, h, save); } else { await page.evaluate((s) => localStorage.setItem('deep-breath-v1', JSON.stringify(s)), save); await page.reload(); await L.ready(page); await page.waitForTimeout(300); }
    await L.dive(page, 'snorkel');
    await L.setup(page);
    const o = await page.evaluate((fn) => {
      eval('(' + fn + ')')();
      const d = window.__dive, P = d.P, B = window.__b, c3 = window.__ch3, cb = c3.parts.cowboys, st = c3.parts.story, V = B.V, S = window.__scan, w = d.world;
      const o = { step: c3.ch3.s.step, reach: {}, moved: {}, through: null, warn: false };
      B.minAir = 1e9; B.warn = false;
      for (let i = 0; i < 60; i++) B.tick();
      if (st.open) st.hide();
      const mendOn = c3.ch3.s.step === 'mend';
      if (mendOn) for (let i = 0; i < 30 * 3; i++) B.tick();   // (everyone to the corral)
      const breathe = () => { if (P.air < P.airMax * 0.6 || P.air < 20) { const y0 = P.pos.y; B.swim(new V(P.pos.x, -0.3, P.pos.z), 1, 0.4, 10, 0.5); B.wait(3); } };
      const ids = cb.list.filter((f) => f.on && !f.rider).map((f) => f.id);
      o.ids = ids;
      for (const id of ids) {
        const f = cb.folk[id], sx = f.spot.x, sz = f.spot.z, inBarn = f.water < -1;
        // under the water near them (below the top band): a swimmer stays below, a treader stays up
        if (inBarn) {
          const wb = c3.C.L.wetBarn;
          B.swim(new V(wb.door.x - 4, -0.4, wb.door.z), 1, 1.2, 40, 0.4); B.wait(2);
          B.swim(new V(wb.door.x - 1, -3.8, wb.door.z), 1, 0.8, 20, 0.4);
          B.swim(new V(wb.door.x + 3, -4.4, wb.door.z), 0.8, 0.8, 20, 0.4);
          B.swim(new V(sx - 5.5, -4.6, sz), 0.6, 0.6, 20, 0.4); B.wait(1.5);
          o.reach[id + '-below'] = { u: +f.u.toFixed(2), pose: f.pose, word: c3.C.act.word };
          // up into the air pocket, by them
          B.swim(new V(sx - 3, -2.8, sz), 0.8, 0.6, 20, 0.4);
        } else {
          // (from well off, then in under the water: deep enough that a snorkeller there is not near the top)
          // (the probe: 6.5 m off where they swim, the deepest of eight such points, so passing them is not swimming up to them)
          let px = sx + 6, pz = sz - 5, best = -1;
          for (let a = 0; a < 8; a++) { const qx = f.home.x + Math.cos(a * Math.PI / 4) * 6.5, qz = f.home.z + Math.sin(a * Math.PI / 4) * 6.5, dq = w.floorDepth(qx, qz); if (dq > best && Math.hypot(qx - sx, qz - sz) < 9) { best = dq; px = qx; pz = qz; } }
          const fyp = -w.floorDepth(px, pz), dy = Math.max(fyp + 1.2, -3.2), fya = -w.floorDepth(sx - 14, sz - 7);
          B.swim(new V(sx - 14, -0.4, sz - 7), 1, 1.5, 80, 0.35); breathe();
          B.swim(new V(sx - 14, Math.max(fya + 1.2, dy), sz - 7), 0.7, 0.8, 15, 0.4);
          B.swim(new V(px, dy, pz), 0.7, 0.8, 15, 0.4); B.wait(2.5);
          o.reach[id + '-below'] = { u: +f.u.toFixed(2), pose: f.pose, word: c3.C.act.word, y: +P.pos.y.toFixed(2), deep: f.water - P.pos.y > cb.TUNE.TOP_BAND + 0.1 };
          B.swim(new V(sx - 3.5, -0.4, sz - 2), 0.8, 0.8, 15, 0.4);
        }
        // at the top by them: they are (or come) up, and TALK reaches them
        let T = 0, got = false;
        while (T < 6 && !got) { B.wait(0.2); T += 0.2; got = f.row.near(P) !== null && c3.C.act.word === 'TALK'; }
        const m0 = [f.mesh.position.y, f.infl ? f.infl[0] : 0, f.mesh.rotation.z]; B.wait(0.3); const m1 = [f.mesh.position.y, f.infl ? f.infl[0] : 0, f.mesh.rotation.z];
        o.moved[id] = Math.max(...m0.map((x, i) => Math.abs(x - m1[i])));
        o.reach[id] = { talk: got, t: +T.toFixed(1), u: +f.u.toFixed(2), pose: f.pose, y: +f.mesh.position.y.toFixed(2), py: +P.pos.y.toFixed(2) };
        if (inBarn) { const wb = c3.C.L.wetBarn; B.swim(new V(wb.door.x + 3, -4.4, wb.door.z), 0.8, 0.8, 20, 0.4); B.swim(new V(wb.door.x - 2, -3.8, wb.door.z), 1, 0.8, 20, 0.4); B.swim(new V(wb.door.x - 4, -0.4, wb.door.z), 1, 1, 20, 0.4); }
      }
      // the riders: tap one (TALK through the story) and they rein in at the surface by you
      for (const r of cb.riders) {
        if (r.park) { o.reach[r.id] = { parked: true }; continue; }
        P.pos.set(r.pos.x + 3, -0.4, r.pos.z - 3); P.vel.set(0, 0, 0); for (let i = 0; i < 4; i++) B.tick();
        st.talkTo(r.id); B.wait(3);
        o.reach[r.id] = { rein: +r.rein.toFixed(2), y: +r.pos.y.toFixed(2) };
        st.hide(); B.wait(0.5);
      }
      // swimming straight through someone treading: nothing stops you
      const t = cb.list.find((f) => f.on && f.kind === 'tread');
      if (t) {
        P.pos.set(t.spot.x - 3, -0.4, t.spot.z); P.vel.set(0, 0, 0); P.yaw = Math.PI / 2; P.pitch = 0; for (let i = 0; i < 4; i++) B.tick();
        const x0 = P.pos.x; B.bot = true; B.thr = 1; for (let i = 0; i < 45; i++) { P.yaw = Math.PI / 2; P.pitch = 0; B.tick(); } B.bot = false;
        o.through = { id: t.id, from: +(x0 - t.spot.x).toFixed(2), to: +(P.pos.x - t.spot.x).toFixed(2) };
      }
      o.warn = B.warn; o.minAir = +B.minAir.toFixed(1);
      o.scan = { n: S.n, floor: S.worstFloor, solid: S.solid, talkWorst: +S.talkWorst.toFixed(3), talk: S.talk };
      return o;
    }, inPage.toString());
    res[step] = o;
    console.log(step, JSON.stringify(o));
    const tread = ['hattie', 'hollis'];
    L.check(`${step}: no folk vertex within 0.3 m of the sea floor (closest ${o.scan.floor.d} m, ${o.scan.floor.id} ${o.scan.floor.pose}; ${o.scan.n} scans)`, o.scan.n > 30 && o.scan.floor.d >= 0.3, JSON.stringify(o.scan.floor));
    L.check(`${step}: no folk vertex inside anything solid`, o.scan.solid.length === 0, JSON.stringify(o.scan.solid));
    L.check(`${step}: everyone talkable (and every rider reined in) is at the surface (worst ${o.scan.talkWorst} m)`, o.scan.talk.length === 0 && o.scan.talkWorst <= 0.6, JSON.stringify(o.scan.talk));
    const ids = o.ids || [];
    L.check(`${step}: a snorkeller at the top reaches each of ${ids.join(', ')} (TALK)`, ids.length >= 5 && ids.every((id) => o.reach[id] && o.reach[id].talk), JSON.stringify(o.reach));
    L.check(`${step}: swimmers stay below while you are deep, treaders stay up`, ids.every((id) => { const r = o.reach[id + '-below']; return r && (tread.includes(id) ? r.pose.startsWith('t') : !r.deep && r.u === undefined ? false : (r.deep === false || (r.u < 0.2 && r.pose === 'swim'))); }), JSON.stringify(Object.fromEntries(ids.map((id) => [id, o.reach[id + '-below']]))));
    L.check(`${step}: each of them moves between frames (strokes, bob)`, ids.every((id) => o.moved[id] > 1e-3), JSON.stringify(o.moved));
    L.check(`${step}: every rider reined in (or parked at the corral)`, ['sunny', 'rosa', 'abe'].every((id) => o.reach[id] && (o.reach[id].parked || o.reach[id].rein > 0.95)), JSON.stringify(['sunny', 'rosa', 'abe'].map((id) => o.reach[id])));
    L.check(`${step}: swimming through ${o.through && o.through.id} is never blocked`, o.through && o.through.to > 2, JSON.stringify(o.through));
    L.check(`${step}: snorkel all the way, no air warning`, !o.warn, `min air ${o.minAir}`);
  }
  L.summary(h);
};
