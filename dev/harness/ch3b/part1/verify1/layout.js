// Sizes: 844x390, 844x300 (short), 667x375 (SE sideways), upright 390x844 with the rotate prompt, and a resize mid-play.
// Checks Skip and caption are on screen, bubbles in view, the overlay is above the rotate prompt.
const V = require('./vlib.js');
module.exports = async (page, h) => {
  const { ok } = V;
  await V.seed(page, V.ch2DoneSave(), 'rime');
  await page.setViewportSize({ width: 844, height: 390 });
  await page.goto(h.url + '?stills=blubber&skip=1');
  await page.waitForFunction(() => window.__stillsPlayer && window.__stillsPlayer.index === 0, null, { timeout: 60000 });
  const measure = () => page.evaluate(() => {
    const b = [...document.querySelectorAll('#stills')].pop(), vw = innerWidth, vh = innerHeight;
    const r = (e) => e && e.getBoundingClientRect();
    const inV = (q) => q && q.width > 0 ? q.left >= -1 && q.top >= -1 && q.right <= vw + 1 && q.bottom <= vh + 1 : null;
    const bubbles = [...b.querySelectorAll('.st-panel:last-child .st-b')].map((e) => inV(r(e)));
    const top = document.elementFromPoint(vw / 2, vh / 2);
    return { vw, vh, skip: inV(r(b.querySelector('.st-skip'))), cap: b.querySelector('.st-cap').textContent ? inV(r(b.querySelector('.st-cap'))) : 'none', bubbles, onTop: b.contains(top), z: getComputedStyle(b).zIndex };
  });
  const goTo = async (i) => { for (let k = 0; k < 60; k++) { const s = await V.st(page); if (s.index === i) break; await page.evaluate(() => window.__stillsPlayer.tap()); await page.waitForTimeout(260); } await page.evaluate(() => window.__stillsPlayer.tap()); await page.waitForTimeout(500); };
  const sizes = [[844, 390], [844, 300], [667, 375], [932, 430], [390, 844]];
  for (const i of [1, 9, 10, 13]) {
    await goTo(i);
    for (const [w, hh] of sizes) {
      await page.setViewportSize({ width: w, height: hh }); await page.waitForTimeout(350);
      const m = await measure();
      ok(m.skip && m.cap !== false && m.bubbles.every(Boolean) && m.onTop, `panel ${i + 1} at ${w}x${hh}: skip, caption, bubbles on screen, overlay on top`, JSON.stringify(m));
      if (i === 13 || (i === 9 && w === 844)) await page.screenshot({ path: V.SHOTS + `layout-p${i + 1}-${w}x${hh}.png` });
    }
    await page.setViewportSize({ width: 844, height: 390 }); await page.waitForTimeout(200);
  }
  const e = V.errs(h); ok(e.length === 0, 'no page/console errors', JSON.stringify(e));
  V.finish('LAYOUT');
};
