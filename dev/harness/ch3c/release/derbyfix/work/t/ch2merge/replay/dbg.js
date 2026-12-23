const { seedSave } = require('/tmp/claude-0/s/926375762468/scratchpad/ch3c/release/derbyfix/work/t/unlock-helper.js');
module.exports = async (page, h) => {
  await page.goto('http://game.local/style.css');
  await page.evaluate(() => { localStorage.setItem('deep-breath-v1', JSON.stringify({ story: { step: 5, done: true }, ch2: { step: 'pups', met: true, held: ['compass'] } })); localStorage.setItem('deep-breath-map', 'reef'); });
  await page.goto(h.url); await page.waitForFunction(() => window.__dive && window.__dive.story); await page.waitForTimeout(600);
  await page.tap('#replays [data-ch="2"]'); await page.waitForTimeout(200);
  console.log(await page.evaluate(() => [document.querySelector('#replays [data-ch="2"]').className, document.querySelector('#replays [data-ch="2"]').textContent]));
  await page.tap('#replays [data-ch="2"]'); await page.waitForTimeout(3000);
  console.log(page.url(), await page.evaluate(() => [window.__dive && __dive.mapId, localStorage.getItem('deep-breath-map'), localStorage.getItem('deep-breath-v1')]));
  console.log(h.log.filter(l=>/error/i.test(l)).slice(0,5).join('\n'));
};
