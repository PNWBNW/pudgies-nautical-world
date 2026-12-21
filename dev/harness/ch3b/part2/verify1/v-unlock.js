// Waterville's lock, by the save only: every kind of save, the card's look and words, the shake, the stale map key,
// another tab finishing chapter two, the title at three sizes (nothing clipped), Main menu and leaving.
const V = require('./vlib.js');
module.exports = async (page, h) => {
  const mobile = process.argv.includes('--mobile');
  const card = () => page.evaluate(() => { const c = document.querySelector('[data-map=waterville]'); return c && { map: window.__dive.mapId, locked: c.classList.contains('locked'), sel: c.classList.contains('sel'), done: c.classList.contains('done'), name: c.querySelector('.mname').textContent, sub: c.querySelector('.msub').textContent, key: localStorage.getItem('deep-breath-map'), lede: document.querySelector('#title .lede').textContent.slice(0, 60), cards: [...document.querySelectorAll('.map-card')].map((c) => c.dataset.map).join() }; });
  const R = V.REAL;
  const ch1only = { story: { step: 5, done: true, hints: 0 }, completed: { ch1: true }, score: 10 };
  const ch2going = V.clone(R); ch2going.ch2.done = false; ch2going.ch2.step = 'clam'; delete ch2going.completed.ch2;
  const ch2doneOnly = V.clone(R); delete ch2doneOnly.completed;           // an older save: ch2.done but no badges
  const ch2replay = V.clone(R); delete ch2replay.ch2; delete ch2replay.relics; delete ch2replay.ch2clam;   // chapter two being replayed
  const noCh1 = V.clone(R); delete noCh1.story; delete noCh1.completed.ch1;   // odd: ch2 done but no chapter one
  const cases = [
    ['fresh (no save)', null, false], ['chapter one only', ch1only, false], ['chapter two under way', ch2going, false],
    ['chapter two finished (real save)', R, true], ['ch2.done, no completed (older save)', ch2doneOnly, true],
    ['chapter two being replayed (completed.ch2 kept)', ch2replay, true], ['no chapter one in it', noCh1, false],
    ['garbage save', '{nope', false], ['ch2 a string', { ...ch1only, ch2: 'done' }, false],
  ];
  for (const [name, save, open] of cases) {
    await V.open(page, h, save, 'waterville');
    const c = await card();
    V.check(`${name}: ${open ? 'opens Waterville' : 'stays on the reef, card locked'}`, open ? (c.map === 'waterville' && !c.locked && c.sel && c.sub === 'Chapter three' && c.key === 'waterville' && /^Waterville\./.test(c.lede)) : (c.map === 'reef' && c.locked && c.sub === 'Finish chapter two to unlock' && c.key === 'reef'), JSON.stringify(c));
    if (!open && c.map === 'reef') {
      await page.click('[data-map=waterville]'); await page.waitForTimeout(250);
      const nope = await page.evaluate(() => document.querySelector('[data-map=waterville]').classList.contains('nope'));
      await page.waitForTimeout(900);
      const c2 = await card();
      V.check(`${name}: a tap on the locked card shakes it and goes nowhere`, nope && c2.map === 'reef' && c2.key === 'reef', JSON.stringify({ nope, c2 }));
    }
  }
  // order of the cards and the rime card still right
  await V.open(page, h, ch1only, 'reef');
  let c = await card();
  V.check('three cards in order reef, rime, waterville', c.cards === 'reef,rime,waterville', c.cards);
  V.check('the Rime card is open with chapter one only', await page.evaluate(() => !document.querySelector('[data-map=rime]').classList.contains('locked')));
  // another tab finishes chapter two: the card opens with no reload
  await page.evaluate((s) => { localStorage.setItem('deep-breath-v1', s); window.dispatchEvent(new StorageEvent('storage', { key: 'deep-breath-v1', newValue: s })); }, JSON.stringify(R));
  await page.waitForTimeout(200);
  c = await card();
  V.check('another tab finishes chapter two: Waterville opens here with no reload', !c.locked && c.sub === 'Chapter three', JSON.stringify(c));
  // tap it: onto Waterville's title
  await Promise.all([page.waitForNavigation({ timeout: 90000 }).catch(() => null), page.click('[data-map=waterville]')]);
  await V.ready(page); await page.waitForTimeout(600);
  c = await card();
  V.check('tapping the open card goes to Waterville\'s title', c.map === 'waterville' && c.sel && c.key === 'waterville', JSON.stringify(c));
  // the title at three sizes: nothing clipped, nothing off screen
  for (const [w, hh] of mobile ? [[0, 0]] : [[844, 390], [844, 300], [390, 844], [1280, 720]]) {
    if (w) await page.setViewportSize({ width: w, height: hh });
    await page.waitForTimeout(300);
    const L = await page.evaluate(() => {
      const vw = innerWidth, vh = innerHeight, out = [];
      for (const c of document.querySelectorAll('.map-card')) {
        const r = c.getBoundingClientRect();
        const t = [...c.querySelectorAll('.mname,.msub')].map((e) => ({ t: e.textContent, clip: e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 2, r: e.getBoundingClientRect() }));
        out.push({ id: c.dataset.map, in: r.left >= -1 && r.right <= vw + 1, w: Math.round(r.width), h: Math.round(r.height), clip: t.filter((x) => x.clip || x.r.right > r.right + 1 || x.r.bottom > r.bottom + 1).map((x) => x.t) });
      }
      const start = document.getElementById('start').getBoundingClientRect();
      const title = document.getElementById('title');
      return { vw, vh, cards: out, startVisible: start.bottom <= vh + 1 || title.scrollHeight > title.clientHeight, scrolls: title.scrollHeight > title.clientHeight };
    });
    V.check(`title ${L.vw}x${L.vh}: three map cards on screen, no clipped words`, L.cards.length === 3 && L.cards.every((k) => k.in && !k.clip.length && k.h >= 44), JSON.stringify(L));
    await page.screenshot({ path: V.SHOTS + `title-wv-${L.vw}x${L.vh}.png` });
  }
  // the locked look, at a phone size, for the eye
  await V.open(page, h, ch1only, 'reef');
  await page.screenshot({ path: V.SHOTS + `title-locked${mobile ? '-m' : ''}.png` });
  V.summary(h, 'v-unlock');
};
