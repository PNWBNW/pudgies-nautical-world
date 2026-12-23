// Joshua's rule (penguins never stand on the sea floor; they swim or tread at the surface; riders stay seated on their
// stallions): the derby's people. On derby day at the line (Ma Hattie and the five on the grid), and on a won ('done')
// save after a reload (the riders back on their own loops). For each: pose, the mesh's y, the floor under them, whether
// a mount is under a 'sit' pose; and a screenshot from beside each one.
const V = require('./v3lib.js');
const MOB = process.argv.includes('--mobile');
const IDS = ['hattie', 'jinx', 'sunny', 'barnaby', 'rosa', 'abe'];
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  const look = async (tag) => {
    const out = await page.evaluate(async (ids) => {
      const W = await import('./js/world.js');
      const c = window.__ch3, cb = c.parts.cowboys, D = c.parts.derby;
      return ids.map((id) => { const f = cb.folk[id]; if (!f) return { id, missing: true };
        const p = f.mesh.position, fl = W.floorY(p.x, p.z);
        const drv = D.riders.find((r) => r.id === id);
        const mount = f.rider?.mount || (drv && drv.h && drv.h.visible ? drv.h.group : null);
        return { id, pose: f.pose, vis: f.mesh.visible, y: +p.y.toFixed(2), floor: +fl.toFixed(2), aboveFloor: +(p.y - fl).toFixed(2), mountVis: !!(mount && mount.visible), mountY: mount ? +mount.position?.y?.toFixed?.(2) : null, driven: !!f.driven, x: +p.x.toFixed(1), z: +p.z.toFixed(1) }; });
    }, IDS);
    for (const o of out) console.log(tag.padEnd(10), JSON.stringify(o));
    return out;
  };
  const shotBeside = async (tag, o) => {
    await page.evaluate(([x, z]) => { const d = window.__dive, P = d.P, V = window.__v3, R = window.__ch3.parts.ride; if (R.riding) R.dismount(); for (let i = 0; i < 50; i++) { P.pos.set(x + 4.5, -0.45, z - 4.5); P.vel.set(0, 0, 0); P.yaw = Math.atan2(-4.5, 4.5); P.pitch = -0.1; V.tick(); } }, [o.x, o.z]);
    await page.waitForTimeout(250);
    await page.screenshot({ path: __dirname + `/shots/surface-${tag}-${o.id}${MOB ? '-m' : ''}.png` });
  };
  // derby day, at the line
  await V.L.gotoWV(page, h, V.L.seed8()); await V.L.dive(page, 'snorkel'); await V.setup(page);
  await page.evaluate(() => { for (let i = 0; i < 30; i++) window.__v3.tick(); });
  const a = await look('line');
  for (const o of a) if (o.vis) V.check(`line: ${o.id} at the surface (${o.pose}), not on the floor`, o.y > -1 && (o.pose !== 'stand') && (o.pose !== 'sit' || o.mountVis), JSON.stringify(o));
  await shotBeside('line', a.find((o) => o.id === 'hattie'));
  await shotBeside('line', a.find((o) => o.id === 'abe'));
  // a won save, reloaded: the riders back on their loops
  await V.L.gotoWV(page, h, V.L.seed8({ step: 'done', done: true, derbyWon: true, helpedAbe: true, tries: 1 }, 1, 'done')); await V.L.dive(page, 'snorkel'); await V.setup(page);
  await page.evaluate(() => { for (let i = 0; i < 60; i++) window.__v3.tick(); });
  const b = await look('done');
  for (const o of b) if (o.vis) V.check(`done save: ${o.id} at the surface (${o.pose}), not on the floor`, o.y > -1 && o.pose !== 'stand' && (o.pose !== 'sit' || o.mountVis), JSON.stringify(o));
  for (const id of ['sunny', 'rosa', 'abe', 'jinx']) { const o = b.find((q) => q.id === id); if (o && o.vis) await shotBeside('done', o); }
  V.summary(h);
};
