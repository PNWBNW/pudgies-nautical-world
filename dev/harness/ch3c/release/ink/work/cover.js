// every layout at every size on a flat colour, at the moments the blobs are biggest: cover.py counts the pixels
const L = require('./lib.js');
module.exports = async (page, h) => {
  await L.seed(page, h, 'reef');
  await page.evaluate(() => { __dive.G.journal = true; document.getElementById('title').remove(); document.querySelector('canvas').style.visibility = 'hidden'; document.body.style.background = '#00ff00'; const H = document.getElementById('hud'); H.classList.remove('hidden'); for (const e of H.children) if (e.id !== 'inkblind') e.style.visibility = 'hidden'; });
  for (const [s, [w, hh]] of Object.entries(L.SIZES)) { await page.setViewportSize({ width: w, height: hh });
    for (let n = 0; n < 4; n++) { await page.evaluate(() => __dive.hud.setInk(0));
      for (const k of [0.94, 0.92, 0.8, 0.6, 0.5, 0.3]) { await page.evaluate((k) => __dive.hud.setInk(k), k); await page.waitForTimeout(40); await page.screenshot({ path: `${__dirname}/shots/cov/${s}-${n}-${k}.png` }); } } }
};
