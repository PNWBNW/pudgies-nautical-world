// which step of the derby builds a shader program (should be none after the warm-up)
const L = require('./lib.js');
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await L.gotoWV(page, h, L.seed8());
  await L.dive(page, 'snorkel');
  await L.setup(page);
  await page.waitForTimeout(2000);
  const progs = () => page.evaluate(() => window.__dive.renderer.info.programs.map((p) => p.name + '|' + p.cacheKey.slice(0, 60)));
  let base = await progs();
  const diff = async (label) => { await page.waitForTimeout(80); const now = await progs(); const add = now.filter((k) => !base.includes(k)); console.log(label.padEnd(20), now.length, add.join(' || ')); base = now; };
  await diff('dived');
  await L.toLine(page); await diff('line');
  await page.evaluate(L.rbInPage);
  await page.evaluate(() => { window.__ch3.parts.derby.startNow(); window.__rb.start({ still: true }); window.__rb.ticks(45); }); await diff('count');
  await page.evaluate(() => { window.__rb.ticks(90); }); await diff('go');
  await page.evaluate(() => { window.__rb.start({ seed: 2 }); window.__rb.ticks(300); }); await diff('race 10s');
  await page.evaluate(() => { const D = window.__ch3.parts.derby; D.giveItem('wall'); D.useItem(); window.__rb.ticks(30); }); await diff('wall');
  await page.evaluate(() => { const D = window.__ch3.parts.derby; D.catchAbe(D.me.prog + 20); window.__rb.ticks(30); }); await diff('tangle');
  await page.evaluate(() => { const D = window.__ch3.parts.derby; D.giveItem('grapes'); D.useItem(); window.__rb.ticks(30); }); await diff('grapes');
  L.summary(h);
};
