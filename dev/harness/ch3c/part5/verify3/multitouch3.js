// verify3/multitouch3.js (--mobile) — two thumbs, as a child plays: the left thumb holds the stick at 40% while the right
// thumb taps DASH (proper multi-touch: the held point stays in every CDP event), then the left lets go. After that a full
// push must swim at full speed (the stick isn't stuck), with and without part 5's creep zone. Also a Playwright tap
// while the stick is held (what my input3 did), to tell a harness artefact from a game bug.
const L = require('./v3.js');
const V3 = require('../../part4/verify3/v3lib.js');
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await L.gotoWV(page, h, L.seed('catch', { grapes: 0 }));
  await L.dive(page, 'snorkel');
  const s = await page.context().newCDPSession(page);
  const ev = (type, pts) => s.send('Input.dispatchTouchEvent', { type, touchPoints: pts });
  const stepN = (n) => page.evaluate((n) => { for (let i = 0; i < n; i++) window.__dive.step(1 / 30); }, n);
  const speed = () => page.evaluate(() => { const P = window.__dive.P; return +Math.hypot(P.vel.x, P.vel.z).toFixed(2); });
  const park = () => page.evaluate(() => { const d = window.__dive, P = d.P; for (let k = 0; k < 6; k++) { P.pos.set(0, -0.35, 60); P.vel.set(0, 0, 0); P.yaw = 0; P.pitch = 0; P.air = 30; d.step(1 / 30); } });
  const A = await page.evaluate(() => { const r = document.getElementById('btnA').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
  const st = { x: 150, y: 280 }, st40 = { x: 150, y: 280 - 58 * 0.4 };
  const out = {};
  for (const mode of ['cdp', 'pwtap']) {
    await park();
    await ev('touchStart', [{ ...st, id: 1 }]); await stepN(2);
    await ev('touchMove', [{ ...st40, id: 1 }]); await stepN(30);
    const held = await speed();
    if (mode === 'cdp') {
      await ev('touchStart', [{ ...st40, id: 1 }, { ...A, id: 2 }]); await stepN(2);
      await ev('touchEnd', [{ ...st40, id: 1 }]); await stepN(2);   // (DASH lifted; the stick thumb still down)
    } else { await page.touchscreen.tap(A.x, A.y); await stepN(2); }
    await stepN(20);
    await ev('touchEnd', []); await stepN(40);
    const after = await speed();
    await park();
    await ev('touchStart', [{ ...st, id: 3 }]); await stepN(2);
    await ev('touchMove', [{ x: 150, y: 190, id: 3 }]); await stepN(45);
    const full = await speed();
    await ev('touchEnd', []); await stepN(30);
    const inp = await page.evaluate(() => ({ moveY: window.__dive.input.state.moveY }));
    out[mode] = { held, after, full, inp };
    console.log(mode, JSON.stringify(out[mode]));
  }
  L.check('two thumbs (CDP multi-touch): after DASH and letting go, a full push swims at full speed', out.cdp.full > 4 && out.cdp.after < 1.2, JSON.stringify(out.cdp));
  console.log('INFO playwright tap while held (harness artefact check):', JSON.stringify(out.pwtap));
  L.summary(h);
};
