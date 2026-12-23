// Racing, a too-shallow edge slides you along and slows you, never stops you, and never lets you up the beach; the way-back arrow shows
// once you are really off the course for 3 s, and not while you are on it. Free riding (no race) still stops at the shore.
// Full stick, no steering (and once steering hard into the shore), from the ropes straight at Marlow's beach and Saddle Key, many headings.
const V = require('../ch3c/part8/verify3/v3lib.js');
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await V.L.gotoWV(page, h, V.L.seed8()); await V.L.dive(page, 'snorkel'); await V.setup(page);
  const go = (x, z, yaw, s, mx, secs, race) => page.evaluate(async ([x, z, yaw, s, mx, secs, race]) => {
    const W = await import('./js/world.js'), V = window.__v3, c = window.__ch3, D = c.parts.derby, R = c.parts.ride, SOL = window.__dive.world.solids;
    R.warp(x, z, yaw); if (race) { D.me.s = s; D.me.offT = 0; D.me.wrongT = 0; }
    V.on = true; V.my = 1; V.mx = mx; let top = -99, minV = 99, slow = 0, arrowAt = null, offAt = null, wrong = 0, shoreT = 0, rock = 0, rock0 = 0, shoreMin = 99, moved = 0, lx = x, lz = z, minGnd = 99; const w = [];
    for (let i = 0; i < secs * 30; i++) { V.tick(); const p = R.h.pos, f = W.floorY(p.x, p.z); top = Math.max(top, f); if (f > -1.62) shoreT++; if (SOL.dist(p.x, p.y, p.z) < 1.15 || SOL.dist(p.x + Math.sin(R.yaw) * 1.7, p.y, p.z + Math.cos(R.yaw) * 1.7) < 0.8) rock++; else if (i > 45 && f > -1.7) shoreMin = Math.min(shoreMin, rock0 > 0 ? 99 : R.speed); rock0 = rock ? Math.max(rock0, 1) : 0;
      w.push([p.x, p.z]); if (w.length > 16) w.shift(); if (i > 45) { minV = Math.min(minV, R.speed); minGnd = Math.min(minGnd, Math.hypot(w[15][0] - w[0][0], w[15][1] - w[0][1]) / 0.5); }
      if (race) { const sh = !document.getElementById('ch3-back').classList.contains('hidden'); if (D.me.d > 9 && !D.inLane(p.x, p.z) && offAt === null) offAt = i / 30; if (sh && arrowAt === null) arrowAt = i / 30; } }
    const p = R.h.pos; return { end: [+p.x.toFixed(1), +p.z.toFixed(1)], shallowest: +top.toFixed(2), shoreMin: +shoreMin.toFixed(1), minV: +minV.toFixed(1), minGnd: +minGnd.toFixed(1), vEnd: +R.speed.toFixed(1), shoreT: +(shoreT / 30).toFixed(1), rockT: +(rock / 30).toFixed(1), offAt, arrowAt, d: +(race ? D.me.d : 0).toFixed(1), st: D.stateName };
  }, [x, z, yaw, s, mx, secs, race]);
  await V.atLine(page, 1);
  // free riding first (no race): the shore stops it
  const free = await go(20, -34, Math.PI, 0, 0, 6, false); console.log('free', JSON.stringify(free));
  V.check('free riding: a shore still stops it, and it is not up the beach', free.vEnd < 1 && free.shallowest <= -1.49, JSON.stringify(free));
  const free2 = await go(0, 27, 0, 0, 0, 6, false); console.log('free key', JSON.stringify(free2)); V.check('free riding: Saddle Key too', free2.vEnd < 1 && free2.shallowest <= -1.49, JSON.stringify(free2));
  await V.atLine(page, 1); await V.tapB(page); await page.evaluate(() => { const V = window.__v3; V.on = true; V.my = 0; for (let i = 0; i < 150; i++) V.tick(); });
  for (const [name, x, z, s] of [['Marlow', 5, -33, 537], ['Marlow west', -18, -33, 560], ['Marlow east', 20, -34, 522], ['Saddle Key', 0, 26, 537], ['Saddle Key north', 4, 52, 250]])
    for (const [hd, yaw, mx] of [['straight', x < 0 && z < 0 ? 2.8 : Math.PI, 0], ['slant', 2.4, 0], ['slant other', -2.4, 0], ['steering into it', -2.0, 0.5], ['steering into it, other', 2.0, -0.5]]) {
      const y = name === 'Saddle Key' ? Math.PI - yaw : yaw, m = name === 'Saddle Key' ? -mx : mx;
      const r = await go(x, z, y, s, m, 7, true); console.log(name, hd, JSON.stringify(r));
      V.check(`race ${name} ${hd}: never stops, never up the beach`, (r.minGnd > 2 || r.rockT > 0.1) && r.shoreMin > 4 && r.shallowest <= -1.49, JSON.stringify(r));
      if (r.offAt !== null && r.offAt < 3.5 && r.d > 9) V.check(`race ${name} ${hd}: the arrow shows 3 s after leaving the course`, r.arrowAt !== null && r.arrowAt < r.offAt + 3.6, JSON.stringify([r.offAt, r.arrowAt])); }
  await page.screenshot({ path: __dirname + '/shots/shore-arrow.png' });
  V.summary(h);
};
