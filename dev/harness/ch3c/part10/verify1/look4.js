// verify1 probe: the derby board seen from the water (at the surface, 10 m off, both sides of the pier) at done
const L = require('../lib.js');
module.exports = async (page, h) => {
  const { check } = L;
  await page.setViewportSize({ width: 844, height: 390 });
  await L.gotoWV(page, h, L.seedDone()); await L.dive(page, 'snorkel'); await L.setup(page); await page.waitForTimeout(400);
  const b = await page.evaluate(() => { const D = window.__ch3.parts.derby; return { x: D.board.x, z: D.board.z, vis: D.boardMesh.visible }; });
  console.log('BOARD', JSON.stringify(b));
  for (const [k, dz, yaw] of [['n', 10, Math.PI], ['s', -10, 0], ['n-near', 5, Math.PI]]) {
    await L.put(page, b.x, -0.25, b.z + dz, yaw, -0.05, 40); await page.waitForTimeout(300);
    await page.screenshot({ path: __dirname + `/shots/look4-board-${k}.png`, scale: 'css' });
  }
  check('(probe) shots', b.vis);
  L.summary(h);
};
