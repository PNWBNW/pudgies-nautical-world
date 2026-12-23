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
  await page.evaluate(([src, opts]) => { new Function('opts', 'return (' + src + ')(opts)')(opts); }, [L.chaseInit.toString(), { only: null, task: 'shots' }]);
  const got = { fly: 0 }; let lastT = -9;
  for (let it = 0; it < 120 && got.fly < 8; it++) {
    const r = await page.evaluate(([lastT]) => {
      const d = window.__dive, C = window.__c2, B = C.B, m = C.mods(), P = d.P, cam = d.camera;
      const scr = (p) => { const v = p.clone().project(cam); return v.z < 1 ? Math.max(Math.abs(v.x), Math.abs(v.y)) : 9; };
      C.bot = true;
      for (let f = 0; f < 300; f++) {
        P.cool = 1;   // no dashes: the bot only crowds the holders, so they pass
        B.tick(1 / 30); C.tick(1 / 30);
        if (B.t - lastT < 1.5 || B.up) continue;
        const inView = m.pups.list.filter((p) => p.pos.distanceTo(cam.position) < 14 && scr(p.pos) < 0.85).length;
        for (const o of m.pups.objects) {
          if (o.state !== 'flying' || o.age < 0.1 || o.age > 0.9) continue;
          const dc = o.pos.distanceTo(cam.position);
          if (dc < 10 && scr(o.pos) < 0.7 && inView >= 2) return { kind: 'fly', id: o.id, dc: +dc.toFixed(1), inView, t: B.t, depth: +(-P.pos.y).toFixed(1) };
        }
      }
      return { kind: 'none', t: B.t };
    }, [lastT]);
    if (r.kind === 'none') continue;
    lastT = r.t;
    const name = `s5-throw-${got.fly++}`;
    await page.screenshot({ path: RAW + name + '.png' }); console.log(name, JSON.stringify(r));
  }
  await page.evaluate(() => { window.__c2.release(); document.getElementById('story').style.visibility = ''; });
  console.log('got', JSON.stringify(got));
};
