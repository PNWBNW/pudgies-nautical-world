const L = require('./v2lib.js');
module.exports = async (page, h) => {
  await L.gotoWV(page, h, L.seedV('mend'));
  await L.dive(page, 'snorkel'); await L.v2(page);
  const r = await page.evaluate(() => { const c = window.__ch3, d = window.__dive, sn = c.parts.snails, Lm = d.world.landmarks, B = window.__b;
    const f = (v) => v && { x: +v.x.toFixed(1), y: v.y !== undefined ? +v.y.toFixed(2) : undefined, z: +v.z.toFixed(1) };
    return { spots: sn.spots.map((s) => ({ id: s.id, c: f(sn.centre(s.id)), up: f(s.up), floor: +(-d.world.floorDepth(s.x, s.z)).toFixed(2), app: B.spotFor(s.id) && f(B.spotFor(s.id)) })), spawn: f(Lm.spawn), P: f(d.P.pos), key: f(Lm.saddleKey), tank: sn.TANK, marlow: f(Lm.marlow), barn: { door: f(Lm.wetBarn.door), pocket: f(Lm.wetBarn.pocket), x0: Lm.wetBarn.x0, x1: Lm.wetBarn.x1, z0: Lm.wetBarn.z0, z1: Lm.wetBarn.z1 }, pools: Lm.pools, flats: (Lm.flats||[]).map((q)=>({id:q.id,x:q.x,z:q.z,r:q.r})), corrals: (Lm.corrals||[]).map((q)=>({x:q.x,z:q.z,r:q.r})), folk: c.parts.cowboys.SPOTS && Object.fromEntries(['hollis','pip','tumble','hattie'].map((k)=>[k, f(c.parts.cowboys.SPOTS[k])])), slugs: sn.slugSpots.length, wbabies: sn.wbabies.length, islands: (Lm.islands||[]).map((q)=>f(q)) }; });
  console.log(JSON.stringify(r, null, 1));
  L.summary(h);
};
