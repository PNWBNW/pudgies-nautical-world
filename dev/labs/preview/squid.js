const P = __dirname + '/shots/';
module.exports = async (page, h) => {
  const W = +(process.env.W || 1440), H = +(process.env.H || 900), T = process.env.T || 'lap';
  const ready = () => page.waitForFunction(() => window.__dive && window.__ch3, null, { timeout: 90000 });
  await page.setViewportSize({ width: W, height: H }); await page.goto(h.url); await ready(); await page.waitForTimeout(800);
  await page.screenshot({ path: P + `s-${T}-title.png` });
  await page.click('#pv [data-go=squid]'); await page.waitForTimeout(1200); await ready(); await page.waitForTimeout(800);
  await page.locator('#title button', { hasText: 'Dive in' }).click(); await page.waitForFunction(() => __dive.G.mode === 'play', null, { timeout: 30000 }); await page.waitForTimeout(2500);
  const st = () => page.evaluate(() => { const { P, G } = __dive, q = __dive.fish.fish.filter((f) => f.sp.id === 'wvsquid').sort((a, b) => a.pos.distanceTo(P.pos) - b.pos.distanceTo(P.pos))[0]; return { mode: G.mode, outfit: P.outfit, y: +P.pos.y.toFixed(1), squid: q && +q.pos.distanceTo(P.pos).toFixed(1), st: q?.state, camo: q && +q.camo.toFixed(2), inkT: +P.inkT.toFixed(2) }; });
  console.log('start', JSON.stringify(await st())); await page.screenshot({ path: P + `s-${T}-start.png` });
  await page.keyboard.down('KeyW');   // only the forward key, as a player would
  const hit = await page.waitForFunction(() => __dive.P.inkT > 0, null, { timeout: 45000 }).then(() => true, () => false);
  await page.waitForTimeout(300); await page.screenshot({ path: P + `s-${T}-ink.png` }); console.log('hit', hit, JSON.stringify(await st())); await page.keyboard.up('KeyW');
};
