// the journal head with three maps, at the sizes the game is played at (DPR 1)
const L = require('./lib.js');
module.exports = async (page, h) => {
  await L.gotoWV(page, h); await page.waitForTimeout(500); await L.startDive(page);
  await page.evaluate(() => document.getElementById('menu').click()); await page.waitForTimeout(500);
  for (const [w, hh] of [[844, 390], [390, 844], [1280, 720]]) {
    await page.setViewportSize({ width: w, height: hh }); await page.waitForTimeout(400);
    const r = await page.evaluate(() => { const m = document.getElementById('jmaps').getBoundingClientRect(), b = [...document.querySelectorAll('.jmap')].map((e) => e.getBoundingClientRect()); return { inside: b.every((x) => x.right <= m.right + 0.5 && x.left >= m.left - 0.5), clipped: [...document.querySelectorAll('.jmap b')].filter((e) => e.scrollWidth > e.clientWidth + 1).length }; });
    L.check(`journal maps fit ${w}x${hh}`, r.inside, JSON.stringify(r));
    await page.screenshot({ path: `${__dirname}/shots/journal-${w}x${hh}.png` });
  }
  L.summary(h);
};
