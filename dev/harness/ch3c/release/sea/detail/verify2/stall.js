// The three stall jobs with real touches on the lane's build, waiting on the game's clock and not the wall's (so a busy machine
// doesn't fail it): FEED tapped, BRUSH held, the bed's mark tapped.
const L = require('../lib.js');
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 }); const cdp = await page.context().newCDPSession(page);
  await L.gotoWV(page, h, L.seed6('care', { grapes: 1 }, L.STAL('Pebble', 'lagoon', 0.5))); await L.dive(page, 'snorkel');
  const at = () => page.evaluate(() => { const d = window.__dive, P = d.P, J = window.__ch3.parts.care.jobPoint; for (let i = 0; i < 6; i++) { P.pos.copy(J); P.vel.set(0, 0, 0); P.yaw = Math.PI / 2; P.pitch = -0.2; d.step(1 / 30); } });
  const until = async (k) => { for (let i = 0; i < 300; i++) { if (await page.evaluate((k) => window.__ch3.parts.care.done[k], k)) return true; await page.waitForTimeout(200); } return false; };
  const word = () => page.evaluate(() => document.querySelector('#btnB span').textContent), b = async () => page.evaluate(() => { const r = document.querySelector('#btnB').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
  await at(); await page.waitForTimeout(1500); const w = [await word()]; await page.tap('#btnB'); const fed = await until('feed'); await at(); await page.waitForTimeout(800); w.push(await word());
  const c = await b(); await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: c.x, y: c.y, id: 3 }] }); const brushed = await until('brush'); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await at(); await page.waitForTimeout(800);
  const m = await page.evaluate(() => { const e = [...document.querySelectorAll('#ch3-marks .ch3-mark:not(.hidden)')].find((q) => q.getAttribute('aria-label') === 'Fresh bedding'); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
  if (m) await page.touchscreen.tap(m.x, m.y); const bed = await until('bed'); await page.waitForTimeout(1500); const s = await page.evaluate(() => ({ step: window.__ch3.ch3.s.step, card: document.getElementById('story-title').textContent })); await page.screenshot({ path: __dirname + '/shots/stall-m.png' });
  L.check('FEED tapped, BRUSH held, bedding tapped: all three done by touch', fed && brushed && bed && w[0] === 'FEED' && w[1] === 'BRUSH', JSON.stringify([w, fed, brushed, m, bed])); L.check('then the saddle card and mending day', s.step === 'mend' && s.card === 'Saddle and bridle', JSON.stringify(s)); L.summary(h);
};
