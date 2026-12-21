// The tap that ends the scene must not click what is under it: a real touch tap (and a mouse click) on the last panel,
// right over the title's reef map card. Nothing is clicked, nothing is stored, no reload; the overlay is gone soon after,
// and the card under it takes taps again. Also: one #stills in the page at most.
const V = require('../verify1/vlib.js');
module.exports = async (page, h) => {
  const { ok } = V;
  await page.setViewportSize({ width: 844, height: 390 });
  await V.seed(page, V.ch2DoneSave(), 'rime');
  await page.goto(h.url);
  await page.waitForFunction(() => window.__dive && document.querySelector('.map-card[data-map=reef]'), null, { timeout: 60000 });
  await page.waitForTimeout(1500);
  const card = await page.evaluate(() => { const r = document.querySelector('.map-card[data-map=reef]').getBoundingClientRect(); return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) }; });
  console.log('reef card at', JSON.stringify(card));
  await page.evaluate(() => { window.__clicks = []; document.addEventListener('click', (e) => window.__clicks.push((e.target.closest('[id],[data-map],button')?.outerHTML || e.target.tagName).slice(0, 60)), true);
    addEventListener('beforeunload', () => sessionStorage.setItem('navved', '1')); });
  const before = await V.storage(page);
  for (const how of ['touch', 'mouse']) {
    await page.evaluate(() => import('/js/stills.js').then((m) => { window.__pp = m.devPlay('blubber'); }));
    await page.waitForFunction(() => window.__stillsPlayer && window.__stillsPlayer.index === 0, null, { timeout: 20000 });
    for (let i = 0; i < 60; i++) { const s = await V.st(page); if (s.index === 15) break; await page.evaluate(() => window.__stillsPlayer.tap()); await page.waitForTimeout(260); }
    await page.evaluate(() => window.__stillsPlayer.tap()); await page.waitForTimeout(400);   // every word out: the next tap ends it
    await page.evaluate(() => { window.__clicks.length = 0; });
    if (how === 'touch') await page.touchscreen.tap(card.x, card.y); else await page.mouse.click(card.x, card.y);
    await page.waitForTimeout(150);
    const r = await page.evaluate(() => ({ clicks: window.__clicks.slice(), nav: sessionStorage.getItem('navved'), done: window.__stills.done, playing: window.__stillsPlayer.playing }));
    ok(r.done === 1 && !r.playing, `${how}: the tap ends the scene`, JSON.stringify(r));
    ok(r.clicks.length === 0 && !r.nav, `${how}: nothing under the tap is clicked, no reload`, JSON.stringify(r));
    await page.waitForTimeout(800);
    const g = await page.evaluate(([x, y]) => ({ n: document.querySelectorAll('#stills').length, top: document.elementFromPoint(x, y)?.closest('.map-card')?.dataset.map || null, journal: window.__dive.G.journal }), [card.x, card.y]);
    ok(g.n === 0 && g.top === 'reef' && g.journal === false, `${how}: the overlay is gone, the card is reachable again, the game released`, JSON.stringify(g));
  }
  const after = await V.storage(page);
  ok(before === after, 'storage byte-identical', after === before ? '' : after.slice(0, 300));
  const e = V.errs(h); ok(e.length === 0, 'no page/console errors', JSON.stringify(e));
  V.finish('TAPEND');
};
