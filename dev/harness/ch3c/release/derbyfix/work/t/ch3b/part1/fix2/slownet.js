// verify2: a slow phone connection (each painted panel takes 1.5 s to arrive). Does the scene open on / advance onto blank panels?
const ORIGIN = 'http://game.local';
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await page.route('**/assets/stills/**', async (r) => { await new Promise((ok) => setTimeout(ok, 1500)); await r.fallback(); });
  await page.goto(h.url + '?stills=blubber');
  await page.waitForFunction(() => window.__stillsPlayer && window.__stillsPlayer.index === 0, null, { timeout: 60000 });
  const probe = () => page.evaluate(() => [...document.querySelectorAll('#stills .st-panel:last-child img.st-pic')].map((i) => i.complete && i.naturalWidth > 0));
  console.log('panel 1 shown, picture loaded?', JSON.stringify(await probe()));
  await page.screenshot({ path: __dirname + '/shots/slow-p01.png' });
  await page.waitForTimeout(2000);
  for (let k = 0; k < 3; k++) { await page.evaluate(() => window.__stillsPlayer.tap()); await page.waitForTimeout(300); }
  const i = await page.evaluate(() => window.__stillsPlayer.index);
  console.log('after quick taps index', i, 'picture loaded?', JSON.stringify(await probe()));
  await page.screenshot({ path: __dirname + '/shots/slow-quick.png' });
};
