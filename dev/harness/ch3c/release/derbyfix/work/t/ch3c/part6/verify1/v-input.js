// Real input only, the game's own frame loop. --mobile (touch, 844x390): finger 1 = the left thumb (go), finger 2 = the
// right thumb (steer); finger 2 lifts and taps DASH (gallop) while finger 1 still holds; finger 2 taps the pill (hop off);
// never a third finger. Taming: finger 2 alone leans. Desktop: W + D, Space, Q; taming with the ARROW keys (the doc's
// "A/D/W/S or the arrow keys"; A/D/W/S are the builder's test).
// node harness.js ch3c/part6/verify1/v-input.js [--mobile]
const L = require('./vlib.js');
module.exports = async (page, h) => {
  const mobile = process.argv.includes('--mobile');
  await page.setViewportSize({ width: 844, height: 390 });
  await L.gotoWV(page, h, L.seed6('derby', { talked: ['hello', 'hattie', 'dusty', 'saddled'] }, L.STAL('Maple', 'sunset', 1)));
  await L.dive(page, 'snorkel');
  const cdp = mobile ? await page.context().newCDPSession(page) : null;
  const T = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts });
  const R = (f, a) => page.evaluate(f, a);
  const res = {}; let maxFingers = 0;
  const place = () => R(() => { const c = window.__ch3, Rd = c.parts.ride, d = window.__dive; if (Rd.riding) Rd.dismount(); Rd.place('near'); Rd.h.pos.set(-150, -0.85, -150); Rd.h.yaw = 0; Rd.mount(null, { seated: true }); d.P.pos.set(-150, -0.4, -150); });
  const rd = () => R(() => { const Rd = window.__ch3.parts.ride; return { sp: +Rd.speed.toFixed(2), yaw: +Rd.yaw.toFixed(2), pips: Rd.pips, riding: Rd.riding, mounted: Rd.mounted, gallop: Rd.gallop }; });
  await place(); await page.waitForTimeout(400);
  const F1 = { x: 150, y: 290, id: 1 }, F2 = { x: 600, y: 200, id: 2 };
  const touch = async (type, pts) => { maxFingers = Math.max(maxFingers, pts.length); await T(type, pts); };
  const waitG = (f, ms = 12000) => page.waitForFunction(f, null, { timeout: ms, polling: 50 }).then(() => true).catch(() => false);
  if (mobile) {
    await touch('touchStart', [F1]); for (let s = 1; s <= 4; s++) { await touch('touchMove', [{ ...F1, y: F1.y - 16 * s }]); await page.waitForTimeout(30); }
    const F1u = { ...F1, y: F1.y - 64 };
    res.cruise = await waitG(() => window.__ch3.parts.ride.speed > 8.9);
    const y0 = (await rd()).yaw;
    await touch('touchStart', [F1u, F2]); for (let s = 1; s <= 4; s++) { await touch('touchMove', [F1u, { ...F2, x: F2.x + 16 * s }]); await page.waitForTimeout(30); }
    await page.waitForTimeout(1200);
    res.steer = +((await rd()).yaw - y0).toFixed(2);
    await touch('touchEnd', [F1u]);   // finger 2 lifts
    const dash = await R(() => { const r = document.getElementById('btnA').getBoundingClientRect(); return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) }; });
    await touch('touchStart', [F1u, { x: dash.x, y: dash.y, id: 3 }]); await page.waitForTimeout(60); await touch('touchEnd', [F1u]);
    res.gallop = await waitG(() => window.__ch3.parts.ride.speed > 13, 4000);
    res.afterGallop = await rd();
    const pill = await R(() => { const r = document.getElementById('ch3-mount').getBoundingClientRect(); return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2), w: r.width, h: r.height }; });
    res.pillSize = [pill.w, pill.h];
    await touch('touchStart', [F1u, { x: pill.x, y: pill.y, id: 4 }]); await page.waitForTimeout(60); await touch('touchEnd', [F1u]);
    res.off = await waitG(() => !window.__ch3.parts.ride.mounted, 3000);
    await touch('touchEnd', []);
  } else {
    await page.keyboard.down('KeyW'); res.cruise = await waitG(() => window.__ch3.parts.ride.speed > 8.9);
    const y0 = (await rd()).yaw; await page.keyboard.down('KeyD'); await page.waitForTimeout(1200); await page.keyboard.up('KeyD'); res.steer = +((await rd()).yaw - y0).toFixed(2);
    await page.keyboard.press('Space'); res.gallop = await waitG(() => window.__ch3.parts.ride.speed > 13, 4000); res.afterGallop = await rd();
    await page.keyboard.up('KeyW');
    await page.keyboard.press('KeyQ'); res.off = await waitG(() => !window.__ch3.parts.ride.mounted, 3000);
  }
  console.log(JSON.stringify(res), 'max fingers', maxFingers);
  L.check('go (left thumb / W) cruises at 9', res.cruise);
  L.check('steer (right thumb / D) turns it right', res.steer < -0.5, res.steer);
  L.check('DASH (2nd finger / Space) gallops while the left thumb holds', res.gallop, JSON.stringify(res.afterGallop));
  L.check('hop off by the pill (2nd finger) / Q', res.off);
  if (mobile) L.check('never more than two fingers down (the DASH and pill taps reuse the right thumb)', maxFingers <= 2, maxFingers);
  if (mobile) L.check('the pill is a 44 px target', res.pillSize[0] >= 44 && res.pillSize[1] >= 44, JSON.stringify(res.pillSize));
  // taming: lean against bucks as they come (react ~0.25 s into each tell), right thumb or the ARROW keys
  await L.gotoWV(page, h, L.seed6('catch', { trust: 0, talked: ['hello', 'hattie', 'dusty', 'tip-tame'] }));
  await L.dive(page, 'snorkel');
  await R(() => { const c = window.__ch3, p = c.parts, P = window.__dive.P, w = p.stallion.wild[0], wd = c.C.L.weeds[1]; w.pos.set(wd.x + 5, Math.max(-3, wd.floor + 1.4), wd.z); P.pos.set(w.pos.x, w.pos.y + 1.2, w.pos.z); c.ch3.setStep('tame'); p.tame.start(w, {}); });
  const KEY = { left: 'ArrowRight', right: 'ArrowLeft', breach: 'ArrowUp', dive: 'ArrowDown' }, DIR = { left: [1, 0], right: [-1, 0], breach: [0, -1], dive: [0, 1] };
  let goods = 0, judged = 0; const per = {};
  for (let k = 0; k < 8; k++) {
    const tell = await page.waitForFunction(() => { const t = window.__ch3.parts.tame; return t.state === 'tell' && t.phaseT > 0.2 ? t.buck : false; }, null, { timeout: 20000, polling: 16 }).then((x) => x.jsonValue()).catch(() => null);
    if (!tell) break;
    const n0 = await R(() => window.__ch3.parts.tame.log.filter((l) => l.ev === 'judge').length);
    if (mobile) { const [dx, dy] = DIR[tell]; await touch('touchStart', [F2]); for (let s = 1; s <= 3; s++) { await touch('touchMove', [{ ...F2, x: F2.x + 18 * s * dx, y: F2.y + 18 * s * dy }]); await page.waitForTimeout(16); } }
    else await page.keyboard.down(KEY[tell]);
    await page.waitForFunction((n0) => window.__ch3.parts.tame.log.filter((l) => l.ev === 'judge').length > n0, n0, { timeout: 5000, polling: 16 }).catch(() => null);
    if (mobile) await touch('touchEnd', []); else await page.keyboard.up(KEY[tell]);
    const j = await R(() => window.__ch3.parts.tame.log.filter((l) => l.ev === 'judge').slice(-1)[0]);
    if (j) { judged++; if (j.good) goods++; per[tell] = (per[tell] || '') + (j.good ? 'G' : 'x'); }
  }
  console.log('tame', goods, '/', judged, JSON.stringify(per));
  L.check(`taming: ${mobile ? 'the right thumb' : 'the arrow keys'} lean in time (>= 80% judged good)`, judged >= 5 && goods / judged >= 0.8, `${goods}/${judged} ${JSON.stringify(per)}`);
  L.summary(h);
};
