// Exit criterion: Waterville opens only after chapter two. Locked on a fresh save and a chapter-one-only save (the card
// says so, a click does nothing, a stored 'waterville' choice opens the reef and is rewritten); open once chapter two is
// done (saved.ch2.done) and while it is being replayed (saved.completed.ch2 alone); the card leads there; the title
// fits with three cards. node harness.js ch3b/part2/unlock.js [--mobile]
const L = require('./lib.js');
module.exports = async (page, h) => {
  const tag = process.argv.includes('--mobile') ? 'm-' : '';
  const ready = () => page.waitForFunction(() => window.__dive, null, { timeout: 90000 });
  const state = () => page.evaluate(() => { const c = document.querySelector('[data-map=waterville]'); return { map: window.__dive.mapId, locked: c.classList.contains('locked'), sub: c.querySelector('.msub').textContent, key: localStorage.getItem('deep-breath-map'), done: c.classList.contains('done'), two: !!window.__dive.G.chapterTwo }; });
  const fits = () => page.evaluate(() => { const o = document.getElementById('title'); const ms = [...document.querySelectorAll('.map-card, #start, .outfit-card')].map((e) => e.getBoundingClientRect()); return { over: o.scrollHeight > o.clientHeight + 1, inside: ms.every((r) => r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth), cards: [...document.querySelectorAll('.map-card')].map((e) => Math.round(e.getBoundingClientRect().height)) }; });
  const sizes = tag ? [[844, 390, 'land'], [390, 844, 'port']] : [[844, 390, '844x390'], [844, 300, '844x300'], [390, 844, '390x844']];
  const fitAll = async (what) => {
    const v0 = page.viewportSize();
    for (const [w, hh, t] of sizes) { await page.setViewportSize({ width: w, height: hh }); await page.waitForTimeout(300); const f = await fits(); L.check(`${what} ${w}x${hh}: title fits`, f.inside, JSON.stringify(f)); await page.screenshot({ path: `${__dirname}/shots/unlock-${tag}${what}-${t}.png` }); }
    await page.setViewportSize(v0);
  };
  const cases = [
    ['fresh save', null, false],
    ['chapter one only', { story: { ...L.CH1 }, completed: { ch1: true } }, false],
    ['chapter two half way', { story: { ...L.CH1 }, ch2: { step: 'clues', met: true }, completed: { ch1: true } }, false],
    ['broken save', '{not json', false],
    ['chapter two done', L.ch2Done(), true],
    ['chapter two replaying (completed.ch2 only)', { story: { ...L.CH1 }, completed: { ch1: true, ch2: true } }, true],
  ];
  for (const [name, save, open] of cases) {
    await L.seed(page, h, save, 'waterville');
    await page.goto(h.url); await ready(); await page.waitForTimeout(500);
    let st = await state();
    if (!open) {
      L.check(`${name}: reef, Waterville locked`, st.map === 'reef' && st.locked && !st.two && st.sub === 'Finish chapter two to unlock', JSON.stringify(st));
      L.check(`${name}: the stored 'waterville' choice is rewritten to 'reef'`, st.key === 'reef', JSON.stringify(st));
      await page.click('[data-map=waterville]'); await page.waitForTimeout(800);
      const nope = await page.evaluate(() => document.querySelector('[data-map=waterville]').classList.contains('nope'));
      st = await state();
      L.check(`${name}: a click on the locked card does nothing (shakes)`, st.map === 'reef' && st.key === 'reef' && nope, JSON.stringify({ ...st, nope }));
      if (name === 'chapter one only') await fitAll('locked');
    } else {
      L.check(`${name}: Waterville opens`, st.map === 'waterville' && !st.locked && st.two && st.sub === 'Chapter three' && st.key === 'waterville', JSON.stringify(st));
      const lede = await page.evaluate(() => document.querySelector('#title .lede').textContent);
      L.check(`${name}: its own lede`, /Waterville/.test(lede) && /seahorses/.test(lede), lede);
      if (name === 'chapter two done') await fitAll('open');
    }
  }
  // from the reef with chapter two done: the card is open and takes you there
  await L.seed(page, h, L.ch2Done(), 'reef');
  await page.goto(h.url); await ready(); await page.waitForTimeout(500);
  let st = await state();
  L.check('reef, chapter two done: Waterville card open', st.map === 'reef' && !st.locked && st.sub === 'Chapter three', JSON.stringify(st));
  await Promise.all([page.waitForNavigation({ timeout: 90000 }), page.click('[data-map=waterville]')]); await ready(); await page.waitForTimeout(500);
  st = await state();
  L.check('the card leads to Waterville', st.map === 'waterville' && st.key === 'waterville', JSON.stringify(st));
  // finishing chapter two in another tab opens the card here with no reload
  await L.seed(page, h, { story: { ...L.CH1 }, completed: { ch1: true } }, 'reef');
  await page.goto(h.url); await ready(); await page.waitForTimeout(400);
  const before = await state();
  await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('deep-breath-v1')); s.ch2 = { done: true }; const v = JSON.stringify(s); localStorage.setItem('deep-breath-v1', v); window.dispatchEvent(new StorageEvent('storage', { key: 'deep-breath-v1', newValue: v })); });
  await page.waitForTimeout(200);
  const after = await state();
  L.check('chapter two finished elsewhere: the card opens with no reload', before.locked && !after.locked && after.sub === 'Chapter three', JSON.stringify({ before: before.locked, after }));
  // the Rime card is unchanged by any of this
  const rime = await page.evaluate(() => { const c = document.querySelector('[data-map=rime]'); return { locked: c.classList.contains('locked'), sub: c.querySelector('.msub').textContent }; });
  L.check('the Rime card is as before', !rime.locked && /^Chapter two/.test(rime.sub), JSON.stringify(rime));
  L.summary(h);
};
