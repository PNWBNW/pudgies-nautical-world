// verify2 (exit 5), my own by-sight bot: from the Wet Barn door on mending day, on the snorkel, to corral #3, steering
// ONLY by cues that really show in the picture. Every DECIDE s of game time the canvas is drawn twice (the guide shown,
// then hidden) and a cue counts as seen only if the pixels round its projected spot change (so rock, the island, houses,
// the pier, the penguin itself, fog and the water's skin all hide it as they do for a child). Between looks it swims to
// what it last saw (a child remembers where the light was) for at most MEM s. Policies:
//   beacon: the beacon if it shows (straight for it), else the nearest float that shows
//   floats: the nearest float that shows and hasn't been reached (within 3 m), else the beacon
// Seeing nothing, it stops and turns to look round. Fails if stuck (under 1.5 m made good in 8 s while swimming), any air
// warning, or not at corral #3 (inside r + 1.5) in 160 s. Env: POLICY=beacon|floats|both, STARTS=comma list.
const L = require('../lib.js');
const fs = require('fs');
module.exports = async (page, h) => {
  const mobile = process.argv.includes('--mobile');
  if (!mobile && process.env.LAND) await page.setViewportSize({ width: 844, height: 390 });
  const sfx = mobile ? '-m' : process.env.LAND ? '-l' : '';
  const DECIDE = 0.5, MEM = 4;
  const policies = (process.env.POLICY || 'both') === 'both' ? ['beacon', 'floats'] : [process.env.POLICY];
  const allStarts = {
    door: { name: 'just out of the door, 3.6 m down, facing out', dx: -1.2, y: -3.6, dz: 0, yaw: -Math.PI / 2 },
    doortop: { name: 'at the top over the door, facing out (west)', dx: -3, y: -0.4, dz: 0, yaw: -Math.PI / 2 },
    doorback: { name: 'out of the door, 2 m down, facing the barn wall', dx: -1.5, y: -2, dz: 0, yaw: Math.PI / 2 },
    topnorth: { name: 'at the top off the barn\'s north side, facing north', abs: [-47, -0.4, -42], yaw: Math.PI },
    topsouth: { name: 'at the top off the barn\'s south-east corner, facing south', abs: [-39, -0.4, -58], yaw: 0 },
  };
  const starts = (process.env.STARTS || 'door,doortop,doorback,topnorth').split(',');
  for (const policy of policies) for (const sk of starts) {
    const s0 = allStarts[sk];
    await L.gotoWV(page, h, L.seed7());
    await L.dive(page, 'snorkel'); await L.setup(page);
    const G = await page.evaluate(([s0]) => {
      const c = window.__ch3, d = window.__dive, P = d.P, B = window.__b, m = c.parts.mend; c.parts.story.hide?.();
      const cr = c.C.L.corrals.find((k) => k.id === 3), D = c.C.L.wetBarn.door;
      const S = s0.abs ? s0.abs : [D.x + s0.dx, s0.y, D.z + s0.dz];
      B.bot = true; B.thr = 0;
      for (let i = 0; i < 20; i++) { P.pos.set(...S); P.vel.set(0, 0, 0); P.air = P.outfit === 'snorkel' ? 30 : 60; P.yaw = s0.yaw; P.pitch = 0; B.tick(); }
      B.minAir = 1e9; B.warn = false;
      const V = P.pos.constructor, cam = d.camera, cv = d.renderer.domElement;
      const cues = m.route.map((f, i) => ({ k: 'f' + i, i, x: f.x, z: f.z, pts: [[f.x, 0.62, f.z], [f.x, 0.1, f.z], [f.x, -1.0, f.z]] }));
      cues.push({ k: 'beacon', i: -1, x: cr.x, z: cr.z, pts: [-4, -2, 0, 1, 3, 5, 7, 9].map((y) => [cr.x, y, cr.z]).concat([[cr.x + 1.6, 0.05, cr.z], [cr.x - 1.6, 0.05, cr.z], [cr.x, 0.05, cr.z + 1.6], [cr.x, 0.05, cr.z - 1.6]]) });
      const draw = () => { if (d.ink) d.ink.render(); else d.renderer.render(d.scene, cam); const o = new OffscreenCanvas(cv.width, cv.height), g = o.getContext('2d', { willReadFrequently: true }); g.drawImage(cv, 0, 0); return g; };
      const v = new V();
      // which cues show now: their spots' pixels change when the guide is hidden
      window.__look = () => {
        const mm = m.meshes, was = [mm.floats.visible, mm.lamps.visible, mm.beacon.visible];
        if (!was[2]) return { seen: [], guideOff: true };
        const A = draw(); mm.floats.visible = mm.lamps.visible = mm.beacon.visible = false; const Bc = draw(); [mm.floats.visible, mm.lamps.visible, mm.beacon.visible] = was;
        const W = cv.width, H = cv.height, R = Math.max(3, Math.round(4 * (cv.width / innerWidth)));
        const seen = [];
        for (const c of cues) {
          let hit = 0;
          for (const p of c.pts) {
            v.set(...p).project(cam);
            if (v.z > 1 || v.z < -1 || Math.abs(v.x) > 1 || Math.abs(v.y) > 1) continue;
            const px = Math.round((v.x + 1) / 2 * W), py = Math.round((1 - v.y) / 2 * H);
            const x0 = Math.max(0, px - R), y0 = Math.max(0, py - R), w = Math.min(W, px + R + 1) - x0, hh = Math.min(H, py + R + 1) - y0;
            if (w <= 0 || hh <= 0) continue;
            const a = A.getImageData(x0, y0, w, hh).data, b = Bc.getImageData(x0, y0, w, hh).data;
            let n = 0; for (let j = 0; j < a.length; j += 4) if (Math.max(Math.abs(a[j] - b[j]), Math.abs(a[j + 1] - b[j + 1]), Math.abs(a[j + 2] - b[j + 2])) > 24) n++;
            if (n >= 2) { hit++; break; }
          }
          if (hit) seen.push(c.k);
        }
        return { seen };
      };
      window.__cues = cues;
      return { cr: { x: cr.x, z: cr.z, r: cr.r }, door: D, route: m.route, S };
    }, [s0]);
    // run DECIDE s of game time with the stick, toward tgt (or turning to look round if none)
    const rec = { policy, start: sk, picks: [], reached: false, stuck: null, T: 0 };
    let tgt = null, tgtAt = -99, reachedF = new Set(), last = null, track = [], shot = 0;
    for (let step = 0; step < 160 / DECIDE; step++) {
      const T = step * DECIDE;
      const look = await page.evaluate(() => window.__look());
      const pos = await page.evaluate(() => { const P = window.__dive.P; return [P.pos.x, P.pos.y, P.pos.z]; });
      // mark floats reached
      for (const f of G.route.map((f, i) => ({ ...f, i }))) if (Math.hypot(f.x - pos[0], f.z - pos[2]) < 3) reachedF.add('f' + f.i);
      const seenF = look.seen.filter((k) => k !== 'beacon' && !reachedF.has(k));
      const fd = (k) => { const f = G.route[+k.slice(1)]; return Math.hypot(f.x - pos[0], f.z - pos[2]); };
      seenF.sort((a, b) => fd(a) - fd(b));
      let pick = null;
      if (policy === 'beacon') pick = look.seen.includes('beacon') ? 'beacon' : seenF[0] || null;
      else pick = seenF[0] || (look.seen.includes('beacon') ? 'beacon' : null);
      if (pick) { if (pick !== (tgt && tgt.k)) rec.picks.push(`${T.toFixed(1)}:${pick}`); tgt = pick === 'beacon' ? { k: 'beacon', x: G.cr.x, z: G.cr.z } : { k: pick, x: G.route[+pick.slice(1)].x, z: G.route[+pick.slice(1)].z }; tgtAt = T; }
      else if (tgt && T - tgtAt > MEM) tgt = null;
      if (tgt && tgt.k !== 'beacon' && reachedF.has(tgt.k)) tgt = null;
      if (step === 0 || (pick && rec.picks.length <= 3 && shot < rec.picks.length) || step % 40 === 0) {
        shot = rec.picks.length;
        await page.screenshot({ path: `${__dirname}/shots/g3-${policy}-${sk}-${String(step).padStart(3, '0')}${sfx}.png` });
      }
      const r = await page.evaluate(([tg, DT]) => {
        const d = window.__dive, P = d.P, B = window.__b, st = d.input.state;
        B.bot = true; B.thr = tg ? 1 : 0;
        for (let t = 0; t < DT; t += 1 / 30) {
          if (tg) {
            const yw = Math.atan2(tg.x - P.pos.x, tg.z - P.pos.z), da = Math.atan2(Math.sin(yw - P.yaw), Math.cos(yw - P.yaw));
            P.yaw += Math.max(-2.5 / 30, Math.min(2.5 / 30, da));
            const want = Math.max(-1, Math.min(1, Math.atan2(-0.4 - P.pos.y, 4)));
            P.pitch += (want - P.pitch) * 0.25;
          } else { P.yaw += 1.2 / 30; P.pitch += (0 - P.pitch) * 0.2; }
          B.tick();
        }
        B.bot = false;
        return { x: P.pos.x, y: P.pos.y, z: P.pos.z, air: P.air, warn: B.warn, minAir: B.minAir, surf: !!P.surfaced, outfit: P.outfit };
      }, [tgt, DECIDE]);
      track.push([T + DECIDE, r.x, r.z, !!tgt]);
      const dc = Math.hypot(r.x - G.cr.x, r.z - G.cr.z);
      if (dc < G.cr.r + 1.5) { rec.reached = true; rec.T = T + DECIDE; break; }
      // stuck: swimming for the last 8 s and under 1.5 m made good
      const back = track.filter((p) => p[0] > T + DECIDE - 8);
      if (T > 8 && back.length >= 15 && back.every((p) => p[3]) && Math.hypot(back[0][1] - r.x, back[0][2] - r.z) < 1.5) { rec.stuck = { at: [+r.x.toFixed(1), +r.y.toFixed(1), +r.z.toFixed(1)], T: T + DECIDE, tgt: tgt && tgt.k }; break; }
      last = r;
    }
    const fin = await page.evaluate(() => { const B = window.__b, P = window.__dive.P; return { warn: B.warn, minAir: +B.minAir.toFixed(1), outfit: P.outfit, x: +P.pos.x.toFixed(1), z: +P.pos.z.toFixed(1) }; });
    await page.screenshot({ path: `${__dirname}/shots/g3-${policy}-${sk}-end${sfx}.png` });
    Object.assign(rec, fin);
    console.log(JSON.stringify(rec));
    fs.writeFileSync(`${__dirname}/logs/g3-track-${policy}-${sk}${sfx}.json`, JSON.stringify(track));
    const tag = `${policy} bot from ${s0.name}`;
    L.check(`${tag}: reaches corral #3 (${rec.reached ? rec.T + ' s' : 'no'}; picks ${rec.picks.slice(0, 12).join(' ')})`, rec.reached, JSON.stringify(rec.stuck || { at: [fin.x, fin.z] }));
    L.check(`${tag}: never stuck`, !rec.stuck, JSON.stringify(rec.stuck));
    L.check(`${tag}: on the snorkel, no air warning (lowest air ${fin.minAir})`, fin.outfit === 'snorkel' && !fin.warn);
  }
  L.summary(h);
};
