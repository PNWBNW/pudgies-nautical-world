// Mid-wipe pictures (brush, iris close and open, page turn, down), to see the transitions.
const L = require('./lib.js');
const OUT = '/tmp/claude-0/s/926375762468/scratchpad/ch3c/release/derbyfix/work/t/ch3b/part1/shots/';
module.exports = async (page, h) => {
  await L.openTitle(page, h, {});
  await L.play(page, { reducedMotion: false }); await L.waitIndex(page, 0);
  const to = async (i) => { while (await page.evaluate(() => window.__S.index) < i) { await page.evaluate(() => window.__S.tap()); await page.waitForTimeout(260); } };
  for (const [i, ts, name] of [[1, [250, 450], 'brush'], [2, [300], 'page'], [3, [250, 700], 'iris'], [15, [300], 'down']]) {
    await to(i - 1); await page.waitForTimeout(1200);
    while (!(await page.evaluate(() => { const st = document.querySelector('#stills .st-hint').style.opacity; return st !== '0'; }))) await page.waitForTimeout(100);
    await page.waitForTimeout(300);
    for (const t of ts) {
      await page.evaluate(([i, t]) => { if (window.__S.index < i) window.__S.tap(); for (const a of document.getAnimations()) { a.pause(); a.currentTime = t; } }, [i, t]);
      await page.waitForTimeout(150);
      await page.screenshot({ path: `${OUT}wipe-${name}-${t}.png` });
    }
    await page.evaluate(() => { for (const a of document.getAnimations()) a.play(); });
  }
  console.log('errors', L.errors(h).length);
};
