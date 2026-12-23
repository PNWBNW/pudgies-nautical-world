// Screenshots at deviceScaleFactor 1, 844x390 (a phone on its side): the title with the Hat toggle and three replays,
// the satchel on Waterville and on the Rime Coast (compass traded), the opening with Skip on a replay, Hat off.
const L = require('./lib.js');
const D = __dirname + '/shots/';
const traded = () => L.ch2Done({ ch3: { seenOpening: true, traded: true }, relics: { ...L.RELICS2, hat: true, saddle: true, bridle: true } });
async function satchel(page, name) {
  await page.evaluate(() => document.getElementById('menu').click()); await page.waitForTimeout(400);
  await page.evaluate(() => document.querySelector('#jtabs .jtab.t-satchel').click()); await page.waitForTimeout(500);
  await page.screenshot({ path: D + name + '.png' });
  await page.evaluate(() => { const g = document.getElementById('jscroll'); g.scrollTop = g.scrollHeight; }); await page.waitForTimeout(300);
  await page.screenshot({ path: D + name + '-end.png' });
  await page.evaluate(() => document.getElementById('jclose').click()); await page.waitForTimeout(300);
}
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await L.goto(page, h, traded(), 'waterville'); await page.waitForTimeout(800);
  await page.screenshot({ path: D + 'dpr1-title-waterville.png' });
  await page.click('#hat-toggle'); await page.waitForTimeout(300);
  await page.screenshot({ path: D + 'dpr1-title-hat-off.png' });
  await page.click('#hat-toggle'); await page.waitForTimeout(300);
  await L.startDive(page);
  await satchel(page, 'dpr1-satchel-waterville');
  await L.setMap(page, 'rime'); await L.startDive(page);
  await satchel(page, 'dpr1-satchel-rime');
  // a replay of chapter three: the opening again, with Skip
  await L.setMap(page, 'waterville');
  await page.evaluate(() => window.__dive.replayChapter(3)); await page.waitForNavigation({ timeout: 90000 }).catch(() => {}); await L.ready(page); await page.waitForTimeout(500);
  await page.click('#start'); await L.waitStills(page); await page.waitForTimeout(2500);
  await page.screenshot({ path: D + 'dpr1-replay-opening-skip.png' });
  await L.tapTo(page, 12); await page.waitForTimeout(2200);
  await page.screenshot({ path: D + 'dpr1-opening-p13-trade.png' });
  L.summary(h);
};
