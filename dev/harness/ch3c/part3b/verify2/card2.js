// verify2: Brinewick's opening card on the Rime Coast (snorkel, --mobile): every page read with one click each.
const C2 = require('../../../ch2/lib.js');
module.exports = async (page, h) => {
  await C2.openRime(page, h, { outfit: 'snorkel' });
  await C2.startDive(page, 'snorkel');
  await page.waitForFunction(() => !document.getElementById('story').classList.contains('hidden'), null, { timeout: 30000 });
  const pages = [];
  for (let i = 0; i < 8; i++) {
    await page.waitForTimeout(700);
    const c = await page.evaluate(() => { const el = document.getElementById('story'); if (el.classList.contains('hidden')) return null; const nb = document.querySelector('#ch2-nav button[data-go="1"]'); return { text: document.getElementById('story-text').textContent.replace(/\s+/g, ' ').trim(), nav: !!nb && nb.offsetParent !== null && !nb.disabled }; });
    if (!c) break; pages.push(c.text); console.log('page', i + 1, c.nav, c.text.slice(0, 90));
    await page.evaluate((nav) => document.querySelector(nav ? '#ch2-nav button[data-go="1"]' : '#story-x').click(), c.nav);
    if (!c.nav) break;
  }
  const all = pages.join(' ');
  const miss = ['trembling finger', 'giant', 'curl that remembers', 'glass that holds a sun', 'crowned'].filter((k) => !all.includes(k));
  const st = await page.evaluate(() => ({ o: window.__dive.P.outfit, step: JSON.parse(localStorage.getItem('deep-breath-v1') || '{}').ch2?.step }));
  const errs = h.log.filter((l) => /pageerror|\[error\]/.test(l));
  const ok = pages.length >= 3 && miss.length === 0 && errs.length === 0 && st.o === 'snorkel';
  console.log(JSON.stringify({ pages: pages.length, miss, st, errs }));
  console.log(ok ? 'RESULT PASS' : 'RESULT FAIL'); if (!ok) process.exitCode = 1;
};
