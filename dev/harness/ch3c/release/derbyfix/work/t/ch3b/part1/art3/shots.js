// Screenshots of every panel (after its words have popped), through the dev entry. SIZE=WxH (default 844x390), TAG names the files.
const OUT = '/tmp/claude-0/s/926375762468/scratchpad/ch3c/release/derbyfix/work/t/ch3b/part1/art3/shots/';
module.exports = async (page, h) => {
  const [w, hh] = (process.env.SIZE || '844x390').split('x').map(Number);
  await page.setViewportSize({ width: w, height: hh });
  if (process.env.CALM) await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(h.url + '?stills=blubber', { waitUntil: 'load' });
  await page.waitForFunction(() => window.__stills && window.__stillsPlayer && window.__stillsPlayer.index === 0, null, { timeout: 60000 });
  const tag = process.env.TAG || `${w}x${hh}`;
  for (let i = 0; i < 16; i++) {
    await page.waitForTimeout(+(process.env.WAIT || 3800));
    await page.evaluate(() => { const p = window.__stillsPlayer; });
    await page.screenshot({ path: `${OUT}${tag}-p${String(i + 1).padStart(2, '0')}.png` });
    await page.evaluate(() => { window.__stillsPlayer.tap(); });
    await page.waitForTimeout(300);
    await page.evaluate(() => { window.__stillsPlayer.tap(); });
  }
  console.log('stills log', JSON.stringify(await page.evaluate(() => window.__stills)));
  const errs = h.log.filter((l) => /pageerror|\[error\]/.test(l)); console.log('errors', errs.length, errs.slice(0, 3));
};
