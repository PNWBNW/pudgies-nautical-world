const P = __dirname + '/shots/'; require('fs').mkdirSync(P, { recursive: true });
module.exports = async (page, h) => {
  const ready = () => page.waitForFunction(() => window.__dive && window.__ch3, null, { timeout: 90000 });
  const st = () => page.evaluate(() => ({ map: window.__dive.mapId, mode: window.__dive.G.mode, step: window.__ch3.ch3.s.step, seen: window.__ch3.ch3.s.seenOpening, coat: window.__ch3.ch3.ranch.stallion }));
  await page.setViewportSize({ width: 844, height: 390 });
  await page.goto(h.url); await ready(); await page.waitForTimeout(1500);
  console.log('fresh', JSON.stringify(await st())); await page.screenshot({ path: P + 'title.png' });
  const box = await page.evaluate(() => { const p = document.querySelector('#title .panel'); return [p.scrollHeight, p.clientHeight, [...document.querySelectorAll('#pv button')].map((b) => { const r = b.getBoundingClientRect(); return [Math.round(r.top), Math.round(r.bottom)]; })]; }); console.log('fit', JSON.stringify(box));
  for (const id of ['hunt', 'derby', 'start']) {
    await Promise.all([page.waitForNavigation(), page.click(`#pv [data-go=${id}]`)]); await ready(); await page.waitForTimeout(1200);
    console.log(id, JSON.stringify(await st()));
    await page.click('#title [data-outfit=snorkel]').catch(() => {});
    const go = await page.evaluate(() => [...document.querySelectorAll('#title button')].filter((b) => b.offsetParent).map((b) => b.id || b.textContent.trim().slice(0, 20))); console.log('buttons', go.join(' | '));
    await page.click('#title .go, #start, #dive, #title button.primary').catch((e) => console.log('no start', e.message.slice(0, 80)));
    await page.waitForTimeout(6000); console.log(' after start', JSON.stringify(await st())); await page.screenshot({ path: P + id + '.png' });
    await page.reload(); await ready(); await page.waitForTimeout(800);
  }
  await page.setViewportSize({ width: 390, height: 844 }); await page.waitForTimeout(400); await page.screenshot({ path: P + 'upright.png' });
};
