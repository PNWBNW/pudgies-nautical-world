module.exports = async (page, h) => { await page.goto(h.url); await page.waitForTimeout(1500); await page.click('#start'); await page.waitForTimeout(500);
  const out = [];
  for (let i = 0; i < 5; i++) {
    await page.evaluate(() => { const d = window.__dive; d.story.ghost.stop(); document.getElementById('story').classList.add('hidden'); });
    await page.tap('#quest').catch(() => page.click('#quest')); await page.waitForTimeout(250);
    out.push(await page.evaluate(() => ({ ghost: window.__dive.story.ghost.on, left: window.__dive.story.hintsLeft, text: document.getElementById('story-text').textContent.slice(-62) })));
  }
  console.log(JSON.stringify(out, null, 1));
  await page.reload(); await page.waitForTimeout(1500);
  console.log('after reload, left:', await page.evaluate(() => window.__dive.story.hintsLeft));
};
