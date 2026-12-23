// verify1 (exit 6): on mending day a by-sight bot gets from the Wet Barn door to corral #3 on the snorkel, never stuck.
// My bot (not the builder's): no full 360 scan; it looks ahead, turns right slowly only when no cue is in sight, and
// picks by POLICY: 'near' = the nearest unvisited lantern float in sight (else the beacon); 'beacon' = the beacon whenever
// it is in sight (a child making for the big light), floats only when it isn't. It keeps to the top (a snorkeller).
// Geometric sight (in the view, in front, inside the glow fog, same side of the surface, no rock/floor on the line) is
// checked against PIXELS every 3 s: the frame held still, guide on vs off, the target's own spot on screen must change.
// Starts: leaving the stall out of the door; at the top over the door facing the barn (corral behind it); at the top by
// the barn facing north; (report only) the dive spawn.
const L = require('../lib.js');
module.exports = async (page, h) => {
  const mobile = process.argv.includes('--mobile');
  if (!mobile || process.env.LAND) await page.setViewportSize({ width: 844, height: 390 });
  const policies = (process.env.POLICY || 'near,beacon').split(',');
  const starts = (process.env.STARTS || 'stall,topbarn,topnorth,spawn').split(',');
  for (const policy of policies) for (const sname of starts) {
    await L.gotoWV(page, h, L.seed7());
    await page.evaluate(([v, sf]) => { window.__MINPX = v; window.__SURF = sf; }, [process.env.MINPX || '1.5', !!process.env.SURF]);
    await L.dive(page, 'snorkel'); await L.setup(page);
    const s0 = await page.evaluate(([sname, policy]) => {
      const d = window.__dive, P = d.P, B = window.__b, c = window.__ch3, m = c.parts.mend, C = c.C, V = B.V, W = d.world, SOL = W.solids.withRocks || W.solids, cam = d.camera;
      const cr = C.L.corrals.find((k) => k.id === 3), wb = C.L.wetBarn;
      c.parts.story.hide?.();
      const hold = (x, y, z, yaw, n = 15) => {
        if (window.__SURF) {   // really at the top: from 2.5 m down, nose up until surfaced (P.surfaced: the camera above the water)
          for (let i = 0; i < 8; i++) { P.pos.set(x, -2.5, z); P.vel.set(0, 0, 0); P.yaw = yaw; P.pitch = 0; P.air = 30; B.tick(); }
          B.bot = true; B.thr = 0.5; for (let i = 0; i < 120 && !P.surfaced; i++) { P.yaw = yaw; P.pitch = 0.9; P.air = 30; B.tick(); } B.thr = 0;
          for (let i = 0; i < 30; i++) { P.yaw = yaw; P.pitch = 0; B.tick(); } B.bot = false; return;
        }
        for (let i = 0; i < n; i++) { P.pos.set(x, y, z); P.vel.set(0, 0, 0); P.yaw = yaw; P.pitch = 0; P.air = 30; B.tick(); } };
      if (sname === 'stall') {
        for (let i = 0; i < 20; i++) { P.pos.copy(c.parts.care.jobPoint); P.vel.set(0, 0, 0); B.tick(); }
        c.parts.story.hide?.();
        B.swim(new V(wb.door.x + 2.5, wb.door.y, wb.door.z), 1, 1, 20, 0.45);
        B.swim(new V(wb.door.x - 2, wb.door.y, wb.door.z), 1, 1, 20, 0.45);
      } else if (sname === 'topbarn') hold(wb.door.x - 2, -0.4, wb.door.z, Math.atan2(cr.x - wb.door.x, cr.z - wb.door.z));
      else if (sname === 'topnorth') hold(wb.x0 - 3, -0.4, wb.z1 + 3, 0);
      else if (sname === 'topf1') hold(wb.door.x - 2, -0.4, wb.door.z, Math.atan2(m.route[1].x - (wb.door.x - 2), m.route[1].z - wb.door.z));
      else if (sname === 'topbeacon') hold(wb.door.x - 2, -0.4, wb.door.z - 4, Math.atan2(cr.x - (wb.door.x - 2), cr.z - (wb.door.z - 4)));
      // spawn: as the dive put us
      B.warn = false; B.floats = 0; B.minAir = 1e9;
      const pt = new V(), pv = new V(), pc = new V();
      const fogK = (dist) => { const f = d.scene.fog, den = f ? f.density || 0 : 0; return 1 - Math.exp(-den * den * 0.14 * dist * dist); };
      const lineClear = (a, b) => { const L2 = a.distanceTo(b); for (let t = 0.4; t < L2 - 0.6; t += 0.4) { pc.lerpVectors(a, b, t / L2); if (SOL.dist(pc.x, pc.y, pc.z) < 0.02 || pc.y < -W.floorDepth(pc.x, pc.z)) return false; } return true; };
      const inSight = (p) => {
        pv.copy(p).applyMatrix4(cam.matrixWorldInverse); if (pv.z > -0.5) return null;
        pv.copy(p).project(cam); if (Math.abs(pv.x) > 0.95 || Math.abs(pv.y) > 0.95) return null;
        const dist = cam.position.distanceTo(p); if (fogK(dist) > 0.85) return null;
        if ((cam.position.y < 0) !== (p.y < 0)) return null;
        if (!lineClear(cam.position, p)) return null;
        const el = d.renderer.domElement;
        // big enough to see: the thing's radius on screen, in CSS px, at least MINPX (a float's top ~0.35 m, its weight
        // 0.22 m, the beacon's column 1 m)
        const rad = p.r || 0.3, rpx = rad / dist * (el.clientHeight / 2) / Math.tan(cam.fov * Math.PI / 360);
        if (rpx < MINPX) return null;
        const sx = Math.round((pv.x + 1) / 2 * el.width), sy = Math.round((1 - pv.y) / 2 * el.height);
        pc.copy(P.pos).project(cam);
        const px = (pc.x + 1) / 2 * el.width, py = (1 - pc.y) / 2 * el.height, k = el.width / el.clientWidth;
        return { sx, sy, dist, rpx: +rpx.toFixed(1), behindMe: Math.abs(sx - px) < 55 * k && Math.abs(sy - py) < 55 * k };
      };
      const MINPX = +(window.__MINPX || 1.5);
      const G = window.__g2 = { T: 0, visited: new Set(), target: null, lastSeen: -99, hist: [], stuck: false, done: false, seq: [], track: [], turns: 0 };
      G.cues = () => {
        const out = [];
        if (m.meshes.lamps.visible) m.route.forEach((f, i) => { out.push({ id: 'f' + i, x: f.x, y: 0.4, z: f.z, r: 0.35 }); out.push({ id: 'f' + i, x: f.x, y: -1.0, z: f.z, r: 0.22 }); });
        if (m.meshes.beacon.visible) for (const y of [-2, 0.5, 2, 4, 6]) out.push({ id: 'beacon', x: cr.x, y, z: cr.z, r: 1.0 });
        return out;
      };
      G.run = (secs) => {
        B.bot = true;
        const end = G.T + secs;
        let shown = null;
        for (; G.T < end && !G.done && !G.stuck; G.T += 1 / 30) {
          if (Math.hypot(P.pos.x - cr.x, P.pos.z - cr.z) < cr.r + 2) { G.done = true; break; }
          m.route.forEach((f, i) => { if (Math.hypot(P.pos.x - f.x, P.pos.z - f.z) < 3) { if (!G.visited.has('f' + i)) G.visited.add('f' + i); if (G.target && G.target.id === 'f' + i) G.target = null; } });
          // what is in sight now
          const seen = new Map();
          for (const q of G.cues()) { if (G.visited.has(q.id)) continue; pt.set(q.x, q.y, q.z); const s = inSight(pt); if (!s) continue; const o = seen.get(q.id); if (!o || s.dist < o.dist) seen.set(q.id, { ...q, ...s }); }
          let pick = null;
          if (policy === 'beacon' && seen.has('beacon')) pick = seen.get('beacon');
          if (policy === 'centre' && !G.target) { const el = d.renderer.domElement; let bc = 1e9; for (const o of seen.values()) { const c = Math.hypot(o.sx - el.width / 2, o.sy - el.height / 2); if (c < bc) { bc = c; pick = o; } } }
          else if (policy === 'centre' && G.target && seen.has(G.target.id)) pick = seen.get(G.target.id);
          else if (policy === 'centre' && G.target) { pick = null; let bc = 1e9; const el = d.renderer.domElement; for (const o of seen.values()) { const c = Math.hypot(o.sx - el.width / 2, o.sy - el.height / 2); if (c < bc) { bc = c; pick = o; } } }
          if (!pick) for (const o of seen.values()) if (o.id !== 'beacon' && (!pick || o.dist < pick.dist)) pick = o;
          if (!pick && seen.has('beacon')) pick = seen.get('beacon');
          let fresh = null;
          if (pick) { if (!G.target || G.target.id !== pick.id) { G.seq.push(pick.id + '@' + G.T.toFixed(1)); fresh = { id: pick.id, sx: pick.sx, sy: pick.sy, dist: pick.dist, rpx: pick.rpx, behindMe: pick.behindMe }; } G.target = { id: pick.id, x: pick.x, y: pick.y, z: pick.z }; G.lastSeen = G.T; shown = pick; }
          else if (G.target && G.T - G.lastSeen > 4) { G.target = null; G.seq.push('(lost)@' + G.T.toFixed(1)); }
          if (fresh) { B.bot = false; B.thr = 0; return { T: +G.T.toFixed(1), done: false, stuck: false, scr: fresh, fresh: true, pos: [P.pos.x, P.pos.y, P.pos.z].map((v) => +v.toFixed(1)), outfit: P.outfit, _cont: true }; }
          if (G.target) {
            const want = Math.atan2(G.target.x - P.pos.x, G.target.z - P.pos.z), err = Math.atan2(Math.sin(want - P.yaw), Math.cos(want - P.yaw));
            P.yaw += Math.max(-2.5 / 30, Math.min(2.5 / 30, err));
            B.thr = Math.abs(err) < 0.8 ? 1 : 0.3;
          } else { P.yaw += 1.2 / 30; B.thr = 0; G.turns += 1 / 30; }
          // keep to the top (the snorkel): nose up when under, level at the top
          P.pitch += ((P.pos.y < -0.9 ? 0.5 : 0) - P.pitch) * 0.2;
          if (P.surfaced) G.surfT = (G.surfT || 0) + 1 / 30;
          B.tick();
          const fr = Math.round(G.T * 30);
          if (fr % 30 === 0) { G.hist.push([P.pos.x, P.pos.z, B.thr]); if (fr % 150 === 0) G.track.push([P.pos.x, P.pos.y, P.pos.z].map((v) => +v.toFixed(1))); }
          if (G.hist.length > 8) { const a = G.hist[G.hist.length - 9], b = G.hist[G.hist.length - 1], on = G.hist.slice(-8).filter((q) => q[2] > 0.5).length; if (on >= 6 && Math.hypot(a[0] - b[0], a[1] - b[1]) < 2) G.stuck = true; }
        }
        B.bot = false; B.thr = 0;
        // the current target on screen now (for the pixel check)
        let scr = null;
        if (G.target && !G.done) { pt.set(G.target.x, G.target.y, G.target.z); scr = inSight(pt); if (scr) scr.id = G.target.id; }
        return { T: +G.T.toFixed(1), done: G.done, stuck: G.stuck, scr, pos: [P.pos.x, P.pos.y, P.pos.z].map((v) => +v.toFixed(1)), outfit: P.outfit };
      };
      return { surfaced: !!P.surfaced, camY: +cam.position.y.toFixed(2), pos: [P.pos.x, P.pos.y, P.pos.z].map((v) => +v.toFixed(1)), visible: m.meshes.beacon.visible && m.meshes.floats.visible };
    }, [sname, policy]);
    let st = null, checks = 0, okPix = 0; const bad = [];
    const maxT = sname === 'spawn' ? 240 : 180;
    for (let k = 0; k < 400; k++) {
      st = await page.evaluate(() => window.__g2.run(3));
      if (st.T > maxT) break; if (st.scr) console.log('DBG', st.T, JSON.stringify(st.pos), st.scr.id, (st.scr.dist||0).toFixed(1), st.scr.sx, st.scr.sy, st.fresh ? 'fresh' : '');
      if (st.done || st.stuck) break;
      if (st.scr && !st.scr.behindMe) {
        await L.freeze(page);
        const on = await L.canvasShot(page);
        await page.evaluate(() => { const m = window.__ch3.parts.mend.meshes; window.__gv = [m.floats.visible, m.lamps.visible, m.beacon.visible]; m.floats.visible = m.lamps.visible = m.beacon.visible = false; });
        const off = await L.canvasShot(page);
        await page.evaluate(() => { const m = window.__ch3.parts.mend.meshes; [m.floats.visible, m.lamps.visible, m.beacon.visible] = window.__gv; });
        await L.redraw(page);
        if (true) require('fs').writeFileSync(`${__dirname}/shots/dbg-${policy}-${sname}-${k}${mobile ? '-m' : ''}.png`, on);
        await L.thaw(page);
        const R = 22 * (mobile ? 2 : 1);
        const n = await page.evaluate(async ([a, b, x, y, R]) => {
          const load = async (b64) => { const res = await fetch('data:image/png;base64,' + b64); const bm = await createImageBitmap(await res.blob()); const c = new OffscreenCanvas(bm.width, bm.height); const g = c.getContext('2d'); g.drawImage(bm, 0, 0); return g.getImageData(0, 0, bm.width, bm.height); };
          const [A, Bm] = await Promise.all([a, b].map(load)); let n = 0;
          for (let yy = Math.max(0, y - R); yy < Math.min(A.height, y + R); yy++) for (let xx = Math.max(0, x - R); xx < Math.min(A.width, x + R); xx++) { const i = (yy * A.width + xx) * 4; if (Math.max(Math.abs(A.data[i] - Bm.data[i]), Math.abs(A.data[i + 1] - Bm.data[i + 1]), Math.abs(A.data[i + 2] - Bm.data[i + 2])) > 12) n++; }
          return n;
        }, [on.toString('base64'), off.toString('base64'), st.scr.sx, st.scr.sy, R]);
        checks++; if (n >= 3) okPix++; else bad.push(`${st.scr.id}@${st.T}s ${st.scr.dist.toFixed(0)}m r${st.scr.rpx}: ${n}px`);
      }
    }
    if (st.stuck) await page.screenshot({ path: `${__dirname}/shots/dbg-STUCK-${policy}-${sname}${mobile ? (process.env.LAND ? '-ml' : '-m') : ''}.png` });
    const G = await page.evaluate(() => { const G = window.__g2, B = window.__b; return { surfT: +(G.surfT || 0).toFixed(1), seq: G.seq, track: G.track, turns: +G.turns.toFixed(1), warn: B.warn, minAir: +B.minAir.toFixed(1), visited: [...G.visited] }; });
    console.log(JSON.stringify({ policy, start: sname, s0, ...st, ...G, checks, okPix, bad }));
    const tag = `${policy} bot from ${sname}`;
    if (sname === 'spawn') { console.log(`NOTE ${tag}: ${st.done ? 'reached corral #3 in ' + st.T + ' s' : st.stuck ? 'STUCK at ' + st.pos : 'not there in ' + maxT + ' s: ' + st.pos}`); continue; }
    L.check(`${tag}: reaches corral #3 on the snorkel (${st.T} s; ${st.done ? 'there' : st.stuck ? 'STUCK at ' + st.pos : 'not there: ' + st.pos})`, st.done && !st.stuck && st.outfit === 'snorkel', G.seq.join(' '));
    L.check(`${tag}: no air warning (min air ${G.minAir})`, !G.warn);
    L.check(`${tag}: what it steered by was on screen in pixels (${okPix}/${checks})`, checks > 0 && okPix >= checks * 0.9, bad.slice(0, 5).join('; '));
  }
  L.summary(h);
};
