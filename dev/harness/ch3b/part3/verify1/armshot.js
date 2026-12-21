const V = require('./vlib.js');
module.exports = async (page, h) => {
  const save = V.ch2Done({ relics: { ...V.RELICS2, hat: true, saddle: true, bridle: true }, ch3: { step: 'arrive', seenOpening: true, traded: true, talked: [], grapes: 0, trust: 0, snailsCarried: [], mended: 0, helpedAbe: null, derbyWon: false, tries: 0, done: false } });
  for (const [w, hh] of [[1280, 720], [667, 375]]) {
    await page.setViewportSize({ width: w, height: hh });
    await V.goto(page, h, save, 'reef');
    await page.click('#replays .replay[data-ch="2"]'); await page.waitForTimeout(400);
    await page.screenshot({ path: __dirname + `/shots/armed2-${w}x${hh}.png` });
  }
};
