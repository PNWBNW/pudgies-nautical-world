// Screenshots for the creator (not a test: it may place the diver and point the view for a good frame).
//   cd scratchpad && GAME_ROOT=/home/user/ch2-merge node harness.js ch2final/sh/shots.js --mobile
const F = require('./flow.js');
const L = require('./lib.js');
const fs = require('fs');
const RAW = L.OUT;

module.exports = async (page, h) => {
  fs.rmSync(RAW, { recursive: true, force: true }); fs.mkdirSync(RAW, { recursive: true });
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

  // clue carvings, close up, at four headings (pick the one that reads upright)
  const carv = await page.evaluate(() => window.__c2.mods().story2.carvings.map((c) => ({ id: c.id, at: [c.at.x, c.at.y, c.at.z] })));
  console.log('carvings', JSON.stringify(carv));
  await hideCard(true);
  for (const c of carv) {
    for (let k = 0; k < 4; k++) {
      const a = k * Math.PI / 2, r = 4.5;
      const p = [c.at[0] + Math.sin(a) * r, c.at[1] + 3.2, c.at[2] + Math.cos(a) * r];
      await pose(p, c.at);
      await raw(`carving-${c.id}-${k}`);
    }
  }
  // the crowned berg from below
  const cb = await page.evaluate(() => { const b = window.__dive.world.landmarks.crownBerg; return { x: b.x, z: b.z, r: b.r, keel: b.keel, pts: b.points.map((p) => [p.x, p.y, p.z]) }; });
  console.log('crown', JSON.stringify(cb));
  const cpts = cb.pts.length ? cb.pts : [[cb.x, cb.keel, cb.z]];
  const cx = cpts.reduce((a, p) => a + p[0], 0) / cpts.length, cy = Math.min(...cpts.map((p) => p[1])), cz = cpts.reduce((a, p) => a + p[2], 0) / cpts.length;
  let i = 0;
  for (const [dr, dy, a] of [[0.9, -7, 0], [0.9, -7, 2.1], [0.7, -9, 4.2], [1.2, -6, 1.0], [0.5, -10, 3.1]]) {
    const p = [cx + Math.sin(a) * cb.r * dr, Math.max(cy + dy, -30), cz + Math.cos(a) * cb.r * dr];
    await pose(p, [cx, cy + 3, cz]);
    await raw(`crown-${i++}`);
  }
  await hideCard(false);
  await page.waitForTimeout(200);
  await raw('crown-card');
  await L.readCard(page).catch(() => {});

  // the pups: play (the bot), stopping every quarter second to look for a good frame
  await ctx.run('breathe', (C) => C.breathe());
  await ctx.run('to the pups', (C, d) => { const pg = d.world.landmarks.pupsPlayground; return C.surfaceTo(pg.x, pg.z, 'the pups'); });
  await page.evaluate(([src, opts]) => { new Function('opts', 'return (' + src + ')(opts)')(opts); }, [L.chaseInit.toString(), { only: null, task: 'shots' }]);
  const got = { hold: 0, fly: 0 };
  let r = null, n = 0;
  while (!r && n < 2400) {
    n++;
    r = await page.evaluate(([src, a]) => new Function('a', 'return (' + src + ')(a)')(a), [L.chaseChunk.toString(), [0.25, 's.held.length >= 4', 600]]);
    const c = await page.evaluate(() => {
      const d = window.__dive, C = window.__c2, m = C.mods(), P = d.P, cam = d.camera, V = P.pos.constructor;
      const onScreen = (p, lim) => { const v = p.clone().project(cam); return v.z < 1 && Math.abs(v.x) < lim && Math.abs(v.y) < lim; };
      const hold = m.pups.list.filter((p) => p.holds && p.pos.distanceTo(cam.position) < 7.5 && p.pos.distanceTo(cam.position) > 2.5 && onScreen(p.pos, 0.6)).length;
      const fly = m.pups.objects.filter((o) => o.state === 'flying' && o.pos.distanceTo(cam.position) < 9 && onScreen(o.pos, 0.65)).length;
      const pupsInView = m.pups.list.filter((p) => p.pos.distanceTo(cam.position) < 14 && onScreen(p.pos, 0.9)).length;
      return { hold, fly, pupsInView, held: m.ch2.s.held.length };
    });
    if (c.fly && got.fly < 8) { await hideCard(true); await raw(`throw-${got.fly++}-v${c.pupsInView}`); await hideCard(false); }
    else if (c.hold && c.pupsInView >= 2 && got.hold < 10 && n % 3 === 0) { await hideCard(true); await raw(`pups-${got.hold++}-v${c.pupsInView}-h${c.held}`); await hideCard(false); }
  }
  await page.evaluate(() => window.__c2.release());
  console.log('chase', r, 'chunks', n, JSON.stringify(got));
  await L.readCard(page).catch(() => {});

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
