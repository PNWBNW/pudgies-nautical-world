// pictures of a race as a player sees it: a frame every few seconds at the outer rope, the inner rope, over the barn, the start, the finish
const V = require('./q.js');
module.exports = async (page, h) => {
  await V.setup(page, h); await page.evaluate(() => { const Q = window.__q; Q.go(); Q.tick(20); });
  const at = [15, 40, 90, 128, 165, 235, 300, 390, 450, 520, 540, 560, 590, 838, 1196]; let i = 0;
  for (const s of at) { const lat = s > 505 && s < 570 ? -5.8 : s > 120 && s < 140 || (s > 580 && s < 600) ? 6 : 1.5;
    const r = await page.evaluate(([s, lat]) => { const Q = window.__q, D = window.__ch3.parts.derby, R = window.__ch3.parts.ride; Q.on = true; let n = 0; while (D.me.prog < s && n++ < 6000 && !D.me.done) { const la = D.me.prog > s - 45 ? lat : 0, T = D.posAt(D.me.s + 7, la); Q.my = 1; Q.mx = Math.max(-1, Math.min(1, -Q.ang(Math.atan2(T.x - R.h.pos.x, T.z - R.h.pos.z), R.yaw) * 3)); Q.tick(1); } window.__dive.G.paused = true; return [D.me.prog.toFixed(0), D.me.lat.toFixed(1), R.speed.toFixed(1), D.state().order.join(' ')]; }, [s, lat]);
    await page.waitForTimeout(350); await V.shot(page, 'race-' + String(i++).padStart(2, '0') + '-s' + s); console.log(s, r.join(' | ')); await page.evaluate(() => { window.__dive.G.paused = false; }); }
  await page.evaluate(() => { window.__q.my = 0; window.__q.tick(40); }); await page.waitForTimeout(300); await V.shot(page, 'race-home');
  V.summary(h);
};
