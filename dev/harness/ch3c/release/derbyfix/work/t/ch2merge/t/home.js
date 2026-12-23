// prep: Main menu mid-dive on the Rime with chapter two's parts: saved, back to the title, no '?', 0 errors
const { gotoMap } = require('/tmp/claude-0/s/926375762468/scratchpad/ch3c/release/derbyfix/work/t/unlock-helper.js');
module.exports = async (page, h) => {
  let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
  await gotoMap(page, h, 'rime'); await page.waitForFunction(() => window.__dive && window.__dive.story); await page.waitForTimeout(500);
  await page.evaluate(() => __dive.startDive()); await page.waitForTimeout(500);
  await page.evaluate(() => { __dive.ch2.win('tooth'); document.getElementById('jhome').click(); });
  await page.waitForFunction(() => window.__dive && window.__dive.story); await page.waitForTimeout(800);
  const t = await page.evaluate(() => ({ q: getComputedStyle(document.getElementById('quest')).display, held: __dive.story.ch2.s.held, map: __dive.mapId, sub: document.querySelector('[data-map=rime] .msub').textContent }));
  console.log(JSON.stringify(t));
  ok(t.map === 'rime' && t.q === 'none' && t.held.join() === 'tooth', 'title after Main menu: Rime, no ?, tooth kept');
  const errs = h.log.filter((l) => /pageerror|\[error\]/.test(l));
  ok(errs.length === 0, 'errors: ' + errs.length + ' ' + errs.slice(0, 3).join(' | '));
  console.log(fails ? 'HOME: ' + fails + ' FAILED' : 'HOME: ALL PASS');
};
