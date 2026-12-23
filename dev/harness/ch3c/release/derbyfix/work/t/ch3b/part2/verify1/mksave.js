// Play the whole of chapter two on the game named by GAME_ROOT (ch2/full.js), then dump the save it leaves to
// verify1/realsave-<tag>.json: a genuine "chapter two finished" save, as a player would have it.
const fs = require('fs');
const full = require('../../../ch2/full.js');
module.exports = async (page, h) => {
  await full(page, h);
  // and back to the title, a save, as a player leaving would
  await page.evaluate(() => window.__dive.save());
  const dump = await page.evaluate(() => ({ save: localStorage.getItem('deep-breath-v1'), map: localStorage.getItem('deep-breath-map') }));
  const out = __dirname + '/realsave-' + (process.env.TAG || 'x') + '.json';
  fs.writeFileSync(out, JSON.stringify(dump));
  console.log('WROTE', out, dump.save.length, 'bytes; map', dump.map);
};
