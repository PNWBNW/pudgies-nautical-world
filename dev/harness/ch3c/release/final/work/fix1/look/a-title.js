const A = require('./lib.js');
module.exports = async (p0, h) => {
  for (const size of (process.env.SIZES || 'land,desk,up').split(',')) {
    const page = await A.at(h, size);
    const done = A.seedDone({}, {});
    // new player
    await A.goto(page, h, null, null); await page.waitForTimeout(900); await A.shot(page, `title-new-${size}`);
    await A.goto(page, h, done, 'waterville'); await page.waitForTimeout(900); await A.shot(page, `title-done-${size}`);
    await A.goto(page, h, done, 'rime'); await page.waitForTimeout(900); await A.shot(page, `title-rime-${size}`);
    // opening
    await A.goto(page, h, A.ch2Done(), 'waterville');
    await page.evaluate(() => document.getElementById('start').click()); await A.waitStills(page);
    for (let i = 0; i < 40; i++) {
      const st = await page.evaluate(() => { const s = window.__dive.stills(); return { p: !!(s && s.playing), i: s ? s.index : -1 }; });
      if (!st.p) break;
      await page.evaluate(() => window.__dive.stills().tap()); await page.waitForTimeout(900);   // the words, all shown
      const n = await page.evaluate(() => window.__dive.stills().index);
      if (n === st.i) { await A.shot(page, `open-${String(st.i).padStart(2, '0')}-${size}`); await page.evaluate(() => window.__dive.stills().tap()); await page.waitForTimeout(500); }
    }
    await page.waitForTimeout(1200); await A.shot(page, `open-after-${size}`);
    await page.context().close();
  }
};
