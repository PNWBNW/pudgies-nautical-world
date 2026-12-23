const V = require('./vlib.js');
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await V.seed(page, V.ch2DoneSave(), 'rime');
  await page.goto(h.url + '?stills=blubber');
  await page.waitForFunction(() => window.__stillsPlayer && window.__stillsPlayer.index === 0, null, { timeout: 60000 });
  await page.evaluate(() => { const r = window.__dive.renderer; window.__stk = {}; const o = r.render.bind(r); r.render = (...a) => { const k = new Error().stack.split('\n').slice(2, 5).join(' | '); window.__stk[k] = (window.__stk[k] || 0) + 1; return o(...a); }; });
  await page.waitForTimeout(3000);
  console.log(JSON.stringify(await page.evaluate(() => ({ stk: window.__stk, j: window.__dive.G.journal, mode: window.__dive.G.mode })), null, 1));
  // and with no scene on a plain title, how many per 3s
  await page.goto(h.url); await page.waitForFunction(() => window.__dive, null, { timeout: 60000 }); await page.waitForTimeout(1500);
  await page.evaluate(() => { const r = window.__dive.renderer; window.__n = 0; const o = r.render.bind(r); r.render = (...a) => { window.__n++; return o(...a); }; });
  await page.waitForTimeout(3000); console.log('plain title renders/3s', await page.evaluate(() => window.__n));
};
