// the new fades, prodded: the journal opened in the middle, the page left alone after, a card opened, the main menu and back
const A = require('./lib.js'); const fs = require('fs');
module.exports = async (page, h) => { const { check, leg } = A, ev = (f, a) => page.evaluate(f, a);
  const fade = () => ev(() => { const e = document.getElementById('ch3-fade'); return { hid: e.classList.contains('hidden'), o: +getComputedStyle(e).opacity, st: __ch3.parts.derby.stateName, card: __ch3.parts.story.open, j: !document.getElementById('journal').classList.contains('hidden') }; });
  const s = JSON.parse(fs.readFileSync(__dirname + '/save-r3-rl.json')); await A.boot(page, h, s); await A.dive(page);
  await ev(() => { window.__it = R.mend(); }); let r; do { r = await ev(() => { const r = window.__it.next(); return { done: r.done, v: r.value }; }); } while (!r.done && r.v !== 'supper');
  await page.waitForTimeout(800); await A.tapSel(page, '#story-x'); await page.waitForTimeout(120); console.log('fade begun', JSON.stringify(await fade())); await A.tapSel(page, '#menu'); await page.waitForTimeout(1500); console.log('journal?', JSON.stringify(await fade())); await A.shot(page, 'fb-journal');
  await ev(() => { const b = [...document.querySelectorAll('#journal button')].find((b) => /Back to the water/.test(b.textContent)); b?.click(); }); await page.waitForTimeout(2500); const f = await fade(); console.log('after', JSON.stringify(f)); check('screen clear, derby day on', f.hid && f.st === 'line', f); await A.shot(page, 'fb-after');
  const e = await ev(() => { const w = __ch3.parts.cowboys.where('hattie'), l = __ch3.parts.derby.lineSpot; return Math.hypot(w.x - l.x, w.z - l.z); }); check('Ma Hattie at the line', e < 0.6, String(e));
  // supper card up, page shut, back
  const s2 = await A.L.read(page); console.log(s2.ch3.step); await A.reload(page); await page.waitForTimeout(1500); const g = await fade(); check('back after a reload: at the line, no black', g.hid && g.st === 'line', g);
  // tier pick, then the journal at once, then main menu
  await A.boot(page, h, JSON.parse(fs.readFileSync(__dirname + '/save-done-m.json'))); await A.dive(page); await ev(() => __ch3.parts.derby.choose('crown')); await page.waitForTimeout(60); await A.tapSel(page, '#menu'); await page.waitForTimeout(1200); console.log('tier+journal', JSON.stringify(await fade())); await ev(() => { [...document.querySelectorAll('#journal button')].find((b) => /Back to the water/.test(b.textContent))?.click(); }); await page.waitForTimeout(2500); const k = await fade(); check('tier pick with the journal opened in it: clear again', k.hid && k.st === 'line', k); await A.shot(page, 'fb-tier');
  await A.summary(page, h, 'fb'); };
