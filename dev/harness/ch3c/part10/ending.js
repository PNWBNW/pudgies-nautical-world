// Exit (part 10): the chapter's own derby won, Jinx's words read, then the ending card: its words match the doc
// (docs/CHAPTER3.md "9. After the race", the ending card) word for word; the chapter marked done (ch3.done, step 'done',
// completed.ch3 in the save); the game paused under it; closing it is remembered and points to the derby board; a reload
// does not show it again. A save left at 'done' before the card was read shows it at the next dive.
const fs = require('fs');
const L = require('./lib.js');
const MOB = process.argv.includes('--mobile');
const DOC = fs.readFileSync('/home/user/pudgies-nautical-world/docs/CHAPTER3.md', 'utf8');
const want = DOC.split('\n').find((l) => l.startsWith('> The blue ribbon hangs')).replace(/^> /, '').trim();
module.exports = async (page, h) => {
  const { check } = L;
  if (!MOB) await page.setViewportSize({ width: 844, height: 390 });
  await L.gotoWV(page, h, L.seed8());
  await L.dive(page, 'snorkel'); await L.setup(page); await L.run(page, 1);
  await L.toLine(page, 1);
  await page.evaluate(L.rbInPage);
  await page.evaluate(() => window.__rb.start({ seed: 1, help: true, rings: 0.9, gallop: true }));
  await page.evaluate(() => window.__ch3.parts.derby.lineUp());
  for (let T = 0; T < 400; T += 5) { const d = await page.evaluate(() => { window.__rb.ticks(150); return window.__ch3.parts.derby.me.done; }); if (d) break; }
  await page.evaluate(() => window.__rb.stop());
  // read on through the ribbon, the kind card, Jinx; stop when the ending card is up
  const seen = await page.evaluate(() => { const o = []; const c = window.__ch3; for (let i = 0; i < 3000; i++) { if (c.parts.end.open) break; if (c.parts.story.open) { o.push(document.getElementById('story-title').textContent); window.__b.press('b'); } window.__b.tick(); } return { o, up: c.parts.end.open, step: c.ch3.s.step, won: c.ch3.s.derbyWon }; });
  check('the derby won, Jinx\'s card read, then the ending card', seen.up && seen.won && seen.o.some((t) => /Jinx/.test(t)), JSON.stringify(seen));
  const card = await page.evaluate(() => { const e = document.getElementById('ch3-ending'); return { vis: !e.classList.contains('hidden'), k: e.querySelector('.kicker').textContent, h: e.querySelector('h2').textContent, q: e.querySelector('.quote').textContent, lede: e.querySelector('.lede').textContent, stats: e.querySelector('.ce-stats').textContent, btn: e.querySelector('.go').textContent, paused: window.__dive.G.paused, focus: document.activeElement?.className }; });
  check('the ending card\'s words match the doc, word for word', card.lede === want, card.lede);
  check('the card: Chapter three complete, Jinx\'s question, Keep exploring', card.vis && card.h === 'Chapter three complete' && /where'd you get that hat\?/.test(card.q) && card.btn === 'Keep exploring', JSON.stringify(card));
  check('no word on it says "fail", "wrong" or "lost"', !/\bfail|\bwrong|\blost\b/i.test(card.k + card.h + card.q + card.lede + card.stats));
  check('the game is paused under it; Keep exploring has the focus', card.paused && card.focus === 'go', JSON.stringify([card.paused, card.focus]));
  check('the stats: your stallion and the Coral Derby', /Clover/.test(card.stats) && /Coral Derby: 1st/.test(card.stats), card.stats);
  let s = await L.read(page);
  check('the chapter marked done in the save (step done, done, completed.ch3)', s.ch3.step === 'done' && s.ch3.done === true && s.completed?.ch3 === true, JSON.stringify({ step: s.ch3.step, done: s.ch3.done, completed: s.completed }));
  await page.screenshot({ path: __dirname + `/shots/ending${MOB ? '-mobile' : ''}.png`, scale: 'css' });
  // close it (a tap on the button)
  const b = await page.evaluate(() => { const r = document.querySelector('#ch3-ending .go').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
  if (MOB) await page.touchscreen.tap(b.x, b.y); else await page.mouse.click(b.x, b.y);
  await page.waitForTimeout(400);
  const after = await page.evaluate(() => ({ up: window.__ch3.parts.end.open, paused: window.__dive.G.paused, toasts: document.getElementById('toasts')?.textContent || '' }));
  s = await L.read(page);
  check('closed: play goes on, remembered, and a tip to the derby board', !after.up && !after.paused && s.ch3.talked.includes('ending') && /derby board/i.test(after.toasts), JSON.stringify(after));
  // a reload: not again
  await page.reload(); await L.ready(page); await page.waitForTimeout(300);
  await L.dive(page, 'snorkel'); await L.setup(page); await L.run(page, 3);
  check('after a reload the card does not show again', !(await page.evaluate(() => window.__ch3.parts.end.open)));
  // a save at 'done' with the card unread: it shows at the next dive
  const s2 = L.seedDone(); s2.ch3.talked = s2.ch3.talked.filter((t) => t !== 'ending');
  await L.gotoWV(page, h, s2);
  await L.dive(page, 'snorkel'); await L.setup(page); await L.run(page, 3);
  check('a finished save with the card unread shows it at the next dive', await page.evaluate(() => window.__ch3.parts.end.open));
  // the reduced-motion leap does not move
  await page.emulateMedia({ reducedMotion: 'reduce' });
  check('under reduced motion the leap is still', await page.evaluate(() => getComputedStyle(document.querySelector('#ch3-ending .ch3e-leap')).animationName === 'none'));
  await page.keyboard.press('Escape'); await page.waitForTimeout(200);
  check('Escape closes it too', !(await page.evaluate(() => window.__ch3.parts.end.open)));
  L.summary(h);
};
