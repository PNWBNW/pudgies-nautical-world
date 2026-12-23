// verify1 (part 10): penguins swim (Joshua's call, doc "Decided" 10; Addendum 10 and 12). After the chapter, with a
// harder derby picked: Ma Hattie at the line treads water at the surface with water under her feet; the riders sit on
// their stallions; after the race the riders by the arch are seated. Pictures from 1 to 2 m deep and at the surface,
// from several sides; numbers: each penguin's root height and the sea floor under it.
const L = require('../lib.js');
module.exports = async (page, h) => {
  const { check } = L;
  await page.setViewportSize({ width: 844, height: 390 });
  await L.gotoWV(page, h, L.seedDone()); await L.dive(page, 'snorkel'); await L.setup(page); await page.evaluate(L.rbInPage); await page.waitForTimeout(400);
  const folk = () => page.evaluate(() => {
    const c = window.__ch3, cb = c.parts.cowboys, w = window.__dive.world, out = {};
    for (const [id, f] of Object.entries(cb.folk)) {
      if (!f.on) continue;
      const x = f.pos.x, z = f.pos.z, fl = -w.floorDepth(x, z);
      out[id] = { x: +x.toFixed(1), y: +f.pos.y.toFixed(2), z: +z.toFixed(1), floor: +fl.toFixed(2), depth: +(-fl).toFixed(2), gap: +(f.pos.y - (f.h || 1.6) * 0.5 - fl).toFixed(2), kind: f.kind, idle: f.idle || f.pose || null };
    }
    return out;
  });
  // at done, before a pick: who is where
  { const hz = await page.evaluate(() => window.__ch3.parts.cowboys.where('hattie')); await L.put(page, hz.x - 6, -0.5, hz.z - 6, 0.78, 0, 40); }
  const f0 = await folk();
  console.log('FOLK done/off', JSON.stringify(f0));
  await page.evaluate(() => window.__ch3.parts.derby.choose('crown'));
  await L.run(page, 2);
  { const hz = await page.evaluate(() => window.__ch3.parts.cowboys.where('hattie')); await L.put(page, hz.x - 6, -0.5, hz.z - 6, 0.78, 0, 40); }
  const f1 = await folk();
  console.log('FOLK line', JSON.stringify(f1));
  const ha = f1.hattie;
  check('Ma Hattie at the line is in the water at the surface (root within 0.6 m of it)', ha && ha.y > -0.9 && ha.y < 0.3, JSON.stringify(ha));
  check('the sea under Ma Hattie at the line is at least 3 m deep', ha && ha.depth >= 3, JSON.stringify(ha));
  const ls = await page.evaluate(() => { const D = window.__ch3.parts.derby; const hz = window.__ch3.parts.cowboys.where('hattie'); return { ls: D.lineSpot, hz }; });
  // pictures: from 1.5 m deep, four sides, looking at her; at the surface
  const shots = [];
  for (const [k, ang] of [['s', 0], ['e', 1.57], ['n', 3.14], ['w', 4.71]]) {
    const pos = await page.evaluate(([ang]) => { const hz = window.__ch3.parts.cowboys.where('hattie'); return { x: hz.x - Math.sin(ang) * 6, z: hz.z - Math.cos(ang) * 6, yaw: ang }; }, [ang]);
    await L.put(page, pos.x, -1.6, pos.z, pos.yaw, 0.12, 40);
    await page.waitForTimeout(250);
    const p = __dirname + `/shots/look-hattie-line-${k}.png`; await page.screenshot({ path: p, scale: 'css' }); shots.push(p);
  }
  // the riders on the grid, from below
  const g = await page.evaluate(() => { const D = window.__ch3.parts.derby; const r = D.riders.filter((r) => r.h).map((r) => ({ id: r.id, x: +r.h.pos.x.toFixed(1), y: +r.h.pos.y.toFixed(2), z: +r.h.pos.z.toFixed(1) })); return r; });
  console.log('GRID', JSON.stringify(g));
  if (g.length) { await L.put(page, g[2].x - 6, -1.4, g[2].z - 2, Math.atan2(6, 2), 0.15, 40); await page.waitForTimeout(250); await page.screenshot({ path: __dirname + '/shots/look-grid-below.png', scale: 'css' }); }
  // and the pier at done from the water: the board, whoever is about
  await page.evaluate(() => { const D = window.__ch3.parts.derby; D.choose('coral'); });
  const f2 = await folk();
  await page.evaluate(() => { const D = window.__ch3.parts.derby, P = window.__dive.P; for (let i = 0; i < 40; i++) { P.pos.set(D.board.x + 2, -1.5, D.board.z + 9); P.vel.set(0, 0, 0); P.yaw = Math.PI; P.pitch = 0.25; window.__b.tick(); } });
  await page.waitForTimeout(250); await page.screenshot({ path: __dirname + '/shots/look-board-water.png', scale: 'css' });
  // any ranch penguin (not a rider) whose feet are within 0.5 m of the floor
  const all = { ...f0, ...f1 };
  const grounded = Object.entries(all).filter(([id, f]) => f.kind !== 'ride' && f.gap < 0.5);
  console.log('GROUNDED?', JSON.stringify(grounded));
  check('no ranch penguin (not riding) has its feet within 0.5 m of the sea floor', grounded.length === 0, JSON.stringify(grounded));
  L.summary(h);
};
