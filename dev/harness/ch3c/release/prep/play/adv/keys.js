const L = require('./lib.js');
module.exports = async (page0, h) => {
  const { context, page } = await L.ctx(h.browser, 1280, 720, false);
  await L.seed(page, { story: L.CH1, outfit: 'scuba', ch2: { step: 'clam', met: true, held: ['tooth', 'compass', 'lens', 'horn'], placed: [], wrong: 0 } }, 'rime');
  await page.evaluate(() => __dive.startDive()); await page.waitForTimeout(400);
  await page.evaluate(() => { const d = __dive, c = d.story.clam, P = d.P, f = c.face.clone().setY(0).normalize(); for (let i = 0; i < 20; i++) { P.pos.set(c.pos.x + f.x * 4, c.pos.y + 2.5, c.pos.z + f.z * 4); P.vel.set(0, 0, 0); d.step(1 / 30); } });
  await page.evaluate(() => document.getElementById('menu').click()); await page.waitForTimeout(400);
  const a = await page.evaluate(() => ({ tray: __dive.story.clam.trayOpen, journal: __dive.G.journal }));
  await page.keyboard.press('1'); await page.keyboard.press('2'); await page.waitForTimeout(100);
  const b = await page.evaluate(() => ({ placed: __dive.story.ch2.s.placed.slice(), journal: __dive.G.journal }));
  await page.keyboard.press('Escape'); await page.waitForTimeout(400);
  const c = await page.evaluate(() => { const d = __dive, cl = d.story.clam, P = d.P, f = cl.face.clone().setY(0).normalize(); for (let i = 0; i < 90; i++) { P.pos.set(cl.pos.x + f.x * 4, cl.pos.y + 2.5, cl.pos.z + f.z * 4); P.vel.set(0, 0, 0); d.step(1 / 30); } return { tray: cl.trayOpen, journal: d.G.journal }; });
  console.log(JSON.stringify({ a, b, c }));
  L.ok(!b.placed.length, 'keys 1/2 with the menu open over the tray place nothing: ' + b.placed);
  L.ok(c.tray, 'Escape to close the menu leaves the tray up: tray ' + c.tray + ' journal ' + c.journal);
  await context.close(); L.summary('KEYS');
};
