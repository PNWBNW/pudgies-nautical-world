module.exports = async (page, h) => {
  const S = '/tmp/claude-0/s/926375762468/scratchpad/ch3c/release/prep/play/shots/' + (process.env.TAG || 'x') + '/shots/';
  const tag = process.argv.includes('--mobile') ? 'm' : 'd';
  await page.goto(h.url); await page.waitForTimeout(2500);
  await page.screenshot({ path: S + tag + '-title.png' });
  await page.click('#start'); await page.waitForTimeout(1500);
  await page.screenshot({ path: S + tag + '-start.png' });
  const info = await page.evaluate(() => { const d = window.__dive; return { fish: d.fish.fish.length, groups: d.fish.groups.length, pos: d.P.pos.toArray(), mode: d.G.mode, air: d.P.air }; });
  console.log(JSON.stringify(info));
  await page.keyboard.down('KeyW'); await page.waitForTimeout(1800);
  await page.screenshot({ path: S + tag + '-swim.png' });
  await page.keyboard.press('Space'); await page.waitForTimeout(700);
  await page.screenshot({ path: S + tag + '-dash.png' });
  await page.keyboard.up('KeyW');
  console.log(JSON.stringify(await page.evaluate(() => { const d = window.__dive; return { score: d.G.score, counts: d.G.counts, pos: d.P.pos.toArray().map(v=>+v.toFixed(1)), air: d.P.air, fps: 0 }; })));
};
