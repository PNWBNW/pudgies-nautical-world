// the clue card over the blobs, the pop frame by frame, a stopwatch on the draw, a picture story over it all
const C = require('./common.js'), D = __dirname + '/shots/';
module.exports = async (page, h) => {
  await C.open(page, h, 'reef', 'land');
  await page.evaluate(() => { localStorage.setItem('deep-breath-v1', JSON.stringify({ story: { step: 1, done: false, hints: 0 }, outfit: 'scuba' })); }); await page.goto(h.url); await page.waitForFunction(() => window.__dive, null, { timeout: 90000 });
  await page.evaluate(() => { const d = __dive, { P, G } = d; G.chosen = 'scuba'; d.startDive(); G.journal = true; window.S = (t) => { for (let i = 0; i < Math.round(t * 60); i++) { P.pos.set(0, -10, 30); P.vel.set(0, 0, 0); P.yaw = 0; P.pitch = 0; P.air = 90; d.step(1 / 60); } d.ink ? d.ink.render() : 0; }; S(2); });
  await page.waitForTimeout(3000); const hit = () => page.evaluate(() => { __dive.fish.onEvent('ink', { pos: __dive.P.pos.clone(), sp: __dive.ALL_SPECIES[0] }); S(0); });
  await hit(); let w = 0; for (const t of [2, 5, 9, 13, 170, 190, 200]) { await page.evaluate((n) => S(n / 60), t - w); w = t; await page.waitForTimeout(40); await page.screenshot({ path: D + `pop-${String(t).padStart(3, '0')}.png` }); }
  const calls = await page.evaluate(() => { S(1); const r = __dive.renderer.info.render; __dive.ink.render(); const a = [r.calls, r.triangles]; __dive.fx.ink(__dive.P.pos.clone(), __dive.P.fwd, 2.3, 0); S(0.5); return [a, [r.calls, r.triangles]].join(' | '); }); console.log('calls,tris without | with', calls);
  await hit(); await page.evaluate(() => { S(0.3); document.getElementById('quest').click(); S(0.1); }); await page.waitForTimeout(500);
  console.log('clue card', await page.evaluate(() => { const e = document.getElementById('story'), r = e.getBoundingClientRect(); const t = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return [e.className, Math.round(r.width), !!t?.closest('#story')].join(); })); await page.screenshot({ path: D + 'edge-clue2.png' });
};
