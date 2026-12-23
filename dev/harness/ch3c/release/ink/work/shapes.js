module.exports = async (page, h) => {
  await require('./lib.js').seed(page, h, 'reef'); await page.setViewportSize({ width: 1440, height: 900 });
  await page.evaluate(() => { __dive.G.journal = true; document.getElementById('title').remove(); document.querySelector('canvas').style.visibility = 'hidden'; document.body.style.background = '#3fb6dd'; document.getElementById('hud').classList.remove('hidden'); });
  for (const [i, k] of [1, .97, .93, .6, .45, .3, .15].entries()) { await page.evaluate((k) => __dive.hud.setInk(k), k); await page.waitForTimeout(50); await page.screenshot({ path: `${__dirname}/shots/shape${i}.png` }); }
};
