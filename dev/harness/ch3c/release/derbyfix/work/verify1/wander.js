// racing, off anywhere: 150 random rides (start within 40 m of the course, any heading, random lazy steering, full stick, 8 s): stuck = under
// 1 m/s of ground for 2 s with the stick full. What is it against (floor or solid)? And how shallow does it get. RACE=0: the same, free riding.
const V = require('./q.js');
module.exports = async (page, h) => {
  await V.setup(page, h); const race = process.env.RACE !== '0', N = +(process.env.N || 150);
  await page.evaluate((race) => { const D = window.__ch3.parts.derby, Q = window.__q; if (race) { Object.assign(D.TUNE, { CAP: 1e9, TIMEOUT: 1e9 }); Q.go(); } else { Q.line; const R = window.__ch3.parts.ride, l = D.lineSpot; R.place('near'); R.h.pos.set(l.x - 3, -0.4, l.z + 2.5); R.mount(null, { seated: true }); Q.on = true; Q.tick(20); } }, race);
  const r = await page.evaluate(async ([race, N]) => {
    const W = await import('./js/world.js'), Q = window.__q, D = window.__ch3.parts.derby, R = window.__ch3.parts.ride, SOL = window.__dive.world.solids; let a = 12345; const rng = () => { a = (Math.imul(a, 1664525) + 1013904223) | 0; return (a >>> 0) / 4294967296; };
    const out = []; let shall = -99, shAt = null, arrows = 0, offs = 0, onArrow = 0, late = 0;
    for (let k = 0; k < N; k++) {
      let s, p; for (;;) { s = rng() * D.LEN; const l = (rng() - 0.5) * 80; p = D.posAt(s, l); if (W.floorY(p.x, p.z) < -1.8 && SOL.dist(p.x, -0.4, p.z) > 2 && (!race || true)) break; }
      const x0 = p.x, z0 = p.z; R.energy = 1; R.warp(x0, z0, rng() * 6.283); if (race) { D.me.s = s; D.me.offT = 0; D.me.wrongT = 0; D.me.prog = s; }
      let bias = (rng() - 0.5) * 0.8; Q.on = true; Q.my = 1; const hist = []; let stuckT = 0, worst = 0, at = null, off = 0;
      for (let i = 0; i < 240; i++) { if (i % 30 === 0) bias = (rng() - 0.5) * 1.2; Q.mx = bias; Q.tick(1); const q = R.h.pos; const f = W.floorY(q.x, q.z); if (f > shall) { shall = f; shAt = [+q.x.toFixed(1), +q.z.toFixed(1)]; }
        hist.push([q.x, q.z]); if (hist.length > 16) hist.shift(); if (i > 40) { const g = Math.hypot(hist[15][0] - hist[0][0], hist[15][1] - hist[0][1]) / 0.5; if (g < 1) { stuckT++; if (stuckT > worst) { worst = stuckT; at = [+q.x.toFixed(1), +q.z.toFixed(1), +f.toFixed(2), +SOL.dist(q.x, q.y, q.z).toFixed(2), +Q.my]; } } else stuckT = 0; }
        if (race) { const sh = !document.getElementById('ch3-back').classList.contains('hidden'), isOff = D.me.d > 9 && !D.inLane(q.x, q.z); off = isOff ? off + 1 : 0; if (off > 100) { offs++; if (!sh) late++; } if (sh && !isOff && D.me.wrongT < 0.1) onArrow++; if (D.me.done || D.stateName !== 'race') return { bad: D.stateName, k }; } }
      if (worst > 45) out.push([+(worst / 30).toFixed(1), ...at]);
    }
    return { stuck: out, shallowest: +shall.toFixed(2), shAt, offs, late, onArrow, st: D.stateName };
  }, [race, N]);
  console.log(JSON.stringify(r)); const floorStuck = (r.stuck || []).filter((q) => q[4] > 1.3 && q[3] > -1.7);
  V.check('never up a beach (floor under it never above -1.5)', r.shallowest <= -1.49, [r.shallowest, r.shAt]);
  if (race) { V.check('no too-shallow edge stops you (1.5 s)', !floorStuck.length, floorStuck); V.check('arrow whenever off for 3.3 s', r.late === 0, [r.offs, r.late]); V.check('no arrow on the course', r.onArrow < 10, String(r.onArrow)); console.log('stuck on solids', r.stuck.length); }
  else V.check('free riding: shores still stop it at least once', floorStuck.length > 0, String(floorStuck.length));
  V.summary(h);
};
