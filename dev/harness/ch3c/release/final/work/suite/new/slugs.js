const L = require('/tmp/claude-0/s/926375762468/scratchpad/ch3c/part10/lib.js'), T = process.env.TAG || 'a';
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 420, height: 300 });
  await L.gotoWV(page, h, L.seedDone({}, {})); await L.dive(page, 'snorkel'); await L.setup(page);
  await page.addStyleTag({ content: '#hud{display:none!important}' });
  const sl = await page.evaluate(() => window.__ch3.parts.snails.slugSpots.map((s) => ({ x: s.x, y: s.y, z: s.z, ox: s.out.x, oz: s.out.z, spread: s.spread })));
  console.log(sl.length, JSON.stringify(sl.map((s) => s.spread)));
  for (const [k, q] of sl.entries()) {
    await L.put(page, q.x + q.ox * 5, -1, q.z + q.oz * 5, 0, 0, 20);
    await page.evaluate((q) => { const d = window.__dive; d.G.paused = true; d.penguin.root.visible = false; d.camera.position.set(q.x + q.ox * 1.1 + q.oz * 0.8, q.y + 0.4, q.z + q.oz * 1.1 - q.ox * 0.8); d.camera.lookAt(q.x, q.y, q.z); d.camera.updateMatrixWorld(); }, q);
    await page.waitForTimeout(150); await page.screenshot({ path: __dirname + `/../shots/${T}-slug-${k}.png` });
    await page.evaluate(() => { window.__dive.G.paused = false; window.__dive.penguin.root.visible = true; });
  }
};
