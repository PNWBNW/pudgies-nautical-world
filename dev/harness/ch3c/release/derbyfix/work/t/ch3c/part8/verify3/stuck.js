// Where does a full-stick rider stop dead on lap one around s 525-540? Run race3's bot (seed SEED) and, the first time the
// stallion is under 1 m/s mid-race (not helping), log where it is, what holds it, and take a screenshot.
const V = require('./v3lib.js');
module.exports = async (page, h) => {
  const seed = +(process.env.SEED || 36);
  await page.setViewportSize({ width: 844, height: 390 });
  await V.L.gotoWV(page, h, V.L.seed8()); await V.L.dive(page, 'snorkel'); await V.setup(page);
  await V.atLine(page, 1); await V.tapB(page);
  await page.evaluate((o) => window.__v3.start(o), { seed, help: true, react: 5, ringP: 0.3, wide: +(process.env.WIDE || 5), lag: +(process.env.LAG || 10) });
  let hit = null;
  for (let T = 0; T < 300 && !hit; T++) {
    hit = await page.evaluate(() => {
      const V = window.__v3, D = window.__ch3.parts.derby, R = window.__ch3.parts.ride, w = window.__dive.world;
      for (let i = 0; i < 15; i++) {
        V.ticks(1);
        const st = D.state();
        if (st.state === 'race' && st.raceT > 5 && R.speed < 1 && st.tangle.phase !== 'helping' && window.__ch3.C.act.word !== 'HELP' && !D.me.done) {
          const p = R.h.pos, yaw = R.yaw, ahead = [];
          for (const k of [1, 2, 3, 4]) { const x = p.x + Math.sin(yaw) * k, z = p.z + Math.cos(yaw) * k; ahead.push({ k, floor: +w.floorY?.(x, z)?.toFixed?.(2) }); }
          const fl = typeof w.floorY === 'function' ? w.floorY(p.x, p.z) : null;
          return { raceT: st.raceT, prog: st.prog, s: st.s, lat: st.lat, d: st.d, x: +p.x.toFixed(2), y: +p.y.toFixed(2), z: +p.z.toFixed(2), yaw: +yaw.toFixed(2), speed: +R.speed.toFixed(2), mx: V.mx, my: V.my, floorHere: fl, ahead, courseYaw: +Math.atan2(D.sample(st.s).tx, D.sample(st.s).tz).toFixed(2) };
        }
      }
      return D.me.done ? { done: true } : null;
    });
  }
  console.log('STUCK', JSON.stringify(hit));
  if (hit && !hit.done) {
    // hold it there a second more and look
    await page.evaluate(() => { window.__v3.ticks(20); });
    const more = await page.evaluate(() => { const R = window.__ch3.parts.ride; return { x: R.h.pos.x, z: R.h.pos.z, speed: R.speed }; });
    console.log('a moment later', JSON.stringify(more));
    await page.screenshot({ path: __dirname + '/shots/stuck-' + seed + '.png' });
    // the landmarks near
    const near = await page.evaluate(([x, z]) => { const w = window.__dive.world, L = w.landmarks || {}; const out = []; const walk = (o, path, depth) => { if (!o || depth > 3) return; if (typeof o.x === 'number' && typeof o.z === 'number') { const d = Math.hypot(o.x - x, o.z - z); if (d < 25) out.push(path + ' d=' + d.toFixed(1)); } if (typeof o === 'object') for (const k of Object.keys(o)) if (o[k] && typeof o[k] === 'object') walk(o[k], path + '.' + k, depth + 1); }; walk(L, 'L', 0); return out.slice(0, 30); }, [more.x, more.z]);
    console.log('near', JSON.stringify(near));
  }
};
