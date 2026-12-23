module.exports = async (page, h) => { await page.setViewportSize({ width: 844, height: 390 }); await page.goto(h.url); await page.evaluate(() => localStorage.clear()); await page.reload(); await page.waitForTimeout(1500); await page.click('#start'); await page.waitForTimeout(600);
  const read = () => page.evaluate(() => { const q = document.getElementById('quest'), g = document.getElementById('story-ghost'); return { badge: q.dataset.hints, card: !document.getElementById('story').classList.contains('hidden'), btn: !g.classList.contains('hidden') && getComputedStyle(g).display !== 'none', label: g.textContent, text: document.getElementById('story-text').textContent.slice(0, 70) }; });
  const close = () => page.evaluate(() => { window.__dive.story.ghost.stop(); document.getElementById('story').classList.add('hidden'); });
  const res = []; let ok = true; const chk = (c, m) => { res.push((c ? 'PASS ' : 'FAIL ') + m); if (!c) ok = false; };
  let r = await read(); chk(r.badge === '3', 'start badge 3 (' + r.badge + ')');
  for (let i = 0; i < 5; i++) { await close(); await page.click('#quest'); await page.waitForTimeout(250); }
  r = await read(); chk(r.badge === '3' && r.card, '5 presses of ? read the clue, badge still 3 (' + r.badge + ')');
  chk(r.btn && /3 left/.test(r.label), 'ghost button shown: ' + r.label);
  await page.screenshot({ path: __dirname + '/clue-card.png' });
  await page.click('#story-ghost'); await page.waitForTimeout(400);
  r = await read(); chk(r.badge === '2', 'ghost button spends one (' + r.badge + ')');
  chk(await page.evaluate(() => window.__dive.story.ghost.on), 'ghost is flying');
  chk(!r.btn, 'button hidden while the ghost flies');
  await page.screenshot({ path: __dirname + '/clue-after.png' });
  for (let n = 1; n >= 0; n--) { await close(); await page.click('#quest'); await page.waitForTimeout(250); r = await read(); chk(r.badge === String(n + 1), 'reading again costs nothing (' + r.badge + ')'); await page.click('#story-ghost'); await page.waitForTimeout(300); r = await read(); chk(r.badge === String(n), 'badge ' + n); }
  await close(); await page.click('#quest'); await page.waitForTimeout(250); r = await read();
  chk(r.card && !r.btn && r.badge === '0', 'at 0: clue still readable, no ghost button');
  // ? toggles the card closed
  await page.click('#quest'); await page.waitForTimeout(200); r = await read(); chk(!r.card, '? closes an open card');
  console.log(res.join('\n')); console.log(ok ? 'ALL PASS' : 'SOME FAIL');
};
