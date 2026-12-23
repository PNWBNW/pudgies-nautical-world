const L = require('../lib.js');
module.exports = async (page, h) => {
  const relics = { ...L.RELICS2, hat: true, saddle: true, bridle: true };
  const sv = L.ch2Done({ ch3: { step: 'arrive', seenOpening: true, traded: true }, relics });
  for (const map of ['waterville', 'rime']) {
    await L.goto(page, h, sv, map); await L.startDive(page, 'snorkel'); await page.waitForTimeout(600);
    await page.setViewportSize({ width: 844, height: 390 }); await page.waitForTimeout(300);
    await page.evaluate(() => document.getElementById('menu').click()); await page.waitForTimeout(400);
    const r = await page.evaluate(() => { const b = document.getElementById('jreplay'); b.click(); const q = b.querySelector('.rtxt'); const br = b.getBoundingClientRect(); const rg = document.createRange(); rg.selectNodeContents(q); const g = [...rg.getClientRects()]; return { btn: [br.top, br.bottom], text: [Math.min(...g.map((c) => c.top)), Math.max(...g.map((c) => c.bottom))], overflow: getComputedStyle(b).overflow, sh: b.scrollHeight, ch: b.clientHeight }; });
    console.log(map, JSON.stringify(r));
    await page.screenshot({ path: `${__dirname}/shots/journal-${map}-844x390.png`, clip: { x: 0, y: 180, width: 420, height: 210 } });
  }
};
