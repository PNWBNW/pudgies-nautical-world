// 3+ minutes of real swimming (stick, dash, breath; no teleports) round the lagoon on mending day (folk out). Every fish checked every step.
const L = require('./lib.js');
module.exports = async (page, h) => {
  if (L.mob) await page.setViewportSize({ width: 844, height: 390 });
  await L.gotoWV(page, h, L.seed7()); await L.dive(page); await L.setup(page);
  await page.evaluate(() => { window.__dive.G.paused = false; });
  const acc = { fr: 0, amb: 0, bad: {}, ex: {}, glides: 0, stuck: {}, pairN: 0, pairNear: 0, apart: 0, vis: 0, visN: 0, hist: {} };
  for (let part = 0; part < 9; part++) {
    const r = await page.evaluate((part) => {
      const d = window.__dive, P = d.P, b = window.__b, w = d.world, S = w.solids, SR = S.withRocks || S, LM = w.landmarks, dt = 1 / 30;
      const T = window.__T || (window.__T = { way: [[-98, -112], [-76, -98], [-60, -45], [-33, -62], [-40, -73], [0, -90], [42, -72], [60, -50], [55, 20], [55, 70], [20, 50], [22, 10], [2, 8], [-46, 24], [-84, 60], [-84, 104], [-110, 80], [-112, 14], [-112, -30], [-90, -60]], i: 0, breath: false, states: new Map(), air: new Map(), apart: new Map(), n: 0 });
      const o = { fr: 0, amb: 0, bad: {}, ex: {}, glides: 0, stuck: {}, pairN: 0, pairNear: 0, apart: 0, folk: 0, fly: 0, flyMinFloor: 99, hist: {} }, note = (k, m) => { o.bad[k] = (o.bad[k] || 0) + 1; if (!o.ex[k]) o.ex[k] = m; };
      const folk = window.__ch3.parts.cowboys.list, V = b.V, v = new V(), B = window.__ch3.parts.cowboys.B || null;
      b.bot = true;
      for (let t = 0; t < 24; t += dt) {
        const q = T.way[T.i % T.way.length]; if (P.air < 8) T.breath = true; if (T.breath && P.air > 16) T.breath = false;
        v.set(q[0], T.breath ? 0.3 : -1.6 - (T.i % 3) * 0.6, q[1]); b.aim(v, 0.2); b.thr = 1; if (Math.hypot(P.pos.x - q[0], P.pos.z - q[1]) < 5) T.i++;
        T.n++; if (T.n % 170 === 0) b.press('a'); else b.tick(dt);
        o.folk = Math.max(o.folk, folk.filter((f) => f.on).length);
        const chk = (x, y, z, s, id, st, seen) => {
          if (SR.dist(x, y, z) < -0.02) note('rock', [id, st, x.toFixed(1), y.toFixed(1), z.toFixed(1), S.dist(x, y, z).toFixed(2), SR.dist(x, y, z).toFixed(2)]);
          const fd = w.floorDepth ? w.floorDepth(x, z) : 9; if (y < -fd - 0.05) note('sand', [id, st, x.toFixed(1), y.toFixed(1), z.toFixed(1), fd.toFixed(2)]);
          if (y > 0.05 && st !== 'fly') note('outOfWater', [id, st, y.toFixed(2)]);
          for (const c of LM.corrals) if (Math.hypot(x - c.x, z - c.z) < c.r - 0.2 && y < 0) note('corral', [id, st, c.id]);
          for (const f of folk) if (f.on && Math.hypot(f.pos.x - x, f.pos.y - y, f.pos.z - z) < 0.7) note('folk', [id, st, f.id]);
          if (Math.hypot(P.pos.x - x, P.pos.y - y, P.pos.z - z) < 0.55 && !P.dashing) note('diver', [id, st]);
        };
        for (const f of d.fish.fish) {
          if (f.dead) continue; if (f.sp.quirk === 'bury' || f.state === 'hide') continue; o.fr++;
          chk(f.pos.x, f.pos.y, f.pos.z, f.sp.size, f.sp.id, f.state);
          if (!Number.isFinite(f.pos.x + f.pos.y + f.pos.z)) note('NaN', [f.sp.id, f.state]);
          const a = T.states.get(f) || { s: '', t: 0 }; if (a.s !== f.state) { if (f.state === 'fly') o.glides++; a.s = f.state; a.t = 0; T.states.set(f, a); } a.t += dt; if (f.sp.id === 'skipper' || f.sp.id === 'flutter') { const k = f.sp.id + ':' + f.state; if (f.state !== 'calm') o.stuck[k] = Math.max(o.stuck[k] || 0, a.t); o.hist[k] = (o.hist[k] || 0) + 1; }
          if (f.state === 'fly' && f.pos.y > 0) { o.fly++; o.flyMinFloor = Math.min(o.flyMinFloor, w.floorDepth(f.pos.x, f.pos.z)); }
        }
        d.fish.shoals && d.fish.shoals.each((x, y, z, s, seen) => { if (!seen) return; o.amb++; chk(x, y, z, s, 'little', ''); });
        for (const g of d.fish.groups) if (g.sp.id === 'flutter') { const m = g.members.filter((f) => !f.dead); if (m.length < 2) { if (!m.length) continue; continue; } o.pairN++; const a = m[0].pos.distanceTo(m[1].pos); if (a < 2.5) { o.pairNear++; T.apart.set(g, 0); } else { const u = (T.apart.get(g) || 0) + dt; T.apart.set(g, u); o.apart = Math.max(o.apart, u); } }
      }
      b.bot = false; o.at = [P.pos.x | 0, P.pos.z | 0]; o.wp = T.i; o.fish = d.fish.fish.length; return o;
    }, part);
    for (const k of ['fr', 'amb', 'glides', 'pairN', 'pairNear']) acc[k] += r[k]; for (const k in r.bad) acc.bad[k] = (acc.bad[k] || 0) + r.bad[k]; Object.assign(acc.ex, r.ex); for (const k in r.stuck) acc.stuck[k] = +Math.max(acc.stuck[k] || 0, r.stuck[k]).toFixed(1); for (const k in r.hist) acc.hist[k] = (acc.hist[k] || 0) + r.hist[k]; acc.apart = Math.max(acc.apart, r.apart); acc.folk = Math.max(acc.folk || 0, r.folk); acc.minFloor = Math.min(acc.minFloor ?? 99, r.flyMinFloor);
    console.log(part, JSON.stringify(r.at), 'wp', r.wp, 'fish', r.fish, 'bad', JSON.stringify(r.bad), 'glides', r.glides);
  }
  console.log('TOTAL', JSON.stringify(acc));
  if (L.SEA) { L.check('no fish in anything', Object.keys(acc.bad).filter((k) => k !== 'diver').length === 0, JSON.stringify(acc.ex)); L.check('pairs', acc.pairNear / acc.pairN > 0.9 && acc.apart < 5, (acc.pairNear / acc.pairN).toFixed(3) + ' ' + acc.apart.toFixed(1)); L.check('glides, over water', acc.glides > 5 && acc.minFloor > 1, acc.glides + ' ' + acc.minFloor); L.check('nobody stuck in a state', Object.entries(acc.stuck).every(([k, v]) => k.endsWith('seek') || v < 8), JSON.stringify(acc.stuck)); }
  L.summary(h);
};
