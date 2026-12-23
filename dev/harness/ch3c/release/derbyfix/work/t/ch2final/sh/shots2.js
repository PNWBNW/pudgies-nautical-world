// Screenshots for the creator (not a test: it may place the diver and point the view for a good frame).
//   cd scratchpad && GAME_ROOT=/home/user/ch2-merge node harness.js ch2final/sh/shots.js --mobile
const F = require('./flow.js');
const L = require('./lib.js');
const fs = require('fs');
const RAW = L.OUT;

module.exports = async (page, h) => {
  fs.mkdirSync(RAW, { recursive: true });
  const ctx = F.makeCtx(page, h);
  ctx.strict = true;
  const hideCard = (on) => page.evaluate((on) => { const e = document.getElementById('story'); if (e) e.style.visibility = on ? 'hidden' : ''; }, on);
  const raw = async (name) => { await page.waitForTimeout(150); await page.screenshot({ path: RAW + name + '.png' }); console.log('shot', name); };
  // place the diver at p, look at t, settle a few frames (no input)
  const pose = (p, t, frames = 6) => page.evaluate(([p, t, frames]) => {
    const d = window.__dive, P = d.P, V = P.pos.constructor;
    P.pos.set(p[0], p[1], p[2]); if (P.vel) P.vel.set(0, 0, 0);
    const dir = new V(t[0] - p[0], t[1] - p[1], t[2] - p[2]).normalize();
    P.yaw = Math.atan2(dir.x, dir.z); P.pitch = Math.max(-1.04, Math.min(1.04, Math.atan2(dir.y, Math.hypot(dir.x, dir.z))));
    P.air = d.TUNE.AIR[P.outfit];
    for (let i = 0; i < frames; i++) { P.pos.set(p[0], p[1], p[2]); if (P.vel) P.vel.set(0, 0, 0); P.yaw = Math.atan2(dir.x, dir.z); P.pitch = Math.max(-1.04, Math.min(1.04, Math.atan2(dir.y, Math.hypot(dir.x, dir.z)))); d.step(1 / 30); }
    return { pos: [P.pos.x, P.pos.y, P.pos.z].map((v) => +v.toFixed(1)) };
  }, [p, t, frames]);

  await F.open(ctx);
  await F.opening(ctx);                       // 01-brinewick-card (raw)
  await F.clues(ctx);                         // 02-clue-floe (raw)

  const carv = await page.evaluate(() => window.__c2.mods().story2.carvings.map((c) => ({ id: c.id, at: [c.at.x, c.at.y, c.at.z] })));
  await hideCard(true);
  // floe: from the west side (heading index 2 read upright last time), higher, the view a little off the carving
  const fl = carv.find((c) => c.id === 'floe').at, wl = carv.find((c) => c.id === 'wall').at;
  let q = 0;
  for (const [r, up, side, a] of [[6, 4.5, 1.6, Math.PI], [7, 6, -1.8, Math.PI], [5, 5.5, 2.4, Math.PI + 0.35], [6.5, 5, -2.4, Math.PI - 0.35], [8, 7, 0, Math.PI]]) {
    const p = [fl[0] + Math.sin(a) * r + Math.cos(a) * side, fl[1] + up, fl[2] + Math.cos(a) * r - Math.sin(a) * side];
    await pose(p, [fl[0] - Math.cos(a) * side * 0.4, fl[1], fl[2] + Math.sin(a) * side * 0.4]);
    await raw(`c2-floe-${q++}`);
  }
  q = 0;
  for (const [r, up, side, a] of [[6, 0.5, 2.2, Math.PI / 2], [7, 1, -2.2, Math.PI / 2], [5, 0, 2.8, Math.PI / 2 + 0.3], [8, 1.5, 0, Math.PI / 2]]) {
    const p = [wl[0] + Math.sin(a) * r + Math.cos(a) * side, wl[1] + up, wl[2] + Math.cos(a) * r - Math.sin(a) * side];
    await pose(p, wl);
    await raw(`c2-wall-${q++}`);
  }
  // the crowned berg from below: outside the keel, under the prong tips, looking up
  const cb = await page.evaluate(() => { const b = window.__dive.world.landmarks.crownBerg; return { x: b.x, z: b.z, r: b.r, keel: b.keel }; });
  q = 0;
  for (const [R, y, a, ly] of [[16, -24, 0.3, -12], [20, -26, 1.5, -12], [14, -27, 2.6, -14], [18, -22, 4.0, -10], [22, -25, 5.2, -12], [11, -27, 0.9, -15]]) {
    const p = [cb.x + Math.sin(a) * R, y, cb.z + Math.cos(a) * R];
    const okp = await page.evaluate((p) => window.__dive.world.solids.dist(p[0], p[1], p[2]), p);
    if (okp < 1) { console.log('crown pose in rock', p, okp); continue; }
    await pose(p, [cb.x, ly, cb.z]);
    await raw(`c2-crown-${q++}`);
  }
  await hideCard(false);
  await L.readCard(page).catch(() => {});
  // the pups, staged: hover the diver near a holder with others close, let them play, shoot
  await hideCard(true);
  const hp = 0;
  let k = 0, th = 0;
  for (let it = 0; it < 60 && (k < 8 || th < 6); it++) {
    const r = await page.evaluate(([wantThrow]) => {
      const d = window.__dive, P = d.P, C = window.__c2, m = C.mods(), V = P.pos.constructor;
      const list = m.pups.list.filter((p) => p.pos && Number.isFinite(p.pos.x));
      const holders = list.filter((p) => p.holds);
      if (!holders.length) return { none: true };
      // the holder with the most pups within 7 m
      let best = null, bn = -1;
      for (const h of holders) { const n = list.filter((p) => p !== h && p.pos.distanceTo(h.pos) < 7).length; if (n > bn) { bn = n; best = h; } }
      const c = list.filter((p) => p.pos.distanceTo(best.pos) < 9).reduce((a, p) => a.add(p.pos), new V()).multiplyScalar(1 / list.filter((p) => p.pos.distanceTo(best.pos) < 9).length);
      const off = new V(Math.random() - 0.5, 0, Math.random() - 0.5).normalize();
      const pin = best.pos.clone().addScaledVector(off, 4.5); pin.y = Math.min(best.pos.y + 1.2, -1.5);
      const look = (t) => { const dir = t.clone().sub(P.pos).normalize(); P.yaw = Math.atan2(dir.x, dir.z); P.pitch = Math.max(-1.04, Math.min(1.04, Math.atan2(dir.y, Math.hypot(dir.x, dir.z)))); };
      let thrown = null;
      for (let f = 0; f < 75; f++) {
        P.pos.copy(pin); if (P.vel) P.vel.set(0, 0, 0); P.air = d.TUNE.AIR[P.outfit];
        const fl = m.pups.objects.find((o) => o.state === 'flying' && o.age > 0.12 && o.pos.distanceTo(P.pos) < 10);
        if (wantThrow && fl) { thrown = fl; look(fl.pos.clone().lerp(best.pos, 0.3)); d.step(1 / 30); break; }
        look(best.pos.clone().lerp(c, 0.3));
        d.step(1 / 30);
      }
      return { holder: best.id, holds: best.holds, near: bn, thrown: thrown && thrown.id, dist: +best.pos.distanceTo(P.pos).toFixed(1), depth: +(-P.pos.y).toFixed(1) };
    }, [th < 6]);
    if (r.none) { console.log('no holders'); break; }
    if (r.thrown && th < 6) { await page.screenshot({ path: RAW + `c2-throw-${th++}.png` }); console.log('throw', JSON.stringify(r)); }
    else if (k < 8 && r.near >= 2) { await page.screenshot({ path: RAW + `c2-pups-${k++}.png` }); console.log('pups', JSON.stringify(r)); }
  }
  await hideCard(false);
  console.log('staged', k, th, JSON.stringify(await ctx.s()));
  return;
  // the satchel page in the journal
  await ctx.run('breathe', (C) => C.breathe());
  await page.click('#menu'); await page.waitForTimeout(500);
  const tab = await page.$('.jtab.t-satchel');
  if (tab) { await tab.click(); await page.waitForTimeout(500); await raw('satchel-page'); }
  else console.log('no satchel tab');
  await page.click('#jclose').catch(() => {}); await page.waitForTimeout(400);

  // the clam: the right order (tray, open with the key, key card, ending)
  await F.rightTry(ctx);
  console.log('done', JSON.stringify(await ctx.s()));
};
