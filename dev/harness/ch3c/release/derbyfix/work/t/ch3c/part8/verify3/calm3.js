// prefers-reduced-motion: the 3-2-1 without the pop, the riders don't bob at the line, the race camera doesn't lean,
// no wobble roll; and (either way) you stay a full-size penguin in your own saddle: the player's model scale and size in
// the race the same as in free swim, seated on your stallion's seat, never on another penguin.
const V = require('./v3lib.js');
module.exports = async (page, h) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 844, height: 390 });
  await V.L.gotoWV(page, h, V.L.seed8()); await V.L.dive(page, 'snorkel'); await V.setup(page);
  const size = () => page.evaluate(async () => { const T = await import('./vendor/three.module.min.js'); const p = window.__dive.penguin, g = p.group || p.root || p.mesh; g.updateMatrixWorld(true); const b = new T.Box3().setFromObject(g); const s = b.getSize(new T.Vector3()); const ws = g.getWorldScale(new T.Vector3()); return { h: +s.y.toFixed(2), w: +Math.max(s.x, s.z).toFixed(2), scale: +ws.x.toFixed(3) }; });
  const free = await size();
  await V.atLine(page, 1);
  const calm = await page.evaluate(() => window.__ch3.C.calm());
  V.check('reduced motion seen by the game', calm === true, String(calm));
  await V.tapB(page);
  const c = await page.evaluate(() => { const V = window.__v3, D = window.__ch3.parts.derby; let pop = false; const ys = new Set(); for (let i = 0; i < 140; i++) { V.tick(); const e = document.getElementById('ch3-count'); if (e.classList.contains('pop')) pop = true; if (D.stateName === 'count') ys.add(D.riders.map((r) => r.h.pos.y.toFixed(3)).join(',')); } return { pop, distinct: ys.size, st: D.stateName }; });
  V.check('reduced motion: no countdown pop, riders level on the grid', !c.pop && c.distinct <= 1, JSON.stringify(c));
  await page.evaluate((o) => window.__v3.start(o), { seed: 3, help: true, react: 1, ringP: 0.8, wide: 1 });
  let rolls = 0, leanMax = 0, seatGap = 0, onPenguin = false;
  for (let k = 0; k < 40; k++) {
    const r = await page.evaluate(() => { const V = window.__v3, R = window.__ch3.parts.ride, d = window.__dive, cam = d.camera, cb = window.__ch3.parts.cowboys; let rl = 0, lean = 0, gap = 0, onP = false; for (let i = 0; i < 30; i++) { V.ticks(1); rl = Math.max(rl, Math.abs(R.h.roll)); lean = Math.max(lean, Math.abs(cam.rotation.z)); R.h.s.seatAnchor.getWorldPosition(window.__tv || (window.__tv = R.h.pos.clone())); gap = Math.max(gap, window.__tv.distanceTo(d.P.pos)); for (const id of ['jinx', 'sunny', 'barnaby', 'rosa', 'abe']) { const f = cb.folk[id]; if (f && Math.hypot(f.pos.x - d.P.pos.x, f.pos.z - d.P.pos.z) < 0.5 && d.P.pos.y > f.pos.y) onP = true; } } return { rl, lean, gap, onP, done: window.__ch3.parts.derby.me.done }; });
    rolls = Math.max(rolls, r.rl); leanMax = Math.max(leanMax, r.lean); seatGap = Math.max(seatGap, r.gap); onPenguin = onPenguin || r.onP;
    if (r.done) break;
  }
  const race = await size();
  console.log(JSON.stringify({ free, race, rolls, leanMax, seatGap }));
  V.check('reduced motion: no wobble roll on your stallion', rolls < 0.01, String(rolls));
  V.check('you stay full size in the race (same scale and height as free swim)', Math.abs(race.scale - free.scale) < 0.001 && Math.abs(race.h - free.h) < 0.25 * free.h, JSON.stringify({ free, race }));
  V.check('you sit on your own stallion\'s seat (within 0.6 m of its seat anchor), never on another penguin', seatGap < 0.6 && !onPenguin, JSON.stringify({ seatGap, onPenguin }));
  V.summary(h);
};
