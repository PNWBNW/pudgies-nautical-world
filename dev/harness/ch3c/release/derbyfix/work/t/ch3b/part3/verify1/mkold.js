// Run on the LIVE game (GAME_ROOT=/home/user/deep-dive): play chapter two through (ch2/full.js), then dump the real
// pre-chapter-3 save to verify1/old-ch2done.json for oldsave.js.
const fs = require('fs');
const full = require('../../../ch2/full.js');
module.exports = async (page, h) => {
  await full(page, h);
  await page.evaluate(() => window.__dive.save && window.__dive.save());
  const raw = await page.evaluate(() => localStorage.getItem('deep-breath-v1'));
  fs.writeFileSync(__dirname + '/old-ch2done.json', raw);
  console.log('DUMPED', raw.length, raw.slice(0, 300));
};
