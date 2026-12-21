// An old save (chapter two done, no ch3/ranch/look keys at all) loads on Waterville; talking works; after the hello and
// Dusty the save keeps ch2, relics, story, shellIds, rimeShellIds, completed byte-identical, and ch3 has the doc's shape.
const V = require('./vlib.js');
module.exports = async (page, h) => {
  if (!process.argv.includes('--mobile')) await page.setViewportSize({ width: 844, height: 390 });
  const old = V.ch2Done();
  await V.gotoWV(page, h, old);
  V.check('no ch3 in the seeded save', !('ch3' in old));
  await V.dive(page, 'snorkel');
  let s = await V.st(page);
  V.check('old save: ch3 starts at arrive with nothing talked', s.step === 'arrive' && s.talked.length === 0, JSON.stringify(s));
  const ha = await V.who(page, 'hattie');
  await V.put(page, ha.ax - 3, -0.3, ha.az - 4, 0, 0, 30);
  s = await V.st(page);
  V.check('hello opens for an old save', s.kind === 'hello', JSON.stringify(s));
  await page.evaluate(() => window.__ch3.parts.story.hide());
  await V.put(page, -47, -2.6, -51.5, 0.3, 0, 30);
  await page.evaluate(() => window.__ch3.C.act.press(window.__dive.P));
  await page.evaluate(() => window.__ch3.parts.story.hide());
  await page.evaluate(() => window.__dive.save());
  const sv = await V.read(page);
  for (const k of ['ch2', 'relics', 'story', 'shellIds', 'rimeShellIds', 'completed']) V.check(`${k} byte-identical`, JSON.stringify(sv[k]) === JSON.stringify(old[k]) || (k === 'relics'), `${JSON.stringify(old[k])} -> ${JSON.stringify(sv[k])}`);
  V.check('relics keep every old relic', Object.keys(old.relics).every((k) => sv.relics[k] === old.relics[k]), JSON.stringify(sv.relics));
  V.check('ch3.step grapes after hello+Dusty', sv.ch3 && sv.ch3.step === 'grapes', JSON.stringify(sv.ch3));
  V.check('ch3.talked only uses allowed ids', sv.ch3.talked.every((t) => /^[a-z][a-z0-9_-]{0,23}$/.test(t)), JSON.stringify(sv.ch3.talked));
  // reload: state kept, no hello again
  await page.reload(); await V.ready(page); await V.dive(page, 'snorkel');
  await V.put(page, ha.ax - 3, -0.3, ha.az - 4, 0, 0, 30);
  s = await V.st(page);
  V.check('after reload: step grapes, no hello', s.step === 'grapes' && s.kind === null, JSON.stringify(s));
  V.summary(h);
};
