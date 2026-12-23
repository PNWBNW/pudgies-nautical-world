// (a) swim straight up to somebody and talk, as a child would: can you see who is talking? (b) Sunny's stand-in stallion next to a real one.
const S = '/tmp/claude-0/s/926375762468/scratchpad/', L = require(S + 'ch3c/part8/lib.js');
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 }); const OUT = __dirname + '/shots/look-';
  await L.gotoWV(page, h, L.seed8({}, 1, 'derby')); await L.dive(page, 'snorkel'); await L.setup(page);
  for (const id of ['hattie', 'hollis']) for (const off of [0, 0.35]) {
    await page.evaluate(([id, off]) => { const c = window.__ch3, f = c.parts.cowboys.folk[id], d = window.__dive, P = d.P, a = id === 'hattie' ? Math.atan2(-98 - f.pos.x, -130 - f.pos.z) : 0.4 + Math.PI; let r = 12;
      for (let i = 0; i < 90; i++) { r = Math.max(3.6, r - 0.15); P.pos.set(f.pos.x + Math.sin(a) * r, 0, f.pos.z + Math.cos(a) * r); P.yaw = a + Math.PI + off; P.pitch = 0.2; P.vel.set(0, 0, 0); P.air = 30; d.step(1 / 30); } c.parts.story.talkTo(id); for (let i = 0; i < 20; i++) d.step(1 / 30); }, [id, off]);
    await page.waitForTimeout(300); await page.screenshot({ path: OUT + id + (off ? '-aside' : '') + '.png', scale: 'css' });
    await page.evaluate(() => window.__ch3.parts.story.hide());
  }
  // Sunny passing, and your own stallion beside: seen from 4 m, under the water and at the top
  for (const [nm, y] of [['mount-top', 0], ['mount-under', -1.3]]) {
    await page.evaluate(([y]) => { const c = window.__ch3, f = c.parts.cowboys.folk.sunny, d = window.__dive, P = d.P, R = c.parts.ride; for (let i = 0; i < 40; i++) { const a = f.yaw + 1.5; P.pos.set(f.pos.x + Math.sin(a) * 4 + Math.sin(a + 1.57) * 1.8, y || -0.1, f.pos.z + Math.cos(a) * 4 + Math.cos(a + 1.57) * 1.8); P.yaw = a + Math.PI; P.pitch = 0; P.vel.set(0, 0, 0); P.air = 30; if (R.h) { R.h.visible = true; R.h.pos.set(f.pos.x + Math.sin(f.yaw) * -2.6, f.pos.y, f.pos.z + Math.cos(f.yaw) * -2.6); R.h.yaw = f.yaw; } d.step(1 / 30); } }, [y]);
    await page.waitForTimeout(300); await page.screenshot({ path: OUT + nm + '.png', scale: 'css' });
  }
};
