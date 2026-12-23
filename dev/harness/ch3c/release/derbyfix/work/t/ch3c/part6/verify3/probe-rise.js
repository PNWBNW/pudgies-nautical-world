// verify3 probe: the desktop keyboard dive that never came back up. Same keys, then trace the stallion after let-go.
const L = require('./vlib.js');
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await L.boot(page, h, L.seed6('mend', { talked: ['hello', 'hattie', 'dusty', 'fed', 'brushed', 'bedded', 'saddled', 'tip-tame'] }, L.STAL('Pickle', 'coral', 1)));
  const gwait = async (sec) => { const t0 = await page.evaluate(() => window.__dive.G.time); await page.waitForFunction((t) => window.__dive.G.time >= t, t0 + sec, { polling: 30, timeout: 180000 }); };
  await L.ev(page, () => { const d = window.__dive, P = d.P, B = window.__b, R = window.__ch3.parts.ride; P.pos.set(-120, -0.3, -108); P.yaw = 0; for (let i = 0; i < 4; i++) B.tick(); R.place('near'); R.h.pos.set(-117.8, -0.5, -108); for (let i = 0; i < 10; i++) B.tick(); R.mount(null, { seated: true }); });
  await page.keyboard.down('KeyW'); await gwait(3); await page.keyboard.down('KeyD'); await gwait(1); await page.keyboard.up('KeyD');
  await page.keyboard.press('Space'); await gwait(0.8);
  await page.keyboard.down('ArrowDown'); await gwait(2); await page.keyboard.up('ArrowDown'); await page.keyboard.up('KeyW');
  const tr = [];
  for (let i = 0; i < 16; i++) { await gwait(0.25); tr.push(await L.ev(page, () => { const d = window.__dive, R = window.__ch3.parts.ride, w = d.world, h = R.h, st = d.input.state; return [+d.G.time.toFixed(1), +h.pos.x.toFixed(1), +h.pos.y.toFixed(2), +h.pos.z.toFixed(1), +R.pitch.toFixed(2), +R.speed.toFixed(2), +st.lookIdle.toFixed(2), st.lookY, st.lookDY, +(-w.floorDepth(h.pos.x, h.pos.z)).toFixed(1), +w.solids.dist(h.pos.x, h.pos.y + 1.2, h.pos.z).toFixed(2), +d.P.air.toFixed(1), d.P.floatUp]; })); }
  for (const r of tr) console.log(JSON.stringify(r));
  L.summary(h);
};
