// The doc's controls, for real (no bot): on a phone, the left thumb held forward and the right thumb dragged to steer
// (CDP touch points), BUBBLE tapped; on a desktop, W held and A/D to steer, E for BUBBLE. In real time (the game's own
// frames). CALM=1: prefers-reduced-motion: no countdown pop, riders don't bob, the race camera doesn't lean.
const V = require('./v2lib.js');
const MOB = process.argv.includes('--mobile');
module.exports = async (page, h) => {
  const calm = process.env.CALM === '1';
  if (calm) await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 844, height: 390 });
  await V.L.gotoWV(page, h, V.L.seed8());
  await V.L.dive(page, 'snorkel');
  await V.setup(page);
  await V.rideToLine(page, MOB);
  await page.evaluate(() => { window.__v2.on = false; });
  if (MOB) await page.tap('#btnB'); else await page.keyboard.press('KeyE');
  // the 3-2-1 in real time; watch the count element for the pop
  const cnt = await page.evaluate(() => new Promise((res) => { const seen = new Set(); let pop = false; const t0 = performance.now(); const f = () => { const e = document.getElementById('ch3-count'); if (e && !e.classList.contains('hidden')) { seen.add(e.textContent); if (e.classList.contains('pop')) pop = true; } if (window.__ch3.parts.derby.stateName === 'race' || performance.now() - t0 > 90000) res({ seen: [...seen], pop, st: window.__ch3.parts.derby.stateName, calm: window.__ch3.C.calm() }); else requestAnimationFrame(f); }; f(); }));
  console.log('count', JSON.stringify(cnt));
  V.check('3-2-1 then Go! shown', ['3', '2', '1'].every((n) => cnt.seen.includes(n)) && cnt.st === 'race', JSON.stringify(cnt));
  if (calm) V.check('reduced motion: no countdown pop', !cnt.pop && cnt.calm, JSON.stringify(cnt));
  const s0 = await page.evaluate(() => { const R = window.__ch3.parts.ride, D = window.__ch3.parts.derby; return { prog: D.me.prog, yaw: R.yaw }; });
  let cdp = null;
  if (MOB) {
    cdp = await page.context().newCDPSession(page);
    const tp = (pts) => pts.map(([x, y], i) => ({ x, y, id: i + 1, radiusX: 5, radiusY: 5, force: 1 }));
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: tp([[150, 300]]) });
    for (const y of [280, 260, 240, 220]) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: tp([[150, y]]) });
    await page.waitForTimeout(6000);
    const s1 = await page.evaluate(() => { const R = window.__ch3.parts.ride, D = window.__ch3.parts.derby; return { prog: D.me.prog, yaw: R.yaw, speed: R.speed, moveY: window.__dive.input.state.moveY }; });
    // the right thumb: touch and drag to the right
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: tp([[150, 220], [600, 250]]) });
    for (const x of [620, 640, 660, 680]) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: tp([[150, 220], [x, 250]]) });
    await page.waitForTimeout(800);
    const s2 = await page.evaluate(() => { const R = window.__ch3.parts.ride; return { yaw: R.yaw, lookX: window.__dive.input.state.lookX }; });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: tp([[150, 220]]) });
    await page.waitForTimeout(500);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    console.log('touch', JSON.stringify({ s0, s1, s2 }));
    V.check('left thumb forward: the stallion races (moving along the course)', s1.prog - s0.prog > 2 && s1.speed > 3 && s1.moveY > 0.5, JSON.stringify({ s0, s1 }));
    V.check('right thumb dragged right: it turns right (yaw down)', s2.yaw < s1.yaw - 0.3 && s2.lookX > 0.5, JSON.stringify({ s1, s2 }));
  } else {
    await page.keyboard.down('KeyW'); await page.waitForTimeout(6000);
    const s1 = await page.evaluate(() => { const R = window.__ch3.parts.ride, D = window.__ch3.parts.derby; return { prog: D.me.prog, yaw: R.yaw, speed: R.speed }; });
    await page.keyboard.down('KeyD'); await page.waitForTimeout(800); await page.keyboard.up('KeyD');
    const s2 = await page.evaluate(() => ({ yaw: window.__ch3.parts.ride.yaw }));
    await page.keyboard.down('KeyA'); await page.waitForTimeout(800); await page.keyboard.up('KeyA');
    const s3 = await page.evaluate(() => ({ yaw: window.__ch3.parts.ride.yaw }));
    await page.keyboard.up('KeyW');
    console.log('keys', JSON.stringify({ s0, s1, s2, s3 }));
    V.check('W held: the stallion races', s1.prog - s0.prog > 2 && s1.speed > 3, JSON.stringify({ s0, s1 }));
    V.check('D turns right, A turns left', s2.yaw < s1.yaw - 0.3 && s3.yaw > s2.yaw + 0.3, JSON.stringify({ s1, s2, s3 }));
  }
  if (calm) {
    const c = await page.evaluate(() => { const D = window.__ch3.parts.derby; const ys = []; for (let i = 0; i < 20; i++) { window.__v2.tick(); ys.push(D.riders.map((r) => r.h.pos.y.toFixed(3)).join(',')); } return { distinct: new Set(ys).size, sample: ys[0] }; });
    V.check('reduced motion: the riders ride level (no bob)', c.distinct <= 2, JSON.stringify(c));
  }
  // finish with the bot so the run is complete and win
  await page.evaluate(() => { window.__v2.on = true; });
  const r = await V.race(page, { seed: 2, help: true, chains: 6, react: 1 });
  V.check('won the race', r.place === 1, `place ${r.place}`);
  const pages = await V.readOn(page, 120, MOB);
  V.check('cards read to the end with BUBBLE (step done)', await page.evaluate(() => window.__ch3.ch3.s.step === 'done'), pages.map((p) => p.title).join(','));
  V.summary(h);
};
