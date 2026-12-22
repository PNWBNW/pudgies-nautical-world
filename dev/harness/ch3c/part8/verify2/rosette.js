// An old save (chapter 3 done with the ribbon, written as the game writes it) loads: the rosette is on the bridle when
// you ride (a close look), the ribbon is in the satchel, no race starts, the course dressing is on the course.
const V = require('./v2lib.js');
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  const s = V.L.seed8({ derbyWon: true, helpedAbe: true, tries: 1, done: true }, 1, 'done'); s.relics.ribbon = true; s.ranch.best = { coral: { place: 1, time: 125.5 } };
  await V.L.gotoWV(page, h, s);
  const before = await page.evaluate(() => localStorage.getItem('deep-breath-v1'));
  await V.L.dive(page, 'snorkel');
  await V.setup(page);
  await page.evaluate(() => { const R = window.__ch3.parts.ride, h = R.h; window.__b.swim({ x: h.pos.x, y: h.pos.y + 0.5, z: h.pos.z }, 1, 2.5, 90); });
  await page.click('#ch3-mount');
  const st = await page.evaluate(() => { const V = window.__v2, c = window.__ch3, D = c.parts.derby, R = c.parts.ride; V.on = true; let T = 0; while (T < 8) { V.my = T < 6 ? 1 : 0; V.mx = 0; V.tick(); T += 1 / 30; } for (let i = 0; i < 60; i++) V.tick();
    const m = D.ribbonMesh; let vis = m.visible, p = m.parent; while (p) { if (!p.visible) vis = false; p = p.parent; }
    return { riding: R.riding, st: D.stateName, racing: D.racing, vis, bone: !!(m.parent && m.parent.isBone), step: c.ch3.s.step, race: document.body.classList.contains('ch3-race') }; });
  V.check('done save: riding, no race, the rosette shown on the head bone', st.riding && st.st === 'off' && !st.racing && !st.race && st.vis && st.bone, JSON.stringify(st));
  await page.screenshot({ path: __dirname + '/shots/rosette-ride.png' });
  // zoom on the stallion's head
  const box = await page.evaluate(() => { const c = window.__ch3, D = c.parts.derby, cam = window.__dive.camera; const p = D.ribbonMesh.getWorldPosition(D.ribbonMesh.position.clone()).project(cam); return { x: (p.x + 1) / 2 * innerWidth, y: (1 - p.y) / 2 * innerHeight, z: p.z }; });
  console.log('rosette on screen at', JSON.stringify(box));
  V.check('the rosette is in the ride view', box.x > 0 && box.x < 844 && box.y > 0 && box.y < 390 && box.z < 1, JSON.stringify(box));
  await page.screenshot({ path: __dirname + '/shots/rosette-zoom.png', clip: { x: Math.max(0, box.x - 120), y: Math.max(0, box.y - 80), width: 240, height: 160 } });
  await page.evaluate(() => document.getElementById('menu').click()); await page.waitForTimeout(400);
  await page.evaluate(() => { const t = document.querySelector('#jtabs .jtab.t-satchel'); if (t) t.click(); }); await page.waitForTimeout(300);
  const sat = await page.evaluate(() => { const el = document.querySelector('#jgrid [data-relic="ribbon"]'); if (el) el.scrollIntoView(); return !!el; });
  await page.waitForTimeout(200);
  await page.screenshot({ path: __dirname + '/shots/rosette-satchel.png' });
  V.check('the ribbon in the satchel', sat);
  const after = await page.evaluate(() => JSON.parse(localStorage.getItem('deep-breath-v1')));
  const b = JSON.parse(before);
  V.check('the old save is kept: ch3 and relics as they were (bar energy/talked bookkeeping)', after.ch3.derbyWon && after.ch3.step === 'done' && after.relics.ribbon && after.ch2 && JSON.stringify(after.ch2) === JSON.stringify(b.ch2) && after.completed.ch2, JSON.stringify({ ch3: after.ch3, completed: after.completed }));
  V.summary(h);
};
