// The three maps on the merged build: a slow round of each with the console listened to, and a picture of each.
const L = { ...require('./lib.js'), SHOTS2: __dirname + '/../shots/' };
module.exports = async (page, h) => {
  const mob = process.argv.includes('--mobile') ? '-m' : ''; await page.setViewportSize({ width: 844, height: 390 });
  for (const m of ['reef', 'rime', 'waterville']) {
    await L.seed(page, h, L.seed7(), m); await page.goto(h.url); await page.waitForFunction(() => window.__dive, null, { timeout: 90000 });
    const id = await page.evaluate(() => window.__dive.mapId); await L.startDive(page, 'snorkel'); await page.waitForTimeout(1500);
    await page.screenshot({ path: L.SHOTS2 + `map-${m}${mob}.png`, scale: 'css' });
    const at = await page.evaluate(() => { const d = window.__dive, P = d.P; for (let i = 0; i < 1800; i++) { P.yaw += 0.004; P.air = 30; P.vel.x += Math.sin(P.yaw) * 0.2; P.vel.z += Math.cos(P.yaw) * 0.2; d.step(1 / 30); } return P.pos.toArray().map((v) => +v.toFixed(1)); });
    await page.waitForTimeout(500); await page.screenshot({ path: L.SHOTS2 + `map-${m}-later${mob}.png`, scale: 'css' });
    const bad = h.log.filter((x) => /^\[(error|warning|pageerror)\]/.test(x) && !/GL Driver/.test(x)); L.check(`${m}: loaded, a minute of swimming, nothing in the console`, id === m && !bad.length, `${id} ${JSON.stringify(at)} ${bad.slice(0, 3).join(' | ')}`);
  }
  L.summary(h);
};
