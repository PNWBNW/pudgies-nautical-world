// Mobile pictures (run with --mobile): the creep ring round the left stick in a patch with a pile down, and the grape
// pip by the air bar.
const L = require('./lib.js');
module.exports = async (page, h) => {
  await L.gotoWV(page, h, L.seed5('catch', { grapes: 4 }));
  await L.dive(page, 'snorkel');
  await L.setup(page);
  await page.evaluate(() => {
    const d = window.__dive, P = d.P, B = window.__b, g = B.parts.grapes, W = g.patches[1];
    for (let i = 0; i < 20; i++) { P.pos.set(W.x, -0.35, W.z); P.vel.set(0, 0, 0); P.yaw = Math.atan2(-126 - W.x, 16 - W.z); B.tick(); }
    B.press('b'); B.wait(0.3); B.press('b'); B.wait(0.3);
    B.bot = true; B.thr = 0.4; for (let i = 0; i < 40; i++) { B.tick(); } B.bot = false;
  });
  // a thumb on the stick (a real touch, held), so the stick shows where it is
  const vp = page.viewportSize();
  const sx = 110, sy = vp.height - 100;
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: sx, y: sy }] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: sx, y: sy - 22 }] });
  await page.waitForTimeout(700);
  const st = await page.evaluate(() => ({ creeping: window.__b.parts.sneak.creeping, ring: document.getElementById('stick').classList.contains('ch3-creeping'), pip: document.querySelector('#ch3-pips b').textContent, speed: window.__dive.P.vel.length() }));
  console.log(JSON.stringify(st));
  await page.screenshot({ path: __dirname + '/shots/creep-ring-mobile.png', scale: 'css' });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  L.check('mobile: in the creep zone the stick shows its creep ring, a light thumb creeps', st.ring && st.creeping && st.speed < 1.2, JSON.stringify(st));
  L.summary(h);
};
