// Echo 5's riddle card on screen: 844x390, 844x300 and portrait, after the third hint (longest text).
const OUT = '/tmp/claude-0/s/926375762468/scratchpad/ch3c/release/derbyfix/work/t/next/cave/';
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await page.goto(h.url); await page.waitForFunction(() => window.__dive, null, { timeout: 90000 }); await page.waitForTimeout(600);
  await page.click('#start'); await page.waitForTimeout(400);
  await page.evaluate(() => { const d = window.__dive; d.story.load({ step: 4, done: false, hints: 2 }); d.story.begin(); for (let k = 0; k < 30; k++) d.step(1 / 60); });
  await page.waitForTimeout(400);
  await page.screenshot({ path: OUT + 'card-echo5-riddle-844x390.png' });
  await page.evaluate(() => { const d = window.__dive; document.getElementById('story').classList.add('hidden'); for (let k = 0; k < 400; k++) d.step(1 / 60); document.getElementById('quest').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); });
  await page.waitForTimeout(500);
  const fit = () => page.evaluate(() => { const c = document.getElementById('story'), r = c.getBoundingClientRect(), t = document.getElementById('story-text'); return { w: innerWidth, h: innerHeight, card: [r.left, r.top, r.right, r.bottom].map(Math.round), scrolls: c.scrollHeight > c.clientHeight + 1 || t.scrollHeight > t.clientHeight + 1, offscreen: r.bottom > innerHeight || r.top < 0 }; });
  await page.screenshot({ path: OUT + 'card-echo5-hint3-844x390.png' }); console.log('844x390', JSON.stringify(await fit()));
  await page.evaluate(() => document.fullscreenElement && document.exitFullscreen()).catch(() => {});
  await page.setViewportSize({ width: 844, height: 300 }); await page.waitForTimeout(300);
  await page.screenshot({ path: OUT + 'card-echo5-hint3-844x300.png' }); console.log('844x300', JSON.stringify(await fit()));
  await page.setViewportSize({ width: 390, height: 844 }); await page.waitForTimeout(300);
  await page.screenshot({ path: OUT + 'card-echo5-hint3-390x844.png' }); console.log('390x844', JSON.stringify(await fit()));
};
