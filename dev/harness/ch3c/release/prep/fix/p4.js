// chapter two's ending: its Main menu button; storage blocked: the title says so
const { S, L, snap } = require('./lib.js');
module.exports = async (page, h) => {
  const C2 = require(S + 'ch2/lib.js'); await page.setViewportSize({ width: 844, height: 390 });
  await C2.openRime(page, h); await C2.startDive(page); await page.waitForTimeout(800);
  await page.evaluate(() => { const e = document.getElementById('ch2-ending'); e.querySelector('.ck-stats').innerHTML = '<span>Time on the Rime Coast: <b>12 min</b></span><span>Wrong tries at the clam: <b>1</b></span><span>Caught mid-throw: <b>7</b></span>'; e.classList.remove('hidden'); });
  for (const [w, hh] of [[844, 390], [390, 844], [568, 320], [1280, 720]]) { await page.setViewportSize({ width: w, height: hh }); await page.waitForTimeout(500); await snap(page, `ch2end-${w}x${hh}`);
    console.log(w, JSON.stringify(await page.evaluate(() => { const p = document.querySelector('#ch2-ending .panel').getBoundingClientRect(), f = [...document.querySelectorAll('#ch2-ending button')].map((b) => { const r = b.getBoundingClientRect(); return [Math.round(r.top), Math.round(r.bottom), b.scrollWidth <= b.clientWidth]; }); return { panel: [p.top, p.bottom], f, scroll: document.querySelector('#ch2-ending .panel').scrollHeight - document.querySelector('#ch2-ending .panel').clientHeight }; }))); }
  await page.click('#ch2-ending .ck-home'); await page.waitForTimeout(3500);
  L.check('Main menu goes to the title', await page.evaluate(() => { const t = document.getElementById('title'); return t && !t.classList.contains('hidden') && getComputedStyle(t).display !== 'none'; }));
  await page.addInitScript(() => { const boom = () => { throw new DOMException('no', 'SecurityError'); }; Storage.prototype.setItem = boom; });
  await page.reload(); await page.waitForTimeout(4000); await snap(page, 'title-nosave'); console.log(await page.evaluate(() => document.getElementById('how').textContent)); L.summary(h);
};
