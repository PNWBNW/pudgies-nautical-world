// Run on either root: the Rime dive with the real old save (relics order), and the journal reset on the Rime and (if exists) Waterville; print the save keys.
const fs = require('fs');
const V = require('./vlib.js');
module.exports = async (page, h) => {
  const mob = V.isMobile(h);
  const oldRaw = fs.readFileSync(__dirname + '/old-ch2done.json', 'utf8');
  await V.goto(page, h, oldRaw, 'rime');
  await V.clickSel(page, '#start', mob); await page.waitForTimeout(1500); await page.evaluate(() => window.__dive.save());
  let s = await V.read(page);
  console.log('RIME-DIVE relics', JSON.stringify(s.relics), 'keys', Object.keys(s).join(','));
  await V.openJournal(page);
  await page.evaluate(() => document.getElementById('jreset').click()); await page.waitForTimeout(600);
  await V.navWith(page, () => page.evaluate(() => document.getElementById('jreset').click()));
  s = await V.read(page);
  console.log('RIME-RESET', JSON.stringify({ keys: Object.keys(s), relics: s.relics, ch2: s.ch2, rime: s.rimeShellIds, clam: s.ch2clam }));
  await V.clickSel(page, '#start', mob); await page.waitForTimeout(1200); await page.evaluate(() => window.__dive.save());
  s = await V.read(page);
  console.log('RIME-RESET-REEFDIVE', Object.keys(s).join(','), JSON.stringify(s.relics));
};
