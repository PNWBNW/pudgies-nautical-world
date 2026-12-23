// staged pups / mid-throw frames: the bot plays; each frame checks for a close, framed moment and stops for a shot
const F = require('./flow.js');
const L = require('./lib.js');
const RAW = L.OUT;
module.exports = async (page, h) => {
  const ctx = F.makeCtx(page, h); ctx.strict = true;
  await F.open(ctx); await F.opening(ctx); await F.clues(ctx);
  await ctx.run('breathe', (C) => C.breathe());
  await ctx.run('to the pups', (C, d) => { const pg = d.world.landmarks.pupsPlayground; return C.surfaceTo(pg.x, pg.z, 'the pups'); });
  await page.evaluate(() => { const e = document.getElementById('story'); e.style.visibility = 'hidden'; });
  const got = { hold: 0, fly: 0 };
  for (let it = 0; it < 70 && (got.hold < 8 || got.fly < 8); it++) {
    const r = await page.evaluate(([wantH, wantF]) => {
      const d = window.__dive, P = d.P, C = window.__c2, m = C.mods(), V = P.pos.constructor, cam = d.camera;
      const scr = (p) => { const v = p.clone().project(cam); return v.z < 1 ? Math.max(Math.abs(v.x), Math.abs(v.y)) : 9; };
      const holders = m.pups.list.filter((p) => p.holds && p.pos.y < -1.5);
      if (!holders.length) { for (let f = 0; f < 30; f++) d.step(1 / 30); return { kind: 'wait' }; }
      const h = holders[Math.floor(Math.random() * holders.length)];
      const off = new V(Math.random() - 0.5, (Math.random() - 0.3) * 0.5, Math.random() - 0.5).normalize();
      P.pos.copy(h.pos).addScaledVector(off, 8); if (P.pos.y > -1.6) P.pos.y = -1.6;
      const look = (t) => { const dir = t.clone().sub(P.pos).normalize(); P.yaw = Math.atan2(dir.x, dir.z); P.pitch = Math.max(-1.04, Math.min(1.04, Math.atan2(dir.y, Math.hypot(dir.x, dir.z)))); };
      let shotHold = false;
      for (let f = 0; f < 240; f++) {
        P.air = d.TUNE.AIR[P.outfit]; if (P.vel) P.vel.set(0, 0, 0);
        const tgt = h.holds ? h.pos : (m.pups.objects.find((o) => o.state === 'flying') || h).pos;
        const dd = P.pos.distanceTo(tgt);
        if (dd > 2.6) P.pos.addScaledVector(tgt.clone().sub(P.pos).normalize(), Math.min(dd - 2.6, 3.2 / 30));
        if (P.pos.y > -1.6) P.pos.y = -1.6;
        look(tgt);
        d.step(1 / 30);
        const inView = m.pups.list.filter((p) => p.pos.distanceTo(cam.position) < 12 && scr(p.pos) < 0.85).length;
        if (wantF) for (const o of m.pups.objects) { if (o.state === 'flying' && o.age > 0.08 && o.pos.distanceTo(cam.position) < 12 && scr(o.pos) < 0.75) return { kind: 'fly', id: o.id, inView, from: h.id, d: +o.pos.distanceTo(cam.position).toFixed(1) }; }
        if (wantF) for (const p of m.pups.list) { if (p.holds && p.mode === 'whip' && p.pos.distanceTo(cam.position) < 9 && scr(p.pos) < 0.6) return { kind: 'fly', id: 'whip:' + p.id, inView }; }
        if (wantH && !shotHold && h.holds && inView >= 2 && scr(h.pos) < 0.5 && h.pos.distanceTo(cam.position) < 7) return { kind: 'hold', id: h.id, holds: h.holds, inView };
      }
      return { kind: 'none' };
    }, [got.hold < 8, got.fly < 8]);
    if (r.kind === 'fly' || r.kind === 'hold') { const name = r.kind === 'fly' ? `s4-throw-${got.fly++}` : `s4-pups-${got.hold++}`; await page.screenshot({ path: RAW + name + '.png' }); console.log(name, JSON.stringify(r)); }
  }
  await page.evaluate(() => { window.__c2.release(); document.getElementById('story').style.visibility = ''; });
  console.log('got', JSON.stringify(got));
};
