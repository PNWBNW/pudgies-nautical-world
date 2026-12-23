// Scripted tour: shallows, catch, snorkel limit, scuba deep, grouper, out-of-air.
module.exports = async (page, h) => {
  const S = '/tmp/claude-0/s/926375762468/scratchpad/ch3c/release/prep/play/shots/' + (process.env.TAG || 'x') + '/shots/';
  const tag = process.argv.includes('--mobile') ? 'm' : 'd';
  const st = () => page.evaluate(() => { const d = window.__dive, P = d.P, G = d.G; return { depth: +(-P.pos.y).toFixed(1), air: +P.air.toFixed(1), score: G.score, counts: G.counts, fish: d.fish.fish.length, by: d.fish.fish.reduce((a, f) => (a[f.sp.id] = (a[f.sp.id] || 0) + 1, a), {}), float: P.floatUp, lamp: P.lampOn, lock: G.lock && G.lock.sp.id, tail: d.fx.tailCount }; });
  await page.goto(h.url); await page.waitForTimeout(1500);
  await page.click('#start'); await page.waitForTimeout(600);
  await page.keyboard.down('KeyW'); await page.waitForTimeout(1500);
  await page.screenshot({ path: S + tag + '2-chase.png' });
  await page.keyboard.press('Space'); await page.waitForTimeout(400);
  await page.screenshot({ path: S + tag + '2-catch.png' });
  console.log('after dash', JSON.stringify(await st()));
  // dive at the snorkel limit
  await page.evaluate(() => { const d = window.__dive; d.P.pos.set(60, -8, 30); d.P.pitch = -0.9; d.P.yaw = 1.2; });
  await page.waitForTimeout(3500);
  await page.screenshot({ path: S + tag + '2-limit.png' });
  console.log('snorkel limit', JSON.stringify(await st()));
  await page.waitForTimeout(9000);
  console.log('snorkel later', JSON.stringify(await st()));
  await page.keyboard.up('KeyW'); await page.waitForTimeout(4000);
  console.log('surfaced?', JSON.stringify(await st()));
  // scuba, mid depth
  await page.click('#outfit'); await page.waitForTimeout(300);
  await page.evaluate(() => { const d = window.__dive; d.P.pos.set(70, -20, 40); d.P.pitch = -0.2; d.P.air = 120; d.P.floatUp = false; });
  await page.keyboard.down('KeyW'); await page.waitForTimeout(3000);
  await page.screenshot({ path: S + tag + '2-mid.png' });
  console.log('mid', JSON.stringify(await st()));
  await page.evaluate(() => { const d = window.__dive; d.P.pos.set(0, -42, 118); d.P.pitch = -0.15; d.P.yaw = 0; });
  await page.waitForTimeout(3500);
  await page.screenshot({ path: S + tag + '2-deep.png' });
  console.log('deep', JSON.stringify(await st()));
  await page.keyboard.press('ShiftLeft'); await page.waitForTimeout(500);
  await page.screenshot({ path: S + tag + '2-ring.png' });
  await page.evaluate(() => { const d = window.__dive; d.P.pos.set(0, -54, 135); });
  await page.waitForTimeout(3000);
  await page.screenshot({ path: S + tag + '2-trench.png' });
  console.log('trench', JSON.stringify(await st()));
  await page.keyboard.up('KeyW');
  await page.click('#cards'); await page.waitForTimeout(400);
  await page.screenshot({ path: S + tag + '2-journal.png' });
};
