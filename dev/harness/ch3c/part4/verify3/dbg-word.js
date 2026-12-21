const V = require('./v3lib.js');
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await V.gotoWV(page, h, V.seedStep('arrive', { talked: ['hello', 'hattie'] }));
  await V.dive(page, 'snorkel');
  const ha = await V.folk(page, 'hattie');
  await V.put(page, ha.ax, -0.4, ha.az - 4, 0, 0, 10);
  const r = await page.evaluate(() => {
    const d = window.__dive, C = window.__ch3.C, out = [];
    C.act.add({ id: 'zz-fit', word: 'LEAVE HER', prio: 9, near: () => 0, run() {} });
    for (let i = 0; i < 3; i++) { d.step(1 / 30); out.push([C.act.word, C.act.best && C.act.best.id, document.querySelector('#btnB span').textContent, C.act.rows.map((r) => r.id + ':' + r._d)]); }
    return out;
  });
  console.log(JSON.stringify(r));
  await page.waitForTimeout(500);
  console.log(await page.evaluate(() => [window.__ch3.C.act.word, document.querySelector('#btnB span').textContent, document.getElementById('btnB').className]));
  await page.screenshot({ path: V.SHOTS + '/word-leaveher.png' });
};
