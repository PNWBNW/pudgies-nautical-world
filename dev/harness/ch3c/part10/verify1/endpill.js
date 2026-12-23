// verify1 probe: the ending card up while you are on your stallion (as at the end of the story's race): can the Hop
// off pill, the '?' or the menu be tapped through it?
const L = require('../lib.js');
module.exports = async (page, h) => {
  const { check } = L;
  await page.setViewportSize({ width: 844, height: 390 });
  const s0 = L.seed8({ derbyWon: true, done: true, helpedAbe: true, tries: 1, talked: [...L.TALKED8, 'jinx', 'tip-line'] }, 1, 'done');
  s0.relics = { ...s0.relics, ribbon: true }; s0.completed = { ...s0.completed, ch3: true };
  await L.gotoWV(page, h, s0); await L.dive(page, 'snorkel'); await L.setup(page);
  await L.toLine(page, 1);
  await page.waitForFunction(() => window.__ch3?.parts?.end?.open, null, { timeout: 20000, polling: 50 });
  const r = await page.evaluate(() => ['#ch3-mount', '#help', '#menu', '#btnB', '#btnA', '#qbtn', '#ch3-q'].map((s) => { const b = document.querySelector(s); if (!b) return [s, 'none']; const q = b.getBoundingClientRect(); if (!q.width || b.classList.contains('hidden')) return [s, 'hidden']; const top = document.elementFromPoint(q.x + q.width / 2, q.y + q.height / 2); return [s, top?.closest('#ch3-ending') ? 'covered' : 'TAPPABLE:' + (top?.id || top?.className)]; }));
  console.log('HITS', JSON.stringify(r));
  const q = await page.evaluate(() => [...document.querySelectorAll('button')].filter((b) => { const q = b.getBoundingClientRect(); if (!q.width) return false; const t = document.elementFromPoint(q.x + q.width / 2, q.y + q.height / 2); return t && !t.closest('#ch3-ending') && (t === b || b.contains(t)); }).map((b) => b.id || b.className));
  console.log('UNCOVERED BUTTONS', JSON.stringify(q));
  await page.screenshot({ path: __dirname + '/shots/endpill.png', scale: 'css' });
  const mount = await page.evaluate(() => { const b = document.getElementById('ch3-mount'); const q = b.getBoundingClientRect(); return { x: q.x + q.width / 2, y: q.y + q.height / 2 }; });
  await page.mouse.click(mount.x, mount.y); await page.waitForTimeout(400);
  const after = await page.evaluate(() => ({ mounted: window.__ch3.parts.ride.mounted, up: window.__ch3.parts.end.open }));
  check('a click on the Hop off pill under the card does nothing', after.mounted && after.up, JSON.stringify(after));
  check('no button is uncovered while the card is up (other than its own)', q.length === 0, JSON.stringify(q));
  L.summary(h);
};
