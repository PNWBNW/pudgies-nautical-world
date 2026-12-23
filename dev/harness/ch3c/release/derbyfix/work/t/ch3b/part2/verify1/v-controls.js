// Driving Waterville with the player's own controls: the keyboard on a desktop (W, A/D, Space), two thumbs on a phone
// (CDP touches). The warm current at all four edges with the swim key held. The welcome card's words.
const V = require('./vlib.js');
module.exports = async (page, h) => {
  const mobile = process.argv.includes('--mobile');
  if (!mobile) await page.setViewportSize({ width: 844, height: 390 });
  else await page.emulateMedia({ reducedMotion: 'reduce' });
  await V.open(page, h, V.REAL, 'waterville');
  await page.click('#start'); await page.waitForTimeout(800);
  const card = await page.evaluate(() => ({ shown: !document.getElementById('story').classList.contains('hidden'), title: document.getElementById('story-title').textContent, text: document.getElementById('story-text').textContent }));
  V.check('the welcome card: warm, kid-friendly', card.shown && card.title === 'Waterville' && /Warm water/.test(card.text), JSON.stringify(card));
  const info = await page.evaluate(() => ({ outfit: window.__dive.P.outfit, ch: window.__dive.story.chapter, mode: window.__dive.G.mode, y: window.__dive.P.pos.y }));
  V.check('a snorkel dive starts at the surface', info.outfit === 'snorkel' && info.ch === 3 && info.mode === 'play' && info.y > -1.5, JSON.stringify(info));
  const run = (n) => page.evaluate((n) => { const d = window.__dive, P = d.P, p0 = P.pos.clone(), y0 = P.yaw; for (let i = 0; i < n; i++) { P.air = 30; d.step(1 / 30); } return { moved: +P.pos.distanceTo(p0).toFixed(2), turned: +(P.yaw - y0).toFixed(2), dash: P.dashHits ?? null, pos: P.pos.toArray().map((v) => +v.toFixed(1)) }; }, n);
  const cdp = mobile ? await page.context().newCDPSession(page) : null;
  const touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts });
  const vw = await page.evaluate(() => [innerWidth, innerHeight]);
  if (!mobile) {
    await page.keyboard.down('KeyW'); let r = await run(60); await page.keyboard.up('KeyW');
    V.check('W swims forward', r.moved > 3, JSON.stringify(r));
    await page.keyboard.down('KeyA'); r = await run(30); await page.keyboard.up('KeyA');
    V.check('A turns', Math.abs(r.turned) > 0.3, JSON.stringify(r));
    await page.keyboard.down('KeyW'); await page.keyboard.press('Space'); r = await run(20); await page.keyboard.up('KeyW');
    V.check('Space dashes', await page.evaluate(() => window.__dive.P.dashT !== undefined), JSON.stringify(r));
  } else {
    // left thumb: swim (drag up); right thumb: steer (drag sideways)
    await touch('touchStart', [{ x: 80, y: vw[1] - 160, id: 1 }]); await touch('touchMove', [{ x: 80, y: vw[1] - 230, id: 1 }]);
    let r = await run(60);
    await touch('touchEnd', []);
    V.check('left thumb swims forward', r.moved > 3, JSON.stringify(r));
    await touch('touchStart', [{ x: vw[0] - 140, y: vw[1] / 2, id: 2 }]); await touch('touchMove', [{ x: vw[0] - 80, y: vw[1] / 2, id: 2 }]);
    r = await run(30);
    await touch('touchEnd', []);
    V.check('right thumb steers', Math.abs(r.turned) > 0.2, JSON.stringify(r));
  }
  // the warm current, all four sides, swimming flat out at it
  const res = {};
  for (const [k, x, z, yaw] of [['E', 150, 0, Math.PI / 2], ['W', -150, 0, -Math.PI / 2], ['N', 0, 150, 0], ['S', 40, -150, Math.PI]]) {
    await page.evaluate(([x, z, yaw]) => { const P = window.__dive.P; P.pos.set(x, -3, z); P.vel.set(0, 0, 0); P.yaw = yaw; P.pitch = 0; }, [x, z, yaw]);
    if (mobile) { await touch('touchStart', [{ x: 80, y: vw[1] - 160, id: 1 }]); await touch('touchMove', [{ x: 80, y: vw[1] - 240, id: 1 }]); } else await page.keyboard.down('KeyW');
    res[k] = await page.evaluate(([yaw, k]) => { const d = window.__dive, P = d.P; let far = 0; for (let i = 0; i < 420; i++) { P.yaw = yaw; P.pitch = 0; P.air = 30; d.step(1 / 30); far = Math.max(far, Math.abs(k === 'E' || k === 'W' ? P.pos.x : P.pos.z)); } return +far.toFixed(1); }, [yaw, k]);
    if (mobile) await touch('touchEnd', []); else await page.keyboard.up('KeyW');
  }
  const toasts = await page.evaluate(() => document.getElementById('toasts').textContent);
  V.check('the warm current turns you back on every side, before 172 m', Object.values(res).every((v) => v > 140 && v <= 172), JSON.stringify(res));
  V.check('"The warm current: it turns you back"', /warm current/i.test(toasts), toasts.slice(0, 120));
  await page.screenshot({ path: V.SHOTS + `controls-edge${mobile ? '-m' : ''}.png` });
  V.summary(h, 'v-controls' + (mobile ? ' mobile' : ''));
};
