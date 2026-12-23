// review: a save right after a wrong try (held [], wrong 1), reloaded with the real pups: does anything get won by itself?
const { gotoMap } = require('/tmp/claude-0/s/926375762468/scratchpad/ch3c/release/derbyfix/work/t/unlock-helper.js');
module.exports = async (page, h) => {
  await page.goto(new URL(h.url).origin + '/style.css');
  await page.evaluate(() => localStorage.setItem('deep-breath-v1', JSON.stringify({ story: { step: 5, done: true, hints: 0 }, ch2: { step: 'pups', clues: ['floe', 'stone', 'wall'], met: true, held: [], placed: [], wrong: Number(1), key: false, done: false }, relics: { compass: true, tooth: true, horn: true, lens: true }, ch2clam: { t: 200, seen: false } })));
  await gotoMap(page, h, 'rime'); await page.waitForFunction(() => window.__dive && window.__ch2); await page.waitForTimeout(600);
  const at = () => page.evaluate(() => ({ t: +__dive.G.time.toFixed(2), P: __dive.P.pos.toArray().map((v) => +v.toFixed(1)), held: __ch2.ch2.s.held.slice(), objs: __ch2.pups.objects.map((o) => o.id + ':' + o.state + '@' + o.pos.toArray().map((v) => v.toFixed(0)).join(',')), list: __ch2.pups.list.map((p) => p.name + '@' + p.pos.toArray().map((v) => v.toFixed(0)).join(',') + (p.holds ? '+' + p.holds : '')) }));
  console.log('TITLE', JSON.stringify(await at()));
  await page.evaluate(() => { window.__w = []; __ch2.ch2.on('win', (o) => __w.push([o, __dive.G.time.toFixed(2), __dive.P.pos.toArray().map((v) => v.toFixed(1)), new Error().stack.split('\n').slice(2, 7).join(' <- ')])); __dive.startDive(); });
  for (let i = 0; i < 4; i++) { await page.waitForTimeout(1500); console.log('DIVE', JSON.stringify(await at())); }
  console.log('WINS', JSON.stringify(await page.evaluate(() => __w)));
};
