// Old-save compatibility: the same pre-chapter-3 save, loaded and saved on MAP by whichever game GAME_ROOT names;
// dumps the save written to OUT. Run on /home/user/deep-dive and /home/user/ch3-build, then compare (v2-compat-cmp.js).
const fs = require('fs');
const V = require('./vlib.js');
module.exports = async (page, h) => {
  const map = process.env.MAP || 'reef';
  await V.load(page, h, V.richSave(), map);
  const id = await page.evaluate(() => window.__dive.mapId);
  const title = await V.raw(page);
  await V.dive(page, 'snorkel');
  await page.evaluate(() => { const d = window.__dive; d.input.state.enabled = false; for (let i = 0; i < 90; i++) d.step(1 / 30); d.save(); });
  const dived = await V.raw(page);
  // Main menu and reload, then save again
  await Promise.all([page.waitForNavigation({ timeout: 60000 }), page.evaluate(() => document.getElementById('jhome').click())]);
  await page.waitForFunction(() => window.__dive, null, { timeout: 120000 }); await page.waitForTimeout(500);
  const home = await V.raw(page);
  const j = await page.evaluate(() => ({ jcount: (() => { document.getElementById('menu')?.click(); return document.getElementById('jcount')?.textContent; })() }));
  fs.writeFileSync(process.env.OUT, JSON.stringify({ map, id, title, dived, home, j, errors: V.errors(h) }));
  console.log('wrote', process.env.OUT, id, V.errors(h).length, 'errors');
};
