// An old save (chapter 2 just finished, never met chapter 3) loads on the reef byte-identical, then on Waterville the
// opening plays (tapped through to the end), the dive starts and the folk are out in the water (poses tread/swim/sit,
// nobody near the sand); then a part-7-era save (mending day, 3 mended) loads and the same holds.
const B = require('../../../ch3b/part3/lib.js');
const L = require('../../part7/lib.js');
module.exports = async (page, h) => {
  if (!process.argv.includes('--mobile')) await page.setViewportSize({ width: 844, height: 390 });
  const old = JSON.stringify(B.ch2Done());
  await B.goto(page, h, old, 'reef');
  await page.waitForTimeout(1500);
  B.check('old save: reef title loads it, save byte-identical', (await B.raw(page)) === old, '');
  await B.setMap(page, 'waterville');
  B.check('old save: Waterville title, save byte-identical', (await B.raw(page)) === old, '');
  await page.evaluate(() => document.getElementById('start').click());
  await B.waitStills(page, 60000);
  await B.tapTo(page, Infinity, 300);
  await page.waitForFunction(() => window.__ch3 && window.__ch3.parts && window.__ch3.parts.cowboys && window.__dive.G.mode !== 'cutscene', null, { timeout: 60000 });
  await page.waitForTimeout(1500);
  const chk = () => page.evaluate(() => { const c3 = window.__ch3, cb = c3.parts.cowboys, w = window.__dive.world; for (let i = 0; i < 60; i++) window.__dive.step(1 / 30);
    return { step: c3.ch3.s.step, folk: cb.list.filter((f) => f.on).map((f) => ({ id: f.id, pose: f.pose, y: +f.pos.y.toFixed(2), gap: +(f.pos.y + w.floorDepth(f.pos.x, f.pos.z)).toFixed(2) })) }; });
  const a = await chk();
  console.log(JSON.stringify(a));
  const s = await B.read(page);
  B.check('old save: after the opening, ch3 is in the save, step arrive', s.ch3 && s.ch3.step === 'arrive' && s.ch3.seenOpening === true, JSON.stringify(s.ch3));
  B.check('old save: the folk are out, in water poses, their middles well off the sand', a.folk.length >= 8 && a.folk.every((f) => (f.id in { sunny: 1, rosa: 1, abe: 1 } ? f.pose === 'sit' : ['tread', 'twave', 'swim'].includes(f.pose)) && f.gap > 0.8), JSON.stringify(a.folk));
  // a part-7-era save (mending day, 3 mended)
  await page.evaluate((s) => localStorage.setItem('deep-breath-v1', JSON.stringify(s)), L.seed7({ mended: 3 }));
  await page.reload(); await B.ready(page); await page.waitForTimeout(300);
  await L.dive(page, 'snorkel');
  await page.waitForFunction(() => window.__ch3 && window.__ch3.parts && window.__ch3.parts.cowboys, null, { timeout: 60000 });
  await page.waitForTimeout(1000);
  const b = await chk();
  console.log(JSON.stringify(b));
  B.check('part-7 save: mending day, everyone out in water poses off the sand', b.step === 'mend' && b.folk.length === 10 && b.folk.every((f) => (f.id in { sunny: 1, rosa: 1, abe: 1 } ? f.pose === 'sit' : ['tread', 'twave', 'swim'].includes(f.pose)) && f.gap > 0.8), JSON.stringify(b.folk));
  B.summary(h);
};
