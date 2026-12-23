// verify1 probe: Ma Hattie at the derby line, close up, from snorkel depth on the side the arch and the pier are behind
// her (the north), at three heights and two distances; then the same with no derby picked (at her pier spot).
const L = require('../lib.js');
module.exports = async (page, h) => {
  const { check } = L;
  await page.setViewportSize({ width: 1280, height: 720 });
  await L.gotoWV(page, h, L.seedDone()); await L.dive(page, 'snorkel'); await L.setup(page); await page.waitForTimeout(400);
  await page.evaluate(() => window.__ch3.parts.derby.choose('reef'));
  await L.run(page, 1);
  const hz = await page.evaluate(() => window.__ch3.parts.cowboys.where('hattie'));
  console.log('HATTIE', JSON.stringify(hz));
  for (const [k, ang, d, y, pt] of [['n4-1', 3.14, 4, -1.2, 0.18], ['n4-2', 3.14, 4, -2.0, 0.3], ['n7-1', 3.14, 7, -1.2, 0.1], ['ne5', 2.4, 5, -1.5, 0.2], ['nw5', 3.9, 5, -1.5, 0.2], ['top', 3.14, 5, -0.3, 0]]) {
    await L.put(page, hz.x - Math.sin(ang) * d, y, hz.z - Math.cos(ang) * d, ang, pt, 40);
    await page.waitForTimeout(250);
    await page.screenshot({ path: __dirname + `/shots/look2-${k}.png`, scale: 'css' });
  }
  check('(probe) shots', true);
  L.summary(h);
};
