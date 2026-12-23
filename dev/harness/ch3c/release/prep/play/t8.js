module.exports = async (page, h) => {
  const S = '/tmp/claude-0/s/926375762468/scratchpad/ch3c/release/prep/play/shots/' + (process.env.TAG || 'x') + '/shots/';
  const tag = process.argv.includes('--mobile') ? 'm' : 'd';
  await page.goto(h.url); await page.waitForTimeout(800);
  await page.screenshot({ path: S + tag + '8-title.png' });
  await page.click('#start'); await page.waitForTimeout(1500);
  await page.screenshot({ path: S + tag + '8-start.png' });
  await page.evaluate(() => { const d = window.__dive; d.setOutfit('scuba'); d.P.air = 90; const x = Math.sin(118 * 0.035) * 14; d.P.pos.set(x + 4, -46, 96); d.P.yaw = -0.15; d.P.pitch = -0.3; });
  await page.waitForTimeout(1200);
  await page.screenshot({ path: S + tag + '8-ruins.png' });
};
