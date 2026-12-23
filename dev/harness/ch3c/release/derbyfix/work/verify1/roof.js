// racing over the Wet Barn: from the inner rope steering in over the roof at several angles, then (after 2 s) steering for the course as the
// arrow says. How long till it is back within the ropes? And from standing on each spot of the roof.
const V = require('./q.js');
module.exports = async (page, h) => {
  await V.setup(page, h);
  await page.evaluate(() => { const D = window.__ch3.parts.derby; Object.assign(D.TUNE, { CAP: 1e9, TIMEOUT: 1e9 }); window.__q.go(); });
  const r = await page.evaluate(() => {
    const Q = window.__q, D = window.__ch3.parts.derby, R = window.__ch3.parts.ride, SOL = window.__dive.world.solids, o = { enter: [], spot: [] };
    const back = (max = 20) => { let i = 0; for (; i < max * 30; i++) { const T = D.posAt(D.me.s + 12, 0); Q.mx = Math.max(-1, Math.min(1, -Q.ang(Math.atan2(T.x - R.h.pos.x, T.z - R.h.pos.z), R.yaw) * 2)); Q.tick(1); if (D.me.d < 6) break; } return +(i / 30).toFixed(1); };
    Q.on = true; Q.my = 1;
    for (const s of [580, 585, 590, 595, 599]) for (const a of [0.2, 0.4, 0.7, 1.1]) { const p = D.posAt(s, 6), t = D.sample(s), y = Math.atan2(t.tx, t.tz); R.warp(p.x, p.z, y - a); D.me.s = s; R.mods.kick = 9; Q.mx = 0; const tr = []; for (let i = 0; i < 60; i++) { Q.tick(1); if (i % 12 === 11) tr.push([+R.h.pos.x.toFixed(1), +R.h.pos.z.toFixed(1), +R.speed.toFixed(1), +D.me.lat.toFixed(1)]); } const arrow = !document.getElementById('ch3-back').classList.contains('hidden'); o.enter.push([s, a, JSON.stringify(tr), 'arrow ' + arrow, 'back in ' + back()]); }
    for (let x = -52; x <= -42; x += 2) for (let z = -55; z <= -45; z += 2) for (const y of [0, 1.57, 3.14, -1.57]) { R.warp(x, z, y); const q = D.project(x, z, 595, 20, 20); D.me.s = q.s; const lat = +q.lat.toFixed(1); Q.tick(1); o.spot.push([x, z, y, lat, back()]); }
    return o; });
  for (const e of r.enter) console.log(e.join(' | ')); const bad = r.spot.filter((q) => q[4] > 6); console.log('spots slow to leave', bad.length, 'of', r.spot.length, JSON.stringify(bad.slice(0, 40)));
  V.check('steered in over the roof and back: within 8 s', r.enter.every((e) => +e[4].slice(8) < 8), ''); V.check('no roof spot holds you 6 s', !bad.length, String(bad.length));
  V.summary(h);
};
