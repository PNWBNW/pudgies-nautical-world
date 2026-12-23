// a laptop: 1440x900, keyboard: every start, dive in, swim; from the derby start, hop on the stallion with Q and ride with W
const P = __dirname + '/shots/';
module.exports = async (page, h) => {
  const ready = () => page.waitForFunction(() => window.__dive && window.__ch3, null, { timeout: 90000 });
  const st = () => page.evaluate(() => ({ map: window.__dive.mapId, mode: window.__dive.G.mode, step: window.__ch3.ch3.s.step, pos: window.__dive.P.pos.toArray().map((v) => +v.toFixed(1)), riding: window.__ch3.parts.ride?.riding, still: document.querySelectorAll('[id^=stills]:not(.hidden)').length }));
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(h.url); await ready(); await page.waitForTimeout(1500); await page.screenshot({ path: P + 'l-title.png' });
  for (const id of ['start', 'hunt', 'derby']) {
    await page.click(`#pv [data-go=${id}]`); await page.waitForTimeout(1500); await ready(); await page.waitForTimeout(1500);
    const btn = page.locator('#title button', { hasText: 'Dive in' }); await btn.click(); await page.waitForTimeout(5000);
    const a = await st(); await page.keyboard.down('KeyW'); await page.waitForTimeout(4000); await page.keyboard.up('KeyW'); console.log(id, JSON.stringify(a), '->', JSON.stringify(await st())); await page.screenshot({ path: P + 'l-' + id + '.png' });
    if (id === 'derby') {
      await page.evaluate(() => { const c = window.__ch3, m = c.parts.ride.h; window.__dive.P.pos.set(m.pos.x + 2.5, m.pos.y + 0.5, m.pos.z); });
      await page.waitForTimeout(700); await page.keyboard.press('KeyQ'); await page.waitForTimeout(2500); await page.keyboard.down('KeyW'); await page.waitForTimeout(6000);
      console.log('ride', JSON.stringify(await st())); await page.screenshot({ path: P + 'l-ride.png' }); await page.keyboard.up('KeyW');
    }
    await page.reload(); await ready(); await page.waitForTimeout(1000);
  }
};
