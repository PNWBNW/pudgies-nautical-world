// verify1 (part 10): the ending card's edges. A save left at 'done' with the card unread (as a part 8/9 era save, or a
// reload while it was up) shows it a moment into the dive; it pauses play; nothing on the HUD above it can be tapped
// through it; Escape closes it; the tip then points to the board; a reload does not show it again. Reduced motion holds
// the leap still. The '?' line points to the board. Portrait and landscape fit.
const L = require('../lib.js');
const MOB = process.argv.includes('--mobile');
module.exports = async (page, h) => {
  const { check } = L;
  if (!MOB) await page.setViewportSize({ width: 844, height: 390 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const s0 = L.seed8({ derbyWon: true, done: true, helpedAbe: true, tries: 1, talked: [...L.TALKED8, 'jinx', 'tip-line'] }, 1, 'done');
  s0.ranch.best = { coral: { place: 1, time: 133.3 } }; s0.relics = { ...s0.relics, ribbon: true }; s0.completed = { ...s0.completed, ch3: true };
  await L.gotoWV(page, h, s0);
  const titleCard = await page.evaluate(() => !document.getElementById('ch3-ending') || document.getElementById('ch3-ending').classList.contains('hidden'));
  check('not on the title', titleCard);
  await L.dive(page, 'snorkel'); await L.setup(page);
  const t0 = await page.evaluate(() => window.__dive.G.time);
  await page.waitForFunction(() => window.__ch3?.parts?.end?.open, null, { timeout: 20000, polling: 50 });
  const c = await page.evaluate((t0) => {
    const e = document.getElementById('ch3-ending'), r = e.querySelector('.panel').getBoundingClientRect();
    const hits = ['#menu', '#ch3-mount', '#btnB', '#btnA', '#help', '#ch3-q', '.ch3-qbtn'].map((s) => { const b = document.querySelector(s); if (!b) return null; const q = b.getBoundingClientRect(); if (!q.width) return null; const top = document.elementFromPoint(q.x + q.width / 2, q.y + q.height / 2); return [s, !!top && !!top.closest('#ch3-ending')]; }).filter(Boolean);
    const leap = e.querySelector('.ch3e-leap'); const an = getComputedStyle(leap).animationName;
    return { at: +(window.__dive.G.time - t0).toFixed(2), paused: window.__dive.G.paused, fit: r.top >= -1 && r.bottom <= innerHeight + 1 && r.left >= -1 && r.right <= innerWidth + 1, hits, an, focus: document.activeElement?.className };
  }, t0);
  console.log('CARD', JSON.stringify(c));
  check('an unread done save shows the card a moment into the dive; play paused; focus on its button', c.paused === true && c.focus === 'go', JSON.stringify(c));
  check('it fits the screen', c.fit);
  check('nothing on the HUD shows through it to be tapped (menu, pill, BUBBLE, DASH, ?)', c.hits.every(([, ok]) => ok), JSON.stringify(c.hits));
  check('reduced motion: the leap holds still', c.an === 'none', c.an);
  await page.screenshot({ path: __dirname + `/shots/ending-edge${MOB ? '-m' : ''}.png`, scale: 'css' });
  // tapping where the menu is does not open the journal
  const mb = await page.evaluate(() => { const q = document.getElementById('menu').getBoundingClientRect(); return { x: q.x + q.width / 2, y: q.y + q.height / 2 }; });
  if (MOB) await page.touchscreen.tap(mb.x, mb.y); else await page.mouse.click(mb.x, mb.y);
  await page.waitForTimeout(300);
  const j = await page.evaluate(() => ({ journal: !document.getElementById('journal').classList.contains('hidden'), up: window.__ch3.parts.end.open }));
  check('a tap where the menu sits does not open the journal behind the card', !j.journal && j.up, JSON.stringify(j));
  await page.keyboard.press('Escape'); await page.waitForTimeout(500);
  const a = await page.evaluate(() => ({ up: window.__ch3.parts.end.open, paused: window.__dive.G.paused, talked: window.__ch3.ch3.s.talked.slice(-3), toast: document.getElementById('toast')?.textContent || [...document.querySelectorAll('.toast, #toasts *')].map((e) => e.textContent).join('|') }));
  console.log('AFTER ESC', JSON.stringify(a));
  check('Escape closes it, play resumes, it is remembered', !a.up && a.paused === false && a.talked.includes('ending'), JSON.stringify(a));
  check('a tip points to the derby board', /derby board/i.test(a.toast || '') || a.talked.includes('tip-board'), a.toast);
  // the '?' line
  const q = await page.evaluate(() => { const st = window.__ch3.parts.story; const html = st.goalHtml?.() ?? null; return html; });
  const qq = await page.evaluate(() => window.__ch3.parts.derby.goalHtml((s) => s));
  check('the \'?\' points to the board at the pier', /derby board at the pier/.test(qq), qq);
  await page.reload(); await L.ready(page); await page.waitForTimeout(300);
  await L.dive(page, 'snorkel'); await L.setup(page);
  await L.run(page, 4); await page.waitForTimeout(1500);
  const r = await page.evaluate(() => window.__ch3.parts.end.open);
  check('after a reload it is not shown again', r === false);
  L.summary(h);
};
