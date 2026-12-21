const L = require('./lib.js');
module.exports = async (page, h) => {
  const two = { score: 500, shells: 9, story: { ...L.CH1 }, shellIds: [1, 2], rimeShellIds: [3], completed: { ch1: true }, ch2: { step: 'pups', clues: ['c1'], met: true, held: ['compass'], placed: [], wrong: 0, key: false, done: false }, relics: { compass: true } };
  await L.goto(page, h, two, 'reef'); await page.evaluate(() => document.fonts.ready);
  for (const [w, hh] of [[844, 300], [568, 320]]) { await page.setViewportSize({ width: w, height: hh }); await page.waitForTimeout(350);
    for (const arm of [0, 1]) { if (arm) await page.evaluate(() => document.querySelector('#replays .replay[data-ch="1"]').click()); await page.waitForTimeout(100);
      console.log(w, hh, arm, await page.evaluate(() => { const o = document.getElementById('title'), s = document.getElementById('start').getBoundingClientRect(); return { scroll: o.scrollHeight - o.clientHeight, startBottom: s.bottom, h: innerHeight }; })); }
    await page.evaluate(() => window.__dive.armReplay(null)); }
};
