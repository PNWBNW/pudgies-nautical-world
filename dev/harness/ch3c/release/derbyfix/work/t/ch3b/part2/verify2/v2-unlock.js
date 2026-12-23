// Unlock rules for Waterville, seeded from many save shapes; the third card; locked-card click; stale map key;
// storage event from another tab; leaving (reset -> reef, Main menu -> Waterville title, Reef card -> reef).
const V = require('./vlib.js');
const mob = process.argv.includes('--mobile');
const tag = mob ? 'm' : 'd';
const shots = __dirname + '/shots/';
module.exports = async (page, h) => {
  if (!mob) await page.setViewportSize({ width: 844, height: 390 });
  const cards = () => page.evaluate(() => [...document.querySelectorAll('.map-card')].map((c) => ({ id: c.dataset.map, locked: c.classList.contains('locked'), sel: c.classList.contains('sel'), done: c.classList.contains('done'), sub: c.querySelector('.msub')?.textContent, vis: c.getBoundingClientRect().width > 0 })));
  const base = JSON.parse(V.REAL.save);
  const S = (f) => { const s = JSON.parse(V.REAL.save); f(s); return JSON.stringify(s); };
  const cases = [
    ['no save at all', null, false],
    ['empty object', '{}', false],
    ['garbage', '{not json', false],
    ['ch1 done only', JSON.stringify({ story: { step: 5, done: true, hints: 0 } }), false],
    ['ch2 in progress', S((s) => { s.ch2 = { ...s.ch2, done: false, step: 'clam' }; delete s.completed; }), false],
    ['ch2 in progress, completed.ch1 only', S((s) => { s.ch2 = { ...s.ch2, done: false, step: 'clam' }; s.completed = { ch1: true }; }), false],
    ['ch2.done=true, no completed (pre-replay save)', S((s) => { delete s.completed; }), true],
    ['completed.ch2 only, ch2 deleted (ch2 replay)', S((s) => { delete s.ch2; }), true],
    ['ch2.done="yes" string, no completed', S((s) => { s.ch2.done = 'yes'; delete s.completed; }), false],
    ['ch2 done but ch1 not (impossible save)', JSON.stringify({ ch2: { done: true } }), false],
    ['real live save', V.REAL.save, true],
  ];
  for (const [name, save, open] of cases) {
    await V.load(page, h, save, 'waterville');
    const id = await page.evaluate(() => window.__dive.mapId);
    const c = (await cards()).find((x) => x.id === 'waterville');
    const key = await V.mapKey(page);
    if (open) V.check(`[${name}] Waterville opens`, id === 'waterville' && !c.locked && c.sel && c.sub === 'Chapter three', JSON.stringify({ id, c }));
    else V.check(`[${name}] stays on the reef, card locked + 'Finish chapter two to unlock', stale key rewritten`, id === 'reef' && c.locked && c.sub === 'Finish chapter two to unlock' && key === 'reef', JSON.stringify({ id, c, key }));
  }
  // three cards, all visible, the third locked on a ch1-only save; tapping it shakes and does not leave
  await V.load(page, h, JSON.stringify({ story: { step: 5, done: true, hints: 0 } }), 'reef');
  const cs = await cards();
  V.check('three map cards in order reef, rime, waterville, all visible', cs.map((c) => c.id).join() === 'reef,rime,waterville' && cs.every((c) => c.vis), JSON.stringify(cs));
  V.check('ch1-only: Rime open, Waterville locked', !cs[1].locked && cs[2].locked);
  await page.screenshot({ path: shots + `unlock-${tag}-locked.png` });
  const url0 = page.url();
  await page.click('.map-card[data-map="waterville"]');
  await page.waitForTimeout(300);
  const nope = await page.evaluate(() => document.querySelector('.map-card[data-map="waterville"]').classList.contains('nope'));
  await page.waitForTimeout(1200);
  V.check('locked card shakes (nope) and the page stays on the reef', nope && page.url() === url0 && (await page.evaluate(() => window.__dive.mapId)) === 'reef' && (await V.mapKey(page)) !== 'waterville');
  // card fits: no clipping of names/subtitles
  const clip = await page.evaluate(() => [...document.querySelectorAll('.map-card')].map((c) => { const r = c.getBoundingClientRect(); const out = [...c.querySelectorAll('.mname,.msub')].filter((e) => { const q = e.getBoundingClientRect(); return q.right > r.right + 1 || q.left < r.left - 1 || q.bottom > r.bottom + 1 || e.scrollWidth > e.clientWidth + 1; }).map((e) => e.textContent); return out; }).flat());
  V.check('nothing on the map cards clips', clip.length === 0, JSON.stringify(clip));
  // storage event from another tab finishing chapter two opens the card here
  await page.evaluate((s) => { localStorage.setItem('deep-breath-v1', s); window.dispatchEvent(new StorageEvent('storage', { key: 'deep-breath-v1', newValue: s })); }, V.REAL.save);
  await page.waitForTimeout(200);
  const after = (await cards()).find((x) => x.id === 'waterville');
  V.check('another tab finishing chapter two unlocks the card live', !after.locked && after.sub === 'Chapter three', JSON.stringify(after));
  // tap it now: loads Waterville
  await Promise.all([page.waitForNavigation({ timeout: 60000 }), page.click('.map-card[data-map="waterville"]')]);
  await page.waitForFunction(() => window.__dive, null, { timeout: 120000 });
  const lede = await page.evaluate(() => document.querySelector('#title .lede').textContent);
  V.check('tapping the open card loads Waterville, its lede', (await page.evaluate(() => window.__dive.mapId)) === 'waterville' && /Waterville/.test(lede) && /seahorses/.test(lede), lede);
  await page.screenshot({ path: shots + `unlock-${tag}-wvtitle.png` });
  // 844x300 title and journal (short landscape)
  if (!mob) {
    for (const [w, hh] of [[844, 300], [667, 375], [390, 844]]) {
      await page.setViewportSize({ width: w, height: hh }); await page.waitForTimeout(300);
      const clip2 = await page.evaluate(() => [...document.querySelectorAll('.map-card')].map((c) => { const r = c.getBoundingClientRect(); return [...c.querySelectorAll('.mname,.msub')].filter((e) => { const q = e.getBoundingClientRect(); return q.right > r.right + 1 || q.bottom > r.bottom + 1 || q.left < r.left - 1; }).map((e) => e.textContent); }).flat());
      const start = await page.evaluate(() => { const b = document.getElementById('start').getBoundingClientRect(); return b.bottom <= innerHeight + 1 && b.width > 0; });
      V.check(`title at ${w}x${hh}: cards don't clip, Dive in on screen`, clip2.length === 0 && start, JSON.stringify(clip2));
      await page.screenshot({ path: shots + `unlock-title-${w}x${hh}.png` });
    }
    await page.setViewportSize({ width: 844, height: 390 });
  }
  // the Reef card from Waterville's title goes to the reef
  await Promise.all([page.waitForNavigation({ timeout: 60000 }), page.click('.map-card[data-map="reef"]')]);
  await page.waitForFunction(() => window.__dive, null, { timeout: 120000 });
  V.check('Reef card from Waterville -> reef', (await page.evaluate(() => window.__dive.mapId)) === 'reef' && (await V.mapKey(page)) === 'reef');
  // Main menu from a Waterville dive returns to Waterville's title (as the Rime does)
  await V.load(page, h, V.REAL.save, 'waterville');
  await V.dive(page);
  await page.waitForTimeout(500);
  await page.evaluate(() => window.__dive.hud && document.getElementById('jhome').click());
  await page.waitForFunction(() => window.__dive && !document.getElementById('title').classList.contains('hidden'), null, { timeout: 120000 }).catch(() => {});
  await page.waitForTimeout(800);
  V.check('Main menu from Waterville comes back to Waterville title', (await page.evaluate(() => window.__dive.mapId)) === 'waterville');
  // Start the journal over on Waterville: back to the reef, Waterville locked again, every shell list gone
  await V.load(page, h, V.richSave(), 'waterville');
  await V.dive(page);
  await page.evaluate(() => { const w = window.__dive.world; const s = w.shells[0]; window.__dive.P.pos.set(s.home.x, s.home.y + 0.3, s.home.z); for (let i = 0; i < 20; i++) window.__dive.step(1 / 30); window.__dive.save(); });
  const pre = JSON.parse(await V.raw(page));
  V.check('a Waterville shell was taken and saved', Array.isArray(pre.watervilleShellIds) && pre.watervilleShellIds.length >= 1, JSON.stringify(pre.watervilleShellIds));
  const resetBtn = await page.evaluate(() => { const b = document.getElementById('jreset'); return b ? b.id : [...document.querySelectorAll('#journal button')].map((x) => x.id + ':' + x.textContent.trim().slice(0, 30)).join(' | '); });
  console.log('reset button:', resetBtn);
    const armed = await page.evaluate(async () => { const b = document.getElementById('jreset'); b.click(); await new Promise((r) => setTimeout(r, 700)); return b.textContent; });
  console.log('armed text:', armed);
  await Promise.all([page.waitForNavigation({ timeout: 60000 }), page.evaluate(() => document.getElementById('jreset').click())]);
  await page.waitForFunction(() => window.__dive, null, { timeout: 120000 });
  const post = JSON.parse(await V.raw(page) || '{}');
  const c3 = (await cards()).find((x) => x.id === 'waterville');
  V.check('Start the journal over on Waterville -> reef, Waterville locked, all shell lists gone', (await page.evaluate(() => window.__dive.mapId)) === 'reef' && c3.locked && (post.watervilleShellIds === undefined || (Array.isArray(post.watervilleShellIds) && post.watervilleShellIds.length === 0)) && post.shellIds === undefined && post.rimeShellIds === undefined, JSON.stringify({ c3, keys: Object.keys(post), wv: post.watervilleShellIds }));
  console.log('NOTE (part 3 scope per brief s.2) reset armed text mentions every chapter:', /every chapter/.test(armed), armed);
  V.summary(h, 'v2-unlock ' + tag);
};
