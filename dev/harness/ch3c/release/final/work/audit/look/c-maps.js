// the maps from the player's own camera. MAPS=reef,rime,waterville SIZES=desk,land,up HUD=1
const A = require('./lib.js');
module.exports = async (p0, h) => {
  const maps = (process.env.MAPS || 'reef,rime,waterville').split(','), sizes = (process.env.SIZES || 'desk').split(',');
  const only = (process.env.SHOW || '').split(',').filter(Boolean);
  for (const size of sizes) { const page = await A.at(h, size);
    for (const map of maps) {
      await A.goto(page, h, A.seedDone({ step: 'done' }, { snailsGiven: ['s1', 's2'] }), map); await A.startDive(page, 'snorkel'); if (map === 'waterville') await A.setup(page);
      let S = [];
      if (map === 'reef') S = [['spawn', null], ['shore', 0, -0.4, -40, 0], ['reef', 40, -9, 40, 1.57], ['reef2', -45, -12, 30, 0], ['twilight', 70, -24, 60, 1.57], ['mazein', -35, -14, 72, 0], ['mazehall', -37, -34.5, 89.5, 0], ['mazeshard', -30.5, -46.5, 116.5, 0], ['forest', 60, -45, 130, 0], ['deep', 0, -75, 170, 0], ['deep98', 0, -96, 200, 3.14]];
      if (map === 'rime') S = await page.evaluate(() => { const w = window.__dive.world, L = w.landmarks, pg = L.pupsPlayground, wp = L.warningPost, cb = L.crownBerg, te = L.trenchEnd, c = L.clam, hl = L.seaIce.holes[0], k = w.forests[0], t = w.trenchAt(30); const g = (pg.grottos || [])[0];
        return [['spawn', null], ['kelp', k.x, -4, k.z, 0], ['post', wp.x, -12, wp.z - 14, 0], ['play', pg.x, -40, pg.z - 10, 0], ['pit', pg.pit.x - 20, pg.pit.rim + 6, pg.pit.z, 1.57], ['crown', cb.x, -0.6, cb.z - 40, 0], ['crownbelow', cb.x, -30, cb.z - 25, 0], ['icehole', hl.x, -6, hl.z - 8, 0], ['trench', 30, -40, t.z, 1.57], ['trenchend', te.x - 10, -95, te.z, 1.57], ['clam', c.x, c.y + 2, c.z - 9, 0], ...(g ? [['grotto', g.inside.x, g.inside.y, g.inside.z, 0]] : [])]; });
      if (map === 'waterville') S = [['spawn', null], ['pier', -33, -0.3, -66, 0], ['pierwest', -72, -0.3, -58, 1.2], ['barnin', -47, -4, -58, 0], ['corral1', -40, -2.6, -78, 3.14], ['saddle', 0, -0.3, 20, 0], ['tank', 4, -1.2, 26, 0], ['weedA', -106, -2, 82, -0.7], ['flatA', -80, -1.6, 104, -0.8], ['pool', -52, -3, -112, 3.14], ['marlow', 20, -0.3, -88, -0.5], ['course', 60, -1.6, 104, -1.2], ['blueedge', 0, -8, 150, 0], ['dip', 112, -16, 128, 0.6], ['dipfloor', 118, -20, 130, 0]];
      for (const [n, x, y, z, yaw] of S) {
        if (only.length && !only.includes(n)) continue;
        const deep = y < -10;
        await page.evaluate(([x, y, z, yaw, deep]) => { const d = window.__dive, P = d.P; d.setOutfit(deep ? 'scuba' : 'snorkel', false); if (x !== null && x !== undefined) { d.fish.reset?.(); P.pos.set(x, y, z); d.fish.populate(x, y, z, yaw); for (let i = 0; i < 100; i++) { P.pos.set(x, y, z); P.vel.set(0, 0, 0); P.yaw = yaw; P.pitch = -0.08; P.air = deep ? 280 : 28; d.step(1 / 30); } } else for (let i = 0; i < 40; i++) d.step(1 / 30);
          document.querySelectorAll('#story-x').forEach((b) => { if (!document.getElementById('story').classList.contains('hidden')) b.click(); }); d.G.paused = true; }, [x, y, z, yaw, deep]);
        await page.waitForTimeout(250); await A.shot(page, `${map}-${n}-${size}`); await page.evaluate(() => { window.__dive.G.paused = false; });
      }
    }
    await page.context().close(); }
};
