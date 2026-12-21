// Does the tap that ends the scene (or Skip) leak a click onto the title underneath?
const V = require('./vlib.js');
module.exports = async (page, h) => {
  const { ok } = V;
  await page.setViewportSize({ width: 844, height: 390 });
  await V.seed(page, V.ch2DoneSave(), 'rime');
  await page.goto(h.url + '?stills=blubber');
  await page.waitForFunction(() => window.__stillsPlayer && window.__stillsPlayer.index === 0, null, { timeout: 60000 });
  // what's on the title under the centre?
  const under = await page.evaluate(() => { const b = document.getElementById('stills'); b.style.visibility = 'hidden'; const e = document.elementFromPoint(422, 195); b.style.visibility = ''; return e ? (e.closest('[id],[data-map],button')?.outerHTML || e.tagName).slice(0, 160) : null; });
  console.log('under the tap point:', under);
  await page.evaluate(() => { window.__clicks = []; document.addEventListener('click', (e) => window.__clicks.push((e.target.closest('[id],[data-map],button')?.outerHTML || e.target.tagName).slice(0, 80)), true); window.__nav = 0; addEventListener('beforeunload', () => { sessionStorage.setItem('navved', '1'); }); });
  // jump to the last panel through the player's own API, then end with a real touch tap
  await page.evaluate(() => { const s = window.__stillsPlayer; });
  for (let i = 0; i < 40; i++) { const s = await V.st(page); if (s.index === 15) break; await page.evaluate(() => window.__stillsPlayer.tap()); await page.waitForTimeout(260); }
  await page.waitForTimeout(2600);
  const mapBefore = await page.evaluate(() => localStorage.getItem('deep-breath-map'));
  await page.touchscreen.tap(422, 195);
  await page.waitForTimeout(1500);
  const r = await page.evaluate(() => ({ clicks: window.__clicks, nav: sessionStorage.getItem('navved'), map: localStorage.getItem('deep-breath-map'), stills: window.__stills })).catch((e) => ({ err: e.message }));
  console.log(JSON.stringify(r), 'map before', mapBefore);
  ok(r.clicks && r.clicks.length === 0 && !r.nav, 'the tap that ends the scene does not click the title underneath', JSON.stringify(r));
  await page.screenshot({ path: V.SHOTS + 'clickthrough-after.png' });
  V.finish('CLICKTHROUGH');
};
