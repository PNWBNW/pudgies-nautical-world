const V = require('./vlib.js');
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  const sv = V.seed8({ step: 'done', done: true, derbyWon: true, helpedAbe: true, tries: 1 }, 1, 'done');
  console.log('SEED relics', JSON.stringify(sv.relics), 'ch3', JSON.stringify(sv.ch3));
  await V.gotoWV(page, h, sv);
  console.log('RAW0', await V.raw(page));
  await V.dive(page, 'snorkel'); await V.setup(page);
  await page.evaluate(() => { for (let i = 0; i < 60; i++) window.__b.tick(); });
  console.log('RAW1', await V.raw(page));
};
