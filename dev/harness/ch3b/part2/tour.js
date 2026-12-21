// screenshots round Waterville's landmarks (desktop 1280x720 or iPhone 13 with --mobile), DPR 1
const L = require('./lib.js');
module.exports = async (page, h) => {
  const tag = process.argv.includes('--mobile') ? 'm-' : '';
  await L.gotoWV(page, h);
  await page.waitForTimeout(800);
  await L.startDive(page);
  await page.evaluate(() => { document.getElementById('story')?.classList.add('hidden'); });
  const LM = await page.evaluate(() => window.__dive.world.landmarks);
  const yawTo = (x, z, tx, tz) => Math.atan2(tx - x, tz - z);
  const shots = [
    ['marlow-surface', LM.marlow.x - 40, -0.2, LM.marlow.z + 10, yawTo(LM.marlow.x - 40, LM.marlow.z + 10, LM.marlow.x, LM.marlow.z), 0.05],
    ['pier-under', LM.pier.x0 - 6, -1.5, LM.pier.z - 6, yawTo(0, 0, -1, 0.3), 0.1],
    ['barn-door', LM.wetBarn.door.x - 7, -4.5, LM.wetBarn.door.z, yawTo(0, 0, 1, 0), 0],
    ['barn-inside', LM.wetBarn.x - 3, -4.5, LM.wetBarn.z, yawTo(0, 0, 1, 0), 0.15],
    ['barn-pocket', LM.wetBarn.x, -2.7, LM.wetBarn.z, yawTo(0, 0, 1, 0), 0.1],
    ['corral1', LM.corrals[0].x, -2, LM.corrals[0].z + 14, Math.PI, -0.35],
    ['corral2', LM.corrals[1].x - 13, -2, LM.corrals[1].z, Math.PI / 2, -0.3],
    ['weedA', LM.weeds[0].x - 16, -2.5, LM.weeds[0].z, Math.PI / 2, 0],
    ['flatB', LM.flats[1].x + 14, -1.6, LM.flats[1].z, -Math.PI / 2, -0.3],
    ['dip', LM.blueDip.x - 26, -3, LM.blueDip.z, Math.PI / 2, -0.4],
    ['saddle-surface', LM.saddleKey.x, -0.2, LM.saddleKey.z - 24, 0, 0.05],
    ['arch', LM.derby.arch.x + 12, -1.5, LM.derby.arch.z - 6, yawTo(12, -6, 0, 0), 0.1],
    ['edge-blue', 150, -5, 40, Math.PI / 2, -0.1],
    ['pools', LM.pools[0].x + 10, -1.2, LM.pools[0].z, -Math.PI / 2, -0.4],
  ];
  for (const [name, x, y, z, yaw, pitch] of shots) {
    await L.place(page, x, y, z, yaw, pitch, 50);
    await page.waitForTimeout(250);
    const where = await page.evaluate(() => { const P = window.__dive.P; return [P.pos.x.toFixed(1), P.pos.y.toFixed(1), P.pos.z.toFixed(1)].join(','); });
    console.log(name, 'at', where);
    await page.screenshot({ path: `${__dirname}/shots/tour-${tag}${name}.png` });
  }
  L.summary(h);
};
