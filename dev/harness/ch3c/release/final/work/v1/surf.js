// the reef's and the Rime's surface from many heights and tilts: build against live
const A = require('./look/lib.js'); const T = process.env.TAG;
module.exports = async (p0, h) => { const page = await A.at(h, 'land'); const out = __dirname + '/shots/';
  for (const map of ['reef', 'rime']) { const s = A.ch2Done(); await A.goto(page, h, s, map); await A.startDive(page, 'snorkel');
    const V = [['skim', 0, -0.35, -40, 0, 0], ['up', 0, -1.6, -40, 0, 0.7], ['below3', 0, -3, -40, 1.5, 0.35], ['below1', 20, -1.1, 10, 3, 0], ['side', 30, -0.35, 40, 2.2, -0.3], ['deep', 0, -12, -40, 0, 0.5]];
    for (const [n, x, y, z, yaw, pitch] of V) { await page.evaluate(([x, y, z, yaw, pitch]) => { const d = window.__dive, P = d.P; for (let i = 0; i < 50; i++) { P.pos.set(x, y, z); P.vel.set(0, 0, 0); P.yaw = yaw; P.pitch = pitch; P.air = 30; d.step(1 / 30); } document.getElementById('story').classList.add('hidden'); d.G.paused = true; }, [x, y, z, yaw, pitch]); await page.waitForTimeout(250); await page.screenshot({ path: `${out}surf-${map}-${n}-${T}.png`, scale: 'css' }); await page.evaluate(() => { window.__dive.G.paused = false; }); } } };
