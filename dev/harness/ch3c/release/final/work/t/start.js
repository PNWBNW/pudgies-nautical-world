const L = require('../../../../part10/lib.js');
module.exports = async (page, h) => {
  const s0 = L.seed7(); delete s0.ch3; delete s0.ranch; s0.outfit = 'snorkel';
  await L.gotoWV(page, h, s0);
  const hit = (sel) => page.evaluate((sel) => { const e = document.querySelector(sel), r = e.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2, q = document.elementFromPoint(x, y); return { x, y, w: innerWidth, h: innerHeight, dis: e.disabled, txt: e.textContent.trim().slice(0, 30), hit: q ? (q.id || q.className || q.tagName) : null }; }, sel);
  console.log('Q', JSON.stringify(await hit('.outfit-card[data-outfit="snorkel"]')), JSON.stringify(await hit('#start')));
  await page.screenshot({ path: __dirname + '/../shots/start0.png', scale: 'css' });
  const b = await hit('.outfit-card[data-outfit="snorkel"]'); await page.touchscreen.tap(b.x, b.y); await page.waitForTimeout(300);
  const c = await hit('#start'); console.log('Q', JSON.stringify(c)); await page.touchscreen.tap(c.x, c.y);
  for (let i = 0; i < 9; i++) { await page.waitForTimeout(2000); const s = await page.evaluate(() => { const s = window.__dive.stills(); return [window.__dive.G.mode, s && s.playing, s && s.index, document.getElementById('start').textContent.trim(), document.querySelector('#title').className]; }); console.log('Q', i, JSON.stringify(s)); if (s[1] && s[2] >= 0) break; }
  await page.screenshot({ path: __dirname + '/../shots/start1.png', scale: 'css' });
};
