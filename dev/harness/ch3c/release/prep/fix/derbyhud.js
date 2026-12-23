const { L, snap } = require('./lib.js');
module.exports = async (page, h) => {
  for (const [w, hh] of [[390, 844], [844, 390]]) {
    await page.setViewportSize({ width: w, height: hh }); await L.gotoWV(page, h, L.seed8()); await L.dive(page, 'snorkel'); await L.setup(page); await L.toLine(page); await page.evaluate(L.rbInPage);
    await page.evaluate(() => { window.__ch3.parts.derby.startNow(); window.__rb.start({ still: true }); window.__rb.ticks(200); });
    const o = await page.evaluate(() => { const r = (id) => { const e = document.getElementById(id); if (!e) return null; const b = e.getBoundingClientRect(); return b.width && getComputedStyle(e).visibility !== 'hidden' ? [b.left, b.top, b.right, b.bottom].map(Math.round) : null; }; const R = { race: r('ch3-race'), air: r('air') }; const bs = [...document.querySelectorAll('#hud button')].filter((e) => e.offsetParent && +getComputedStyle(e).opacity > 0.1).map((e) => { const b = e.getBoundingClientRect(); return [e.id || e.className, b.left, b.top, b.right, b.bottom].map((v) => typeof v === 'number' ? Math.round(v) : v); }); return { R, over: bs.filter((b) => R.race && b[1] < R.race[2] && b[3] > R.race[0] && b[2] < R.race[3] && b[4] > R.race[1]).map((b) => b[0]) }; });
    L.check(`derby strip at ${w}x${hh} on screen and clear of the buttons`, o.R.race && o.R.race[0] >= 0 && o.R.race[2] <= w && !o.over.length, JSON.stringify(o)); await page.waitForTimeout(300); await snap(page, `derby-${w}x${hh}`); }
  L.summary(h);
};
