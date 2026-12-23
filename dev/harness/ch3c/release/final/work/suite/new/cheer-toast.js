const V = require('/tmp/claude-0/s/926375762468/scratchpad/ch3c/release/derbyfix/work/verify1/q.js');
module.exports = async (page, h) => {
  await V.setup(page, h); await page.evaluate(() => window.__q.go());
  const r = await page.evaluate(() => { const Q = window.__q, D = window.__ch3.parts.derby, R = window.__ch3.parts.ride; Q.mx = Q.my = 0; Q.tick(10); const s = D.posAt(D.me.s, 13); R.warp(s.x, s.z, R.yaw); let i = 0; while (D.stateName === 'race' && i++ < 420 * 30 && !(D.riders.every((r) => r.done))) Q.tick(1); return i; });
  for (let k = 0; k < 400; k++) { const y = await page.evaluate(() => { window.__q.tick(6); return document.querySelector('#toasts').textContent.includes('A cheer for you'); }); if (y) break; await page.waitForTimeout(20); }
  console.log('HERE', JSON.stringify(r));
  for (const w of [400, 500, 900]) { await page.waitForTimeout(w); await page.screenshot({ path: __dirname + `/../shots/cheer3-${w}.png` }); console.log('HERE', w, await page.evaluate(() => { const t = document.querySelector('#toasts').lastChild; return t ? t.textContent + ' ' + getComputedStyle(t).opacity + ' ' + getComputedStyle(t).display + ' back:' + document.getElementById('ch3-back').className : 'none'; })); }
};
