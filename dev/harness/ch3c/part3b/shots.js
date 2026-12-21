// DPR-1 pictures of the title: unarmed and armed, at the small sizes too, and a locked card.
const L = require('./lib.js');
module.exports = async (page, h) => {
  const relics = { ...L.RELICS2, hat: true, saddle: true, bridle: true };
  const all = L.ch2Done({ ch3: { step: 'done', seenOpening: true, traded: true, done: true }, relics, completed: { ch1: true, ch2: true, ch3: true } });
  const two = { score: 500, shells: 9, story: { ...L.CH1 }, shellIds: [1, 2], rimeShellIds: [3], completed: { ch1: true }, ch2: { step: 'pups', clues: ['c1'], met: true, held: ['compass'], placed: [], wrong: 0, key: false, done: false }, relics: { compass: true } };
  for (const [name, save, sizes, ch] of [['all', all, [[568, 320], [844, 300], [750, 342], [844, 390], [390, 844], [926, 428]], 3], ['two', two, [[667, 375], [844, 390], [568, 320], [1280, 720]], 1]]) {
    await L.goto(page, h, save, 'reef');
    for (const [w, hh] of sizes) {
      await page.setViewportSize({ width: w, height: hh }); await page.waitForTimeout(350);
      await page.evaluate(() => window.__dive.armReplay(null));
      await page.screenshot({ path: __dirname + `/shots/x-${name}-${w}x${hh}.png` });
      await page.evaluate((ch) => document.querySelector(`#replays .replay[data-ch="${ch}"]`).click(), ch); await page.waitForTimeout(150);
      await page.screenshot({ path: __dirname + `/shots/x-${name}-${w}x${hh}-armed.png` });
    }
  }
};
