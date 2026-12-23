// stills at DPR 1 into shots/: the Tidal Crown at night (lanterns on the buoys) mid-race, the Reef Cup's second lane
// open through the north kelp, the ending card at 844x390 and 390x844
const L = require('./lib.js');
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 960, height: 540 });
  for (const [tier, s, name] of [['crown', 300, 'crown-night'], ['crown', 40, 'crown-night-2'], ['reef', 92, 'reef-lane']]) {
    await L.gotoWV(page, h, L.seedDone()); await L.dive(page, 'snorkel'); await L.setup(page); await L.run(page, 0.5);
    await page.evaluate(L.rbInPage);
    await page.evaluate((t) => window.__ch3.parts.derby.choose(t), tier);
    await L.toLine(page, 1);
    await page.evaluate(() => { window.__ch3.parts.derby.lineUp(); window.__rb.start({ still: true }); window.__rb.ticks(160); window.__rb.start({ seed: 2, help: true }); });
    await page.evaluate((s) => { const D = window.__ch3.parts.derby; for (let i = 0; i < 6000 && D.me.s < s; i++) window.__rb.ticks(1); }, s);
    await page.waitForTimeout(500);
    await page.screenshot({ path: __dirname + `/shots/${name}.png`, scale: 'css' });
    await page.evaluate(() => window.__rb.stop());
  }
  for (const [w, hh] of [[844, 390], [390, 844]]) {
    await page.setViewportSize({ width: w, height: hh });
    const s2 = L.seedDone(); s2.ch3.talked = s2.ch3.talked.filter((t) => t !== 'ending'); s2.ranch.snailsGiven = ['s1', 's2', 's3'];
    await L.gotoWV(page, h, s2); await L.dive(page, 'snorkel'); await L.setup(page); await L.run(page, 3);
    await page.waitForTimeout(300);
    await page.screenshot({ path: __dirname + `/shots/ending-${w}x${hh}.png`, scale: 'css' });
  }
};
