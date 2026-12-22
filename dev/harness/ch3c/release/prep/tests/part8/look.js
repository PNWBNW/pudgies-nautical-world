// close looks: the riders on the grid, seated (camera brought low and near for the shot)
const L = require('./lib.js');
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await L.gotoWV(page, h, L.seed8());
  await L.dive(page, 'snorkel');
  await L.setup(page);
  await L.toLine(page);
  await page.evaluate(L.rbInPage);
  await page.evaluate(() => { const D = window.__ch3.parts.derby; D.startNow(); window.__rb.start({ still: true }); window.__rb.ticks(40); D.TUNE.CAM_UP = 1.2; D.TUNE.CAM_UP_STRAIGHT = 0; D.TUNE.CAM_BACK = 7; D.TUNE.CAM_DOWN = 8; window.__rb.ticks(30); });
  await page.screenshot({ path: __dirname + '/shots/look-grid.png' });
  await page.evaluate(() => { const D = window.__ch3.parts.derby; D.TUNE.CAM_BACK = -9; window.__rb.ticks(30); });
  await page.screenshot({ path: __dirname + '/shots/look-grid-front.png' });
  await page.evaluate(() => { const D = window.__ch3.parts.derby; D.TUNE.CAM_BACK = 8; D.TUNE.CAM_UP = 11; D.TUNE.CAM_UP_STRAIGHT = 1.5; D.TUNE.CAM_DOWN = 55; window.__rb.start({ seed: 3 }); window.__rb.ticks(30 * 8); });
  await page.screenshot({ path: __dirname + '/shots/look-race8.png' });
  L.summary(h);
};
