// verify3: the ending card on its own: an unread 'done' save (a part 8/9-era finished save: talked lacks 'ending')
// shows it a moment into the dive; play is paused under it (the stick pushed, nobody moves); the words are the doc's;
// reduced motion stills the leap; Escape (desktop) or a tap on Keep exploring (mobile) closes it, it is remembered,
// the board tip follows; no chapter four cutscene starts; a reload does not show it again; the '?' points to the board.
const V = require('./v3lib.js');
const L = require('../lib.js');
const fs = require('fs');
const MOB = process.argv.includes('--mobile');
module.exports = async (page, h) => {
  const { check } = V;
  await V.guard(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  if (!MOB) await page.setViewportSize({ width: 844, height: 390 });
  const s0 = L.seedDone(); s0.ch3.talked = s0.ch3.talked.filter((t) => t !== 'ending' && t !== 'tip-board');
  await L.gotoWV(page, h, s0); await L.dive(page, 'snorkel'); await L.setup(page);
  const before = await page.evaluate(() => ({ up: window.__ch3.parts.end.open }));
  await page.waitForFunction(() => window.__ch3.parts.end.open, null, { timeout: 15000 });
  const t = await page.evaluate(() => { const e = document.getElementById('ch3-ending'), leap = e.querySelector('.ch3e-leap'); return { lede: e.querySelector('.lede').textContent, h: e.querySelector('h2').textContent, kicker: e.querySelector('.kicker').textContent, anim: getComputedStyle(leap).animationName, focus: document.activeElement === e.querySelector('.go'), stats: e.querySelector('.ce-stats').textContent, z: getComputedStyle(e).zIndex }; });
  const doc = fs.readFileSync('/home/user/pudgies-nautical-world/docs/CHAPTER3.md', 'utf8');
  const want = doc.match(/Chapter 3's ending card[^\n]*\n\n> ([^\n]+)/)[1].trim();
  check('an unread done save: the card shows a moment into the dive', !before.up && t.lede.length > 0);
  check('the words are the doc\'s, word for word', t.lede === want, t.lede === want ? '' : `\n got  ${t.lede}\n want ${want}`);
  check('title, kicker, stats, focus', t.h === 'Chapter three complete' && /Coral Derby/i.test(t.kicker) && /Your stallion: Clover/.test(t.stats) && /Coral Derby: 1st, 2:21.2/.test(t.stats) && t.focus, JSON.stringify(t));
  check('reduced motion: the leap holds still', t.anim === 'none', t.anim);
  // paused: push the stick for a second, nobody moves
  const pz = await page.evaluate(async () => { const d = window.__dive, P = d.P, st = d.input.state; const p0 = P.pos.clone(); const poll0 = d.input.poll; d.input.poll = (dt) => { poll0(dt); st.moveY = 1; st.moving = true; }; await new Promise((r) => setTimeout(r, 1200)); d.input.poll = poll0; return +P.pos.distanceTo(p0).toFixed(3); });
  check('play paused under the card (stick pushed 1.2 s: no move)', pz < 0.05, String(pz));
  await page.screenshot({ path: __dirname + `/shots/ending-${MOB ? 'm' : 'land'}.png` });
  if (MOB) { const b = await page.evaluate(() => { const r = document.querySelector('#ch3-ending .go').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2, h: r.height }; }); check('Keep exploring is a big tap target', b.h >= 44, String(b.h)); await page.touchscreen.tap(b.x, b.y); }
  else await page.keyboard.press('Escape');
  await page.waitForTimeout(800);
  const after = await page.evaluate(() => ({ up: window.__ch3.parts.end.open, talked: window.__ch3.ch3.s.talked.slice(-3), toasts: document.getElementById('toasts').textContent, stills: !!window.__dive.stills()?.playing, mode: window.__dive.G.mode }));
  check('closed; remembered; the board tip follows; no chapter four cutscene', !after.up && after.talked.includes('ending') && /derby board/i.test(after.toasts) && !after.stills && after.mode === 'play', JSON.stringify(after));
  await page.waitForTimeout(1500);
  const sv = await V.read(page);
  check('saved: ending read, step done, completed.ch3', sv.ch3.talked.includes('ending') && sv.ch3.step === 'done' && sv.completed.ch3);
  // the '?'
  const q = await page.evaluate(() => { const b = document.getElementById('btnHelp') || document.querySelector('[aria-label*="help" i], #help, #qbtn'); return { goal: window.__ch3.parts.derby.goalHtml?.(), story: window.__ch3.parts.story.goalText?.() }; });
  check('the \'?\' at done points to the derby board', /derby board/i.test(q.goal || '') || /derby board/i.test(q.story || ''), JSON.stringify(q));
  await page.reload(); await L.ready(page); await L.dive(page, 'snorkel'); await L.setup(page);
  await page.waitForTimeout(2500);
  check('a reload does not show it again', !(await page.evaluate(() => window.__ch3.parts.end.open)));
  V.summary(h);
};
