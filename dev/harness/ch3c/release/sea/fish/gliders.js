// The Kite Skippers over the whole lagoon: gangs startled at some two hundred places (and left in peace at others): every
// leap goes up out of the water, sails, and comes down in open water: never on land, the pier, a wall, a corral or a buoy;
// nobody is stuck in the air; under reduced motion no leaps for the fun of it. And pictures of them in the air.
const L = require('./lib.js');
module.exports = async (page, h) => {
  const mob = process.argv.includes('--mobile'), tag = mob ? 'm-' : ''; if (mob) await page.setViewportSize({ width: 844, height: 390 });
  await L.gotoWV(page, h, L.seed7()); await L.dive(page); await L.setup(page);
  if (!process.env.PICS) {
  const r = await page.evaluate(() => {
    const d = window.__dive, P = d.P, w = d.world, LM = w.landmarks, S = w.solids.withRocks || w.solids, o = { places: 0, glides: 0, top: 0, lens: [], bad: [], longest: 0, under: 0, landT: 0, dry: 0 };
    let a = 0.5; const rnd = () => (a = (a * 9301 + 0.2113) % 1);
    d.fish.setRandom(Math.random);
    for (let i = 0; i < 1200 && o.places < 220; i++) {
      // half anywhere, half close by the hard places: islands, pier, barn, corrals, buoys
      const hard = [[0, -36], [-40, -53], [-60, -50], [-40, -84], [17, 22], [42, -84], [0, 30], [-56, -40], [-92, 104], [126, 20]], c = hard[i % hard.length];
      const x = i % 2 ? c[0] + (rnd() - 0.5) * 44 : (rnd() - 0.5) * 270, z = i % 2 ? c[1] + (rnd() - 0.5) * 44 : (rnd() - 0.5) * 270;
      if (w.floorDepth(x, z) < 2 || w.edge(x, z) < 5 || S.dist(x, -0.8, z) < 1.2 || w.surfaceAt({ x, y: -0.8, z }) !== 0) continue;
      o.places++; d.fish.reset();
      const g = d.fish.spawnAt('skipper', x, 0.8, z, [0.3, 1.8], 6);
      const an = rnd() * 6.28; P.pos.set(x + Math.cos(an) * 5, -1.4, z + Math.sin(an) * 5);
      const mem = d.fish.fish.filter((f) => f.sp.id === 'skipper'), T = new Map();
      for (let k = 0; k < 60 * 7; k++) {
        d.fish.update(1 / 60, P, d.G.time += 1 / 60, null);
        for (const f of mem) {
          if (f.dead) continue;
          if (f.state === 'fly') {
            if (!T.has(f)) { T.set(f, { t: 0, x: f.pos.x, z: f.pos.z, top: -9 }); o.glides++; }
            const q = T.get(f); q.t += 1 / 60; q.top = Math.max(q.top, f.pos.y);
            if (f.pos.y > -0.2 && S.dist(f.pos.x, f.pos.y, f.pos.z) < 0.3) o.bad.push(['solid', +f.pos.x.toFixed(1), +f.pos.y.toFixed(2), +f.pos.z.toFixed(1)]);
            for (const b of LM.derby.buoys) if (Math.hypot(f.pos.x - b.x, f.pos.z - b.z) < 0.6) o.bad.push(['buoy', b.x, b.z]);
            if (w.floorDepth(f.pos.x, f.pos.z) < 0.8) o.bad.push(['land', +f.pos.x.toFixed(1), +f.pos.z.toFixed(1)]);
          } else if (T.has(f)) {
            const q = T.get(f); T.delete(f); o.longest = Math.max(o.longest, q.t); o.top = Math.max(o.top, q.top); o.lens.push(Math.hypot(f.pos.x - q.x, f.pos.z - q.z));
            if (f.pos.y > 0 || w.floorDepth(f.pos.x, f.pos.z) < 1.4) o.bad.push(['landing', f.pos.toArray()]);
          } else if (f.pos.y > 0.05) o.bad.push(['above, not flying', f.state, +f.pos.y.toFixed(2)]);
        }
      }
      for (const f of mem) if (!f.dead && (f.state === 'fly' && T.get(f) && T.get(f).t > 3.5 || f.pos.y > 0.3 && f.state !== 'fly')) o.bad.push(['stuck', f.state]);
      if (!mem.some((f) => f.air)) o.dry++;
    }
    const l = o.lens; o.len = [Math.min(...l).toFixed(1), (l.reduce((p, q) => p + q, 0) / l.length).toFixed(1), Math.max(...l).toFixed(1)]; delete o.lens; o.nBad = o.bad.length; o.bad = o.bad.slice(0, 8);
    return o;
  });
  L.check('leaps from all over the lagoon: none over land, into anything, or stuck', r.nBad === 0 && r.glides > 600 && r.longest < 2.6, JSON.stringify(r));
  // left in peace: a gang goes for the fun of it
  const fun = await page.evaluate(() => {
    const d = window.__dive, P = d.P; d.fish.reset(); d.fish.spawnAt('skipper', -98, 0.8, -100, [0.3, 1.8], 6); P.pos.set(-98, -1, -122);
    const mem = d.fish.fish.filter((f) => f.sp.id === 'skipper'); let n = 0; const was = new Map();
    for (let k = 0; k < 60 * 60; k++) { d.fish.update(1 / 60, P, d.G.time += 1 / 60, null); for (const f of mem) { if (f.state === 'fly' && was.get(f) !== 'fly') n++; was.set(f, f.state); } }
    return { n, back: mem.filter((f) => f.state === 'calm').length };
  });
  L.check('left in peace for a minute: they leap for the fun of it', fun.n >= 6, JSON.stringify(fun));
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const calm = await page.evaluate(() => {
    const d = window.__dive, P = d.P; d.fish.reset(); d.fish.spawnAt('skipper', -98, 0.8, -100, [0.3, 1.8], 6); P.pos.set(-98, -1, -122); let n = 0; const mem = d.fish.fish.filter((f) => f.sp.id === 'skipper');
    for (let k = 0; k < 60 * 40; k++) { d.fish.update(1 / 60, P, d.G.time += 1 / 60, null); n += mem.some((f) => f.state === 'fly') ? 1 : 0; }
    return n;
  });
  L.check('reduced motion: no leaps unless they are startled', calm === 0, String(calm));
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  }
  // pictures: from the water beside them, as a diver bobbing at the top sees it (the game's own camera), leaving and landing
  const pic = async (name, want) => {
    const s = await page.evaluate((want) => {
      const d = window.__dive, P = d.P, b = window.__b, x = -108, z = -100; d.G.paused = false; d.fish.reset(); P.pos.set(x, -2, z); P.dived = true; P.vel.set(0, 0, 0); P.yaw = 0.2; P.pitch = 0;
      b.swim({ x: x + 1, y: 0.4, z: z + 4 }, 1, 0.6, 4); P.pitch = 0; for (let i = 0; i < 240; i++) { P.yaw = 0.2; P.pitch = Math.min(P.pitch, 0.02); d.step(1 / 60); }   // up, and bobbing at the top: the camera comes up into the air
      const hold = (n) => { for (let i = 0; i < n; i++) d.step(1 / 60); };
      d.fish.spawnAt('skipper', P.pos.x + 1.2, 0.7, P.pos.z + 7.2, [0.3, 1.8], 6);
      const mem = () => d.fish.fish.filter((f) => f.sp.id === 'skipper'); hold(20);
      const g = mem()[0].group; g.funT = 0; let k = 0;
      for (; k < 600; k++) { hold(1); const up = mem().filter((f) => f.pos.y > 0.25).length, dn = mem().filter((f) => f.state === 'fly' && f.air.u > 0.93).length; if (want === 'up' ? up >= 4 : up >= 1 && dn >= 1) break; }
      d.G.paused = true; return { k, up: mem().filter((f) => f.pos.y > 0.25).length, surfaced: P.surfaced };
    }, want);
    await page.addStyleTag({ content: '#pause { opacity: 0 !important; }' });
    await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r)))));
    await page.screenshot({ path: `${L.SHOTS}/${tag}${name}.png` }); return s;
  };
  const p1 = await pic('gliding', 'up'); L.check('a picture with a gang in the air', p1.up >= 4, JSON.stringify(p1));
  await pic('splashdown', 'down');
  L.summary(h);
};
