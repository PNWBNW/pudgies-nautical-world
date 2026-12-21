// verify2: the alarm read on the body (HUD hidden): calm / half / full-ish / bolting, from the side, the stallion
// left of the penguin in view (not behind it). Also the herd stallion close, side-on, left of view.
const L = require('./vlib.js');
module.exports = async (page, h) => {
  const M = process.argv.includes('--mobile'), sfx = M ? '-m' : '';
  if (!M) await page.setViewportSize({ width: 844, height: 390 });
  const S = __dirname + '/shots/';
  await L.gotoWV(page, h, L.seed('catch', { grapes: 5 }));
  await L.dive(page, 'snorkel');
  await L.setup(page);
  const lip = await page.evaluate(() => {
    const d = window.__dive, P = d.P, g = window.__ch3.parts.grapes, sn = window.__ch3.parts.sneak;
    const lip = g.lips[1][18];
    for (let k = 0; k < 6; k++) { P.pos.set(lip.x - lip.dx * 0.6, -0.4, lip.z - lip.dz * 0.6); P.vel.set(0, 0, 0); d.step(1 / 30); }
    g.set(6); for (let k = 0; k < 6; k++) g.drop(P);
    for (let k = 0; k < 30; k++) { P.pos.set(lip.x + lip.dx * 40, -0.4, lip.z + lip.dz * 40); d.step(1 / 30); }
    if (!sn.visit) sn.arriveNow(0.05);
    for (let k = 0; k < 600 && !(sn.visit && sn.visit.state === 'graze' && sn.visit.t > 1); k++) d.step(1 / 30);
    return { x: lip.x, z: lip.z, dx: lip.dx, dz: lip.dz };
  });
  await page.evaluate(() => document.getElementById('hud')?.classList.add('hidden'));
  for (const [n, al] of [['calm', 0], ['alarm-half', 0.55], ['alarm-high', 0.95]]) {
    const r = await page.evaluate(([lip, al]) => {
      const d = window.__dive, P = d.P, sn = window.__ch3.parts.sneak, h = sn.visit.h;
      // beside it, 4.5 m off its flank, looking past it a little (it sits left of the penguin)
      const side = h.yaw + Math.PI / 2;
      for (let k = 0; k < 45; k++) { P.pos.set(h.pos.x + Math.sin(side) * 4.5, h.pos.y + 0.3, h.pos.z + Math.cos(side) * 4.5); P.vel.set(0, 0, 0); P.yaw = Math.atan2(h.pos.x - P.pos.x, h.pos.z - P.pos.z) - 0.45; P.pitch = -0.05; P.air = 30; if (sn.visit) sn.visit.alarm = al; d.step(1 / 30); }
      return sn.look(P);
    }, [lip, al]);
    console.log(n, JSON.stringify(r));
    await page.waitForTimeout(300); await page.screenshot({ path: S + 'body-' + n + sfx + '.png' });
  }
  await page.evaluate(() => { const d = window.__dive, sn = window.__ch3.parts.sneak; sn.visit.alarm = 1; for (let k = 0; k < 8; k++) d.step(1 / 30); });
  await page.waitForTimeout(200); await page.screenshot({ path: S + 'body-bolt' + sfx + '.png' });
  L.summary(h);
};
