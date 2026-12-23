// Waterville: the signpost, the two new fish's pages, the journal, the title, at several sizes
const { L, snap } = require('./flib.js');
module.exports = async (page, h) => {
  const seed = L.seed7 ? L.seed7({}, 'grapes') : L.seedStep('grapes'); seed.counts = { ...(seed.counts || {}), flutter: 3, skipper: 2, turtle: 1, shellback: 1, wvsquid: 1 };
  await page.setViewportSize({ width: 844, height: 390 });
  await L.gotoWV(page, h, seed); await page.waitForTimeout(2500);
  for (const [w, hh] of [[844, 390], [390, 844], [568, 320], [1280, 720]]) { await page.setViewportSize({ width: w, height: hh }); await page.waitForTimeout(400); await snap(page, `title-${w}x${hh}`); }
  await page.setViewportSize({ width: 844, height: 390 }); await L.dive(page);
  await page.evaluate(() => { const l = window.__ch3.parts.life, a = l.anchors.filter((q) => q.kind === 'signpost')[0], d = window.__dive, P = d.P, cam = d.camera; d.input.state.enabled = false;
    for (let i = 0; i < 40; i++) { P.pos.set(a.x + 5, a.y + 2, a.z + 8); P.vel.set(0, 0, 0); P.air = 30; d.step(1 / 30); } window.__a = a; d.G.paused = true; });
  for (const [n, dist] of [['near', 2.2], ['far', 5]]) { await page.evaluate((D) => { const a = window.__a, d = window.__dive, cam = d.camera, sp = window.__ch3.C.L.spawn, m = window.__ch3.C.L.windmill, yaw = Math.atan2(m.x - sp.x, m.z - sp.z) + Math.PI / 2 + 0.5 + 0.12; cam.position.set(a.x + Math.sin(yaw) * D, a.y + 1.75, a.z + Math.cos(yaw) * D); cam.lookAt(a.x, a.y + 1.6, a.z); cam.updateMatrixWorld(); }, dist); await page.waitForTimeout(700); await snap(page, 'signpost-' + n); }
  await page.evaluate(() => { window.__dive.G.paused = false; window.__dive.input.state.enabled = true; });
  await page.evaluate(() => document.getElementById('menu').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))); await page.evaluate(() => document.getElementById('menu').click()); await page.waitForTimeout(3500);
  for (const [w, hh] of [[844, 390], [390, 844], [568, 320], [1280, 720]]) { await page.setViewportSize({ width: w, height: hh }); await page.waitForTimeout(500); await snap(page, `journal-${w}x${hh}`); }
  for (const id of ['flutter', 'skipper']) { await page.evaluate((id) => { document.getElementById('jdback')?.click(); document.querySelector(`.jcard[data-id="${id}"]`)?.click(); }, id); await page.waitForTimeout(1200); await snap(page, `page-${id}-1280x720`); }
  for (const id of ['flutter']) { const u = await page.evaluate(async (id) => { const b = await (await fetch(window.__dive.portraits.get(id))).blob(); return new Promise((r) => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(b); }); }, id); require('fs').writeFileSync(require('./flib.js').OUT + `portrait-${id}-${require('./flib.js').TAG}.png`, Buffer.from(u.split(',')[1], 'base64')); }
};
