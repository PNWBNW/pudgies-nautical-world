module.exports = async (page, h) => {
  const S = '/tmp/claude-0/s/926375762468/scratchpad/ch3c/release/derbyfix/work/t/rime/';
  for (const [w, hh, tag] of [[844, 390, 'a'], [844, 300, 'b'], [390, 844, 'c']]) {
    await page.setViewportSize({ width: w, height: hh });
    await require('/tmp/claude-0/s/926375762468/scratchpad/ch3c/release/derbyfix/work/t/unlock-helper.js').gotoQuery(page, h, process.env.Q || ''); await page.waitForTimeout(1200);
    await page.screenshot({ path: S + (process.env.T || 'title0-') + tag + '.png' });
  }
};
