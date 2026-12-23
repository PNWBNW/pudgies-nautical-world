// The doc's controls, no bot, real time: on --mobile, CDP touch points (left thumb held forward = speed, right thumb
// dragged = steer, BUBBLE tapped to talk); on a desktop, E to talk, W held, A / D to steer, arrows too. In the race: does
// the stallion go, does it turn both ways, does DASH gallop (a pip spent).
const V = require('./v3lib.js');
const MOB = process.argv.includes('--mobile');
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await V.L.gotoWV(page, h, V.L.seed8()); await V.L.dive(page, 'snorkel'); await V.setup(page);
  await V.atLine(page, 1);
  if (MOB) await page.tap('#btnB'); else await page.keyboard.press('KeyE');
  await page.waitForFunction(() => window.__ch3.parts.derby.stateName === 'race', null, { timeout: 60000 });
  const S = () => page.evaluate(() => { const R = window.__ch3.parts.ride, D = window.__ch3.parts.derby; return { prog: +D.me.prog.toFixed(1), yaw: +R.yaw.toFixed(2), speed: +R.speed.toFixed(1), pips: R.pips }; });
  const s0 = await S();
  if (MOB) {
    const cdp = await page.context().newCDPSession(page);
    const tp = (pts) => pts.map(([x, y], i) => ({ x, y, id: i + 1, radiusX: 6, radiusY: 6, force: 1 }));
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: tp([[160, 300]]) });
    for (const y of [285, 270, 255, 240]) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: tp([[160, y]]) });
    await page.waitForTimeout(4000);
    const s1 = await S();
    V.check('left thumb forward: the stallion races along the course', s1.prog - s0.prog > 5 && s1.speed > 4, JSON.stringify({ s0, s1 }));
    for (const [dx, name] of [[90, 'right'], [-90, 'left']]) {
      const a = await S();
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: tp([[160, 240], [620, 230]]) });
      for (let k = 1; k <= 4; k++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: tp([[160, 240], [620 + dx * k / 4, 230]]) });
      await page.waitForTimeout(600);
      const b = await S();
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: tp([[160, 240]]) });
      await page.waitForTimeout(300);
      const turned = name === 'right' ? b.yaw < a.yaw - 0.2 : b.yaw > a.yaw + 0.2;
      V.check(`right thumb dragged ${name}: it turns ${name}`, turned, JSON.stringify({ a, b }));
    }
    const p0 = await S(); await page.tap('#btnA'); await page.waitForTimeout(400); const p1 = await S();
    V.check('DASH: a gallop (a pip spent, faster)', p1.pips < p0.pips || p1.speed > 10, JSON.stringify({ p0, p1 }));
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  } else {
    await page.keyboard.down('KeyW'); await page.waitForTimeout(4000);
    const s1 = await S();
    V.check('W held: the stallion races along the course', s1.prog - s0.prog > 5 && s1.speed > 4, JSON.stringify({ s0, s1 }));
    for (const [key, name] of [['KeyD', 'right'], ['KeyA', 'left'], ['ArrowRight', 'right'], ['ArrowLeft', 'left']]) {
      const a = await S(); await page.keyboard.down(key); await page.waitForTimeout(500); await page.keyboard.up(key); const b = await S();
      const turned = name === 'right' ? b.yaw < a.yaw - 0.2 : b.yaw > a.yaw + 0.2;
      V.check(`${key}: it turns ${name}`, turned, JSON.stringify({ a, b }));
    }
    const p0 = await S(); await page.keyboard.press('Space'); await page.waitForTimeout(400); const p1 = await S();
    V.check('Space (DASH): a gallop', p1.pips < p0.pips || p1.speed > 10, JSON.stringify({ p0, p1 }));
    await page.keyboard.up('KeyW');
  }
  await page.screenshot({ path: __dirname + `/shots/input${MOB ? '-m' : ''}.png` });
  V.summary(h);
};
