// the journal: every tab, both new fish pages, the satchel, the '?' card
const A = require('./lib.js');
module.exports = async (p0, h) => { for (const T of (process.env.SIZES || 'land,desk,up').split(',')) { const page = await A.at(h, T);
  const S = A.seedDone({}, { snailsGiven: ['s1', 's2', 's3', 's4', 's5', 's6', 's7'], wandererFound: true, best: { coral: { place: 1, time: 141.2 }, reef: { place: 2, time: 133 } } });
  const ids = ['skipper', 'flutter', 'sergeant', 'needle', 'boxfish', 'parrot']; S.counts = {}; S.records = {}; S.firstDepth = {}; ids.forEach((i, k) => { S.counts[i] = 3 + k; S.records[i] = 180; S.firstDepth[i] = 1.4; });
  await A.goto(page, h, S, 'waterville'); await A.startDive(page, 'snorkel'); await page.waitForTimeout(1500);
  await A.shot(page, `hud-${T}`);
  await page.evaluate(() => { const q = document.getElementById('quest'); q.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); q.click(); }); await page.waitForTimeout(700); await A.shot(page, `quest-${T}`);
  await page.evaluate(() => { document.getElementById('story-x')?.click(); document.getElementById('menu').click(); }); await page.waitForTimeout(1500);
  const n = await page.evaluate(() => { const p = window.__dive.portraits; for (let i = 0; i < 80 && p.next(); i++); return [...document.querySelectorAll('#jtabs [data-tab]')].map((b) => b.dataset.tab); }); console.log(n);
  for (const t of n) { await page.evaluate((t) => document.querySelector(`#jtabs [data-tab="${t}"]`).click(), t); await page.waitForTimeout(400); await A.shot(page, `jour-${t}-${T}`);
    if (await page.evaluate(() => { const s = document.getElementById('jscroll'); if (s.scrollHeight > s.clientHeight + 40) { s.scrollTop = 1e5; return 1; } return 0; })) { await page.waitForTimeout(200); await A.shot(page, `jour-${t}-end-${T}`); } }
  await page.evaluate(() => document.querySelector('#jtabs [data-tab="all"]').click());
  for (const id of ['skipper', 'flutter']) { const ok = await page.evaluate((id) => { const b = document.querySelector(`#jgrid [data-id="${id}"], #jgrid [data-sp="${id}"]`); if (b) b.click(); return b ? 1 : [...document.querySelectorAll('#jgrid > *')].slice(0, 3).map((e) => e.outerHTML.slice(0, 200)); }, id); if (ok !== 1) console.log(JSON.stringify(ok)); await page.waitForTimeout(900); await A.shot(page, `page-${id}-${T}`); await page.evaluate(() => document.querySelector('#jdetail button')?.click()); await page.waitForTimeout(200); }
  await page.context().close(); } };
