module.exports = async (page, h) => { await page.setViewportSize({ width: 844, height: 390 }); await page.goto(h.url); await page.evaluate(() => localStorage.clear()); await page.reload(); await page.waitForTimeout(1500); await page.click('#start'); await page.waitForTimeout(600);
  const out = [];
  const read = () => page.evaluate(() => { const q = document.getElementById('quest'); const c = getComputedStyle(q, '::before'); return q.dataset.hints + '/' + c.content + '/' + c.display; });
  out.push(await read());
  for (let i = 0; i < 4; i++) { await page.evaluate(() => { window.__dive.story.ghost.stop(); document.getElementById('story').classList.add('hidden'); }); await page.click('#quest'); await page.waitForTimeout(200); if (await page.evaluate(() => { const g = document.getElementById('story-ghost'); return !g.classList.contains('hidden'); })) await page.click('#story-ghost'); await page.waitForTimeout(300); out.push(await read()); if (i === 0) await page.screenshot({ path: __dirname + '/t16.png', clip: { x: 644, y: 0, width: 200, height: 90 } }); }
  console.log(out.join('  '));
};
