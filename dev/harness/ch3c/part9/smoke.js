// smoke: the snails part loads; where everything ended up; console errors
const L = require('../part8/lib.js');
module.exports = async (page, h) => {
  const errs = []; page.on('pageerror', (e) => errs.push(String(e))); page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errs.push(m.text()); });
  await L.gotoWV(page, h, L.seed6('graze', { talked: ['hello', 'hattie', 'dusty'], seenOpening: true }));
  await L.dive(page, 'snorkel');
  await page.waitForTimeout(800);
  const o = await page.evaluate(() => {
    const S = window.__ch3.parts.snails, w = window.__dive.world;
    if (!S) return { none: true };
    const r = (v) => +(+v).toFixed(2);
    return {
      spots: S.spots.map((s) => [s.id, r(s.x), r(s.y), r(s.z), 'up', r(s.up.x), r(s.up.y), r(s.up.z), 'fl', r(w.floorDepth(s.x, s.z)), 'sd', r(w.solidDist(new window.__dive.P.pos.constructor(s.x, s.y, s.z)))]),
      wb: S.wbabies.length, slugs: S.slugSpots.length, state: S.state(),
      folk: ['hollis', 'pip', 'tumble', 'hattie'].map((id) => { const f = window.__ch3.parts.cowboys.folk[id]; return [id, f.spot.x, f.spot.z, r(w.floorDepth(f.spot.x, f.spot.z))]; }),
    };
  });
  console.log(JSON.stringify(o, null, 0));
  console.log('errors', JSON.stringify(errs.slice(0, 10)));
};
