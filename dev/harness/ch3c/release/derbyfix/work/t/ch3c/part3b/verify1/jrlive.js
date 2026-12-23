// the live game's journal question on the Rime Coast, same sizes (baseline for jr.js)
const L = require('../lib.js');
module.exports = async (page, h) => {
  const sv = L.ch2Done();
  await L.goto(page, h, sv, 'rime'); await L.startDive(page, 'snorkel'); await page.waitForTimeout(600);
  for (const [w, hh] of [[667, 375], [844, 390]]) {
    await page.setViewportSize({ width: w, height: hh }); await page.waitForTimeout(300);
    await page.evaluate(() => { if (!window.__dive.G.journal) document.getElementById('menu').click(); }); await page.waitForTimeout(400);
    const r = await page.evaluate(() => {
      const vis = (b) => b && !b.classList.contains('hidden') && b.getClientRects().length;
      const b = [document.getElementById('jreplay'), document.getElementById('jreplay2')].find(vis); if (!b) return null; b.click();
      const br = b.getBoundingClientRect(), rg = document.createRange(); rg.selectNodeContents(b); const g = [...rg.getClientRects()].filter((c) => c.width > 20);
      return { id: b.id, text: b.textContent.trim(), inBtn: g.every((c) => c.top >= br.top - 0.5 && c.bottom <= br.bottom + 0.5), br: [br.left, br.top, br.right, br.bottom].map(Math.round), lines: new Set(g.map((c) => Math.round(c.top))).size, fs: getComputedStyle(b).fontSize };
    });
    console.log(process.env.GAME_ROOT, w, hh, JSON.stringify(r));
    await page.screenshot({ path: `${__dirname}/shots/jrlive-${process.env.GAME_ROOT.split('/').pop()}-${w}x${hh}.png` });
    await page.waitForTimeout(4200);
  }
};
