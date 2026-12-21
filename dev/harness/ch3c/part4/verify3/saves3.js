// verify3/saves3.js: old saves load, and chapters 1 and 2 stay byte-for-byte what they were.
// (a) a save from a finished chapter two, written before chapter three existed (no ch3, ranch, look, ch3paid): the title
//     shows Waterville open; Dive in plays the opening (tapped through); in the water, the hello and Dusty; every
//     chapter 1/2 key is the same JSON as before; ch3 holds exactly the doc's keys; a reload resumes at 'grapes'.
// (b) that save, now with chapter three under way, on the reef and on the Rime Coast: a dive there leaves ch3 alone.
// (c) a hand-broken ch3 loads without an error, and talking still works.
const V = require('./v3lib.js');
const KEYS3 = ['step', 'seenOpening', 'traded', 'talked', 'grapes', 'trust', 'snailsCarried', 'mended', 'helpedAbe', 'derbyWon', 'tries', 'done'];
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  const old = V.ch2Done();   // as chapter two's game wrote it: no chapter three keys at all
  const OLD = JSON.parse(JSON.stringify(old));
  await V.seed(page, h, old, 'waterville'); await page.goto(h.url); await V.ready(page); await page.waitForTimeout(500);
  const card = await page.evaluate(() => { const c = document.querySelector('[data-map="waterville"]'); return c ? { locked: c.classList.contains('locked') || c.classList.contains('lock'), sub: c.textContent.replace(/\s+/g, ' ').trim() } : null; });
  V.check('the old save opens Waterville on the title', card && !/Finish chapter two/.test(card.sub), JSON.stringify(card));
  await page.click('#start'); await page.waitForTimeout(500);
  await V.waitStills(page, 30000).catch(() => {});
  const end = await V.tapTo(page, Infinity, 250);
  await page.waitForTimeout(1500);
  const mode = await page.evaluate(() => window.__dive.G.mode);
  V.check('Dive in played the opening and ended in the water', mode === 'play', mode + ' ' + JSON.stringify(end));
  await page.evaluate(() => { window.__dive.setOutfit('snorkel'); window.__dive.input.state.enabled = true; });
  let s = await V.state(page);
  V.check('chapter three begins at arrive, nobody met', s.step === 'arrive' && s.talked.length === 0 && !s.open, JSON.stringify(s));
  const ha = await V.folk(page, 'hattie');
  await V.put(page, ha.ax, -0.4, ha.az - 10, 0, 0, 10);
  s = await V.state(page);
  V.check('her hello opens by the pier', s.open && s.kind === 'hello', JSON.stringify(s));
  for (let i = 0; i < 3; i++) await page.evaluate(() => window.__ch3.parts.story.press());
  const du = await V.folk(page, 'dusty');
  await V.put(page, du.ax + 2, du.ay, du.az, -Math.PI / 2, 0, 10);
  await page.keyboard.press('KeyE'); await page.waitForTimeout(200);
  s = await V.state(page);
  V.check('E by Dusty opens his card', s.open && s.speaker === 'dusty', JSON.stringify(s));
  for (let i = 0; i < 3; i++) { await page.keyboard.press('KeyE'); await page.waitForTimeout(150); }
  const saved = await V.read(page);
  V.check('step grapes; talked = hello, hattie, dusty', saved.ch3 && saved.ch3.step === 'grapes' && ['hello', 'hattie', 'dusty'].every((k) => saved.ch3.talked.includes(k)), JSON.stringify(saved.ch3));
  V.check('ch3 holds exactly the doc\'s keys', saved.ch3 && JSON.stringify(Object.keys(saved.ch3).sort()) === JSON.stringify(KEYS3.slice().sort()), JSON.stringify(Object.keys(saved.ch3 || {})));
  const same = ['story', 'ch2', 'shellIds', 'rimeShellIds', 'completed', 'score'].filter((k) => JSON.stringify(saved[k]) !== JSON.stringify(OLD[k]));
  V.check('chapter 1 and 2 keys are byte-for-byte as they were (story, ch2, shellIds, rimeShellIds, completed, score)', same.length === 0, JSON.stringify(same.map((k) => [k, OLD[k], saved[k]])));
  const relOld = Object.keys(OLD.relics).filter((k) => saved.relics[k] !== OLD.relics[k]);
  V.check('the chapter 2 relics are unchanged (the trade only adds)', relOld.length === 0, JSON.stringify(saved.relics));
  console.log('  save keys now:', Object.keys(saved).join(','));
  // reload resumes
  await page.reload(); await V.ready(page); await page.waitForTimeout(400); await V.dive(page, 'snorkel');
  s = await V.state(page);
  const q = await V.rect(page, '#quest'); await page.mouse.click(q.x, q.y); await page.waitForTimeout(250);
  const qs = await V.state(page);
  V.check('a reload resumes at grapes; \'?\' says the grapes goal; no hello', s.step === 'grapes' && !s.open && /Find sea grapes on the flats/.test(qs.text), JSON.stringify({ step: s.step, q: qs.text }));
  await V.put(page, ha.ax, -0.4, ha.az - 10, 0, 0, 30);
  s = await V.state(page); V.check('and by the pier again no hello', !s.open || s.kind === 'goal', JSON.stringify(s));
  // (b) the reef and the Rime with this save: ch3 untouched
  const before = await V.raw(page), b3 = JSON.parse(before);
  for (const map of ['reef', 'rime']) {
    await V.setMap(page, map);
    await page.evaluate(() => window.__dive.startDive()); await page.waitForTimeout(1500);
    await page.evaluate(() => { const d = window.__dive; for (let i = 0; i < 60; i++) d.step(1 / 30); d.save && d.save(); });
    const a = await V.read(page);
    const diff = ['ch3', 'ranch', 'look', 'ch3paid', 'relics', 'story', 'ch2', 'completed'].filter((k) => JSON.stringify(a[k]) !== JSON.stringify(b3[k]));
    V.check(`a dive on the ${map} leaves ch3, relics and chapters 1/2 as they were`, diff.length === 0, JSON.stringify(diff.map((k) => [k, b3[k], a[k]])));
    const n3 = await page.evaluate(() => performance.getEntriesByType('resource').map((r) => r.name).filter((n) => /ch3story|talk\.js|cowboys/.test(n)));
    V.check(`the ${map} never loads part 4's files`, n3.length === 0, JSON.stringify(n3));
  }
  // (c) broken ch3
  const broken = V.seedStep('arrive', { talked: 'oops', step: 'bogus' }); broken.ch3.talked = ['<b>', 7, 'hello', 'HATTIE'];
  await V.gotoWV(page, h, broken); await V.dive(page, 'snorkel');
  s = await V.state(page);
  V.check('a hand-broken ch3 loads: step arrive, only valid ids kept', s.step === 'arrive' && JSON.stringify(s.talked) === '["hello"]', JSON.stringify(s));
  const ha2 = await V.folk(page, 'hattie');
  await V.put(page, ha2.ax, -0.4, ha2.az - 4, 0, 0, 10);
  await page.keyboard.press('KeyE'); await page.waitForTimeout(200);
  s = await V.state(page);
  V.check('and talking works (E opens Ma Hattie)', s.open && s.speaker === 'hattie', JSON.stringify(s));
  V.summary(h);
};
