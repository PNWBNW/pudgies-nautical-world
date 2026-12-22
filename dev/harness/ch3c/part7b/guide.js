// part 7b (6): on mending day a snorkeller leaving the Wet Barn can see the way to corral #3, and a swim by what is in
// sight gets there without sticking on the barn or Marlow Island.
//  A. Seen on screen (the canvas alone, with the guide shown against the same frame with it hidden, game held still):
//     the first lantern float from the barn door, at the top and 2 m down; the beacon over corral #3 from the top by
//     the barn (~100 m off) and from the first float.
//  B. A bot that steers only by what it can see: each frame it takes the cues (the floats' lamps, above and below the
//     water, and the beacon) that are on screen, in front, not lost in the fog (the scene's own fog, as the glows thin
//     it), on its side of the surface and not behind rock or the floor (a march through the solids), and swims to the
//     nearest one it hasn't reached yet (it remembers the floats it has swum up to); seeing none, it turns on the spot
//     to look round. Stick only (thrust, and the view turned as a thumb would, at most 2.5 rad/s). From four starts by
//     the door. It must reach corral #3 (inside its ring + 1.5 m) on the snorkel, never stuck (8 s with under 1.5 m
//     made good), no air warning, within 150 s.
//  C. The guide is there only on mending day (not at 'tame' or 'derby') and goes once the five pieces are set.
const L = require('./lib.js');
module.exports = async (page, h) => {
  const mobile = process.argv.includes('--mobile');
  if (!mobile) await page.setViewportSize({ width: 844, height: 390 });
  const sfx = mobile ? '-m' : '';
  await L.gotoWV(page, h, L.seed7());
  await L.dive(page, 'snorkel'); await L.setup(page);
  const G = await page.evaluate(() => { const c = window.__ch3, m = c.parts.mend; c.parts.story.hide?.(); const cr = c.C.L.corrals.find((k) => k.id === 3); return { door: c.C.L.wetBarn.door, route: m.route, cr: { x: cr.x, z: cr.z, r: cr.r } }; });
  // ---------- A: on screen ----------
  const seen = async (name, x, y, z, tx, tz, only = null) => {
    await page.evaluate(([x, y, z, tx, tz]) => { const d = window.__dive, P = d.P, B = window.__b; B.bot = true; B.thr = 0; for (let i = 0; i < 40; i++) { P.pos.set(x, y, z); P.vel.set(0, 0, 0); P.air = 30; P.yaw = Math.atan2(tx - x, tz - z); P.pitch = 0; B.tick(); } B.bot = false; }, [x, y, z, tx, tz]);
    await page.evaluate((o) => { window.__only = o; }, only);
    await L.freeze(page);
    const on = await L.canvasShot(page);
    await page.evaluate(() => { const m = window.__ch3.parts.mend.meshes; window.__gv = [m.floats.visible, m.lamps.visible, m.beacon.visible]; m.beacon.visible = false; if (!window.__only) m.floats.visible = m.lamps.visible = false; });
    const off = await L.canvasShot(page);
    await page.evaluate(() => { const m = window.__ch3.parts.mend.meshes; [m.floats.visible, m.lamps.visible, m.beacon.visible] = window.__gv; });
    await L.redraw(page);
    await page.screenshot({ path: `${__dirname}/shots/guide-${name}${sfx}.png` });
    await L.thaw(page);
    const dd = await L.masked(page, on, off, 12, [on]);
    const dist = only === 'beacon' ? Math.hypot(G.cr.x - x, G.cr.z - z) : Math.hypot(F0.x - x, F0.z - z);
    return { n: dd.n, mean: dd.means[0], dist: +dist.toFixed(0) };
  };
  const D = G.door, F0 = G.route[0];
  // (the view turned a little off the float, 0.2 rad, so the diver in the middle of the screen isn't in front of it)
  const offF = (x, z, a) => { const yw = Math.atan2(F0.x - x, F0.z - z) + a; return [x + Math.sin(yw) * 20, z + Math.cos(yw) * 20]; };
  const a1 = await seen('door-top', D.x - 3, -0.45, D.z - 1.5, ...offF(D.x - 3, D.z - 1.5, 0.2));
  const a2 = await seen('door-2m', D.x - 1.5, -2, D.z, ...offF(D.x - 1.5, D.z, 0.2));
  // (the beacon alone; the view turned 0.3 rad off it, as a child scanning the horizon, so the diver isn't in front of it)
  const off3 = (x, z, a) => { const yw = Math.atan2(G.cr.x - x, G.cr.z - z) + a; return [x + Math.sin(yw) * 50, z + Math.cos(yw) * 50]; };
  const a3 = await seen('barn-top-beacon', D.x - 4, -0.45, D.z - 6, ...off3(D.x - 4, D.z - 6, 0.3), 'beacon');
  const a4 = await seen('float1-beacon', F0.x, -0.45, F0.z + 1, ...off3(F0.x, F0.z + 1, -0.3), 'beacon');
  console.log(JSON.stringify({ a1, a2, a3, a4 }));
  L.check(`from the barn door at the top, the first float shows (${a1.n} px, ${a1.dist} m)`, a1.n >= 40);
  L.check(`from the barn door 2 m down, the first float's lamp shows (${a2.n} px)`, a2.n >= 15);
  L.check(`from the top by the barn, the beacon over corral #3 shows (${a3.n} px, ${a3.dist} m off, mean ${a3.mean})`, a3.n >= 80 && a3.dist > 95);
  L.check(`from the first float, the beacon shows (${a4.n} px, ${a4.dist} m off, mean ${a4.mean})`, a4.n >= 80);
  // ---------- B: the bot ----------
  const starts = [
    { name: 'out of the door, 3.6 m down, facing out', x: D.x - 1.2, y: -3.6, z: D.z, yaw: -Math.PI / 2 },
    { name: 'at the top by the door, facing out', x: D.x - 3, y: -0.45, z: D.z - 1.5, yaw: -Math.PI / 2 },
    { name: 'out of the door, facing the corral (the barn in the way)', x: D.x - 1.2, y: -3.6, z: D.z, yaw: Math.atan2(G.cr.x - D.x, G.cr.z - D.z) },
    { name: 'from the stall, out through the door', stall: true },
  ];
  for (const s0 of starts) {
    await L.gotoWV(page, h, L.seed7());
    await L.dive(page, 'snorkel'); await L.setup(page);
    const r = await page.evaluate((s0) => {
      const d = window.__dive, P = d.P, B = window.__b, c = window.__ch3, m = c.parts.mend, C = c.C, cam = d.camera, V = B.V, W = d.world, SOL = W.solids.withRocks || W.solids;
      const cr = C.L.corrals.find((k) => k.id === 3), wb = C.L.wetBarn;
      c.parts.story.hide?.();
      if (s0.stall) {
        for (let i = 0; i < 20; i++) { P.pos.copy(c.parts.care.jobPoint); P.vel.set(0, 0, 0); B.tick(); }
        c.parts.story.hide?.();
        B.swim(new V(wb.door.x + 3, -3.6, wb.door.z), 1, 1, 20, 0.45);
        B.swim(new V(wb.door.x - 1.2, -3.6, wb.door.z), 1, 1, 20, 0.45);
      } else for (let i = 0; i < 15; i++) { P.pos.set(s0.x, s0.y, s0.z); P.vel.set(0, 0, 0); P.yaw = s0.yaw; P.pitch = 0; P.air = 30; B.tick(); }
      B.warn = false; B.floats = 0; B.minAir = 1e9;
      const pt = new V(), pv = new V(), pc = new V(), reached = new Set(), seq = [];
      const fogK = (dist) => { const f = d.scene.fog; const den = f && f.isFogExp2 ? f.density : 0; return 1 - Math.exp(-den * den * 0.14 * dist * dist); };
      const clearLine = (a, b) => { const L2 = a.distanceTo(b); for (let t = 0.5; t < L2 - 0.8; t += 0.5) { pc.lerpVectors(a, b, t / L2); if (SOL.dist(pc.x, pc.y, pc.z) < 0.05 || pc.y < -W.floorDepth(pc.x, pc.z)) return false; } return true; };
      const visible = (p) => {
        pv.copy(p).applyMatrix4(cam.matrixWorldInverse); if (pv.z > -0.3) return false;
        pv.copy(p).project(cam); if (Math.abs(pv.x) > 0.92 || Math.abs(pv.y) > 0.92) return false;
        const dist = cam.position.distanceTo(p); if (fogK(dist) > 0.85) return false;
        if ((cam.position.y < 0) !== (p.y < 0)) return false;
        return clearLine(cam.position, p);
      };
      const cues = () => {
        const out = [];
        if (m.meshes.lamps.visible) m.route.forEach((f, i) => { out.push({ id: 'f' + i, i, x: f.x, y: 0.62, z: f.z }); out.push({ id: 'f' + i, i, x: f.x, y: -1.0, z: f.z }); });
        if (m.meshes.beacon.visible) for (const y of [-3, -1, 1, 3, 5]) out.push({ id: 'beacon', i: -1, x: cr.x, y, z: cr.z });
        return out;
      };
      B.bot = true;
      // look round (a full turn on the spot, noting every cue seen), then swim to the nearest one not reached yet, by
      // where it was last seen and, once it is in view again, by where it is; reached (a float within 3.5 m, flat): look
      // round again. A child's way: look about, make for the nearest light, then look about again
      let T = 0, hist = [], stuck = false, done = false, turnT = 0, scan = true, scanA = 0, target = null;
      const track = [], seenNow = new Map();
      for (; T < 150; T += 1 / 30) {
        const flat = Math.hypot(P.pos.x - cr.x, P.pos.z - cr.z);
        if (flat < cr.r + 1.5) { done = true; break; }
        m.route.forEach((f, i) => { if (Math.hypot(P.pos.x - f.x, P.pos.z - f.z) < 3.5 && !reached.has('f' + i)) { reached.add('f' + i); if (target && target.id === 'f' + i) { target = null; scan = true; scanA = 0; seenNow.clear(); } } });
        for (const q of cues()) {   // what is in sight this frame
          if (reached.has(q.id)) continue;
          pt.set(q.x, q.y, q.z);
          if (!visible(pt)) continue;
          if (target && target.id === q.id) { target.x = q.x; target.z = q.z; target.seenT = T; }
          if (scan) { const dd = pt.distanceTo(P.pos), o = seenNow.get(q.id); if (!o || dd < o.d) seenNow.set(q.id, { id: q.id, x: q.x, z: q.z, d: dd }); }
        }
        if (scan) {
          P.yaw += 1.6 / 30; scanA += 1.6 / 30; B.thr = 0;
          if (scanA >= 6.3) {
            let best = null; for (const o of seenNow.values()) if (!best || o.d < best.d) best = o;
            if (best) { target = { ...best, seenT: T }; scan = false; seq.push(best.id + '@' + T.toFixed(1)); }
            else { scanA = 0; seenNow.clear(); seq.push('(nothing seen)@' + T.toFixed(1)); }
          }
        } else {
          const want = Math.atan2(target.x - P.pos.x, target.z - P.pos.z), err = Math.atan2(Math.sin(want - P.yaw), Math.cos(want - P.yaw));
          P.yaw += Math.max(-2.5 / 30, Math.min(2.5 / 30, err));
          B.thr = Math.abs(err) < 1.0 ? 1 : 0.35;
          if (T - target.seenT > 6) { target = null; scan = true; scanA = 0; seenNow.clear(); seq.push('(lost)@' + T.toFixed(1)); }   // (lost sight of it: look again)
        }
        P.pitch += ((P.pos.y < -1.2 ? 0.35 : 0) - P.pitch) * 0.2;
        B.tick();
        if (Math.round(T * 30) % 30 === 0) { hist.push([P.pos.x, P.pos.z, B.thr]); if (Math.round(T * 30) % 90 === 0) track.push([P.pos.x, P.pos.y, P.pos.z].map((v) => +v.toFixed(1))); }
        if (hist.length > 8) { const a = hist[hist.length - 9], b = hist[hist.length - 1]; const on = hist.slice(-8).filter((q) => q[2] > 0.5).length; if (on >= 6 && Math.hypot(a[0] - b[0], a[1] - b[1]) < 1.5) { stuck = true; break; } }
      }
      B.bot = false; B.thr = 0;
      return { done, stuck, T: +T.toFixed(1), seq, track, end: [P.pos.x, P.pos.y, P.pos.z].map((v) => +v.toFixed(1)), warn: B.warn, minAir: +B.minAir.toFixed(1), floatUps: B.floats, outfit: P.outfit };
    }, s0);
    console.log(JSON.stringify({ start: s0.name, ...r }));
    L.check(`bot by sight, ${s0.name}: reaches corral #3 (${r.T} s, ${r.done ? 'there' : r.stuck ? 'STUCK at ' + r.end : 'not there: ' + r.end})`, r.done && !r.stuck && r.outfit === 'snorkel', r.seq.join(' '));
    L.check(`bot by sight, ${s0.name}: no air warning on the snorkel (min air ${r.minAir})`, !r.warn);
  }
  // ---------- C: only on mending day ----------
  const vis = async (step, extra = {}) => {
    await L.gotoWV(page, h, step === 'mend' ? L.seed7(extra) : L.seed7(extra, step));
    await L.dive(page, 'snorkel'); await L.setup(page);
    return page.evaluate(() => { window.__b.wait(2); const m = window.__ch3.parts.mend.meshes; return { floats: m.floats.visible, beacon: m.beacon.visible }; });
  };
  const vt = await vis('tame'), vd = await vis('derby'), vm = await vis('mend'), v5 = await vis('mend', { mended: 5 });
  console.log(JSON.stringify({ vt, vd, vm, v5 }));
  L.check('the guide shows on mending day', vm.floats && vm.beacon);
  L.check('and not before it (tame), nor after (derby), nor once all five pieces are set', !vt.floats && !vt.beacon && !vd.floats && !vd.beacon && !v5.floats && !v5.beacon);
  L.summary(h);
};
