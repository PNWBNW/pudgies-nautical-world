// a real squid, swum at with the forward key: MAP KIND SIZE TAG
const C = require('./common.js'), E = process.env, D = __dirname + '/shots';
module.exports = async (page, h) => {
  await C.open(page, h, E.MAP, E.SIZE);
  const found = await page.evaluate((kind) => {
    const d = __dive, { P } = d; const deep = { squib: -20, jetter: -65, shiver: -36, wvsquid: -12 }[kind];
    let q = null;
    for (let a = 0; a < 60 && !q; a++) { const r = 40 + (a % 6) * 25, t = a * 1.1; P.pos.set(Math.cos(t) * r, deep, Math.sin(t) * r); P.vel.set(0, 0, 0);
      for (let i = 0; i < 8 && !q; i++) { P.air = 90; P.pos.y = deep; d.step(0.1); q = V.all.find((x) => x.sp.id === kind && !x.dead && x.pos.distanceTo(P.pos) < 60); } }
    window.Q = q; return q && { pos: q.pos.toArray().map(Math.round), inks: q.inks, state: q.state };
  }, E.KIND);
  console.log('squid', JSON.stringify(found)); if (!found) return;
  await page.waitForTimeout(3000);
  const start = await page.evaluate(() => { const d = __dive, { P } = d; const q = Q.pos; let best = null;
    for (let i = 0; i < 24; i++) { const a = i / 24 * 6.283, x = q.x + Math.cos(a) * 9, z = q.z + Math.sin(a) * 9, y = q.y + 1.5; const s = d.world.solids.dist(x, y, z); if (!best || s > best[0]) best = [s, x, y, z]; }
    P.pos.set(best[1], best[2], best[3]); P.vel.set(0, 0, 0); return best[0]; });
  await page.keyboard.down('KeyW');
  const r = await page.evaluate(() => { const d = __dive, { P } = d; let t = 0; const log = [];
    while (P.inkT <= 0 && t < 900) { const v = Q.pos.clone().sub(P.pos); P.yaw = Math.atan2(v.x, v.z); P.pitch = Math.atan2(v.y, Math.hypot(v.x, v.z)); P.air = 90; d.step(1 / 30); t++; if (t % 30 === 0) log.push(Q.state + ':' + v.length().toFixed(1)); }
    return { frames: t, inkT: P.inkT, dist: Q.pos.distanceTo(P.pos), inks: Q.inks, log: log.slice(-12).join(' '), clouds: d.fx.inkClouds?.length }; });
  console.log('hit', JSON.stringify(r), 'solid', start.toFixed(1));
  let was = 0;
  for (const t of (E.TIMES || '0.13,0.33,1,2,3').split(',').map(Number)) {
    await page.evaluate((dt) => V.step(dt), t - was); was = t;
    await C.trio(page, D, `${E.TAG}-${t}`);
    console.log(t, JSON.stringify(await page.evaluate(() => ({ inkT: +__dive.P.inkT.toFixed(2), clouds: __dive.fx.inkClouds?.map((c) => [+c.pos.distanceTo(__dive.P.pos).toFixed(1), +(c.near ?? -1).toFixed(2)].join('/')).join(' '), lock: !!__dive.G.lock }))));
  }
  await page.keyboard.up('KeyW');
};
